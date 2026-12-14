import { Router } from 'express';
import { dbAll, dbGet, dbRun, monthRange } from '../db.js';
import { authenticate, requireRole, audit } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';
import { SQL_TOP_REFERRED_DIAGNOSES, SQL_ACTIVE_PARTICIPANTS_WITHOUT_VISIT } from '../dql/queries.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const currentMonth = today.slice(0, 7);
    const { start, end } = monthRange(currentMonth);
    const stats = {
      total_peserta: (await dbGet("SELECT COUNT(*) AS total FROM participants WHERE status = 'aktif'")).total,
      kunjungan_bulan_ini: (await dbGet('SELECT COUNT(*) AS total FROM visits WHERE visit_date >= ? AND visit_date < ?', [start, end])).total,
      antrean_hari_ini: (await dbGet('SELECT COUNT(*) AS total FROM queues WHERE queue_date = ? AND status != ?', [today, 'batal'])).total,
      fasilitas_kesehatan: (await dbGet('SELECT COUNT(*) AS total FROM health_facilities')).total,
      surat_rujukan: (await dbGet('SELECT COUNT(*) AS total FROM referrals')).total,
      pengaduan_masuk: (await dbGet("SELECT COUNT(*) AS total FROM complaints WHERE status IN ('menunggu','diproses')")).total,
      diagnosis_tercatat: (await dbGet('SELECT COUNT(*) AS total FROM visit_diagnoses')).total,
      resep_diterbitkan: (await dbGet('SELECT COUNT(*) AS total FROM prescriptions')).total
    };
    const trend = (await dbAll(
      `SELECT DATE_FORMAT(visit_date, '%Y-%m') AS month, COUNT(*) AS total
       FROM visits GROUP BY month ORDER BY month DESC LIMIT 6`
    )).reverse();
    return success(res, { stats, trend }, 'Statistik dashboard admin.');
  })
);

/**
 * TARGET KUERI 1: 5 diagnosis terbanyak yang dirujuk ke RS pada bulan tertentu.
 * INNER JOIN + COUNT() + ORDER BY (lihat database/queries.sql & docs/dql-queries.md).
 */
router.get(
  '/reports/top-referred-diagnoses',
  asyncHandler(async (req, res) => {
    const { start, end, month } = monthRange(req.query.month);
    const rows = await dbAll(SQL_TOP_REFERRED_DIAGNOSES, [start, end]);
    return success(res, { month, start, end, rows }, '5 diagnosis terbanyak yang dirujuk ke RS.');
  })
);

/**
 * TARGET KUERI 2: peserta aktif tanpa kunjungan sama sekali. NOT EXISTS.
 */
router.get(
  '/reports/active-without-visit',
  asyncHandler(async (req, res) => {
    const rows = await dbAll(SQL_ACTIVE_PARTICIPANTS_WITHOUT_VISIT);
    return success(res, { total: rows.length, rows }, 'Peserta aktif yang belum pernah berobat.');
  })
);

router.get('/audit-logs', asyncHandler(async (req, res) => success(res, await dbAll('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100'), 'Audit log.')));

// CRUD ringan untuk entitas pendukung ----------------------------------
const simpleTables = {
  facilities: 'health_facilities',
  doctors: 'doctors',
  icd10: 'icd10_codes',
  medicines: 'medicines'
};

const allowedColumns = {
  health_facilities: new Set(['code', 'name', 'category', 'is_faskes_tingkat_1', 'address', 'city', 'phone', 'operating_hours', 'services', 'latitude', 'longitude']),
  doctors: new Set(['facility_id', 'poli_id', 'name', 'specialization', 'license_no', 'phone']),
  icd10_codes: new Set(['code', 'name', 'category', 'chapter']),
  medicines: new Set(['code', 'name', 'form', 'strength', 'unit', 'price', 'stock', 'is_prb'])
};

function editableKeys(table, body) {
  const allowed = allowedColumns[table];
  return Object.keys(body || {}).filter((key) => allowed.has(key));
}

router.post(
  '/:entity',
  asyncHandler(async (req, res) => {
    const table = simpleTables[req.params.entity];
    if (!table) throw new ApiError(404, 'Entitas tidak ditemukan.');
    const body = req.body || {};
    const keys = editableKeys(table, body);
    if (!keys.length) throw new ApiError(422, 'Tidak ada data.');
    const quotedKeys = keys.map((k) => `\`${k}\``);
    const result = await dbRun(
      `INSERT INTO \`${table}\` (${quotedKeys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
      keys.map((k) => body[k])
    );
    const id = Number(result.insertId);
    await audit(req, 'CREATE', table, id, JSON.stringify(body));
    return success(res, await dbGet(`SELECT * FROM \`${table}\` WHERE id = ?`, [id]), 'Data dibuat.', 201);
  })
);

router.patch(
  '/:entity/:id',
  asyncHandler(async (req, res) => {
    const table = simpleTables[req.params.entity];
    if (!table) throw new ApiError(404, 'Entitas tidak ditemukan.');
    const body = req.body || {};
    const keys = editableKeys(table, body);
    if (!keys.length) throw new ApiError(422, 'Tidak ada data.');
    await dbRun(`UPDATE \`${table}\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => body[k]), req.params.id]);
    await audit(req, 'UPDATE', table, req.params.id, JSON.stringify(body));
    return success(res, await dbGet(`SELECT * FROM \`${table}\` WHERE id = ?`, [req.params.id]), 'Data diperbarui.');
  })
);

router.delete(
  '/:entity/:id',
  asyncHandler(async (req, res) => {
    const table = simpleTables[req.params.entity];
    if (!table) throw new ApiError(404, 'Entitas tidak ditemukan.');
    try {
      await dbRun(`DELETE FROM \`${table}\` WHERE id = ?`, [req.params.id]);
    } catch (err) {
      if (err?.code === 'ER_ROW_IS_REFERENCED_2' || err?.errno === 1451) {
        throw new ApiError(409, 'masih digunakan');
      }
      if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.errno === 1452) {
        throw new ApiError(422, 'Data referensi tidak valid.');
      }
      if (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062) {
        throw new ApiError(409, 'Data duplikat.');
      }
      throw err;
    }
    await audit(req, 'DELETE', table, req.params.id, null);
    return success(res, null, 'Data dihapus.');
  })
);

export default router;

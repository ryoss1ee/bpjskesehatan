import { Router } from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authenticate, requireRole, audit } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';
import { ownParticipant } from '../utils/access.js';

const router = Router();
router.use(authenticate);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const participant = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (!participant) return success(res, null, 'Admin tidak memiliki data peserta pribadi.');
    const detail = await dbGet(
      `SELECT p.*, f.name AS faskes_name, f.address AS faskes_address, f.city AS faskes_city,
              f.phone AS faskes_phone, f.category AS faskes_category
       FROM participants p LEFT JOIN health_facilities f ON f.id = p.registered_faskes_id
       WHERE p.id = ?`,
      [participant.id]
    );
    return success(res, detail, 'Data kepesertaan.');
  })
);

router.get(
  '/:id/family',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && own.id !== id) throw new ApiError(403, 'Akses ditolak.');
    return success(res, await dbAll('SELECT * FROM family_members WHERE participant_id = ? ORDER BY name', [id]), 'Anggota keluarga.');
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && own.id !== id) throw new ApiError(403, 'Akses ditolak.');
    const participant = await dbGet(
      `SELECT p.*, f.name AS faskes_name FROM participants p
       LEFT JOIN health_facilities f ON f.id = p.registered_faskes_id WHERE p.id = ?`,
      [id]
    );
    if (!participant) throw new ApiError(404, 'Peserta tidak ditemukan.');
    return success(res, participant, 'Detail peserta.');
  })
);

router.get(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const rows = await dbAll(
      `SELECT p.*, f.name AS faskes_name FROM participants p
       LEFT JOIN health_facilities f ON f.id = p.registered_faskes_id
       ORDER BY p.name LIMIT 200`
    );
    return success(res, rows, 'Daftar peserta.');
  })
);

router.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { number, name, birth_date, gender, membership_type, participant_class, registered_faskes_id } = req.body || {};
    if (!number || !name || !birth_date) throw new ApiError(422, 'Nomor, nama, dan tanggal lahir wajib diisi.');
    if (await dbGet('SELECT id FROM participants WHERE number = ?', [number])) throw new ApiError(409, 'Nomor peserta sudah ada.');
    const result = await dbRun(
      `INSERT INTO participants (number, name, birth_date, gender, status, membership_type, class, registered_faskes_id)
       VALUES (?, ?, ?, ?, 'aktif', ?, ?, ?)`,
      [number, name, birth_date, gender || 'L', membership_type || 'PBPU', participant_class || '3', registered_faskes_id || null]
    );
    const id = Number(result.insertId);
    await audit(req, 'CREATE', 'participants', id, JSON.stringify(req.body));
    return success(res, await dbGet('SELECT * FROM participants WHERE id = ?', [id]), 'Peserta dibuat.', 201);
  })
);

router.patch(
  '/:id/status',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const status = req.body?.status;
    if (!['aktif', 'nonaktif'].includes(status)) throw new ApiError(422, 'Status tidak valid.');
    await dbRun('UPDATE participants SET status = ?, updated_at = NOW() WHERE id = ?', [status, req.params.id]);
    await audit(req, 'UPDATE_STATUS', 'participants', req.params.id, status);
    return success(res, await dbGet('SELECT * FROM participants WHERE id = ?', [req.params.id]), 'Status diperbarui.');
  })
);

export default router;

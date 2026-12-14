import { Router } from 'express';
import { dbAll, dbGet, dbRun, transaction } from '../db.js';
import { authenticate, requireRole, audit } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';
import { ownParticipant } from '../utils/access.js';
import { assertFaskesRule } from '../services/visitService.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const rows = await dbAll(
      `SELECT q.*, p.name AS participant_name, f.name AS facility_name, d.name AS doctor_name, pol.name AS poli_name
       FROM queues q
       JOIN participants p ON p.id = q.participant_id
       JOIN health_facilities f ON f.id = q.facility_id
       LEFT JOIN doctors d ON d.id = q.doctor_id
       LEFT JOIN poli pol ON pol.id = q.poli_id
       WHERE (? IS NULL OR q.participant_id = ?)
       ORDER BY q.queue_date DESC, q.id DESC LIMIT 200`,
      [own ? own.id : null, own ? own.id : null]
    );
    return success(res, rows, 'Daftar antrean.');
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin'
      ? await dbGet('SELECT * FROM participants WHERE id = ?', [req.body.participant_id])
      : await ownParticipant(req);
    if (!own) throw new ApiError(404, 'Peserta tidak ditemukan.');
    const facilityId = Number(req.body.facility_id);
    const facility = await dbGet('SELECT * FROM health_facilities WHERE id = ?', [facilityId]);
    if (!facility) throw new ApiError(404, 'Faskes tidak ditemukan.');
    const isEmergency = req.body.is_emergency ? 1 : 0;
    assertFaskesRule(own, facility, isEmergency);
    const date = req.body.queue_date || new Date().toISOString().slice(0, 10);
    const id = await transaction(async () => {
      const countRow = await dbGet('SELECT COUNT(*) AS total FROM queues WHERE queue_date = ? AND facility_id = ?', [date, facilityId]);
      const count = countRow.total;
      const number = `A${String(count + 1).padStart(3, '0')}`;
      const result = await dbRun(
        `INSERT INTO queues (participant_id, facility_id, doctor_id, poli_id, schedule_id, queue_date, queue_number, complaint, status, is_emergency)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'menunggu', ?)`,
        [own.id, facilityId, req.body.doctor_id || null, req.body.poli_id || null, req.body.schedule_id || null, date, number, req.body.complaint || null, isEmergency]
      );
      return Number(result.insertId);
    });
    await audit(req, 'CREATE', 'queues', id, JSON.stringify(req.body));
    return success(res, await dbGet('SELECT * FROM queues WHERE id = ?', [id]), 'Antrean berhasil dibuat.', 201);
  })
);

router.patch(
  '/:id/status',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const status = req.body?.status;
    if (!['menunggu', 'dipanggil', 'selesai', 'batal'].includes(status)) throw new ApiError(422, 'Status antrean tidak valid.');
    await dbRun('UPDATE queues SET status = ? WHERE id = ?', [status, req.params.id]);
    await audit(req, 'UPDATE_STATUS', 'queues', req.params.id, status);
    return success(res, await dbGet('SELECT * FROM queues WHERE id = ?', [req.params.id]), 'Status antrean diperbarui.');
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const row = await dbGet('SELECT * FROM queues WHERE id = ?', [req.params.id]);
    if (!row) throw new ApiError(404, 'Antrean tidak ditemukan.');
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && own.id !== row.participant_id) throw new ApiError(403, 'Akses ditolak.');
    await dbRun("UPDATE queues SET status = 'batal' WHERE id = ?", [row.id]);
    await audit(req, 'CANCEL', 'queues', row.id, null);
    return success(res, null, 'Antrean dibatalkan.');
  })
);

export default router;

import { Router } from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authenticate, audit } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';
import { ownParticipant } from '../utils/access.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const rows = await dbAll(
      `SELECT c.*, p.name AS participant_name FROM complaints c
       JOIN participants p ON p.id = c.participant_id
       WHERE (? IS NULL OR c.participant_id = ?) ORDER BY c.created_at DESC, c.id DESC LIMIT 200`,
      [own ? own.id : null, own ? own.id : null]
    );
    return success(res, rows, 'Daftar pengaduan.');
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const participantId = req.user.role_name === 'admin' ? Number(req.body.participant_id) : own.id;
    if (!participantId) throw new ApiError(422, 'Peserta wajib dipilih.');
    const { category, title, description } = req.body || {};
    if (!category || !title || !description) throw new ApiError(422, 'Kategori, judul, dan deskripsi wajib diisi.');
    const result = await dbRun(
      `INSERT INTO complaints (participant_id, category, title, description, status) VALUES (?, ?, ?, ?, 'menunggu')`,
      [participantId, category, title, description]
    );
    const id = Number(result.insertId);
    await audit(req, 'CREATE', 'complaints', id, title);
    return success(res, await dbGet('SELECT * FROM complaints WHERE id = ?', [id]), 'Pengaduan dikirim.', 201);
  })
);

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    if (req.user.role_name !== 'admin') throw new ApiError(403, 'Hanya admin.');
    const status = req.body?.status;
    if (!['menunggu', 'diproses', 'ditanggapi', 'selesai'].includes(status)) throw new ApiError(422, 'Status tidak valid.');
    const response = req.body.response || null;
    await dbRun('UPDATE complaints SET status = ?, response = ? WHERE id = ?', [status, response, req.params.id]);
    await audit(req, 'UPDATE_STATUS', 'complaints', req.params.id, status);
    return success(res, await dbGet('SELECT * FROM complaints WHERE id = ?', [req.params.id]), 'Status pengaduan diperbarui.');
  })
);

router.get('/notifications', asyncHandler(async (req, res) => success(res, await dbAll('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]), 'Notifikasi.')));
router.patch('/notifications/:id/read', asyncHandler(async (req, res) => {
  await dbRun('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  return success(res, null, 'Notifikasi ditandai dibaca.');
}));

export default router;

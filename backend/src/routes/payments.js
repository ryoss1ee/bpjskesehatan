import { Router } from 'express';
import { dbAll, dbGet } from '../db.js';
import { authenticate } from '../auth.js';
import { asyncHandler, success } from '../utils/http.js';
import { ownParticipant } from '../utils/access.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const rows = await dbAll(
      `SELECT pay.*, p.name AS participant_name FROM payments pay
       JOIN participants p ON p.id = pay.participant_id
       WHERE (? IS NULL OR pay.participant_id = ?) ORDER BY pay.period DESC, pay.id DESC LIMIT 200`,
      [own ? own.id : null, own ? own.id : null]
    );
    return success(res, rows, 'Daftar tagihan.');
  })
);

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const rows = await dbAll(
      `SELECT ph.*, pay.period FROM payment_history ph
       JOIN payments pay ON pay.id = ph.payment_id
       WHERE (? IS NULL OR pay.participant_id = ?) ORDER BY ph.paid_at DESC LIMIT 200`,
      [own ? own.id : null, own ? own.id : null]
    );
    return success(res, rows, 'Riwayat pembayaran.');
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const row = await dbGet('SELECT * FROM payments WHERE id = ?', [req.params.id]);
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && row && own.id !== row.participant_id) return success(res, null, 'Akses ditolak.');
    return success(res, row, 'Detail tagihan.');
  })
);

export default router;

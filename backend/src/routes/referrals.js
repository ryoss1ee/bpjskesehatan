import { Router } from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authenticate, audit } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';
import { ownParticipant } from '../utils/access.js';

const router = Router();
router.use(authenticate);

const SELECT = `
  SELECT r.*, p.name AS participant_name, p.number AS participant_number, p.birth_date, p.gender,
         f.name AS from_facility_name, f.address AS from_facility_address,
         h.name AS to_facility_name, h.address AS to_facility_address, h.city AS to_facility_city
  FROM referrals r
  JOIN participants p ON p.id = r.participant_id
  JOIN health_facilities f ON f.id = r.from_facility_id
  JOIN health_facilities h ON h.id = r.to_facility_id`;

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const rows = await dbAll(`${SELECT} WHERE (? IS NULL OR r.participant_id = ?) ORDER BY r.issue_date DESC, r.id DESC`, [
      own ? own.id : null,
      own ? own.id : null
    ]);
    return success(res, rows, 'Daftar surat rujukan.');
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const row = await dbGet(`${SELECT} WHERE r.id = ?`, [req.params.id]);
    if (!row) throw new ApiError(404, 'Surat rujukan tidak ditemukan.');
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && own.id !== row.participant_id) throw new ApiError(403, 'Akses ditolak.');
    const diagnoses = await dbAll(
      `SELECT d.code, d.name FROM visit_diagnoses vd
       JOIN icd10_codes d ON d.id = vd.icd10_id WHERE vd.visit_id = ? ORDER BY vd.id`,
      [row.visit_id]
    );
    return success(res, { ...row, diagnoses }, 'Detail surat rujukan.');
  })
);

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    if (req.user.role_name !== 'admin') throw new ApiError(403, 'Hanya admin yang dapat memperbarui status.');
    const status = req.body?.status;
    if (!['diterbitkan', 'diterima', 'selesai'].includes(status)) throw new ApiError(422, 'Status tidak valid.');
    await dbRun('UPDATE referrals SET status = ? WHERE id = ?', [status, req.params.id]);
    await audit(req, 'UPDATE_STATUS', 'referrals', req.params.id, status);
    return success(res, await dbGet(`${SELECT} WHERE r.id = ?`, [req.params.id]), 'Status rujukan diperbarui.');
  })
);

export default router;

import { Router } from 'express';
import { dbAll, dbGet } from '../db.js';
import { authenticate, audit } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';
import { ownParticipant } from '../utils/access.js';
import { createVisit, issueReferralForVisit } from '../services/visitService.js';

const router = Router();
router.use(authenticate);

async function visitDetail(id) {
  const visit = await dbGet(
    `SELECT v.*, p.name AS participant_name, p.number AS participant_number,
            f.name AS facility_name, f.category AS facility_category, d.name AS doctor_name
     FROM visits v
     JOIN participants p ON p.id = v.participant_id
     JOIN health_facilities f ON f.id = v.facility_id
     LEFT JOIN doctors d ON d.id = v.doctor_id
     WHERE v.id = ?`,
    [id]
  );
  if (!visit) return null;
  const diagnoses = await dbAll(
    `SELECT vd.id, vd.diagnosis_order, d.code, d.name, d.category
     FROM visit_diagnoses vd JOIN icd10_codes d ON d.id = vd.icd10_id
     WHERE vd.visit_id = ? ORDER BY vd.id`,
    [id]
  );
  const prescriptionsRows = await dbAll('SELECT * FROM prescriptions WHERE visit_id = ? ORDER BY id', [id]);
  const prescriptions = [];
  for (const prescription of prescriptionsRows) {
    const items = await dbAll(
      `SELECT pi.*, m.code, m.name, m.form, m.strength, m.unit
       FROM prescription_items pi JOIN medicines m ON m.id = pi.medicine_id
       WHERE pi.prescription_id = ? ORDER BY pi.id`,
      [prescription.id]
    );
    prescriptions.push({ ...prescription, items });
  }
  const referral = await dbGet(
    `SELECT r.*, f.name AS to_facility_name, f.address AS to_facility_address
     FROM referrals r JOIN health_facilities f ON f.id = r.to_facility_id WHERE r.visit_id = ?`,
    [id]
  );
  return { ...visit, diagnoses, prescriptions, referral };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    const rows = await dbAll(
      `SELECT v.id, v.visit_date, v.complaint, v.is_emergency, v.is_free, v.status,
              p.name AS participant_name, f.name AS facility_name, d.name AS doctor_name,
              (SELECT COUNT(*) FROM visit_diagnoses vd WHERE vd.visit_id = v.id) AS total_diagnosis,
              (SELECT COUNT(*) FROM prescriptions pr WHERE pr.visit_id = v.id) AS total_resep,
              (SELECT COUNT(*) FROM referrals r WHERE r.visit_id = v.id) AS total_rujukan
       FROM visits v
       JOIN participants p ON p.id = v.participant_id
       JOIN health_facilities f ON f.id = v.facility_id
       LEFT JOIN doctors d ON d.id = v.doctor_id
       WHERE (? IS NULL OR v.participant_id = ?)
       ORDER BY v.visit_date DESC, v.id DESC LIMIT 300`,
      [own ? own.id : null, own ? own.id : null]
    );
    return success(res, rows, 'Riwayat kunjungan berobat.');
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const detail = await visitDetail(req.params.id);
    if (!detail) throw new ApiError(404, 'Kunjungan tidak ditemukan.');
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && own.id !== detail.participant_id) throw new ApiError(403, 'Akses ditolak.');
    return success(res, detail, 'Detail kunjungan.');
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    if (req.user.role_name !== 'admin') {
      const own = await ownParticipant(req);
      if (req.body.participant_id && Number(req.body.participant_id) !== own.id) {
        throw new ApiError(403, 'Akses ditolak.');
      }
      req.body.participant_id = own.id;
    }
    const result = await createVisit(req.body, req);
    await audit(req, 'CREATE', 'visits', result.visit.id, JSON.stringify({ diagnosis: result.summary.total_diagnosis, resep: result.summary.total_resep }));
    return success(res, await visitDetail(result.visit.id), 'Kunjungan berhasil disimpan.', 201);
  })
);

router.post(
  '/:id/referral',
  asyncHandler(async (req, res) => {
    const detail = await visitDetail(req.params.id);
    if (!detail) throw new ApiError(404, 'Kunjungan tidak ditemukan.');
    const own = req.user.role_name === 'admin' ? null : await ownParticipant(req);
    if (own && own.id !== detail.participant_id) throw new ApiError(403, 'Akses ditolak.');
    const referral = await issueReferralForVisit(req.params.id, req.body || {});
    await audit(req, 'CREATE', 'referrals', referral.id, referral.number);
    return success(res, referral, 'Surat rujukan berhasil diterbitkan.', 201);
  })
);

export default router;

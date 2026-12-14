import { Router } from 'express';
import { dbAll, dbGet } from '../db.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';

const router = Router();

router.get(
  '/facilities',
  asyncHandler(async (req, res) => {
    const { q = '', category = '', city = '', faskes1 } = req.query;
    const where = ['1=1'];
    const params = [];
    if (q) { where.push('(name LIKE ? OR code LIKE ? OR address LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    if (category) { where.push('category = ?'); params.push(category); }
    if (city) { where.push('city LIKE ?'); params.push(`%${city}%`); }
    if (faskes1 === '1') where.push('is_faskes_tingkat_1 = 1');
    const rows = await dbAll(`SELECT * FROM health_facilities WHERE ${where.join(' AND ')} ORDER BY name`, params);
    return success(res, rows, 'Daftar fasilitas kesehatan.');
  })
);

router.get(
  '/facilities/:id',
  asyncHandler(async (req, res) => {
    const facility = await dbGet('SELECT * FROM health_facilities WHERE id = ?', [req.params.id]);
    if (!facility) throw new ApiError(404, 'Faskes tidak ditemukan.');
    const doctors = await dbAll('SELECT * FROM doctors WHERE facility_id = ? ORDER BY name', [req.params.id]);
    return success(res, { ...facility, doctors }, 'Detail fasilitas kesehatan.');
  })
);

router.get(
  '/doctors',
  asyncHandler(async (req, res) => {
    const { q = '', facility_id, poli_id } = req.query;
    const where = ['1=1'];
    const params = [];
    if (q) { where.push('(d.name LIKE ? OR d.specialization LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
    if (facility_id) { where.push('d.facility_id = ?'); params.push(facility_id); }
    if (poli_id) { where.push('d.poli_id = ?'); params.push(poli_id); }
    const rows = await dbAll(
      `SELECT d.*, f.name AS facility_name, p.name AS poli_name
       FROM doctors d
       JOIN health_facilities f ON f.id = d.facility_id
       JOIN poli p ON p.id = d.poli_id
       WHERE ${where.join(' AND ')} ORDER BY d.name`,
      params
    );
    return success(res, rows, 'Daftar dokter.');
  })
);

router.get('/poli', asyncHandler(async (req, res) => success(res, await dbAll('SELECT * FROM poli ORDER BY name'), 'Daftar poli.')));
router.get('/icd10', asyncHandler(async (req, res) => {
  const q = req.query.q ? `%${req.query.q}%` : '%';
  return success(res, await dbAll('SELECT * FROM icd10_codes WHERE code LIKE ? OR name LIKE ? ORDER BY code LIMIT 100', [q, q]), 'Daftar ICD-10.');
}));
router.get('/medicines', asyncHandler(async (req, res) => {
  const q = req.query.q ? `%${req.query.q}%` : '%';
  return success(res, await dbAll('SELECT * FROM medicines WHERE name LIKE ? OR code LIKE ? ORDER BY name LIMIT 100', [q, q]), 'Daftar obat.');
}));

router.get(
  '/schedules/:doctorId',
  asyncHandler(async (req, res) => success(res, await dbAll('SELECT * FROM doctor_schedules WHERE doctor_id = ? ORDER BY day_of_week', [req.params.doctorId]), 'Jadwal dokter.'))
);

router.get('/articles', asyncHandler(async (req, res) => success(res, await dbAll('SELECT * FROM articles ORDER BY published_at DESC'), 'Daftar artikel.')));

export default router;

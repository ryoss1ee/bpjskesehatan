-- =====================================================================
-- TARGET KUERI WAJIB — MySQL 8 / MariaDB
-- File ini bisa dijalankan langsung di klien MySQL.
-- Backend mengeksekusi versi placeholder "?" di backend/src/dql/queries.js.
-- Padanan DQL/Doctrine ada di docs/dql-queries.md.
-- =====================================================================

SET @start = '2026-12-01';
SET @end   = '2027-01-01'; -- tanggal 1 bulan berikutnya

-- ---------------------------------------------------------------------
-- 1) 5 penyakit (diagnosis ICD-10) terbanyak yang DIRUJUK ke RS
--    pada bulan tertentu.
--    Wajib: INNER JOIN + COUNT() + ORDER BY.
-- ---------------------------------------------------------------------
SELECT
    d.code AS icd10_code,
    d.name AS diagnosis_name,
    d.category AS category,
    COUNT(vd.id) AS total_rujukan
FROM referrals r
INNER JOIN visits v            ON v.id = r.visit_id
INNER JOIN visit_diagnoses vd  ON vd.visit_id = v.id
INNER JOIN icd10_codes d       ON d.id = vd.icd10_id
INNER JOIN health_facilities f ON f.id = r.to_facility_id
WHERE r.issue_date >= @start
  AND r.issue_date <  @end
  AND f.category = 'rs'
GROUP BY d.id, d.code, d.name, d.category
ORDER BY total_rujukan DESC, d.code ASC
LIMIT 5;

-- ---------------------------------------------------------------------
-- 2) Pasien BPJS AKTIF yang BELUM PERNAH kunjungan berobat sama sekali.
--    Wajib: NOT EXISTS.
-- ---------------------------------------------------------------------
SELECT
    p.id,
    p.number AS nomor_peserta,
    p.name AS nama,
    p.membership_type AS jenis_peserta,
    f.name AS faskes_terdaftar
FROM participants p
LEFT JOIN health_facilities f ON f.id = p.registered_faskes_id
WHERE p.status = 'aktif'
  AND NOT EXISTS (
      SELECT 1
      FROM visits v
      WHERE v.participant_id = p.id
  )
ORDER BY p.name ASC;

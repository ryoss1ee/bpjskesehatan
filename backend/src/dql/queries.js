/**
 * Kumpulan kueri target.
 *
 * `SQL_*` dieksekusi langsung oleh runtime MySQL 8 / MariaDB pada backend.
 * `DQL_*` adalah padanan Doctrine Query Language (ORM) sesuai permintaan dan
 * terdokumentasi lengkap di docs/dql-queries.md.
 */

export const SQL_TOP_REFERRED_DIAGNOSES = `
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
WHERE r.issue_date >= ?
  AND r.issue_date < ?
  AND f.category = 'rs'
GROUP BY d.id, d.code, d.name, d.category
ORDER BY total_rujukan DESC, d.code ASC
LIMIT 5
`;

export const SQL_ACTIVE_PARTICIPANTS_WITHOUT_VISIT = `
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
ORDER BY p.name ASC
`;

/* Padanan DQL gaya Doctrine ORM (lihat docs/dql-queries.md untuk context). */
export const DQL_TOP_REFERRED_DIAGNOSES = `
SELECT d.code, d.name, COUNT(vd.id) AS total_rujukan
FROM App\\Entity\\VisitDiagnosis vd
INNER JOIN vd.visit v
INNER JOIN v.icd10 d
INNER JOIN App\\Entity\\Referral r WITH r.visit = v
INNER JOIN r.toFacility f
WHERE r.issueDate >= :start AND r.issueDate < :end AND f.category = 'rs'
GROUP BY d.id, d.code, d.name
ORDER BY total_rujukan DESC, d.code ASC
`;

export const DQL_ACTIVE_PARTICIPANTS_WITHOUT_VISIT = `
SELECT p.id, p.number, p.name, p.status
FROM App\\Entity\\Participant p
WHERE p.status = 'aktif'
  AND NOT EXISTS (
      SELECT v.id FROM App\\Entity\\Visit v WHERE v.participant = p
  )
ORDER BY p.name ASC
`;

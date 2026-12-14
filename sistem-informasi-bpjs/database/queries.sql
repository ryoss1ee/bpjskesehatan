-- =====================================================================
-- Kumpulan query analitik utama (MySQL 8.0+)
-- Ganti :bulan dengan format 'YYYY-MM', contoh '2026-12'.
-- =====================================================================

-- 1) Top 5 diagnosis ICD-10 yang dirujuk pada bulan tertentu
SELECT
    i.kode_icd10,
    i.nama_penyakit,
    COUNT(*) AS total_rujukan
FROM surat_rujukan_rs s
JOIN diagnosis_icd10 i ON i.kode_icd10 = s.kode_icd10_rujukan
WHERE s.tgl_rujukan >= STR_TO_DATE(CONCAT(:bulan, '-01'), '%Y-%m-%d')
  AND s.tgl_rujukan <  DATE_ADD(STR_TO_DATE(CONCAT(:bulan, '-01'), '%Y-%m-%d'), INTERVAL 1 MONTH)
GROUP BY i.kode_icd10, i.nama_penyakit
ORDER BY total_rujukan DESC, i.kode_icd10 ASC
LIMIT 5;

-- 2) Peserta aktif yang belum pernah memiliki kunjungan (NOT EXISTS)
SELECT
    p.no_kartu_bpjs,
    p.nik,
    p.nama_peserta,
    p.kelas_rawat,
    f.nama_faskes,
    f.kota_kabupaten
FROM peserta_bpjs p
JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar
WHERE p.status_kepesertaan = 'Aktif'
  AND NOT EXISTS (
      SELECT 1
      FROM kunjungan_berobat k
      WHERE k.no_kartu_bpjs = p.no_kartu_bpjs
  )
ORDER BY p.nama_peserta;

-- 3) Rekap status biaya per bulan
SELECT
    status_biaya,
    COUNT(*) AS total
FROM kunjungan_berobat
WHERE tgl_kunjungan >= STR_TO_DATE(CONCAT(:bulan, '-01'), '%Y-%m-%d')
  AND tgl_kunjungan <  DATE_ADD(STR_TO_DATE(CONCAT(:bulan, '-01'), '%Y-%m-%d'), INTERVAL 1 MONTH)
GROUP BY status_biaya;

-- 4) Kinerja per faskes tingkat 1 pada bulan tertentu
SELECT
    f.nama_faskes,
    f.kota_kabupaten,
    COUNT(k.id_kunjungan) AS total_kunjungan,
    SUM(CASE WHEN k.status_biaya = 'Gratis BPJS' THEN 1 ELSE 0 END) AS gratis,
    SUM(CASE WHEN k.status_biaya = 'Berbayar Mandiri' THEN 1 ELSE 0 END) AS berbayar
FROM faskes_tingkat_1 f
LEFT JOIN dokter d ON d.id_faskes = f.id_faskes
LEFT JOIN kunjungan_berobat k
       ON k.id_dokter = d.id_dokter
      AND k.tgl_kunjungan >= STR_TO_DATE(CONCAT(:bulan, '-01'), '%Y-%m-%d')
      AND k.tgl_kunjungan <  DATE_ADD(STR_TO_DATE(CONCAT(:bulan, '-01'), '%Y-%m-%d'), INTERVAL 1 MONTH)
GROUP BY f.id_faskes, f.nama_faskes, f.kota_kabupaten
ORDER BY total_kunjungan DESC, f.nama_faskes;

-- 5) Detail rekam medis lengkap per kunjungan
SELECT
    k.id_kunjungan,
    k.tgl_kunjungan,
    p.nama_peserta,
    d.nama_dokter,
    GROUP_CONCAT(CONCAT(dd.kode_icd10, ' (', dd.jenis_diagnosis, ')') ORDER BY dd.jenis_diagnosis SEPARATOR ', ') AS diagnosis,
    GROUP_CONCAT(CONCAT(dr.jumlah_obat, ' ', o.satuan, ' ', o.nama_obat) SEPARATOR ', ') AS resep,
    s.no_rujukan,
    s.nama_rs_tujuan
FROM kunjungan_berobat k
JOIN peserta_bpjs p ON p.no_kartu_bpjs = k.no_kartu_bpjs
JOIN dokter d ON d.id_dokter = k.id_dokter
LEFT JOIN detail_diagnosis dd ON dd.id_kunjungan = k.id_kunjungan
LEFT JOIN resep_obat r ON r.id_kunjungan = k.id_kunjungan
LEFT JOIN detail_resep dr ON dr.id_resep = r.id_resep
LEFT JOIN obat o ON o.kode_obat = dr.kode_obat
LEFT JOIN surat_rujukan_rs s ON s.id_kunjungan = k.id_kunjungan
WHERE k.id_kunjungan = :id_kunjungan
GROUP BY k.id_kunjungan, k.tgl_kunjungan, p.nama_peserta, d.nama_dokter, s.no_rujukan, s.nama_rs_tujuan;

-- 6) Obat dengan stok kritis
SELECT kode_obat, nama_obat, stok, satuan
FROM obat
WHERE stok <= 10
ORDER BY stok ASC, nama_obat;

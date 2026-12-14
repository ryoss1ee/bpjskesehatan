/**
 * SELECT bersama daftar surat rujukan.
 * Dipakai API staf (/api/rujukan) dan portal peserta (/portal/rujukan)
 * agar kolom yang tampil di daftar maupun di surat cetak selalu sama.
 */
export const referralSelect = `
  SELECT
    s.*,
    i.nama_penyakit,
    k.tgl_kunjungan,
    k.status_biaya,
    p.no_kartu_bpjs,
    p.nama_peserta,
    p.nik,
    d.nama_dokter,
    d.sip_dokter,
    d.nip,
    d.spesialisasi,
    f.nama_faskes AS faskes_asal,
    f.alamat_faskes,
    f.no_telp_faskes,
    f.kota_kabupaten
  FROM surat_rujukan_rs s
  JOIN diagnosis_icd10 i ON i.kode_icd10 = s.kode_icd10_rujukan
  JOIN kunjungan_berobat k ON k.id_kunjungan = s.id_kunjungan
  JOIN peserta_bpjs p ON p.no_kartu_bpjs = k.no_kartu_bpjs
  JOIN dokter d ON d.id_dokter = k.id_dokter
  JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
`;

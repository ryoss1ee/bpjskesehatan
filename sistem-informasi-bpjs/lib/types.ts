export type Faskes = {
  id_faskes: number;
  kode_faskes: string;
  nama_faskes: string;
  jenis_faskes: string;
  alamat_faskes: string;
  kota_kabupaten: string;
  no_telp_faskes: string;
};

export type Peserta = {
  no_kartu_bpjs: string;
  nik: string;
  nama_peserta: string;
  tgl_lahir: string;
  jenis_kelamin: "L" | "P";
  alamat_peserta: string;
  no_telp_peserta: string;
  status_kepesertaan: "Aktif" | "Non-Aktif";
  kelas_rawat: "1" | "2" | "3";
  tunggakan_bulan: number;
  id_faskes_terdaftar: number | null;
  nama_faskes?: string | null;
};

export type Dokter = {
  id_dokter: number;
  sip_dokter: string;
  nip: string;
  nama_dokter: string;
  spesialisasi: string;
  no_telp_dokter: string;
  id_faskes: number;
  nama_faskes?: string;
};

export type Icd10 = {
  kode_icd10: string;
  nama_penyakit: string;
  kategori_penyakit: string;
};

export type Obat = {
  kode_obat: string;
  nama_obat: string;
  bentuk_sediaan: string;
  satuan: string;
  stok: number;
  ditanggung_bpjs: "Ya" | "Tidak";
};

export type VisitRow = {
  id_kunjungan: number;
  no_kartu_bpjs: string;
  id_dokter: number;
  tgl_kunjungan: string;
  keluhan_utama: string;
  jenis_pelayanan: "Reguler" | "Darurat";
  status_biaya: "Gratis BPJS" | "Berbayar Mandiri";
  tindak_lanjut: "Selesai" | "Rujuk RS";
  nama_peserta: string;
  nik: string;
  status_kepesertaan: string;
  kelas_rawat: string;
  id_faskes_terdaftar: number | null;
  nama_dokter: string;
  spesialisasi: string;
  nip: string;
  id_faskes: number;
  nama_faskes: string;
  total_diagnosis: number;
  total_resep: number;
  total_rujukan: number;
};

export type Diagnosa = {
  id_detail_diag: number;
  id_kunjungan: number;
  kode_icd10: string;
  jenis_diagnosis: "Primer" | "Sekunder";
  catatan_klinis: string | null;
  nama_penyakit: string;
  kategori_penyakit: string;
};

export type ResepItem = {
  id_detail_resep: number;
  id_resep: number;
  kode_obat: string;
  jumlah_obat: number;
  dosis_aturan_pakai: string;
  nama_obat: string;
  bentuk_sediaan: string;
  satuan: string;
  stok: number;
  ditanggung_bpjs: string;
};

export type Resep = {
  id_resep: number;
  id_kunjungan: number;
  tgl_resep: string;
  catatan_resep: string | null;
  status_serah: "Menunggu" | "Diserahkan";
  diserahkan_pada: string | null;
  items?: ResepItem[];
};

export type Rujukan = {
  no_rujukan: string;
  id_kunjungan: number;
  kode_icd10_rujukan: string;
  nama_rs_tujuan: string;
  poli_tujuan: string;
  tgl_rujukan: string;
  masa_berlaku: string;
  alasan_rujukan: string;
  nama_penyakit: string;
  tgl_kunjungan: string;
  status_biaya: string;
  no_kartu_bpjs: string;
  nama_peserta: string;
  nik: string;
  nama_dokter: string;
  sip_dokter: string;
  nip: string;
  spesialisasi: string;
  faskes_asal: string;
  alamat_faskes: string;
  no_telp_faskes: string;
  kota_kabupaten: string;
};

export type VisitDetail = {
  visit: VisitRow & {
    tgl_lahir: string;
    jenis_kelamin: string;
    alamat_peserta: string;
    no_telp_peserta: string;
    sip_dokter: string;
    nip: string;
    no_telp_dokter: string;
    jenis_faskes: string;
    alamat_faskes: string;
    kota_kabupaten: string;
    faskes_terdaftar_nama: string | null;
  };
  diagnoses: Diagnosa[];
  prescription: Resep | null;
  referral: (Rujukan & { nama_penyakit: string }) | null;
};

export type Options = {
  faskes: Faskes[];
  dokter: Dokter[];
  icd10: Icd10[];
  obat: Obat[];
  peserta: Peserta[];
};

export type DashboardData = {
  month: string;
  ringkasan: {
    total_faskes: number;
    total_peserta: number;
    peserta_aktif: number;
    total_dokter: number;
    kunjungan_bulan_ini: number;
    resep_menunggu: number;
    rujukan_bulan_ini: number;
    total_kunjungan: number;
  };
  biaya: { status_biaya: string; total: number }[];
  kunjunganTerbaru: {
    id_kunjungan: number;
    tgl_kunjungan: string;
    status_biaya: string;
    tindak_lanjut: string;
    nama_peserta: string;
    no_kartu_bpjs: string;
    nama_dokter: string;
    nama_faskes: string;
  }[];
  diagnosisTeratas: { kode_icd10: string; nama_penyakit: string; total: number }[];
  stokRendah: { kode_obat: string; nama_obat: string; stok: number; satuan: string }[];
  tren: { bulan: string; total: number }[];
};

export type LaporanData = {
  bulan: string;
  topRujukan: { kode_icd10: string; nama_penyakit: string; total: number }[];
  tanpaKunjungan: {
    no_kartu_bpjs: string;
    nik: string;
    nama_peserta: string;
    kelas_rawat: string;
    nama_faskes: string;
    kota_kabupaten: string;
  }[];
  perFaskes: {
    id_faskes: number;
    nama_faskes: string;
    kota_kabupaten: string;
    total_kunjungan: number;
    gratis: number;
    berbayar: number;
  }[];
  pembiayaan: { status_biaya: string; total: number }[];
  layanan: { jenis_pelayanan: string; total: number }[];
  tren: { bulan: string; kunjungan: number; rujukan: number }[];
};

export type ApotekResep = Resep & {
  tgl_kunjungan: string;
  no_kartu_bpjs: string;
  status_biaya: string;
  nama_peserta: string;
  nama_dokter: string;
  nama_faskes: string;
  items: ResepItem[];
};

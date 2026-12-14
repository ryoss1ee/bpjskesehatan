import type { MasterEntityKey } from "./master";

export type MasterFieldType = "text" | "number" | "date" | "textarea" | "select";

export type MasterFieldConfig = {
  key: string;
  label: string;
  type?: MasterFieldType;
  required?: boolean;
  immutable?: boolean;
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
  optionsFrom?: "faskes";
};

export type MasterColumnConfig = {
  key: string;
  label: string;
  format?: "text" | "date" | "number" | "badge";
  badgeMap?: Record<string, { label: string; className: string }>;
};

export type MasterUiConfig = {
  entity: MasterEntityKey;
  title: string;
  subtitle: string;
  singular: string;
  pk: string;
  searchPlaceholder: string;
  columns: MasterColumnConfig[];
  fields: MasterFieldConfig[];
};

const statusPeserta = {
  Aktif: { label: "Aktif", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  "Non-Aktif": { label: "Non-Aktif", className: "bg-rose-50 text-rose-700 ring-rose-200" }
};

export const masterConfigs: Record<MasterEntityKey, MasterUiConfig> = {
  faskes: {
    entity: "faskes",
    title: "Faskes Tingkat 1",
    subtitle: "Kelola puskesmas, klinik pratama, dan dokter praktik perorangan.",
    singular: "faskes",
    pk: "id_faskes",
    searchPlaceholder: "Cari nama, kode, kota, atau jenis faskes…",
    columns: [
      { key: "kode_faskes", label: "Kode" },
      { key: "nama_faskes", label: "Nama Faskes" },
      { key: "jenis_faskes", label: "Jenis" },
      { key: "kota_kabupaten", label: "Kota/Kabupaten" },
      { key: "no_telp_faskes", label: "Telepon" }
    ],
    fields: [
      { key: "kode_faskes", label: "Kode faskes", required: true, placeholder: "Contoh: FKT-001" },
      {
        key: "jenis_faskes",
        label: "Jenis faskes",
        type: "select",
        required: true,
        options: [
          { value: "Puskesmas", label: "Puskesmas" },
          { value: "Klinik Pratama", label: "Klinik Pratama" },
          { value: "Dokter Praktik Perorangan", label: "Dokter Praktik Perorangan" }
        ]
      },
      { key: "nama_faskes", label: "Nama faskes", required: true, placeholder: "Puskesmas Menteng" },
      { key: "alamat_faskes", label: "Alamat", type: "textarea", required: true },
      { key: "kota_kabupaten", label: "Kota/Kabupaten", required: true },
      { key: "no_telp_faskes", label: "Nomor telepon", required: true, placeholder: "021-…" }
    ]
  },
  peserta: {
    entity: "peserta",
    title: "Peserta BPJS",
    subtitle: "Data identitas, kelas rawat, status kepesertaan, dan faskes terdaftar.",
    singular: "peserta",
    pk: "no_kartu_bpjs",
    searchPlaceholder: "Cari nomor kartu, NIK, nama, atau faskes…",
    columns: [
      { key: "no_kartu_bpjs", label: "No. Kartu" },
      { key: "nama_peserta", label: "Nama Peserta" },
      { key: "nik", label: "NIK" },
      {
        key: "status_kepesertaan",
        label: "Status",
        format: "badge",
        badgeMap: statusPeserta
      },
      { key: "kelas_rawat", label: "Kelas" },
      { key: "nama_faskes", label: "Faskes Terdaftar" }
    ],
    fields: [
      { key: "no_kartu_bpjs", label: "Nomor kartu BPJS (16 digit)", required: true, immutable: true },
      { key: "nik", label: "Nomor Induk Kependudukan (NIK)", required: true, immutable: true },
      { key: "nama_peserta", label: "Nama lengkap", required: true },
      { key: "tgl_lahir", label: "Tanggal lahir", type: "date", required: true },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        required: true,
        options: [
          { value: "L", label: "Laki-laki" },
          { value: "P", label: "Perempuan" }
        ]
      },
      { key: "alamat_peserta", label: "Alamat", type: "textarea", required: true },
      { key: "no_telp_peserta", label: "Nomor telepon", required: true },
      {
        key: "status_kepesertaan",
        label: "Status kepesertaan",
        type: "select",
        required: true,
        options: [
          { value: "Aktif", label: "Aktif" },
          { value: "Non-Aktif", label: "Non-Aktif" }
        ]
      },
      {
        key: "kelas_rawat",
        label: "Kelas rawat",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "Kelas 1" },
          { value: "2", label: "Kelas 2" },
          { value: "3", label: "Kelas 3" }
        ]
      },
      {
        key: "tunggakan_bulan",
        label: "Tunggakan (bulan)",
        type: "number",
        required: false,
        min: 0
      },
      {
        key: "id_faskes_terdaftar",
        label: "Faskes terdaftar (opsional)",
        type: "select",
        required: false,
        optionsFrom: "faskes",
        help: "Kosongkan bila peserta belum terdaftar di faskes tingkat 1 mana pun."
      }
    ]
  },
  dokter: {
    entity: "dokter",
    title: "Dokter",
    subtitle: "Penugasan dokter, SIP, spesialisasi, dan faskes tempat bertugas.",
    singular: "dokter",
    pk: "id_dokter",
    searchPlaceholder: "Cari nama dokter, SIP, NIP, spesialisasi, atau faskes…",
    columns: [
      { key: "nama_dokter", label: "Nama Dokter" },
      { key: "nip", label: "NIP" },
      { key: "sip_dokter", label: "SIP" },
      { key: "spesialisasi", label: "Spesialisasi" },
      { key: "nama_faskes", label: "Faskes" },
      { key: "no_telp_dokter", label: "Telepon" }
    ],
    fields: [
      { key: "sip_dokter", label: "Nomor SIP", required: true, placeholder: "SIP-1001" },
      {
        key: "nip",
        label: "Nomor Induk Pegawai (NIP)",
        required: true,
        placeholder: "18 digit angka",
        help: "NIP 18 digit. Nomor unik untuk setiap dokter."
      },
      { key: "nama_dokter", label: "Nama dokter", required: true, placeholder: "dr. …" },
      {
        key: "spesialisasi",
        label: "Spesialisasi",
        type: "select",
        required: true,
        options: [
          { value: "Dokter Umum", label: "Dokter Umum" },
          { value: "Penyakit Dalam", label: "Penyakit Dalam" },
          { value: "Anak", label: "Anak" },
          { value: "Jantung", label: "Jantung" },
          { value: "Bedah", label: "Bedah" },
          { value: "Gigi", label: "Gigi" },
          { value: "Kulit", label: "Kulit" }
        ]
      },
      { key: "no_telp_dokter", label: "Nomor telepon", required: true },
      { key: "id_faskes", label: "Faskes penugasan", type: "select", required: true, optionsFrom: "faskes" }
    ]
  },
  icd10: {
    entity: "icd10",
    title: "Diagnosis ICD-10",
    subtitle: "Master kode diagnosis yang dipakai pada setiap rekam medis kunjungan.",
    singular: "diagnosis",
    pk: "kode_icd10",
    searchPlaceholder: "Cari kode ICD-10, nama penyakit, atau kategori…",
    columns: [
      { key: "kode_icd10", label: "Kode" },
      { key: "nama_penyakit", label: "Nama Penyakit" },
      { key: "kategori_penyakit", label: "Kategori" }
    ],
    fields: [
      { key: "kode_icd10", label: "Kode ICD-10", required: true, immutable: true, placeholder: "J06.9" },
      { key: "nama_penyakit", label: "Nama penyakit", required: true },
      { key: "kategori_penyakit", label: "Kategori penyakit", required: true }
    ]
  },
  obat: {
    entity: "obat",
    title: "Obat & Stok",
    subtitle: "Master obat, bentuk sediaan, stok apotek, dan status tanggungan BPJS.",
    singular: "obat",
    pk: "kode_obat",
    searchPlaceholder: "Cari kode obat, nama, bentuk, atau satuan…",
    columns: [
      { key: "kode_obat", label: "Kode" },
      { key: "nama_obat", label: "Nama Obat" },
      { key: "bentuk_sediaan", label: "Bentuk" },
      { key: "satuan", label: "Satuan" },
      { key: "stok", label: "Stok", format: "number" },
      {
        key: "ditanggung_bpjs",
        label: "Ditanggung BPJS",
        format: "badge",
        badgeMap: {
          Ya: { label: "Ya", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
          Tidak: { label: "Tidak", className: "bg-slate-100 text-slate-600 ring-slate-200" }
        }
      }
    ],
    fields: [
      { key: "kode_obat", label: "Kode obat", required: true, immutable: true, placeholder: "OB-001" },
      { key: "nama_obat", label: "Nama obat", required: true },
      { key: "bentuk_sediaan", label: "Bentuk sediaan", required: true, placeholder: "Tablet / Kapsul / Sirup" },
      { key: "satuan", label: "Satuan", required: true, placeholder: "tablet / botol" },
      { key: "stok", label: "Stok tersedia", type: "number", required: true, min: 0 },
      {
        key: "ditanggung_bpjs",
        label: "Ditanggung BPJS",
        type: "select",
        required: true,
        options: [
          { value: "Ya", label: "Ya" },
          { value: "Tidak", label: "Tidak" }
        ]
      }
    ]
  }
};

export function getMasterConfig(entity: MasterEntityKey): MasterUiConfig {
  return masterConfigs[entity];
}

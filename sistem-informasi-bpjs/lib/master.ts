import { ApiError } from "./http";
import type { Role } from "./roles";

export const MASTER_ENTITY_KEYS = ["faskes", "peserta", "dokter", "icd10", "obat"] as const;
export type MasterEntityKey = (typeof MASTER_ENTITY_KEYS)[number];

export type MasterFieldMeta = {
  name: string;
  type: "string" | "number";
  required?: boolean;
  /** Boleh diisi NULL secara eksplisit (mis. peserta tanpa faskes). */
  nullable?: boolean;
};

export type MasterMeta = {
  key: MasterEntityKey;
  table: string;
  pk: string;
  autoId?: boolean;
  listSql: string;
  searchColumns: string[];
  orderBy: string;
  fields: MasterFieldMeta[];
  immutableFields: string[];
  writeRoles: Role[];
};

export const MASTER_META: Record<MasterEntityKey, MasterMeta> = {
  faskes: {
    key: "faskes",
    table: "faskes_tingkat_1",
    pk: "id_faskes",
    autoId: true,
    listSql: "SELECT * FROM faskes_tingkat_1",
    searchColumns: ["nama_faskes", "kode_faskes", "kota_kabupaten", "jenis_faskes"],
    orderBy: "nama_faskes ASC",
    fields: [
      { name: "kode_faskes", type: "string", required: true },
      { name: "nama_faskes", type: "string", required: true },
      { name: "jenis_faskes", type: "string", required: true },
      { name: "alamat_faskes", type: "string", required: true },
      { name: "kota_kabupaten", type: "string", required: true },
      { name: "no_telp_faskes", type: "string", required: true }
    ],
    immutableFields: [],
    writeRoles: ["admin_faskes"]
  },
  peserta: {
    key: "peserta",
    table: "peserta_bpjs",
    pk: "no_kartu_bpjs",
    autoId: false,
    listSql:
      "SELECT p.*, f.nama_faskes FROM peserta_bpjs p LEFT JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar",
    searchColumns: ["p.no_kartu_bpjs", "p.nik", "p.nama_peserta", "f.nama_faskes"],
    orderBy: "p.nama_peserta ASC",
    fields: [
      { name: "no_kartu_bpjs", type: "string", required: true },
      { name: "nik", type: "string", required: true },
      { name: "nama_peserta", type: "string", required: true },
      { name: "tgl_lahir", type: "string", required: true },
      { name: "jenis_kelamin", type: "string", required: true },
      { name: "alamat_peserta", type: "string", required: true },
      { name: "no_telp_peserta", type: "string", required: true },
      { name: "status_kepesertaan", type: "string", required: true },
      { name: "kelas_rawat", type: "string", required: true },
      { name: "tunggakan_bulan", type: "number", required: false },
      { name: "id_faskes_terdaftar", type: "number", required: false, nullable: true }
    ],
    immutableFields: ["no_kartu_bpjs"],
    writeRoles: ["admin_faskes"]
  },
  dokter: {
    key: "dokter",
    table: "dokter",
    pk: "id_dokter",
    autoId: true,
    listSql:
      "SELECT d.*, f.nama_faskes FROM dokter d LEFT JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes",
    searchColumns: ["d.nama_dokter", "d.sip_dokter", "d.nip", "d.spesialisasi", "f.nama_faskes"],
    orderBy: "d.nama_dokter ASC",
    fields: [
      { name: "sip_dokter", type: "string", required: true },
      { name: "nip", type: "string", required: true },
      { name: "nama_dokter", type: "string", required: true },
      { name: "spesialisasi", type: "string", required: true },
      { name: "no_telp_dokter", type: "string", required: true },
      { name: "id_faskes", type: "number", required: true }
    ],
    immutableFields: [],
    writeRoles: ["admin_faskes"]
  },
  icd10: {
    key: "icd10",
    table: "diagnosis_icd10",
    pk: "kode_icd10",
    autoId: false,
    listSql: "SELECT * FROM diagnosis_icd10",
    searchColumns: ["kode_icd10", "nama_penyakit", "kategori_penyakit"],
    orderBy: "kode_icd10 ASC",
    fields: [
      { name: "kode_icd10", type: "string", required: true },
      { name: "nama_penyakit", type: "string", required: true },
      { name: "kategori_penyakit", type: "string", required: true }
    ],
    immutableFields: ["kode_icd10"],
    writeRoles: ["admin_faskes", "dokter"]
  },
  obat: {
    key: "obat",
    table: "obat",
    pk: "kode_obat",
    autoId: false,
    listSql: "SELECT * FROM obat",
    searchColumns: ["kode_obat", "nama_obat", "bentuk_sediaan", "satuan"],
    orderBy: "nama_obat ASC",
    fields: [
      { name: "kode_obat", type: "string", required: true },
      { name: "nama_obat", type: "string", required: true },
      { name: "bentuk_sediaan", type: "string", required: true },
      { name: "satuan", type: "string", required: true },
      { name: "stok", type: "number", required: true },
      { name: "ditanggung_bpjs", type: "string", required: true }
    ],
    immutableFields: ["kode_obat"],
    writeRoles: ["apotek", "admin_faskes"]
  }
};

export function isMasterEntity(value: string): value is MasterEntityKey {
  return (MASTER_ENTITY_KEYS as readonly string[]).includes(value);
}

export function coerceField(meta: MasterFieldMeta, value: unknown): unknown {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (meta.type === "number") {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      throw new ApiError(422, `Nilai ${meta.name} harus berupa angka.`);
    }
    return parsed;
  }
  return String(value);
}

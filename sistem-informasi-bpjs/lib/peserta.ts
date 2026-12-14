import { redirect } from "next/navigation";
import { getSession } from "./auth";
import { one, sql } from "./db";
import { ROLE_META } from "./roles";
import { referralSelect } from "./rujukan";
import type { DemoUser } from "./users";
import type { Peserta, Rujukan } from "./types";

export type PesertaPortal = Peserta & {
  nama_faskes: string | null;
  kota_faskes: string | null;
  alamat_faskes: string | null;
  telp_faskes: string | null;
};

export type PortalVisit = {
  id_kunjungan: number;
  tgl_kunjungan: string;
  jenis_pelayanan: "Reguler" | "Darurat";
  status_biaya: "Gratis BPJS" | "Berbayar Mandiri";
  tindak_lanjut: "Selesai" | "Rujuk RS";
  keluhan_utama: string;
  nama_dokter: string;
  spesialisasi: string;
  nama_faskes: string;
  diagnosis: string | null;
  total_resep: number;
  total_rujukan: number;
};

export type PortalStats = {
  kunjungan: number;
  resep: number;
  rujukan: number;
};

export async function getPesertaPortal(user: DemoUser): Promise<PesertaPortal | null> {
  if (user.role !== "peserta" || !user.pesertaNoKartu) return null;

  const row = await one<PesertaPortal>(
    `SELECT
       p.*,
       f.nama_faskes,
       f.kota_kabupaten AS kota_faskes,
       f.alamat_faskes,
       f.no_telp_faskes AS telp_faskes
     FROM peserta_bpjs p
     LEFT JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar
     WHERE p.no_kartu_bpjs = ?`,
    [user.pesertaNoKartu]
  );

  return row ?? null;
}

export async function requirePesertaPage(): Promise<{
  user: DemoUser;
  peserta: PesertaPortal;
}> {
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role !== "peserta") redirect(ROLE_META[user.role].home);

  const peserta = await getPesertaPortal(user);
  if (!peserta) redirect("/login");

  return { user, peserta };
}

export async function getPortalVisits(noKartu: string, limit = 6): Promise<PortalVisit[]> {
  return sql<PortalVisit>(
    `SELECT
       k.id_kunjungan,
       k.tgl_kunjungan,
       k.jenis_pelayanan,
       k.status_biaya,
       k.tindak_lanjut,
       k.keluhan_utama,
       d.nama_dokter,
       d.spesialisasi,
       f.nama_faskes,
       (SELECT GROUP_CONCAT(i.nama_penyakit
          ORDER BY FIELD(dd.jenis_diagnosis, 'Primer', 'Sekunder'), i.nama_penyakit
          SEPARATOR '; ')
        FROM detail_diagnosis dd
        JOIN diagnosis_icd10 i ON i.kode_icd10 = dd.kode_icd10
        WHERE dd.id_kunjungan = k.id_kunjungan) AS diagnosis,
       (SELECT COUNT(*) FROM resep_obat r WHERE r.id_kunjungan = k.id_kunjungan) AS total_resep,
       (SELECT COUNT(*) FROM surat_rujukan_rs s WHERE s.id_kunjungan = k.id_kunjungan) AS total_rujukan
     FROM kunjungan_berobat k
     JOIN dokter d ON d.id_dokter = k.id_dokter
     JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
     WHERE k.no_kartu_bpjs = ?
     ORDER BY k.tgl_kunjungan DESC, k.id_kunjungan DESC
     LIMIT ?`,
    [noKartu, limit]
  );
}

export async function getPortalStats(noKartu: string): Promise<PortalStats> {
  const row = await one<PortalStats>(
    `SELECT
       (SELECT COUNT(*) FROM kunjungan_berobat k
        WHERE k.no_kartu_bpjs = ?) AS kunjungan,
       (SELECT COUNT(*) FROM resep_obat r
        JOIN kunjungan_berobat k ON k.id_kunjungan = r.id_kunjungan
        WHERE k.no_kartu_bpjs = ?) AS resep,
       (SELECT COUNT(*) FROM surat_rujukan_rs s
        JOIN kunjungan_berobat k ON k.id_kunjungan = s.id_kunjungan
        WHERE k.no_kartu_bpjs = ?) AS rujukan`,
    [noKartu, noKartu, noKartu]
  );

  return {
    kunjungan: Number(row?.kunjungan ?? 0),
    resep: Number(row?.resep ?? 0),
    rujukan: Number(row?.rujukan ?? 0)
  };
}

export type PortalDokter = {
  id_dokter: number;
  nama_dokter: string;
  spesialisasi: string;
};

export type PortalKunjungan = {
  id_kunjungan: number;
  tgl_kunjungan: string;
  tindak_lanjut: "Selesai" | "Rujuk RS";
  nama_dokter: string;
  nama_faskes: string;
  punya_rujukan: number;
};

export type PortalIcd = {
  kode_icd10: string;
  nama_penyakit: string;
};

/** Dokter yang bertugas di faskes tingkat 1 milik peserta. */
export async function getDokterFaskes(idFaskes: number): Promise<PortalDokter[]> {
  return sql<PortalDokter>(
    `SELECT id_dokter, nama_dokter, spesialisasi
     FROM dokter
     WHERE id_faskes = ?
     ORDER BY nama_dokter ASC`,
    [idFaskes]
  );
}

/** Kunjungan milik peserta untuk pemilihan dasar rujukan ke rumah sakit. */
export async function getKunjunganPeserta(noKartu: string): Promise<PortalKunjungan[]> {
  return sql<PortalKunjungan>(
    `SELECT
       k.id_kunjungan,
       k.tgl_kunjungan,
       k.tindak_lanjut,
       d.nama_dokter,
       f.nama_faskes,
       (SELECT COUNT(*) FROM surat_rujukan_rs s WHERE s.id_kunjungan = k.id_kunjungan) AS punya_rujukan
     FROM kunjungan_berobat k
     JOIN dokter d ON d.id_dokter = k.id_dokter
     JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
     WHERE k.no_kartu_bpjs = ?
     ORDER BY k.tgl_kunjungan DESC, k.id_kunjungan DESC
     LIMIT 50`,
    [noKartu]
  );
}

export async function getDiagnosisList(): Promise<PortalIcd[]> {
  return sql<PortalIcd>(
    "SELECT kode_icd10, nama_penyakit FROM diagnosis_icd10 ORDER BY kode_icd10 ASC"
  );
}

/** Surat rujukan milik peserta, kolomnya sama persis dengan daftar petugas. */
export async function getRujukanPeserta(noKartu: string): Promise<Rujukan[]> {
  return sql<Rujukan>(
    `${referralSelect} WHERE p.no_kartu_bpjs = ? ORDER BY s.tgl_rujukan DESC, s.no_rujukan DESC`,
    [noKartu]
  );
}

import type { NextRequest } from "next/server";
import { requireApiRole, requireApiStaff } from "@/lib/auth";
import { one, run, sql } from "@/lib/db";
import { ApiError, fail, ok, requireText, toMysqlDateTime, toNumber } from "@/lib/http";
import { tentukanStatusBiaya, type JenisPelayanan, type StatusKepesertaan } from "@/lib/bpjsRules";

export const dynamic = "force-dynamic";

const visitSelect = `
  SELECT
    k.*,
    p.nama_peserta,
    p.nik,
    p.status_kepesertaan,
    p.kelas_rawat,
    p.id_faskes_terdaftar,
    d.nama_dokter,
    d.spesialisasi,
    d.nip,
    f.id_faskes,
    f.nama_faskes,
    (SELECT COUNT(*) FROM detail_diagnosis dd WHERE dd.id_kunjungan = k.id_kunjungan) AS total_diagnosis,
    (SELECT COUNT(*) FROM resep_obat r WHERE r.id_kunjungan = k.id_kunjungan) AS total_resep,
    (SELECT COUNT(*) FROM surat_rujukan_rs s WHERE s.id_kunjungan = k.id_kunjungan) AS total_rujukan
  FROM kunjungan_berobat k
  JOIN peserta_bpjs p ON p.no_kartu_bpjs = k.no_kartu_bpjs
  JOIN dokter d ON d.id_dokter = k.id_dokter
  JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
`;

export async function GET(request: NextRequest) {
  try {
    await requireApiStaff();
    const search = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const values: unknown[] = [];
    let text = visitSelect;

    if (search) {
      text += ` WHERE p.nama_peserta LIKE ? OR p.no_kartu_bpjs LIKE ? OR d.nama_dokter LIKE ?`;
      values.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    text += " ORDER BY k.tgl_kunjungan DESC, k.id_kunjungan DESC LIMIT 300";
    const rows = await sql(text, values);
    return ok(rows, "Daftar kunjungan berhasil diambil.");
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireApiRole(["admin_faskes"]);
    const body = (await request.json()) as Record<string, unknown>;

    const noKartu = requireText(body.no_kartu_bpjs, "Peserta BPJS");
    const idDokter = toNumber(body.id_dokter, "Dokter pemeriksa");
    const jenisPelayanan: JenisPelayanan = body.jenis_pelayanan === "Darurat" ? "Darurat" : "Reguler";
    const keluhan = requireText(body.keluhan_utama, "Keluhan utama");
    const tglKunjungan = toMysqlDateTime(body.tgl_kunjungan);

    const peserta = await one<{
      no_kartu_bpjs: string;
      nama_peserta: string;
      status_kepesertaan: StatusKepesertaan;
      id_faskes_terdaftar: number | null;
    }>("SELECT no_kartu_bpjs, nama_peserta, status_kepesertaan, id_faskes_terdaftar FROM peserta_bpjs WHERE no_kartu_bpjs = ?", [noKartu]);

    if (!peserta) throw new ApiError(404, "Peserta BPJS tidak ditemukan.");

    const dokter = await one<{ id_dokter: number; id_faskes: number; nama_dokter: string; nama_faskes: string }>(
      `SELECT d.id_dokter, d.id_faskes, d.nama_dokter, f.nama_faskes
       FROM dokter d JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
       WHERE d.id_dokter = ?`,
      [idDokter]
    );

    if (!dokter) throw new ApiError(404, "Dokter tidak ditemukan.");

    const statusBiaya = tentukanStatusBiaya({
      statusKepesertaan: peserta.status_kepesertaan,
      idFaskesTerdaftar: peserta.id_faskes_terdaftar,
      idFaskesPelayanan: dokter.id_faskes,
      jenisPelayanan
    });

    const result = await run(
      `INSERT INTO kunjungan_berobat
        (no_kartu_bpjs, id_dokter, tgl_kunjungan, keluhan_utama, jenis_pelayanan, status_biaya, tindak_lanjut)
       VALUES (?, ?, ?, ?, ?, ?, 'Selesai')`,
      [noKartu, idDokter, tglKunjungan, keluhan, jenisPelayanan, statusBiaya]
    );

    const row = await one(`${visitSelect} WHERE k.id_kunjungan = ?`, [result.insertId]);
    return ok(row, `Kunjungan tersimpan dengan status biaya ${statusBiaya}.`, 201);
  } catch (error) {
    return fail(error);
  }
}

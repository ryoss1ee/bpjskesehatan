import type { NextRequest } from "next/server";
import { requireApiRole, requireApiStaff } from "@/lib/auth";
import { sql, transaction } from "@/lib/db";
import { ApiError, fail, ok } from "@/lib/http";
import { referralSelect } from "@/lib/rujukan";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireApiStaff();
    const rows = await sql(`${referralSelect} ORDER BY s.tgl_rujukan DESC, s.no_rujukan DESC`);
    return ok(rows, "Daftar surat rujukan berhasil diambil.");
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireApiRole(["manajemen"]);
    const noRujukan = request.nextUrl.searchParams.get("no")?.trim();
    if (!noRujukan) throw new ApiError(422, "Nomor rujukan wajib diisi.");

    await transaction(async (connection) => {
      const [rows] = await connection.query(
        "SELECT id_kunjungan FROM surat_rujukan_rs WHERE no_rujukan = ? FOR UPDATE",
        [noRujukan]
      );
      const referral = (rows as Array<{ id_kunjungan: number }>)[0];
      if (!referral) throw new ApiError(404, "Surat rujukan tidak ditemukan.");

      await connection.query("DELETE FROM surat_rujukan_rs WHERE no_rujukan = ?", [noRujukan]);
      await connection.query(
        "UPDATE kunjungan_berobat SET tindak_lanjut = 'Selesai' WHERE id_kunjungan = ?",
        [referral.id_kunjungan]
      );
    });

    return ok(null, "Surat rujukan dibatalkan.");
  } catch (error) {
    return fail(error);
  }
}

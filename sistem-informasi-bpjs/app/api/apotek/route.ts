import type { NextRequest } from "next/server";
import { requireApiRole, requireApiStaff } from "@/lib/auth";
import { sql, transaction } from "@/lib/db";
import { ApiError, fail, ok, toNumber } from "@/lib/http";

export const dynamic = "force-dynamic";

async function getPrescriptions() {
  const resepRows = await sql<Record<string, unknown>>(
    `SELECT
      r.*,
      k.tgl_kunjungan,
      k.no_kartu_bpjs,
      k.status_biaya,
      p.nama_peserta,
      d.nama_dokter,
      f.nama_faskes
    FROM resep_obat r
    JOIN kunjungan_berobat k ON k.id_kunjungan = r.id_kunjungan
    JOIN peserta_bpjs p ON p.no_kartu_bpjs = k.no_kartu_bpjs
    JOIN dokter d ON d.id_dokter = k.id_dokter
    JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
    ORDER BY FIELD(r.status_serah, 'Menunggu', 'Diserahkan'), r.tgl_resep DESC, r.id_resep DESC`
  );

  const ids = resepRows.map((row) => Number(row.id_resep));
  if (!ids.length) return [];

  const itemRows = await sql<Record<string, unknown>>(
    `SELECT
      dr.*,
      o.nama_obat,
      o.bentuk_sediaan,
      o.satuan,
      o.stok,
      o.ditanggung_bpjs
    FROM detail_resep dr
    JOIN obat o ON o.kode_obat = dr.kode_obat
    WHERE dr.id_resep IN (?)
    ORDER BY dr.id_detail_resep`,
    [ids]
  );

  const itemsByResep = new Map<number, unknown[]>();
  for (const item of itemRows) {
    const key = Number(item.id_resep);
    const list = itemsByResep.get(key) ?? [];
    list.push(item);
    itemsByResep.set(key, list);
  }

  return resepRows.map((row) => ({
    ...row,
    items: itemsByResep.get(Number(row.id_resep)) ?? []
  }));
}

export async function GET() {
  try {
    await requireApiStaff();
    const rows = await getPrescriptions();
    return ok(rows, "Daftar resep berhasil diambil.");
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireApiRole(["apotek"]);
    const body = (await request.json()) as Record<string, unknown>;
    const idResep = toNumber(body.id_resep, "ID resep");

    await transaction(async (connection) => {
      const [resepRows] = await connection.query(
        "SELECT * FROM resep_obat WHERE id_resep = ? FOR UPDATE",
        [idResep]
      );
      const resep = (resepRows as Array<{ id_resep: number; status_serah: string }>)[0];
      if (!resep) throw new ApiError(404, "Resep tidak ditemukan.");
      if (resep.status_serah === "Diserahkan") {
        throw new ApiError(409, "Resep ini sudah diserahkan sebelumnya.");
      }

      const [itemRows] = await connection.query(
        `SELECT dr.kode_obat, dr.jumlah_obat, o.nama_obat, o.stok
         FROM detail_resep dr
         JOIN obat o ON o.kode_obat = dr.kode_obat
         WHERE dr.id_resep = ?
         FOR UPDATE`,
        [idResep]
      );
      const items = itemRows as Array<{
        kode_obat: string;
        jumlah_obat: number;
        nama_obat: string;
        stok: number;
      }>;

      if (!items.length) throw new ApiError(422, "Resep tidak memiliki item obat.");

      for (const item of items) {
        if (Number(item.stok) < Number(item.jumlah_obat)) {
          throw new ApiError(
            422,
            `Stok ${item.nama_obat} tidak mencukupi. Tersedia ${item.stok}, dibutuhkan ${item.jumlah_obat}.`
          );
        }
      }

      for (const item of items) {
        await connection.query(
          "UPDATE obat SET stok = stok - ? WHERE kode_obat = ?",
          [item.jumlah_obat, item.kode_obat]
        );
      }

      await connection.query(
        "UPDATE resep_obat SET status_serah = 'Diserahkan', diserahkan_pada = NOW() WHERE id_resep = ?",
        [idResep]
      );
    });

    return ok({ id_resep: idResep }, "Obat berhasil diserahkan dan stok telah diperbarui.");
  } catch (error) {
    return fail(error);
  }
}

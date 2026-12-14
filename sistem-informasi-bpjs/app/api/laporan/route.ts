import type { NextRequest } from "next/server";
import { requireApiStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { currentMonth, monthRange } from "@/lib/bpjsRules";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireApiStaff();
    const month = request.nextUrl.searchParams.get("bulan") || currentMonth();
    const { start, end } = monthRange(month);

    const [topRujukan, tanpaKunjungan, perFaskes, pembiayaan, layanan, tren] =
      await Promise.all([
        sql<{ kode_icd10: string; nama_penyakit: string; total: number }>(
          `SELECT i.kode_icd10, i.nama_penyakit, COUNT(*) AS total
           FROM surat_rujukan_rs s
           JOIN diagnosis_icd10 i ON i.kode_icd10 = s.kode_icd10_rujukan
           WHERE s.tgl_rujukan >= ? AND s.tgl_rujukan < ?
           GROUP BY i.kode_icd10, i.nama_penyakit
           ORDER BY total DESC, i.kode_icd10 ASC
           LIMIT 5`,
          [start, end]
        ),
        sql(
          `SELECT p.no_kartu_bpjs, p.nik, p.nama_peserta, p.status_kepesertaan,
                  p.kelas_rawat, f.nama_faskes, f.kota_kabupaten
           FROM peserta_bpjs p
           JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar
           WHERE p.status_kepesertaan = 'Aktif'
             AND NOT EXISTS (
               SELECT 1 FROM kunjungan_berobat k WHERE k.no_kartu_bpjs = p.no_kartu_bpjs
             )
           ORDER BY p.nama_peserta ASC`
        ),
        sql(
          `SELECT f.id_faskes, f.nama_faskes, f.kota_kabupaten,
                  COUNT(k.id_kunjungan) AS total_kunjungan,
                  SUM(CASE WHEN k.status_biaya = 'Gratis BPJS' THEN 1 ELSE 0 END) AS gratis,
                  SUM(CASE WHEN k.status_biaya = 'Berbayar Mandiri' THEN 1 ELSE 0 END) AS berbayar
           FROM faskes_tingkat_1 f
           LEFT JOIN dokter d ON d.id_faskes = f.id_faskes
           LEFT JOIN kunjungan_berobat k ON k.id_dokter = d.id_dokter
             AND k.tgl_kunjungan >= ? AND k.tgl_kunjungan < ?
           GROUP BY f.id_faskes, f.nama_faskes, f.kota_kabupaten
           ORDER BY total_kunjungan DESC, f.nama_faskes ASC`,
          [start, end]
        ),
        sql<{ status_biaya: string; total: number }>(
          `SELECT status_biaya, COUNT(*) AS total
           FROM kunjungan_berobat
           WHERE tgl_kunjungan >= ? AND tgl_kunjungan < ?
           GROUP BY status_biaya`,
          [start, end]
        ),
        sql<{ jenis_pelayanan: string; total: number }>(
          `SELECT jenis_pelayanan, COUNT(*) AS total
           FROM kunjungan_berobat
           WHERE tgl_kunjungan >= ? AND tgl_kunjungan < ?
           GROUP BY jenis_pelayanan`,
          [start, end]
        ),
        sql<{ bulan: string; kunjungan: number; rujukan: number }>(
          `SELECT
            DATE_FORMAT(k.tgl_kunjungan, '%Y-%m') AS bulan,
            COUNT(DISTINCT k.id_kunjungan) AS kunjungan,
            COUNT(DISTINCT s.no_rujukan) AS rujukan
           FROM kunjungan_berobat k
           LEFT JOIN surat_rujukan_rs s ON s.id_kunjungan = k.id_kunjungan
           WHERE k.tgl_kunjungan >= DATE_SUB(?, INTERVAL 5 MONTH) AND k.tgl_kunjungan < ?
           GROUP BY DATE_FORMAT(k.tgl_kunjungan, '%Y-%m')
           ORDER BY bulan ASC`,
          [start, end]
        )
      ]);

    return ok(
      {
        bulan: month,
        topRujukan,
        tanpaKunjungan,
        perFaskes,
        pembiayaan,
        layanan,
        tren
      },
      "Laporan analitik berhasil diambil."
    );
  } catch (error) {
    return fail(error);
  }
}

import { requireApiStaff } from "@/lib/auth";
import { one, sql } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { currentMonth, monthRange } from "@/lib/bpjsRules";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireApiStaff();
    const month = currentMonth();
    const { start, end } = monthRange(month);

    const [ringkasan, biaya, kunjunganTerbaru, diagnosisTeratas, stokRendah, tren] =
      await Promise.all([
        one<{
          total_faskes: number;
          total_peserta: number;
          peserta_aktif: number;
          total_dokter: number;
          kunjungan_bulan_ini: number;
          resep_menunggu: number;
          rujukan_bulan_ini: number;
          total_kunjungan: number;
        }>(
          `SELECT
            (SELECT COUNT(*) FROM faskes_tingkat_1) AS total_faskes,
            (SELECT COUNT(*) FROM peserta_bpjs) AS total_peserta,
            (SELECT COUNT(*) FROM peserta_bpjs WHERE status_kepesertaan = 'Aktif') AS peserta_aktif,
            (SELECT COUNT(*) FROM dokter) AS total_dokter,
            (SELECT COUNT(*) FROM kunjungan_berobat WHERE tgl_kunjungan >= ? AND tgl_kunjungan < ?) AS kunjungan_bulan_ini,
            (SELECT COUNT(*) FROM resep_obat WHERE status_serah = 'Menunggu') AS resep_menunggu,
            (SELECT COUNT(*) FROM surat_rujukan_rs WHERE tgl_rujukan >= ? AND tgl_rujukan < ?) AS rujukan_bulan_ini,
            (SELECT COUNT(*) FROM kunjungan_berobat) AS total_kunjungan`,
          [start, end, start, end]
        ),
        sql<{ status_biaya: string; total: number }>(
          `SELECT status_biaya, COUNT(*) AS total
           FROM kunjungan_berobat
           WHERE tgl_kunjungan >= ? AND tgl_kunjungan < ?
           GROUP BY status_biaya`,
          [start, end]
        ),
        sql(
          `SELECT k.id_kunjungan, k.tgl_kunjungan, k.status_biaya, k.tindak_lanjut,
                  p.nama_peserta, p.no_kartu_bpjs, d.nama_dokter, f.nama_faskes
           FROM kunjungan_berobat k
           JOIN peserta_bpjs p ON p.no_kartu_bpjs = k.no_kartu_bpjs
           JOIN dokter d ON d.id_dokter = k.id_dokter
           JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
           ORDER BY k.tgl_kunjungan DESC, k.id_kunjungan DESC
           LIMIT 7`
        ),
        sql(
          `SELECT i.kode_icd10, i.nama_penyakit, COUNT(*) AS total
           FROM detail_diagnosis dd
           JOIN kunjungan_berobat k ON k.id_kunjungan = dd.id_kunjungan
           JOIN diagnosis_icd10 i ON i.kode_icd10 = dd.kode_icd10
           WHERE k.tgl_kunjungan >= ? AND k.tgl_kunjungan < ?
           GROUP BY i.kode_icd10, i.nama_penyakit
           ORDER BY total DESC, i.kode_icd10 ASC
           LIMIT 5`,
          [start, end]
        ),
        sql(
          `SELECT kode_obat, nama_obat, stok, satuan, ditanggung_bpjs
           FROM obat
           WHERE stok <= 10
           ORDER BY stok ASC, nama_obat ASC
           LIMIT 6`
        ),
        sql<{ bulan: string; total: number }>(
          `SELECT DATE_FORMAT(tgl_kunjungan, '%Y-%m') AS bulan, COUNT(*) AS total
           FROM kunjungan_berobat
           WHERE tgl_kunjungan >= DATE_SUB(?, INTERVAL 5 MONTH) AND tgl_kunjungan < ?
           GROUP BY DATE_FORMAT(tgl_kunjungan, '%Y-%m')
           ORDER BY bulan ASC`,
          [start, end]
        )
      ]);

    return ok(
      {
        month,
        ringkasan: ringkasan ?? {},
        biaya,
        kunjunganTerbaru,
        diagnosisTeratas,
        stokRendah,
        tren
      },
      "Ringkasan dashboard berhasil diambil."
    );
  } catch (error) {
    return fail(error);
  }
}

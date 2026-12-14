import { requireApiStaff } from "@/lib/auth";
import { sql } from "@/lib/db";
import { fail, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireApiStaff();
    const [faskes, dokter, icd10, obat, peserta] = await Promise.all([
      sql(
        "SELECT id_faskes, kode_faskes, nama_faskes, jenis_faskes, kota_kabupaten FROM faskes_tingkat_1 ORDER BY nama_faskes"
      ),
      sql(
        "SELECT d.id_dokter, d.sip_dokter, d.nip, d.nama_dokter, d.spesialisasi, d.id_faskes, f.nama_faskes FROM dokter d JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes ORDER BY d.nama_dokter"
      ),
      sql("SELECT kode_icd10, nama_penyakit, kategori_penyakit FROM diagnosis_icd10 ORDER BY kode_icd10"),
      sql("SELECT kode_obat, nama_obat, bentuk_sediaan, satuan, stok, ditanggung_bpjs FROM obat ORDER BY nama_obat"),
      sql(
        "SELECT p.no_kartu_bpjs, p.nik, p.nama_peserta, p.status_kepesertaan, p.kelas_rawat, p.tunggakan_bulan, p.id_faskes_terdaftar, f.nama_faskes FROM peserta_bpjs p LEFT JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar ORDER BY p.nama_peserta"
      )
    ]);

    return ok({ faskes, dokter, icd10, obat, peserta }, "Data pilihan berhasil diambil.");
  } catch (error) {
    return fail(error);
  }
}

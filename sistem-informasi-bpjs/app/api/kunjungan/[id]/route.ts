import type { NextRequest } from "next/server";
import { requireApiRole, requireApiStaff } from "@/lib/auth";
import { one, sql, transaction } from "@/lib/db";
import { ApiError, fail, ok } from "@/lib/http";
import { hitungMasaBerlakuRujukan } from "@/lib/bpjsRules";

export const dynamic = "force-dynamic";

type DiagnosisInput = {
  kode_icd10?: string;
  jenis_diagnosis?: string;
  catatan_klinis?: string;
};

type ResepItemInput = {
  kode_obat?: string;
  jumlah_obat?: number | string;
  dosis_aturan_pakai?: string;
};

type ReferralInput = {
  kode_icd10_rujukan?: string;
  nama_rs_tujuan?: string;
  poli_tujuan?: string;
  tgl_rujukan?: string;
  masa_berlaku?: string;
  alasan_rujukan?: string;
};

async function getVisitDetail(id: string) {
  const visit = await one(
    `SELECT
      k.*,
      p.nama_peserta, p.nik, p.tgl_lahir, p.jenis_kelamin, p.alamat_peserta,
      p.no_telp_peserta, p.status_kepesertaan, p.kelas_rawat, p.id_faskes_terdaftar,
      d.nama_dokter, d.spesialisasi, d.sip_dokter, d.nip, d.no_telp_dokter,
      f.id_faskes, f.nama_faskes, f.jenis_faskes, f.alamat_faskes, f.kota_kabupaten,
      pf.nama_faskes AS faskes_terdaftar_nama
     FROM kunjungan_berobat k
     JOIN peserta_bpjs p ON p.no_kartu_bpjs = k.no_kartu_bpjs
     JOIN dokter d ON d.id_dokter = k.id_dokter
     JOIN faskes_tingkat_1 f ON f.id_faskes = d.id_faskes
     LEFT JOIN faskes_tingkat_1 pf ON pf.id_faskes = p.id_faskes_terdaftar
     WHERE k.id_kunjungan = ?`,
    [id]
  );

  if (!visit) return null;

  const [diagnoses, prescription, referral] = await Promise.all([
    sql(
      `SELECT dd.*, i.nama_penyakit, i.kategori_penyakit
       FROM detail_diagnosis dd
       JOIN diagnosis_icd10 i ON i.kode_icd10 = dd.kode_icd10
       WHERE dd.id_kunjungan = ?
       ORDER BY FIELD(dd.jenis_diagnosis, 'Primer', 'Sekunder'), dd.id_detail_diag`,
      [id]
    ),
    one("SELECT * FROM resep_obat WHERE id_kunjungan = ?", [id]),
    one(
      `SELECT s.*, i.nama_penyakit
       FROM surat_rujukan_rs s
       JOIN diagnosis_icd10 i ON i.kode_icd10 = s.kode_icd10_rujukan
       WHERE s.id_kunjungan = ?`,
      [id]
    )
  ]);

  let resepItems: unknown[] = [];
  if (prescription) {
    resepItems = await sql(
      `SELECT dr.*, o.nama_obat, o.bentuk_sediaan, o.satuan, o.stok, o.ditanggung_bpjs
       FROM detail_resep dr
       JOIN obat o ON o.kode_obat = dr.kode_obat
       WHERE dr.id_resep = ?
       ORDER BY dr.id_detail_resep`,
      [prescription.id_resep]
    );
  }

  return {
    visit,
    diagnoses,
    prescription: prescription ? { ...prescription, items: resepItems } : null,
    referral
  };
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireApiStaff();
    const { id } = await params;
    const detail = await getVisitDetail(id);
    if (!detail) throw new ApiError(404, "Kunjungan tidak ditemukan.");
    return ok(detail, "Detail rekam medis berhasil diambil.");
  } catch (error) {
    return fail(error);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireApiRole(["dokter"]);
    const { id } = await params;
    const body = (await request.json()) as Record<string, unknown>;

    const visit = await one<{ id_kunjungan: number; tgl_kunjungan: string }>(
      "SELECT id_kunjungan, tgl_kunjungan FROM kunjungan_berobat WHERE id_kunjungan = ?",
      [id]
    );
    if (!visit) throw new ApiError(404, "Kunjungan tidak ditemukan.");

    const rawDiagnoses = Array.isArray(body.diagnoses) ? (body.diagnoses as DiagnosisInput[]) : [];
    if (!rawDiagnoses.length) throw new ApiError(422, "Minimal satu diagnosis ICD-10 wajib diisi.");

    const diagnoses: { kode_icd10: string; jenis_diagnosis: "Primer" | "Sekunder"; catatan_klinis: string | null }[] = [];
    const seenCodes = new Set<string>();
    for (let i = 0; i < rawDiagnoses.length; i += 1) {
      const item = rawDiagnoses[i];
      const kode = String(item.kode_icd10 || "").trim();
      if (!kode) throw new ApiError(422, "Kode diagnosis tidak boleh kosong.");
      if (seenCodes.has(kode)) throw new ApiError(422, `Diagnosis ${kode} tidak boleh duplikat.`);
      seenCodes.add(kode);
      const icd = await one("SELECT kode_icd10 FROM diagnosis_icd10 WHERE kode_icd10 = ?", [kode]);
      if (!icd) throw new ApiError(422, `Kode ICD-10 ${kode} tidak ditemukan.`);
      diagnoses.push({
        kode_icd10: kode,
        jenis_diagnosis: i === 0 ? "Primer" : item.jenis_diagnosis === "Primer" ? "Primer" : "Sekunder",
        catatan_klinis: item.catatan_klinis ? String(item.catatan_klinis) : null
      });
    }

    const tindakLanjut = body.tindak_lanjut === "Rujuk RS" ? "Rujuk RS" : "Selesai";
    const resep = body.resep as { catatan_resep?: string; items?: ResepItemInput[] } | undefined;
    const resepItems = Array.isArray(resep?.items) ? resep.items.filter((item) => item?.kode_obat) : [];

    const uniqueObat = new Set<string>();
    const normalizedItems: { kode_obat: string; jumlah_obat: number; dosis_aturan_pakai: string }[] = [];
    for (const item of resepItems) {
      const kode = String(item.kode_obat);
      if (uniqueObat.has(kode)) throw new ApiError(422, `Obat ${kode} tidak boleh duplikat dalam satu resep.`);
      uniqueObat.add(kode);
      const jumlah = Number(item.jumlah_obat);
      if (!Number.isFinite(jumlah) || jumlah <= 0) throw new ApiError(422, "Jumlah obat harus lebih dari 0.");
      const obat = await one("SELECT kode_obat FROM obat WHERE kode_obat = ?", [kode]);
      if (!obat) throw new ApiError(422, `Obat ${kode} tidak ditemukan.`);
      normalizedItems.push({
        kode_obat: kode,
        jumlah_obat: jumlah,
        dosis_aturan_pakai: String(item.dosis_aturan_pakai || "Sesuai instruksi dokter")
      });
    }

    const referralInput = body.rujukan as ReferralInput | undefined;
    const needsReferral = tindakLanjut === "Rujuk RS";
    let referralCode = referralInput?.kode_icd10_rujukan
      ? String(referralInput.kode_icd10_rujukan)
      : diagnoses[0].kode_icd10;

    if (needsReferral && !seenCodes.has(referralCode)) {
      referralCode = diagnoses[0].kode_icd10;
    }

    const tglRujukan = String(referralInput?.tgl_rujukan || visit.tgl_kunjungan).slice(0, 10);
    const masaBerlaku = referralInput?.masa_berlaku
      ? String(referralInput.masa_berlaku).slice(0, 10)
      : hitungMasaBerlakuRujukan(tglRujukan);

    await transaction(async (connection) => {
      await connection.query(
        "UPDATE kunjungan_berobat SET tindak_lanjut = ? WHERE id_kunjungan = ?",
        [tindakLanjut, id]
      );

      await connection.query("DELETE FROM detail_diagnosis WHERE id_kunjungan = ?", [id]);
      for (const diagnosis of diagnoses) {
        await connection.query(
          `INSERT INTO detail_diagnosis (id_kunjungan, kode_icd10, jenis_diagnosis, catatan_klinis)
           VALUES (?, ?, ?, ?)`,
          [id, diagnosis.kode_icd10, diagnosis.jenis_diagnosis, diagnosis.catatan_klinis]
        );
      }

      const [existingResepRows] = await connection.query(
        "SELECT * FROM resep_obat WHERE id_kunjungan = ? FOR UPDATE",
        [id]
      );
      const existingResep = (existingResepRows as Array<{ id_resep: number; status_serah: string }>)[0];

      if (!existingResep || existingResep.status_serah !== "Diserahkan") {
        await connection.query("DELETE FROM resep_obat WHERE id_kunjungan = ?", [id]);
        if (normalizedItems.length) {
          const [resepResult] = await connection.query(
            `INSERT INTO resep_obat (id_kunjungan, tgl_resep, catatan_resep, status_serah)
             VALUES (?, ?, ?, 'Menunggu')`,
            [id, tglRujukan, resep?.catatan_resep || "Resep digital dari pemeriksaan dokter."]
          );
          const resepId = (resepResult as { insertId: number }).insertId;
          for (const item of normalizedItems) {
            await connection.query(
              `INSERT INTO detail_resep (id_resep, kode_obat, jumlah_obat, dosis_aturan_pakai)
               VALUES (?, ?, ?, ?)`,
              [resepId, item.kode_obat, item.jumlah_obat, item.dosis_aturan_pakai]
            );
          }
        }
      }

      if (needsReferral) {
        const [existingReferralRows] = await connection.query(
          "SELECT * FROM surat_rujukan_rs WHERE id_kunjungan = ? FOR UPDATE",
          [id]
        );
        const existingReferral = (existingReferralRows as Array<{ no_rujukan: string }>)[0];
        const payload = [
          referralCode,
          String(referralInput?.nama_rs_tujuan || "RSUD Dr. Moewardi"),
          String(referralInput?.poli_tujuan || "Poli Penyakit Dalam"),
          tglRujukan,
          masaBerlaku,
          String(referralInput?.alasan_rujukan || "Kasus memerlukan penanganan lanjutan di rumah sakit.")
        ];

        if (existingReferral) {
          await connection.query(
            `UPDATE surat_rujukan_rs SET
              kode_icd10_rujukan = ?, nama_rs_tujuan = ?, poli_tujuan = ?,
              tgl_rujukan = ?, masa_berlaku = ?, alasan_rujukan = ?
             WHERE id_kunjungan = ?`,
            [...payload, id]
          );
        } else {
          const monthKey = tglRujukan.slice(0, 7).replace("-", "");
          const [countRows] = await connection.query(
            "SELECT COUNT(*) AS total FROM surat_rujukan_rs WHERE no_rujukan LIKE ?",
            [`RJ-${monthKey}-%`]
          );
          const total = Number((countRows as Array<{ total: number }>)[0]?.total || 0);
          const noRujukan = `RJ-${monthKey}-${String(total + 1).padStart(3, "0")}`;
          await connection.query(
            `INSERT INTO surat_rujukan_rs
              (no_rujukan, id_kunjungan, kode_icd10_rujukan, nama_rs_tujuan, poli_tujuan, tgl_rujukan, masa_berlaku, alasan_rujukan)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [noRujukan, id, ...payload]
          );
        }
      } else {
        await connection.query("DELETE FROM surat_rujukan_rs WHERE id_kunjungan = ?", [id]);
      }
    });

    const detail = await getVisitDetail(id);
    return ok(detail, "Pemeriksaan berhasil disimpan.");
  } catch (error) {
    return fail(error);
  }
}

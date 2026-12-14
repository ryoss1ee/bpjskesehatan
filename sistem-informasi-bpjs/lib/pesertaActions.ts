"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "./auth";
import { hitungMasaBerlakuRujukan, tentukanStatusBiaya, todayIso } from "./bpjsRules";
import { one, run, transaction } from "./db";
import { POLI_OPTIONS, RS_OPTIONS } from "./referralOptions";

async function requireNoKartu(): Promise<string> {
  const user = await getSession();
  if (!user || user.role !== "peserta" || !user.pesertaNoKartu) {
    redirect("/login");
  }
  return user.pesertaNoKartu;
}

function revalidatePortal(): void {
  revalidatePath("/portal");
  revalidatePath("/portal/tunggakan");
  revalidatePath("/portal/faskes-1");
  revalidatePath("/portal/rujukan");
}

/** Simulasi pelunasan tunggakan: nol bulan tunggakan dan status kembali aktif. */
export async function lunasiTunggakanAction(): Promise<void> {
  const noKartu = await requireNoKartu();
  const peserta = await one<{ tunggakan_bulan: number | string }>(
    "SELECT tunggakan_bulan FROM peserta_bpjs WHERE no_kartu_bpjs = ?",
    [noKartu]
  );

  if (!peserta) redirect("/portal/tunggakan?status=tidak-ditemukan");
  if (Number(peserta.tunggakan_bulan) <= 0) redirect("/portal/tunggakan?status=kosong");

  await run(
    `UPDATE peserta_bpjs
     SET tunggakan_bulan = 0, status_kepesertaan = 'Aktif'
     WHERE no_kartu_bpjs = ?`,
    [noKartu]
  );

  revalidatePortal();
  redirect("/portal/tunggakan?status=lunas");
}

/** Pendaftaran faskes tingkat 1 untuk peserta yang belum memiliki faskes. */
export async function daftarkanFaskesAction(formData: FormData): Promise<void> {
  const noKartu = await requireNoKartu();
  const raw = formData.get("id_faskes");
  const idFaskes = Number(raw);

  if (!Number.isInteger(idFaskes) || idFaskes <= 0) {
    redirect("/portal/faskes-1?status=pilih");
  }

  const peserta = await one<{ id_faskes_terdaftar: number | null }>(
    "SELECT id_faskes_terdaftar FROM peserta_bpjs WHERE no_kartu_bpjs = ?",
    [noKartu]
  );

  if (!peserta) redirect("/portal/faskes-1?status=tidak-ditemukan");
  if (peserta.id_faskes_terdaftar !== null) {
    redirect("/portal/faskes-1?status=sudah-terdaftar");
  }

  const faskes = await one<{ id_faskes: number; nama_faskes: string }>(
    "SELECT id_faskes, nama_faskes FROM faskes_tingkat_1 WHERE id_faskes = ?",
    [idFaskes]
  );

  if (!faskes) redirect("/portal/faskes-1?status=tidak-valid");

  await run(
    "UPDATE peserta_bpjs SET id_faskes_terdaftar = ? WHERE no_kartu_bpjs = ?",
    [idFaskes, noKartu]
  );

  revalidatePortal();
  redirect("/portal/faskes-1?status=sukses");
}

/**
 * Rujukan ke faskes 1: peserta mendaftarkan kunjungan ke faskes tingkat 1
 * yang sudah dipilih, memilih dokter bertugas dan menulis keluhan.
 * Status biaya ikut aturan Gratis BPJS/Berbayar Mandiri yang berlaku.
 */
export async function buatKunjunganFaskes1Action(formData: FormData): Promise<void> {
  const noKartu = await requireNoKartu();
  const idDokter = Number(formData.get("id_dokter"));
  const keluhan = String(formData.get("keluhan_utama") ?? "").trim();

  if (!Number.isInteger(idDokter) || idDokter <= 0) {
    redirect("/portal/rujukan?status=pilih-dokter");
  }
  if (!keluhan) {
    redirect("/portal/rujukan?status=keluhan-kosong");
  }

  const peserta = await one<{
    id_faskes_terdaftar: number | null;
    status_kepesertaan: "Aktif" | "Non-Aktif";
  }>(
    "SELECT id_faskes_terdaftar, status_kepesertaan FROM peserta_bpjs WHERE no_kartu_bpjs = ?",
    [noKartu]
  );

  if (!peserta) redirect("/login");
  if (peserta.id_faskes_terdaftar === null) {
    redirect("/portal/rujukan?status=tanpa-faskes");
  }

  const dokter = await one<{ id_dokter: number }>(
    "SELECT id_dokter FROM dokter WHERE id_dokter = ? AND id_faskes = ?",
    [idDokter, peserta.id_faskes_terdaftar]
  );
  if (!dokter) redirect("/portal/rujukan?status=dokter-tidak-valid");

  const statusBiaya = tentukanStatusBiaya({
    statusKepesertaan: peserta.status_kepesertaan,
    idFaskesTerdaftar: peserta.id_faskes_terdaftar,
    idFaskesPelayanan: peserta.id_faskes_terdaftar,
    jenisPelayanan: "Reguler"
  });

  await run(
    `INSERT INTO kunjungan_berobat
       (no_kartu_bpjs, id_dokter, tgl_kunjungan, keluhan_utama, jenis_pelayanan, status_biaya, tindak_lanjut)
     VALUES (?, ?, NOW(), ?, 'Reguler', ?, 'Selesai')`,
    [noKartu, idDokter, keluhan, statusBiaya]
  );

  revalidatePortal();
  redirect("/portal/rujukan?status=kunjungan-sukses");
}

/**
 * Rujukan ke rumah sakit: peserta menerbitkan surat rujukan RS dari
 * kunjungan miliknya sendiri. Nomor rujukan dan masa berlaku 90 hari
 * memakai aturan yang sama dengan penerbitan oleh dokter.
 */
export async function buatRujukanRsAction(formData: FormData): Promise<void> {
  const noKartu = await requireNoKartu();
  const idKunjungan = Number(formData.get("id_kunjungan"));
  const kodeIcd = String(formData.get("kode_icd10_rujukan") ?? "").trim();
  const namaRs = String(formData.get("nama_rs_tujuan") ?? "").trim();
  const poli = String(formData.get("poli_tujuan") ?? "").trim();
  const alasan = String(formData.get("alasan_rujukan") ?? "").trim();

  if (!Number.isInteger(idKunjungan) || idKunjungan <= 0) {
    redirect("/portal/rujukan?status=pilih-kunjungan");
  }
  if (!RS_OPTIONS.includes(namaRs)) redirect("/portal/rujukan?status=rs-tidak-valid");
  if (!POLI_OPTIONS.includes(poli)) redirect("/portal/rujukan?status=poli-tidak-valid");
  if (alasan.length < 10) redirect("/portal/rujukan?status=alasan-pendek");

  const kunjungan = await one<{ id_kunjungan: number }>(
    "SELECT id_kunjungan FROM kunjungan_berobat WHERE id_kunjungan = ? AND no_kartu_bpjs = ?",
    [idKunjungan, noKartu]
  );
  if (!kunjungan) redirect("/portal/rujukan?status=kunjungan-tidak-valid");

  const icd = await one<{ kode_icd10: string }>(
    "SELECT kode_icd10 FROM diagnosis_icd10 WHERE kode_icd10 = ?",
    [kodeIcd]
  );
  if (!icd) redirect("/portal/rujukan?status=icd-tidak-valid");

  const tglRujukan = todayIso();
  const masaBerlaku = hitungMasaBerlakuRujukan(tglRujukan);

  const noRujukan = await transaction(async (connection) => {
    await connection.query(
      "UPDATE kunjungan_berobat SET tindak_lanjut = 'Rujuk RS' WHERE id_kunjungan = ?",
      [idKunjungan]
    );

    await connection.query(
      `INSERT INTO detail_diagnosis (id_kunjungan, kode_icd10, jenis_diagnosis, catatan_klinis)
       SELECT ?, ?, 'Primer', ? FROM DUAL
       WHERE NOT EXISTS (
         SELECT 1 FROM detail_diagnosis WHERE id_kunjungan = ? AND kode_icd10 = ?
       )`,
      [idKunjungan, kodeIcd, alasan, idKunjungan, kodeIcd]
    );

    const [existingRows] = await connection.query(
      "SELECT no_rujukan FROM surat_rujukan_rs WHERE id_kunjungan = ? FOR UPDATE",
      [idKunjungan]
    );
    const existing = (existingRows as Array<{ no_rujukan: string }>)[0];
    const payload = [kodeIcd, namaRs, poli, tglRujukan, masaBerlaku, alasan];

    if (existing) {
      await connection.query(
        `UPDATE surat_rujukan_rs SET
           kode_icd10_rujukan = ?, nama_rs_tujuan = ?, poli_tujuan = ?,
           tgl_rujukan = ?, masa_berlaku = ?, alasan_rujukan = ?
         WHERE id_kunjungan = ?`,
        [...payload, idKunjungan]
      );
      return existing.no_rujukan;
    }

    const monthKey = tglRujukan.slice(0, 7).replace("-", "");
    const [countRows] = await connection.query(
      "SELECT COUNT(*) AS total FROM surat_rujukan_rs WHERE no_rujukan LIKE ?",
      [`RJ-${monthKey}-%`]
    );
    const total = Number((countRows as Array<{ total: number }>)[0]?.total || 0);
    const generated = `RJ-${monthKey}-${String(total + 1).padStart(3, "0")}`;
    await connection.query(
      `INSERT INTO surat_rujukan_rs
         (no_rujukan, id_kunjungan, kode_icd10_rujukan, nama_rs_tujuan, poli_tujuan, tgl_rujukan, masa_berlaku, alasan_rujukan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [generated, idKunjungan, ...payload]
    );
    return generated;
  });

  revalidatePortal();
  redirect(`/portal/rujukan?status=rujukan-sukses&no=${encodeURIComponent(noRujukan)}`);
}

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  FileText,
  Info,
  MapPin,
  Send,
  Stethoscope,
  TriangleAlert
} from "lucide-react";
import {
  Badge,
  Card,
  EmptyState,
  SectionCard,
  buttonGhost,
  buttonPrimary,
  inputClass
} from "@/components/ui";
import { PortalRujukanList } from "@/components/PortalRujukanList";
import { formatDate } from "@/lib/format";
import { POLI_OPTIONS, RS_OPTIONS } from "@/lib/referralOptions";
import {
  getDiagnosisList,
  getDokterFaskes,
  getKunjunganPeserta,
  getRujukanPeserta,
  requirePesertaPage
} from "@/lib/peserta";
import { buatKunjunganFaskes1Action, buatRujukanRsAction } from "@/lib/pesertaActions";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, { tone: "success" | "warning" | "error"; text: string }> = {
  "kunjungan-sukses": {
    tone: "success",
    text: "Kunjungan ke faskes tingkat 1 berhasil didaftarkan. Lanjutkan dengan menerbitkan rujukan ke rumah sakit bila diperlukan."
  },
  "rujukan-sukses": {
    tone: "success",
    text: "Surat rujukan ke rumah sakit berhasil diterbitkan dan siap dicetak."
  },
  "tanpa-faskes": {
    tone: "warning",
    text: "Anda belum memiliki faskes tingkat 1. Daftarkan faskes 1 terlebih dahulu sebelum membuat kunjungan."
  },
  "pilih-dokter": {
    tone: "error",
    text: "Pilih dokter yang akan Anda temui terlebih dahulu."
  },
  "keluhan-kosong": {
    tone: "error",
    text: "Tuliskan keluhan utama Anda sebelum mendaftarkan kunjungan."
  },
  "dokter-tidak-valid": {
    tone: "error",
    text: "Dokter yang dipilih tidak bertugas di faskes tingkat 1 Anda."
  },
  "pilih-kunjungan": {
    tone: "error",
    text: "Pilih kunjungan yang menjadi dasar rujukan ke rumah sakit."
  },
  "kunjungan-tidak-valid": {
    tone: "error",
    text: "Kunjungan yang dipilih bukan milik Anda."
  },
  "icd-tidak-valid": {
    tone: "error",
    text: "Diagnosis ICD-10 tidak ditemukan. Pilih diagnosis lain."
  },
  "rs-tidak-valid": {
    tone: "error",
    text: "Rumah sakit tujuan tidak valid. Pilih dari daftar yang tersedia."
  },
  "poli-tidak-valid": {
    tone: "error",
    text: "Poli tujuan tidak valid. Pilih dari daftar yang tersedia."
  },
  "alasan-pendek": {
    tone: "error",
    text: "Alasan rujukan minimal 10 karakter agar surat cukup jelas."
  }
};

const noticeClass: Record<string, string> = {
  success: "border-[#a7e3c6] bg-[#ecfdf5] text-[#0b6b43]",
  warning: "border-[#f3d18a] bg-[#fffbeb] text-[#92400e]",
  error: "border-[#e39d97] bg-[#fff5f5] text-[#b83227]"
};

const fieldLabel = "text-xs font-semibold text-[#0b2d4d]";
const fieldHint = "mt-1 text-[11px] text-[#4a6478]";

export default async function PortalRujukanPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string; no?: string }>;
}) {
  const { status, no } = await searchParams;
  const { peserta } = await requirePesertaPage();

  const punyaFaskes = peserta.id_faskes_terdaftar !== null;
  const [dokterList, kunjunganList, icdList, rujukanList] = await Promise.all([
    punyaFaskes ? getDokterFaskes(peserta.id_faskes_terdaftar as number) : [],
    getKunjunganPeserta(peserta.no_kartu_bpjs),
    getDiagnosisList(),
    getRujukanPeserta(peserta.no_kartu_bpjs)
  ]);

  const notice = status ? NOTICES[status] : null;
  const noticeText =
    notice && status === "rujukan-sukses" && no ? `${notice.text} (Nomor ${no})` : notice?.text;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/portal"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#0b4d80] hover:underline"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Kembali ke ringkasan peserta
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
            Rujukan &amp; Surat Rujukan
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
            Buat kunjungan ke faskes tingkat 1 pilihan Anda, terbitkan rujukan ke rumah
            sakit, lalu cetak surat rujukannya langsung dari portal.
          </p>
        </div>
        <Badge tone={rujukanList.length ? "green" : "slate"}>
          {rujukanList.length} surat rujukan
        </Badge>
      </div>

      {notice ? (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${noticeClass[notice.tone]}`}
        >
          {noticeText}
        </div>
      ) : null}

      <div className="grid gap-6">
        <SectionCard
          title="Rujukan ke Faskes Tingkat 1"
          subtitle="Daftarkan kunjungan ke faskes tingkat 1 yang telah Anda pilih."
          action={
            <div className="flex items-center gap-2 rounded-lg bg-[#e6f0fa] px-3 py-1.5 text-xs font-semibold text-[#0b4d80]">
              <MapPin size={13} aria-hidden="true" />
              {punyaFaskes ? peserta.nama_faskes ?? "Faskes terdaftar" : "Belum ada faskes"}
            </div>
          }
        >
          {!punyaFaskes ? (
            <EmptyState
              title="Anda belum memiliki faskes tingkat 1"
              description="Daftarkan faskes tingkat 1 terlebih dahulu agar kunjungan dan rujukan dapat dibuat."
              icon={<TriangleAlert size={26} />}
            />
          ) : !dokterList.length ? (
            <EmptyState
              title="Belum ada dokter bertugas"
              description="Data dokter di faskes Anda belum diisi oleh admin faskes."
              icon={<Stethoscope size={26} />}
            />
          ) : (
            <form action={buatKunjunganFaskes1Action} className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="id_dokter" className={fieldLabel}>
                  Dokter yang akan ditemui
                </label>
                <select id="id_dokter" name="id_dokter" required className={`${inputClass} mt-1.5`}>
                  {dokterList.map((dokter) => (
                    <option key={dokter.id_dokter} value={dokter.id_dokter}>
                      {dokter.nama_dokter} · {dokter.spesialisasi}
                    </option>
                  ))}
                </select>
                <p className={fieldHint}>Dokter bertugas di {peserta.nama_faskes}.</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="keluhan_utama" className={fieldLabel}>
                  Keluhan utama
                </label>
                <textarea
                  id="keluhan_utama"
                  name="keluhan_utama"
                  required
                  rows={3}
                  placeholder="Contoh: Demam tiga hari disertai batuk berdahak."
                  className={`${inputClass} mt-1.5 resize-y`}
                />
                <p className={fieldHint}>
                  Keluhan menjadi catatan awal dokter sebelum pemeriksaan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <button type="submit" className={buttonPrimary}>
                  <CalendarPlus size={16} aria-hidden="true" />
                  Daftarkan kunjungan
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#3f5c75]">
                  <Info size={13} aria-hidden="true" />
                  Kunjungan di faskes terdaftar berstatus Gratis BPJS bila kepesertaan aktif.
                </span>
              </div>
            </form>
          )}
        </SectionCard>

        <SectionCard
          title="Rujukan ke Rumah Sakit"
          subtitle="Pilih kunjungan sebagai dasar, lalu terbitkan surat rujukan dengan masa berlaku 90 hari."
          action={<Send size={16} aria-hidden="true" className="text-[#1668a8]" />}
        >
          {!kunjunganList.length ? (
            <EmptyState
              title="Belum ada kunjungan"
              description="Buat kunjungan ke faskes tingkat 1 terlebih dahulu, lalu kembali ke halaman ini."
              icon={<FileText size={26} />}
            />
          ) : (
            <form action={buatRujukanRsAction} className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="id_kunjungan" className={fieldLabel}>
                  Kunjungan dasar rujukan
                </label>
                <select id="id_kunjungan" name="id_kunjungan" required className={`${inputClass} mt-1.5`}>
                  {kunjunganList.map((kunjungan) => (
                    <option key={kunjungan.id_kunjungan} value={kunjungan.id_kunjungan}>
                      {formatDate(kunjungan.tgl_kunjungan)} · {kunjungan.nama_dokter} ·{" "}
                      {kunjungan.nama_faskes}
                      {Number(kunjungan.punya_rujukan) > 0 ? " · surat terbit" : ""}
                    </option>
                  ))}
                </select>
                <p className={fieldHint}>
                  Satu kunjungan hanya memiliki satu surat rujukan; memilih kunjungan yang sudah
                  memiliki surat akan memperbaruinya.
                </p>
              </div>

              <div>
                <label htmlFor="kode_icd10_rujukan" className={fieldLabel}>
                  Diagnosis ICD-10
                </label>
                <select
                  id="kode_icd10_rujukan"
                  name="kode_icd10_rujukan"
                  required
                  defaultValue={icdList[0]?.kode_icd10}
                  className={`${inputClass} mt-1.5`}
                >
                  {icdList.map((icd) => (
                    <option key={icd.kode_icd10} value={icd.kode_icd10}>
                      {icd.kode_icd10} — {icd.nama_penyakit}
                    </option>
                  ))}
                </select>
                <p className={fieldHint}>Diagnosis utama yang mendasari rujukan.</p>
              </div>

              <div>
                <label htmlFor="poli_tujuan" className={fieldLabel}>
                  Poli tujuan
                </label>
                <select id="poli_tujuan" name="poli_tujuan" required defaultValue={POLI_OPTIONS[0]} className={`${inputClass} mt-1.5`}>
                  {POLI_OPTIONS.map((poli) => (
                    <option key={poli} value={poli}>
                      {poli}
                    </option>
                  ))}
                </select>
                <p className={fieldHint}>Poli di rumah sakit tujuan.</p>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="nama_rs_tujuan" className={fieldLabel}>
                  Rumah sakit tujuan
                </label>
                <select
                  id="nama_rs_tujuan"
                  name="nama_rs_tujuan"
                  required
                  defaultValue={RS_OPTIONS[0]}
                  className={`${inputClass} mt-1.5`}
                >
                  {RS_OPTIONS.map((rs) => (
                    <option key={rs} value={rs}>
                      {rs}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="alasan_rujukan" className={fieldLabel}>
                  Alasan rujukan
                </label>
                <textarea
                  id="alasan_rujukan"
                  name="alasan_rujukan"
                  required
                  rows={3}
                  placeholder="Contoh: Memerlukan penanganan spesialis penyakit dalam lanjutan."
                  className={`${inputClass} mt-1.5 resize-y`}
                />
                <p className={fieldHint}>Minimal 10 karakter, dicetak apa adanya pada surat.</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <button type="submit" className={buttonPrimary}>
                  <Send size={16} aria-hidden="true" />
                  Terbitkan surat rujukan
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#3f5c75]">
                  <Info size={13} aria-hidden="true" />
                  Nomor rujukan dibuat otomatis, berlaku 90 hari sejak tanggal rujukan.
                </span>
              </div>
            </form>
          )}
        </SectionCard>

        <div className="rounded-2xl border border-[#cfe0ef] bg-white shadow-sm overflow-hidden">
          <div className="border-b border-[#e2edf7] bg-[#f8fbfe] px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0b2d4d]">Cetak Surat Rujukan</h2>
              <p className="mt-1 text-sm text-[#3f5c75]">Pratinjau dan cetak surat rujukan yang telah terbit.</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#0b4d80] ring-1 ring-inset ring-[#cfe0ef]">
              <FileText size={13} aria-hidden="true" />
              {rujukanList.length} surat
            </div>
          </div>
          <div className={rujukanList.length ? "p-5 sm:p-6" : "p-0"}>
            <PortalRujukanList rows={rujukanList} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/portal" className={buttonGhost}>
          Ringkasan peserta
        </Link>
        <Link href="/portal/faskes-1" className={buttonGhost}>
          Faskes tingkat 1
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

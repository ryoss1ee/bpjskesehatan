import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Info,
  MapPin,
  Phone,
  ShieldCheck,
  TriangleAlert
} from "lucide-react";
import {
  Badge,
  Card,
  EmptyState,
  SectionCard,
  buttonGhost,
  buttonPrimary
} from "@/components/ui";
import { sql } from "@/lib/db";
import { hitungNominalTunggakan } from "@/lib/bpjsRules";
import { formatRupiah } from "@/lib/format";
import { requirePesertaPage } from "@/lib/peserta";
import { daftarkanFaskesAction } from "@/lib/pesertaActions";
import type { Faskes } from "@/lib/types";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, { tone: "success" | "warning" | "error"; text: string }> = {
  sukses: {
    tone: "success",
    text: "Pendaftaran faskes tingkat 1 berhasil disimpan. Data langsung diperbarui pada kartu kepesertaan."
  },
  "sudah-terdaftar": {
    tone: "warning",
    text: "Anda sudah memiliki faskes tingkat 1. Perubahan faskes dilakukan melalui kantor BPJS."
  },
  pilih: {
    tone: "warning",
    text: "Pilih salah satu faskes tingkat 1 terlebih dahulu."
  },
  "tidak-valid": {
    tone: "error",
    text: "Faskes yang dipilih tidak ditemukan. Silakan pilih faskes lain."
  },
  "tidak-ditemukan": {
    tone: "error",
    text: "Data peserta tidak ditemukan. Silakan masuk kembali."
  }
};

const noticeClass: Record<string, string> = {
  success: "border-[#a7e3c6] bg-[#ecfdf5] text-[#0b6b43]",
  warning: "border-[#f3d18a] bg-[#fffbeb] text-[#92400e]",
  error: "border-[#e39d97] bg-[#fff5f5] text-[#b83227]"
};

export default async function FaskesPesertaPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const { peserta } = await requirePesertaPage();
  const faskesList = await sql<Faskes>(
    "SELECT * FROM faskes_tingkat_1 ORDER BY nama_faskes ASC"
  );

  const notice = status ? NOTICES[status] : null;
  const sudahTerdaftar = peserta.id_faskes_terdaftar !== null;
  const tunggakanBulan = Number(peserta.tunggakan_bulan ?? 0);
  const nominalTunggakan = hitungNominalTunggakan(peserta.kelas_rawat, tunggakanBulan);
  const aktif = peserta.status_kepesertaan === "Aktif";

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
            Daftar Faskes Tingkat 1
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
            Pilih faskes tingkat 1 tempat Anda ingin terdaftar. Faskes ini menjadi tujuan
            layanan pertama sebelum rujukan ke rumah sakit.
          </p>
        </div>
        <Badge tone={aktif ? "green" : "rose"}>
          Status: {peserta.status_kepesertaan}
        </Badge>
      </div>

      {notice ? (
        <div role="status" className={`rounded-xl border px-4 py-3 text-sm font-medium ${noticeClass[notice.tone]}`}>
          {notice.text}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          {sudahTerdaftar ? (
            <Card animate delay={0.06} className="border-[#a7e3c6] bg-[#ecfdf5] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#0b6b43]">
                    <CheckCircle2 size={22} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#0b6b43]">
                      Faskes terdaftar
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#0b2d4d]">
                      {peserta.nama_faskes}
                    </h2>
                    <p className="mt-1 text-xs text-[#3f5c75]">
                      {peserta.alamat_faskes ?? "Alamat faskes tidak tersedia"}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#3f5c75]">
                      <MapPin size={12} aria-hidden="true" />
                      {peserta.kota_faskes ?? "-"}
                    </p>
                    {peserta.telp_faskes ? (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#3f5c75]">
                        <Phone size={12} aria-hidden="true" />
                        {peserta.telp_faskes}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Badge tone="green">Terdaftar</Badge>
              </div>

              <div className="mt-5 rounded-xl border border-[#a7e3c6] bg-white p-4 text-xs leading-relaxed text-[#3f5c75]">
                Peserta aktif memperoleh <strong className="text-[#0b2d4d]">Gratis BPJS</strong>{" "}
                saat berobat di faskes terdaftar atau pada kondisi darurat.
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/portal" className={buttonGhost}>
                  Kembali ke ringkasan
                </Link>
                {tunggakanBulan > 0 ? (
                  <Link href="/portal/tunggakan" className={buttonPrimary}>
                    Lihat tunggakan
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </Card>
          ) : (
            <Card animate delay={0.12} className="overflow-hidden border-[#f3d18a]">
              <div className="border-b border-[#f3d18a] bg-[#fffbeb] px-6 py-5">
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#92400e]">
                    <TriangleAlert size={19} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0b2d4d]">
                      Anda belum terdaftar di faskes 1 mana pun
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#3f5c75]">
                      Pendaftaran tetap dapat dilakukan meskipun status kepesertaan sedang
                      Non-Aktif. Status layanan aktif kembali setelah tunggakan dilunasi.
                    </p>
                  </div>
                </div>
                {tunggakanBulan > 0 ? (
                  <div className="mt-3 rounded-lg border border-[#e39d97] bg-white px-3.5 py-2.5 text-xs text-[#b83227]">
                    Tunggakan saat ini: {tunggakanBulan} bulan ·{" "}
                    {formatRupiah(nominalTunggakan)}.{" "}
                    <Link href="/portal/tunggakan" className="font-semibold underline">
                      Lihat rincian
                    </Link>
                  </div>
                ) : null}
              </div>

              <form action={daftarkanFaskesAction} className="p-6">
                <fieldset>
                  <legend className="text-xs font-semibold text-[#0b2d4d]">
                    Pilih faskes tingkat 1
                  </legend>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {faskesList.map((faskes) => (
                      <label key={faskes.id_faskes} className="group block cursor-pointer">
                        <input
                          type="radio"
                          name="id_faskes"
                          value={faskes.id_faskes}
                          required
                          className="peer sr-only"
                        />
                        <span className="flex h-full flex-col rounded-xl border border-[#5b7fa3] bg-white p-4 transition hover:border-[#0b4d80] hover:bg-[#f2f7fc] peer-checked:border-[#1668a8] peer-checked:bg-[#f0f5fb] peer-checked:ring-2 peer-checked:ring-[#1668a8]/30 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0b4d80]">
                          <span className="flex items-start justify-between gap-2">
                            <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-lg border border-[#cfe0ef] bg-[#f2f7fc] text-[#0b4d80]">
                              <Building2 size={17} />
                            </span>
                            <span className="flex items-center gap-2">
                              <span className="rounded-md border border-[#cfe0ef] bg-[#f2f7fc] px-2 py-0.5 text-xs font-semibold text-[#3f5c75]">
                                {faskes.jenis_faskes}
                              </span>
                              <span
                                aria-hidden="true"
                                className="grid h-6 w-6 place-items-center rounded-full bg-[#0b6b43] text-white opacity-0 transition group-has-[:checked]:opacity-100"
                              >
                                <CheckCircle2 size={15} />
                              </span>
                            </span>
                          </span>
                          <span className="mt-3 block text-sm font-semibold text-[#0b2d4d]">
                            {faskes.nama_faskes}
                          </span>
                          <span className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-[#3f5c75]">
                            <MapPin size={12} aria-hidden="true" className="mt-0.5 shrink-0" />
                            <span>{faskes.alamat_faskes} · {faskes.kota_kabupaten}</span>
                          </span>
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-[#4a6478]">
                            <Phone size={11} aria-hidden="true" />
                            <span>{faskes.no_telp_faskes}</span>
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {!faskesList.length ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Belum ada faskes tersedia"
                      description="Data faskes tingkat 1 belum diisi oleh admin."
                      icon={<Building2 size={24} />}
                    />
                  </div>
                ) : (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button type="submit" className={buttonPrimary}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      Daftar ke faskes ini
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#3f5c75]">
                      <Info size={13} aria-hidden="true" />
                      Pilih salah satu faskes sebelum menyimpan.
                    </span>
                  </div>
                )}
              </form>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <SectionCard
            title="Kenapa faskes 1 penting?"
            subtitle="Gerbang pertama layanan BPJS."
            action={<ShieldCheck size={16} aria-hidden="true" className="text-[#1668a8]" />}
          >
            <ul className="space-y-3 text-xs leading-relaxed text-[#3f5c75]">
              <li className="flex gap-2">
                <CheckCircle2 size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[#0b6b43]" />
                Menjadi tempat pemeriksaan pertama sebelum dirujuk ke rumah sakit.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[#0b6b43]" />
                Kunjungan di faskes terdaftar dapat berstatus Gratis BPJS.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[#0b6b43]" />
                Data faskes terdaftar langsung tampil pada kartu peserta dan surat rujukan.
              </li>
            </ul>
          </SectionCard>

          <Card animate delay={0.1} className="p-5">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6f0fa] text-[#0b4d80]">
                <ShieldCheck size={18} />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#0b2d4d]">Status kepesertaan</p>
                <p className="mt-1 text-xs leading-relaxed text-[#3f5c75]">
                  {aktif
                    ? "Aktif. Anda dapat memanfaatkan layanan di faskes terdaftar atau kondisi darurat."
                    : "Non-Aktif. Pendaftaran faskes tetap bisa dilakukan, namun layanan gratis menunggu pelunasan tunggakan."}
                </p>
                {tunggakanBulan > 0 ? (
                  <Link
                    href="/portal/tunggakan"
                    className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#0b4d80] underline underline-offset-4 hover:text-[#0a2f52]"
                  >
                    Ke menu tunggakan
                    <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

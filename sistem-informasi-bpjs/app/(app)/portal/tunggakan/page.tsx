import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Info,
  ReceiptText,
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
import { hitungNominalTunggakan, iuranPerBulan } from "@/lib/bpjsRules";
import { formatRupiah } from "@/lib/format";
import { requirePesertaPage } from "@/lib/peserta";
import { lunasiTunggakanAction } from "@/lib/pesertaActions";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, { tone: "success" | "warning" | "error"; text: string }> = {
  lunas: {
    tone: "success",
    text: "Simulasi pelunasan berhasil. Tunggakan menjadi nol dan status kepesertaan kembali Aktif."
  },
  kosong: {
    tone: "warning",
    text: "Tidak ada tunggakan yang perlu dilunasi saat ini."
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

export default async function TunggakanPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const { peserta } = await requirePesertaPage();

  const bulan = Math.max(0, Number(peserta.tunggakan_bulan ?? 0));
  const perBulan = iuranPerBulan(peserta.kelas_rawat);
  const total = hitungNominalTunggakan(peserta.kelas_rawat, bulan);
  const notice = status ? NOTICES[status] : null;
  const punyaFaskes = peserta.id_faskes_terdaftar !== null;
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
            Tunggakan Iuran
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
            Rincian tunggakan iuran peserta {peserta.nama_peserta}. Nominal dihitung berdasarkan
            kelas rawat dan jumlah bulan tertunggak.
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

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        {bulan > 0 ? (
          <Card animate className="overflow-hidden border-[#e39d97]">
            <div className="bg-[#fff5f5] px-6 py-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#b83227]">
                    <TriangleAlert size={14} aria-hidden="true" />
                    Tagihan aktif
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-[#0b2d4d]">
                    {formatRupiah(total)}
                  </p>
                  <p className="mt-1 text-xs text-[#3f5c75]">
                    {bulan} bulan × {formatRupiah(perBulan)} (Kelas {peserta.kelas_rawat})
                  </p>
                </div>
                <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-xl border border-[#f2b8b3] bg-white text-[#b83227]">
                  <ReceiptText size={22} />
                </span>
              </div>

              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-[#f2b8b3] bg-white px-4 py-3">
                  <p className="text-xs text-[#4a6478]">
                    Bulan tertunggak
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0b2d4d]">{bulan} bulan</p>
                </div>
                <div className="rounded-xl border border-[#f2b8b3] bg-white px-4 py-3">
                  <p className="text-xs text-[#4a6478]">
                    Iuran / bulan
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0b2d4d]">{formatRupiah(perBulan)}</p>
                </div>
                <div className="rounded-xl border border-[#f2b8b3] bg-white px-4 py-3">
                  <p className="text-xs text-[#4a6478]">
                    Kelas rawat
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0b2d4d]">Kelas {peserta.kelas_rawat}</p>
                </div>
              </div>

              <form action={lunasiTunggakanAction} className="mt-5">
                <button type="submit" className={buttonPrimary}>
                  <CreditCard size={16} aria-hidden="true" />
                  Bayar Tunggakan
                </button>
              </form>
              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-[#3f5c75]">
                <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>
                  Proses pembayaran akan mengurangi tunggakan.
                </span>
              </p>
            </div>
          </Card>
        ) : (
          <Card animate delay={0.08} className="border-[#a7e3c6] bg-[#ecfdf5] p-6">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#0b6b43]">
                <CheckCircle2 size={22} />
              </span>
              <div>
                <p className="text-lg font-bold text-[#0b2d4d]">Tidak ada tunggakan</p>
                <p className="mt-1 text-sm text-[#3f5c75]">
                  Iuran peserta ini tercatat lancar. Tidak ada tagihan yang perlu dilunasi.
                </p>
                {!aktif ? (
                  <p className="mt-3 rounded-lg border border-[#f3d18a] bg-white px-3 py-2 text-xs text-[#92400e]">
                    Status masih Non-Aktif. Hubungi kantor BPJS untuk informasi lebih lanjut.
                  </p>
                ) : null}
                <Link href="/portal" className={`${buttonGhost} mt-4`}>
                  Kembali ke ringkasan
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Card>
        )}

        <div className="space-y-5">
          <SectionCard
            title="Mengapa ada tunggakan?"
            subtitle="Ketentuan berbayar mandiri faskes tingkat 1."
          >
            <ol className="space-y-3 text-xs leading-relaxed text-[#3f5c75]">
              <li className="flex gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                  1
                </span>
                Iuran bulanan tidak dibayar membuat status kepesertaan menjadi Non-Aktif.
              </li>
              <li className="flex gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                  2
                </span>
                Tunggakan dihitung dari jumlah bulan tertunggak dikali iuran sesuai kelas rawat.
              </li>
              <li className="flex gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                  3
                </span>
                Setelah dilunasi, status kembali Aktif dan layanan di faskes terdaftar dapat
                ditanggung BPJS.
              </li>
            </ol>
          </SectionCard>

          <SectionCard
            title="Faskes tingkat 1"
            subtitle="Layanan gratis berlaku di faskes tempat Anda terdaftar."
            action={<ShieldCheck size={16} aria-hidden="true" className="text-[#1668a8]" />}
          >
            <p className="text-sm font-semibold text-[#0b2d4d]">
              {peserta.nama_faskes ?? "Belum terdaftar di faskes 1"}
            </p>
            <p className="mt-1 text-xs text-[#3f5c75]">
              {peserta.nama_faskes
                ? "Peserta aktif dapat memperoleh Gratis BPJS saat berobat di faskes ini atau pada kondisi darurat."
                : "Daftarkan faskes 1 terlebih dahulu agar layanan dapat ditanggung."}
            </p>
            {!aktif && !punyaFaskes ? (
              <Link href="/portal/faskes-1" className={`${buttonGhost} mt-4`}>
                <ArrowRight size={14} aria-hidden="true" />
                Daftar faskes 1
              </Link>
            ) : null}
          </SectionCard>
        </div>
      </div>

      {bulan === 0 ? (
        <EmptyState
          title="Riwayat tunggakan bersih"
          description="Menu ini menampilkan rincian tagihan apabila kepesertaan memiliki tunggakan iuran."
          icon={<CheckCircle2 size={26} />}
        />
      ) : null}
    </div>
  );
}

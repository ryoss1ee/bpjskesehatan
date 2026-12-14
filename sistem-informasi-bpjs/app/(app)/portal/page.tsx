import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CreditCard,
  MapPin,
  Pill,
  ReceiptText,
  Send,
  ShieldCheck,
  TriangleAlert,
  UserRound
} from "lucide-react";
import {
  Badge,
  BiayaBadge,
  Card,
  EmptyState,
  SectionCard,
  StatCard,
  buttonGhost,
  buttonPrimary
} from "@/components/ui";
import { Reveal } from "@/components/motion/Reveal";
import { hitungNominalTunggakan } from "@/lib/bpjsRules";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { getPortalStats, getPortalVisits, requirePesertaPage } from "@/lib/peserta";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const { peserta } = await requirePesertaPage();
  const [visits, stats] = await Promise.all([
    getPortalVisits(peserta.no_kartu_bpjs, 5),
    getPortalStats(peserta.no_kartu_bpjs)
  ]);

  const tunggakanBulan = Number(peserta.tunggakan_bulan ?? 0);
  const nominalTunggakan = hitungNominalTunggakan(peserta.kelas_rawat, tunggakanBulan);
  const punyaFaskes = peserta.id_faskes_terdaftar !== null;
  const aktif = peserta.status_kepesertaan === "Aktif";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0b4d80]">
            Portal Peserta
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
            Halo, {peserta.nama_peserta.split(" ")[0]}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
            Pantau kartu kepesertaan, tunggakan iuran, faskes tingkat 1, dan riwayat
            layanan Anda dalam satu halaman.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/portal/rujukan" className={buttonPrimary}>
            <Send size={16} aria-hidden="true" />
            Rujukan &amp; Surat
          </Link>
          {!aktif || tunggakanBulan > 0 ? (
            <Link href="/portal/tunggakan" className={buttonGhost}>
              <ReceiptText size={16} aria-hidden="true" />
              Tunggakan
            </Link>
          ) : null}
          {!aktif && !punyaFaskes ? (
            <Link href="/portal/faskes-1" className={buttonPrimary}>
              <MapPin size={16} aria-hidden="true" />
              Daftar Faskes 1
            </Link>
          ) : null}
        </div>
      </div>

      <Reveal y={22}>
        <Card className="border-[#0a2f52] bg-[#0a2f52] p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#dbeaf7]">
              <CreditCard size={14} aria-hidden="true" />
              Kartu Peserta BPJS · Simulasi
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">{peserta.nama_peserta}</h2>
            <p className="mt-1 text-xs text-[#dbeaf7]">
              NIK {peserta.nik} · {peserta.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"} ·{" "}
              {formatDate(peserta.tgl_lahir)}
            </p>
          </div>
          <span
            className={
              aktif
                ? "inline-flex rounded-md bg-[#0b6b43] px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-inset ring-white/30"
                : "inline-flex rounded-md bg-[#b83227] px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-inset ring-white/30"
            }
          >
            {peserta.status_kepesertaan}
          </span>
        </div>

        <div className="mt-6 grid gap-4 border-t border-white/15 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-[#dbeaf7]">Nomor Kartu</p>
            <p className="mt-1 font-mono text-sm font-semibold tracking-wide">
              {peserta.no_kartu_bpjs}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#dbeaf7]">Kelas Rawat</p>
            <p className="mt-1 text-sm font-semibold">Kelas {peserta.kelas_rawat}</p>
          </div>
          <div>
            <p className="text-xs text-[#dbeaf7]">Faskes 1</p>
            <p className="mt-1 text-sm font-semibold">
              {peserta.nama_faskes ?? "Belum terdaftar"}
            </p>
            {peserta.kota_faskes ? (
              <p className="text-xs text-[#dbeaf7]">{peserta.kota_faskes}</p>
            ) : null}
          </div>
          <div>
            <p className="text-xs text-[#dbeaf7]">Tunggakan</p>
            <p className="mt-1 text-sm font-semibold">
              {tunggakanBulan > 0 ? `${tunggakanBulan} bulan` : "Tidak ada"}
            </p>
            {tunggakanBulan > 0 ? (
              <p className="text-xs text-[#dbeaf7]">{formatRupiah(nominalTunggakan)}</p>
            ) : null}
          </div>
        </div>
      </Card>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Kunjungan"
          value={stats.kunjungan}
          hint="Total kunjungan tercatat"
          icon={<CalendarCheck2 size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Resep"
          value={stats.resep}
          hint="Resep yang terkait kunjungan Anda"
          icon={<Pill size={20} aria-hidden="true" />}
          accent="deep"
        />
        <StatCard
          label="Rujukan RS"
          value={stats.rujukan}
          hint="Surat rujukan yang pernah terbit"
          icon={<Send size={20} aria-hidden="true" />}
          accent="mint"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          animate
          delay={0.08}
          className={
            tunggakanBulan > 0
              ? "border-[#e39d97] bg-[#fff5f5] p-5"
              : "border-[#a7e3c6] bg-[#ecfdf5] p-5"
          }
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={
                tunggakanBulan > 0
                  ? "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#b83227]"
                  : "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#0b6b43]"
              }
            >
              {tunggakanBulan > 0 ? <TriangleAlert size={19} /> : <ShieldCheck size={19} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#0b2d4d]">
                {tunggakanBulan > 0
                  ? `Tunggakan ${tunggakanBulan} bulan`
                  : "Tidak ada tunggakan iuran"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#3f5c75]">
                {tunggakanBulan > 0
                  ? `Estimasi total ${formatRupiah(nominalTunggakan)}. Lunasi untuk mengaktifkan kembali kepesertaan.`
                  : "Pembayaran iuran Anda tercatat lancar. Status kepesertaan dapat digunakan untuk layanan di faskes terdaftar."}
              </p>
              {!aktif || tunggakanBulan > 0 ? (
                <Link
                  href="/portal/tunggakan"
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#b83227] underline underline-offset-4 hover:text-[#8c231b]"
                >
                  Lihat rincian tunggakan
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        </Card>

        <Card
          animate
          delay={0.16}
          className={
            punyaFaskes
              ? "border-[#a7e3c6] bg-[#ecfdf5] p-5"
              : "border-[#f3d18a] bg-[#fffbeb] p-5"
          }
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={
                punyaFaskes
                  ? "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#0b6b43]"
                  : "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#92400e]"
              }
            >
              <MapPin size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#0b2d4d]">
                {punyaFaskes ? "Faskes tingkat 1 terdaftar" : "Belum punya faskes tingkat 1"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#3f5c75]">
                {punyaFaskes
                  ? `${peserta.nama_faskes}${peserta.kota_faskes ? ` · ${peserta.kota_faskes}` : ""}`
                  : !aktif
                    ? "Daftarkan faskes 1 agar layanan di faskes mitra dapat ditanggung BPJS setelah kepesertaan aktif."
                    : "Hubungi kantor BPJS untuk penetapan faskes tingkat 1."}
              </p>
              {!aktif && !punyaFaskes ? (
                <Link
                  href="/portal/faskes-1"
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#0b4d80] underline underline-offset-4 hover:text-[#0a2f52]"
                >
                  Daftar faskes 1 sekarang
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        </Card>
      </div>

      <SectionCard
        title="Riwayat Kunjungan Terakhir"
        subtitle="Lima kunjungan terbaru beserta diagnosis utama dan status biayanya."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#e6f0fa] px-3 py-1.5 font-mono text-xs font-semibold text-[#0b4d80]">
            <UserRound size={13} aria-hidden="true" />
            {peserta.no_kartu_bpjs}
          </span>
        }
        bodyClassName="p-0"
      >
        {visits.length ? (
          <div className="divide-y divide-[#e2edf7]">
            {visits.map((visit) => (
              <div key={visit.id_kunjungan} className="px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0b2d4d]">
                      {visit.nama_dokter}{" "}
                      <span className="text-xs font-normal text-[#3f5c75]">
                        · {visit.spesialisasi}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#3f5c75]">
                      {visit.nama_faskes} · {formatDateTime(visit.tgl_kunjungan)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BiayaBadge value={visit.status_biaya} />
                    <Badge tone={visit.tindak_lanjut === "Rujuk RS" ? "deep" : "slate"}>
                      {visit.tindak_lanjut}
                    </Badge>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 rounded-xl border border-[#e2edf7] bg-[#f7fafd] px-3.5 py-3 text-xs text-[#3f5c75] sm:grid-cols-[1.4fr_1fr_auto]">
                  <div>
                    <p className="text-xs font-medium text-[#4a6478]">
                      Diagnosis
                    </p>
                    <p className="mt-0.5 font-medium text-[#0b2d4d]">{visit.diagnosis || "Belum diisi"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#4a6478]">
                      Keluhan
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[#0b2d4d]">{visit.keluhan_utama}</p>
                  </div>
                  <div className="flex items-end gap-2 sm:justify-end">
                    <span className="rounded-md border border-[#cfe0ef] bg-white px-2.5 py-1 text-xs font-semibold text-[#0b4d80]">
                      {visit.total_resep} resep
                    </span>
                    <span className="rounded-md border border-[#cfe0ef] bg-white px-2.5 py-1 text-xs font-semibold text-[#0b4d80]">
                      {visit.total_rujukan} rujukan
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6">
            <EmptyState
              title="Belum ada riwayat kunjungan"
              description="Kunjungan yang tercatat di faskes akan muncul di sini."
              icon={<CalendarCheck2 size={26} />}
            />
          </div>
        )}
      </SectionCard>
    </div>
  );
}

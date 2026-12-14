"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardList,
  Download,
  Loader2,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  Users
} from "lucide-react";
import { apiGet } from "@/lib/api";
import { currentMonth } from "@/lib/bpjsRules";
import { formatMonth } from "@/lib/format";
import type { LaporanData } from "@/lib/types";
import {
  Badge,
  Card,
  EmptyState,
  SectionCard,
  Spinner,
  buttonGhost,
  buttonPrimary,
  cn
} from "./ui";

export function LaporanManager() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<LaporanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(value: string) {
    setLoading(true);
    setError("");
    try {
      setData(await apiGet<LaporanData>(`/api/laporan?bulan=${encodeURIComponent(value)}`));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(month);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totals = useMemo(() => {
    if (!data) return { kunjungan: 0, gratis: 0, berbayar: 0, rujukan: 0, teratas: 0 };
    const kunjungan = data.perFaskes.reduce((sum, row) => sum + Number(row.total_kunjungan), 0);
    const gratis = data.pembiayaan.find((row) => row.status_biaya === "Gratis BPJS")?.total ?? 0;
    const berbayar =
      data.pembiayaan.find((row) => row.status_biaya === "Berbayar Mandiri")?.total ?? 0;
    const rujukan = data.topRujukan.reduce((sum, row) => sum + Number(row.total), 0);
    return {
      kunjungan,
      gratis: Number(gratis),
      berbayar: Number(berbayar),
      rujukan,
      teratas: data.topRujukan[0]?.total ?? 0
    };
  }, [data]);

  const maxTop = Math.max(1, ...(data?.topRujukan.map((row) => Number(row.total)) ?? [1]));
  const maxFaskes = Math.max(1, ...(data?.perFaskes.map((row) => Number(row.total_kunjungan)) ?? [1]));
  const maxTrend = Math.max(
    1,
    ...(data?.tren.flatMap((row) => [Number(row.kunjungan), Number(row.rujukan)]) ?? [1])
  );
  const totalBiaya = totals.gratis + totals.berbayar;
  const gratisPercent = totalBiaya ? Math.round((totals.gratis / totalBiaya) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold tracking-[0.02em] text-[#0b4d80]">
            Analitik
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
            Laporan Manajemen BPJS
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
            Top 5 diagnosis yang dirujuk per bulan dan peserta aktif tanpa kunjungan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-[#d6e5f2] bg-white px-3 py-2">
            <CalendarRange size={15} className="text-[#1668a8]" />
            <input
              type="month"
              value={month}
              onChange={(event) => {
                const next = event.target.value || currentMonth();
                setMonth(next);
                void load(next);
              }}
              className="bg-transparent text-xs font-semibold text-[#0b2d4d] outline-none"
            />
          </div>
          <button type="button" onClick={() => void load(month)} className={buttonGhost}>
            {loading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
            Muat Ulang
          </button>
          <button type="button" onClick={() => window.print()} className={buttonPrimary}>
            <Printer size={15} />
            Cetak Laporan
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[#e39d97] bg-[#fff5f5] px-4 py-3 text-sm text-[#b83227]">
          {error}
        </div>
      ) : null}

      {loading && !data ? (
        <Spinner label="Menyusun laporan…" />
      ) : data ? (
        <div className="print-area space-y-5">
          <div className="hidden border-b-2 border-[#0b2d4d] pb-4 print:block">
            <h2 className="text-xl font-bold text-[#0b2d4d]">
              Laporan Pelayanan BPJS &amp; Rekam Medis
            </h2>
            <p className="mt-1 text-xs text-[#3f5c75]">
              Periode {formatMonth(data.bulan)} · Dicetak{" "}
              {new Date().toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric"
              })}
            </p>
            <p className="text-[10px] text-[#4a6478]">
              Laporan pelayanan kesehatan bulanan
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-[0.02em] text-[#0b4d80]">
                Periode Laporan
              </p>
              <p className="text-lg font-bold text-[#0a2f52]">{formatMonth(data.bulan)}</p>
            </div>
            <Badge tone="teal">
              <ShieldCheck size={12} /> Terverifikasi
            </Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Kunjungan", value: totals.kunjungan, hint: "seluruh faskes", icon: CalendarRange, tone: "bg-[#e6f0fa] text-[#0b4d80]" },
              { label: "Gratis BPJS", value: totals.gratis, hint: `${gratisPercent}% dari kunjungan`, icon: ShieldCheck, tone: "bg-[#ecfdf5] text-[#0b6b43]" },
              { label: "Rujukan Top 5", value: totals.rujukan, hint: "diagnosis teratas", icon: Send, tone: "bg-[#dfeaf7] text-[#0b4d80]" },
              { label: "Tanpa Kunjungan", value: data.tanpaKunjungan.length, hint: "peserta aktif", icon: Users, tone: "bg-[#fffbeb] text-[#92400e]" }
            ].map((item, index) => (
              <Card
                key={item.label}
                animate
                delay={index * 0.06}
                className="flex items-center gap-4 p-5"
              >
                <span className={cn("grid h-11 w-11 place-items-center rounded-2xl", item.tone)}>
                  <item.icon size={20} />
                </span>
                <div>
                  <p className="text-2xl font-bold text-[#0a2f52]">{item.value}</p>
                  <p className="text-[11px] font-medium text-[#3f5c75]">{item.label}</p>
                  <p className="text-[10px] text-[#4a6478]">{item.hint}</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
            <SectionCard
              title="Top 5 Diagnosis Dirujuk"
              subtitle={`Periode ${formatMonth(data.bulan)} berdasarkan surat rujukan.`}
              action={<Badge tone="deep"><Send size={12} /> Rujukan RS</Badge>}
            >
              {data.topRujukan.length ? (
                <div className="space-y-4">
                  {data.topRujukan.map((row, index) => (
                    <div key={row.kode_icd10}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#f0f5fb] text-[11px] font-bold text-[#0b4d80]">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0b2d4d]">
                              {row.nama_penyakit}
                            </p>
                            <p className="text-[10px] text-[#4a6478]">{row.kode_icd10}</p>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#0a2f52]">{row.total}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eaf1f9]">
                        <div
                          className="h-full rounded-full bg-[#1668a8]"
                          style={{ width: `${Math.max(6, (Number(row.total) / maxTop) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="rounded-xl bg-[#f7fafd] px-3.5 py-2.5 text-[10px] leading-relaxed text-[#3f5c75]">
                    Query: <span className="font-mono">surat_rujukan_rs GROUP BY kode_icd10_rujukan ORDER BY total DESC LIMIT 5</span>
                  </p>
                </div>
              ) : (
                <EmptyState
                  title="Tidak ada rujukan pada periode ini"
                  description="Pilih bulan lain atau tambahkan rujukan melalui pemeriksaan dokter."
                  icon={<Send size={26} />}
                />
              )}
            </SectionCard>

            <SectionCard
              title="Komposisi Pembiayaan"
              subtitle="Perbandingan Gratis BPJS dan Berbayar Mandiri."
            >
              {totalBiaya ? (
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-3xl font-bold text-[#0a2f52]">{totalBiaya}</p>
                      <p className="text-xs text-[#3f5c75]">kunjungan bulan ini</p>
                    </div>
                    <div
                      className="grid h-28 w-28 place-items-center rounded-full"
                      style={{
                        background: `conic-gradient(#0b6b43 0 ${gratisPercent}%, #92400e ${gratisPercent}% 100%)`
                      }}
                    >
                      <div className="grid h-[84px] w-[84px] place-items-center rounded-full bg-white">
                        <div className="text-center">
                          <p className="text-lg font-bold text-[#0a2f52]">{gratisPercent}%</p>
                          <p className="text-[9px] text-[#4a6478]">Gratis</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#f0f5fb] px-4 py-3">
                      <p className="text-[10px] text-[#3f5c75]">Gratis BPJS</p>
                      <p className="text-lg font-bold text-[#0b4d80]">{totals.gratis}</p>
                    </div>
                    <div className="rounded-2xl bg-[#fffbeb] px-4 py-3">
                      <p className="text-[10px] text-[#3f5c75]">Berbayar Mandiri</p>
                      <p className="text-lg font-bold text-[#92400e]">{totals.berbayar}</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    {data.layanan.map((row) => (
                      <div key={row.jenis_pelayanan} className="flex items-center justify-between rounded-xl bg-[#f7fafd] px-3.5 py-2.5">
                        <span className="text-[11px] text-[#3f5c75]">Layanan {row.jenis_pelayanan}</span>
                        <span className="text-xs font-bold text-[#0a2f52]">{row.total}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState title="Belum ada kunjungan" icon={<ChartNoAxesCombined size={26} />} />
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Peserta Aktif Tanpa Kunjungan"
            subtitle="Peserta berstatus Aktif yang belum pernah memiliki catatan kunjungan."
            action={
              <Badge tone="amber">
                <Users size={12} /> {data.tanpaKunjungan.length} peserta
              </Badge>
            }
            bodyClassName="p-0"
          >
            {data.tanpaKunjungan.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e8f1fa] bg-[#f7fafd] text-[10px] tracking-[0.02em] text-[#4a6478]">
                      <th className="px-6 py-3 font-semibold">Peserta</th>
                      <th className="px-4 py-3 font-semibold">NIK</th>
                      <th className="px-4 py-3 font-semibold">Faskes Terdaftar</th>
                      <th className="px-4 py-3 font-semibold">Kelas</th>
                      <th className="px-6 py-3 font-semibold">Kota</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.tanpaKunjungan.map((row) => (
                      <tr key={row.no_kartu_bpjs} className="border-b border-[#edf3fa] last:border-0">
                        <td className="px-6 py-3">
                          <p className="text-xs font-semibold text-[#0b2d4d]">{row.nama_peserta}</p>
                          <p className="text-[10px] text-[#4a6478]">{row.no_kartu_bpjs}</p>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-[#3f5c75]">{row.nik}</td>
                        <td className="px-4 py-3 text-[11px] text-[#3f5c75]">{row.nama_faskes}</td>
                        <td className="px-4 py-3">
                          <Badge tone="slate">Kelas {row.kelas_rawat}</Badge>
                        </td>
                        <td className="px-6 py-3 text-[11px] text-[#3f5c75]">{row.kota_kabupaten}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6">
                <EmptyState
                  title="Semua peserta aktif sudah berkunjung"
                  description="Tidak ada peserta aktif tanpa kunjungan pada data saat ini."
                  icon={<Users size={26} />}
                />
              </div>
            )}
            <div className="border-t border-[#e8f1fa] bg-[#f7fafd] px-6 py-3 text-[10px] text-[#4a6478]">
              Query memakai <span className="font-mono">NOT EXISTS</span> terhadap tabel
              kunjungan_berobat untuk memastikan peserta benar-benar belum pernah berkunjung.
            </div>
          </SectionCard>

          <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
            <SectionCard
              title="Kinerja per Faskes"
              subtitle={`Kunjungan periode ${formatMonth(data.bulan)}.`}
            >
              {data.perFaskes.length ? (
                <div className="space-y-3">
                  {data.perFaskes.map((row) => (
                    <div key={row.id_faskes}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#0b2d4d]">{row.nama_faskes}</p>
                          <p className="text-[10px] text-[#4a6478]">{row.kota_kabupaten}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-[10px]">
                          <Badge tone="green">{Number(row.gratis)}</Badge>
                          <Badge tone="amber">{Number(row.berbayar)}</Badge>
                          <span className="w-6 text-right text-xs font-bold text-[#0a2f52]">
                            {Number(row.total_kunjungan)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#eaf1f9]">
                        <div
                          className="h-full rounded-full bg-[#2f7fb6]"
                          style={{
                            width: `${Math.max(2, (Number(row.total_kunjungan) / maxFaskes) * 100)}%`
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="text-[10px] text-[#4a6478]">
                    Hijau = Gratis BPJS · Kuning = Berbayar Mandiri
                  </p>
                </div>
              ) : (
                <EmptyState title="Belum ada faskes" icon={<ChartNoAxesCombined size={26} />} />
              )}
            </SectionCard>

            <SectionCard title="Tren Enam Bulan" subtitle="Kunjungan dan rujukan per bulan.">
              {data.tren.length ? (
                <div className="flex h-48 items-end gap-3">
                  {data.tren.map((row) => (
                    <div key={row.bulan} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex w-full flex-1 items-end justify-center gap-1">
                        <div
                          className="w-1/2 rounded-t-lg bg-[#1668a8]"
                          style={{ height: `${Math.max(6, (Number(row.kunjungan) / maxTrend) * 140)}px` }}
                          title={`Kunjungan ${row.kunjungan}`}
                        />
                        <div
                          className="w-1/2 rounded-t-lg bg-[#2f7fb6]"
                          style={{ height: `${Math.max(6, (Number(row.rujukan) / maxTrend) * 140)}px` }}
                          title={`Rujukan ${row.rujukan}`}
                        />
                      </div>
                      <span className="text-[10px] text-[#4a6478]">
                        {formatMonth(row.bulan).split(" ")[0].slice(0, 3)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="Belum ada tren" icon={<ChartNoAxesCombined size={26} />} />
              )}
              <div className="mt-3 flex items-center gap-4 text-[10px] text-[#3f5c75]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#1668a8]" /> Kunjungan
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2f7fb6]" /> Rujukan
                </span>
              </div>
            </SectionCard>
          </div>

          <div className="hidden border-t border-[#dce9f5] pt-3 text-[9px] text-[#4a6478] print:block">
            Laporan bulanan kunjungan dan rujukan, dicetak {new Date().toLocaleDateString("id-ID")}.
          </div>
        </div>
      ) : null}

      <Card className="p-5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e6f0fa] text-[#0b4d80]">
              <ClipboardList size={18} />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#0b2d4d]">Butuh detail transaksi?</p>
              <p className="text-[11px] text-[#3f5c75]">
                Buka daftar kunjungan dan rekam medis untuk penelusuran per pasien.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/laporan?bulan=${encodeURIComponent(month)}`}
              target="_blank"
              rel="noreferrer"
              className={buttonGhost}
            >
              <Download size={15} /> JSON
            </a>
            <a href="/kunjungan" className={buttonPrimary}>
              Kunjungan <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </Card>
    </div>
  );
}

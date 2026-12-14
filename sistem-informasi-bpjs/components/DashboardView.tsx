"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardList,
  PackageCheck,
  Pill,
  Send,
  ShieldCheck,
  Stethoscope,
  TriangleAlert,
  Users
} from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatDateTime, formatMonth } from "@/lib/format";
import type { DashboardData } from "@/lib/types";
import { RevealHeading } from "./motion/RevealHeading";
import {
  Badge,
  BiayaBadge,
  Card,
  EmptyState,
  SectionCard,
  Spinner,
  StatCard,
  buttonGhost,
  buttonPrimary
} from "@/components/ui";

export function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiGet<DashboardData>("/api/dashboard")
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  const maxTren = Math.max(1, ...(data?.tren.map((row) => Number(row.total)) ?? [1]));
  const gratis = Number(data?.biaya.find((row) => row.status_biaya === "Gratis BPJS")?.total ?? 0);
  const berbayar = Number(
    data?.biaya.find((row) => row.status_biaya === "Berbayar Mandiri")?.total ?? 0
  );
  const totalBiaya = gratis + berbayar;
  const gratisPercent = totalBiaya ? Math.round((gratis / totalBiaya) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0b4d80]">
            {data ? formatMonth(data.month) : "Ringkasan"}
          </p>
          <RevealHeading as="h1" className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
            Ringkasan Pelayanan
          </RevealHeading>
          <p className="mt-1.5 text-sm text-[#3f5c75]">
            Pantau kunjungan, resep, rujukan, dan kepesertaan dalam satu tampilan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/laporan" className={buttonGhost}>
            <ChartNoAxesCombined size={16} aria-hidden="true" />
            Laporan
          </Link>
          <Link href="/kunjungan" className={buttonPrimary}>
            <CalendarPlus size={16} aria-hidden="true" />
            Kunjungan Baru
          </Link>
        </div>
      </div>

      {error ? (
        <Card role="alert" className="border-[#e39d97] bg-[#fff5f5] p-4 text-sm text-[#b83227]">
          {error}
        </Card>
      ) : null}

      {!data ? (
        <Spinner />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Kunjungan Bulan Ini"
              value={data.ringkasan.kunjungan_bulan_ini ?? 0}
              hint={`${data.ringkasan.total_kunjungan ?? 0} kunjungan total tercatat`}
              icon={<CalendarRange size={20} aria-hidden="true" />}
            />
            <StatCard
              label="Peserta Aktif"
              value={data.ringkasan.peserta_aktif ?? 0}
              hint={`dari ${data.ringkasan.total_peserta ?? 0} peserta terdaftar`}
              icon={<Users size={20} aria-hidden="true" />}
              accent="mint"
            />
            <StatCard
              label="Resep Menunggu"
              value={data.ringkasan.resep_menunggu ?? 0}
              hint="Perlu diverifikasi petugas apotek"
              icon={<Pill size={20} aria-hidden="true" />}
              accent="amber"
            />
            <StatCard
              label="Rujukan Bulan Ini"
              value={data.ringkasan.rujukan_bulan_ini ?? 0}
              hint="Surat rujukan RS yang diterbitkan"
              icon={<Send size={20} aria-hidden="true" />}
              accent="deep"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <SectionCard
              title="Tren Kunjungan"
              subtitle="Enam bulan terakhir berdasarkan tanggal kunjungan."
              action={
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#e6f0fa] px-3 py-1 text-xs font-semibold text-[#0b4d80]">
                  <ChartNoAxesCombined size={13} aria-hidden="true" />
                  {data.tren.length} periode
                </span>
              }
            >
              {data.tren.length ? (
                <div className="flex h-52 items-end gap-3">
                  {data.tren.map((row) => (
                    <div key={row.bulan} className="flex flex-1 flex-col items-center gap-2">
                      <span className="text-xs font-semibold text-[#3f5c75]">
                        {row.total}
                      </span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className="mx-auto w-full max-w-[96px] rounded-t-lg bg-[#1668a8]"
                          style={{
                            height: `${Math.max(10, (Number(row.total) / maxTren) * 150)}px`
                          }}
                        />
                      </div>
                      <span className="text-xs text-[#3f5c75]">
                        {formatMonth(row.bulan).split(" ")[0].slice(0, 3)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="Belum ada data kunjungan" icon={<CalendarRange size={28} />} />
              )}
            </SectionCard>

            <SectionCard
              title="Komposisi Status Biaya"
              subtitle="Bulan berjalan, dihitung otomatis dari aturan BPJS."
            >
              {totalBiaya ? (
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-3xl font-bold text-[#0a2f52]">{totalBiaya}</p>
                      <p className="text-xs text-[#3f5c75]">total kunjungan bulan ini</p>
                    </div>
                    <div
                      className="grid h-24 w-24 place-items-center rounded-full"
                      style={{
                        background: `conic-gradient(#0b6b43 0 ${gratisPercent}%, #92400e ${gratisPercent}% 100%)`
                      }}
                      aria-label={`${gratisPercent}% Gratis BPJS`}
                    >
                      <div className="grid h-[72px] w-[72px] place-items-center rounded-full bg-white">
                        <span className="text-sm font-bold text-[#0a2f52]">{gratisPercent}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl border border-[#cfe0ef] bg-[#f2f7fc] px-4 py-3">
                      <span className="flex items-center gap-2 text-xs font-medium text-[#0b2d4d]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#0b6b43]" aria-hidden="true" />
                        Gratis BPJS
                      </span>
                      <span className="text-sm font-bold text-[#0a2f52]">{gratis}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-[#f3d18a] bg-[#fffbeb] px-4 py-3">
                      <span className="flex items-center gap-2 text-xs font-medium text-[#0b2d4d]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#92400e]" aria-hidden="true" />
                        Berbayar Mandiri
                      </span>
                      <span className="text-sm font-bold text-[#0a2f52]">{berbayar}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#cfe0ef] bg-[#f7fafd] p-3 text-xs leading-relaxed text-[#3f5c75]">
                    <ShieldCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[#1668a8]" />
                    Aktif di faskes terdaftar atau pelayanan darurat = Gratis BPJS.
                  </div>
                </div>
              ) : (
                <EmptyState title="Belum ada kunjungan bulan ini" icon={<ShieldCheck size={28} />} />
              )}
            </SectionCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <SectionCard
              title="Kunjungan Terbaru"
              subtitle="Tujuh transaksi terakhir lintas faskes."
              action={
                <Link
                  href="/kunjungan"
                  className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[#0b4d80] hover:underline"
                >
                  Lihat semua
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              bodyClassName="p-0"
            >
              {data.kunjunganTerbaru.length ? (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#e2edf7] bg-[#f7fafd] text-xs text-[#3f5c75]">
                          <th className="px-6 py-3 font-semibold">Peserta</th>
                          <th className="px-4 py-3 font-semibold">Dokter / Faskes</th>
                          <th className="px-4 py-3 font-semibold">Waktu</th>
                          <th className="px-4 py-3 font-semibold">Biaya</th>
                          <th className="px-6 py-3 font-semibold">Tindak Lanjut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.kunjunganTerbaru.map((row) => (
                          <tr key={row.id_kunjungan} className="border-b border-[#edf3fa] last:border-0">
                            <td className="px-6 py-3.5">
                              <p className="font-semibold text-[#0b2d4d]">{row.nama_peserta}</p>
                              <p className="font-mono text-xs text-[#3f5c75]">{row.no_kartu_bpjs}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-xs font-medium text-[#0b2d4d]">{row.nama_dokter}</p>
                              <p className="text-xs text-[#3f5c75]">{row.nama_faskes}</p>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#3f5c75]">
                              {formatDateTime(row.tgl_kunjungan)}
                            </td>
                            <td className="px-4 py-3.5">
                              <BiayaBadge value={row.status_biaya} />
                            </td>
                            <td className="px-6 py-3.5">
                              {row.tindak_lanjut === "Rujuk RS" ? (
                                <Badge tone="deep">Rujuk RS</Badge>
                              ) : (
                                <Badge tone="slate">Selesai</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-[#e2edf7] md:hidden">
                    {data.kunjunganTerbaru.map((row) => (
                      <div key={row.id_kunjungan} className="space-y-2 px-5 py-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#0b2d4d]">{row.nama_peserta}</p>
                            <p className="font-mono text-xs text-[#3f5c75]">{row.no_kartu_bpjs}</p>
                          </div>
                          <BiayaBadge value={row.status_biaya} />
                        </div>
                        <p className="text-xs text-[#3f5c75]">
                          {row.nama_dokter} · {row.nama_faskes}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-[#4a6478]">{formatDateTime(row.tgl_kunjungan)}</span>
                          {row.tindak_lanjut === "Rujuk RS" ? (
                            <Badge tone="deep">Rujuk RS</Badge>
                          ) : (
                            <Badge tone="slate">Selesai</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="p-6">
                  <EmptyState title="Belum ada kunjungan" icon={<CalendarPlus size={26} />} />
                </div>
              )}
            </SectionCard>

            <div className="space-y-5">
              <SectionCard
                title="Diagnosis Teratas"
                subtitle="Bulan berjalan berdasarkan detail diagnosis."
              >
                <div className="space-y-3">
                  {data.diagnosisTeratas.map((row, index) => (
                    <div key={row.kode_icd10} className="flex items-center gap-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#0b2d4d]">
                          {row.nama_penyakit}
                        </p>
                        <p className="font-mono text-xs text-[#4a6478]">{row.kode_icd10}</p>
                      </div>
                      <span className="rounded-md bg-[#f2f7fc] px-2.5 py-1 text-xs font-bold text-[#0b4d80]">
                        {row.total}
                      </span>
                    </div>
                  ))}
                  {!data.diagnosisTeratas.length ? (
                    <EmptyState title="Belum ada diagnosis" icon={<ClipboardList size={24} />} />
                  ) : null}
                </div>
              </SectionCard>

              <SectionCard
                title="Stok Obat Rendah"
                subtitle="Stok ≤ 10, perlu segera ditambah."
                action={<TriangleAlert size={16} aria-hidden="true" className="text-[#92400e]" />}
              >
                <div className="space-y-2.5">
                  {data.stokRendah.map((row) => (
                    <div
                      key={row.kode_obat}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#f3d18a] bg-[#fffbeb] px-3 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#0b2d4d]">{row.nama_obat}</p>
                        <p className="font-mono text-xs text-[#3f5c75]">{row.kode_obat}</p>
                      </div>
                      <span className="rounded-md border border-[#f3d18a] bg-white px-2.5 py-1 text-xs font-bold text-[#92400e]">
                        {row.stok} {row.satuan}
                      </span>
                    </div>
                  ))}
                  {!data.stokRendah.length ? (
                    <EmptyState title="Semua stok aman" icon={<PackageCheck size={24} />} />
                  ) : null}
                </div>
              </SectionCard>
            </div>
          </div>

          <Card animate delay={0.1} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-[#e6f0fa] text-[#0b4d80]">
                  <Stethoscope size={18} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#0b2d4d]">Akses cepat layanan</p>
                  <p className="text-xs text-[#3f5c75]">
                    {data.ringkasan.total_faskes} faskes · {data.ringkasan.total_dokter} dokter
                    terdaftar
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/apotek" className={buttonGhost}>
                  <Pill size={14} aria-hidden="true" /> Apotek
                </Link>
                <Link href="/rujukan" className={buttonGhost}>
                  <Send size={14} aria-hidden="true" /> Rujukan
                </Link>
                <Link href="/master/icd10" className={buttonGhost}>
                  <ClipboardList size={14} aria-hidden="true" /> ICD-10
                </Link>
                <Link href="/master/obat" className={buttonGhost}>
                  <PackageCheck size={14} aria-hidden="true" /> Stok Obat
                </Link>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

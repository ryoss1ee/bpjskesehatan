"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  PackageCheck,
  Pill,
  Search,
  ShieldCheck,
  TriangleAlert
} from "lucide-react";
import { apiGet, apiSend } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { ApotekResep } from "@/lib/types";
import {
  Badge,
  BiayaBadge,
  Card,
  EmptyState,
  Spinner,
  buttonGhost,
  buttonPrimary,
  cn,
  inputClass
} from "./ui";

type Filter = "Menunggu" | "Diserahkan" | "Semua";

export function ApotekManager({ canHandover }: { canHandover: boolean }) {
  const [rows, setRows] = useState<ApotekResep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("Menunggu");
  const [processing, setProcessing] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setRows(await apiGet<ApotekResep[]>("/api/apotek"));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter !== "Semua" && row.status_serah !== filter) return false;
      if (!q) return true;
      return (
        row.nama_peserta.toLowerCase().includes(q) ||
        row.no_kartu_bpjs.toLowerCase().includes(q) ||
        row.no_kartu_bpjs.includes(q) ||
        row.nama_dokter.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  const counts = useMemo(
    () => ({
      menunggu: rows.filter((row) => row.status_serah === "Menunggu").length,
      diserahkan: rows.filter((row) => row.status_serah === "Diserahkan").length,
      item: rows
        .filter((row) => row.status_serah === "Menunggu")
        .reduce((sum, row) => sum + (row.items?.length ?? 0), 0)
    }),
    [rows]
  );

  async function handover(row: ApotekResep) {
    if (
      !window.confirm(
        `Serahkan ${row.items.length} item obat untuk ${row.nama_peserta}? Stok akan dikurangi otomatis.`
      )
    ) {
      return;
    }
    setProcessing(row.id_resep);
    setNotice("");
    setError("");
    try {
      await apiSend("/api/apotek", "POST", { id_resep: row.id_resep });
      setNotice(`Obat untuk ${row.nama_peserta} berhasil diserahkan. Stok sudah diperbarui.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProcessing(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold text-[#0b4d80]">
          Layanan
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
          Apotek &amp; Serah Terima Obat
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
          Verifikasi stok lalu serahkan resep. Pengurangan stok hanya terjadi sekali per resep.
        </p>
      </div>

      {notice ? (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-[#a7e3c6] bg-[#ecfdf5] px-4 py-3 text-sm font-medium text-[#0b6b43]">
          <CheckCircle2 size={16} aria-hidden="true" /> {notice}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="rounded-xl border border-[#e39d97] bg-[#fff5f5] px-4 py-3 text-sm font-medium text-[#b83227]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Resep Menunggu", value: counts.menunggu, icon: Pill, tone: "bg-[#fffbeb] text-[#92400e]" },
          { label: "Item Menunggu", value: counts.item, icon: PackageCheck, tone: "bg-[#e6f0fa] text-[#0b4d80]" },
          { label: "Sudah Diserahkan", value: counts.diserahkan, icon: CheckCircle2, tone: "bg-[#ecfdf5] text-[#0b6b43]" }
        ].map((item, index) => (
          <Card
            key={item.label}
            animate
            delay={index * 0.06}
            className="flex items-center gap-4 p-5"
          >
            <span aria-hidden="true" className={cn("grid h-11 w-11 place-items-center rounded-xl", item.tone)}>
              <item.icon size={20} />
            </span>
            <div>
              <p className="text-2xl font-bold text-[#0a2f52]">{item.value}</p>
              <p className="text-xs text-[#3f5c75]">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <label htmlFor="search-apotek" className="sr-only">
            Cari nama peserta, nomor kartu, atau dokter
          </label>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3f5c75]" />
          <input
            id="search-apotek"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama peserta, nomor kartu, atau dokter…"
            className={cn(inputClass, "pl-10")}
          />
        </div>
        <div role="tablist" aria-label="Filter status resep" className="flex rounded-lg border border-[#cfe0ef] bg-[#f2f7fc] p-1">
          {(["Menunggu", "Diserahkan", "Semua"] as Filter[]).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={filter === item}
              onClick={() => setFilter(item)}
              className={cn(
                "min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition",
                filter === item
                  ? "bg-[#1668a8] text-white"
                  : "text-[#3f5c75] hover:bg-white hover:text-[#0b4d80]"
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Spinner />
      ) : filtered.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((row) => {
            const insufficient = row.items.some(
              (item) => Number(item.stok) < Number(item.jumlah_obat)
            );
            const waiting = row.status_serah === "Menunggu";
            return (
              <Card key={row.id_resep} className="overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2edf7] px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0b2d4d]">{row.nama_peserta}</p>
                      <BiayaBadge value={row.status_biaya} />
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[#3f5c75]">
                      {row.no_kartu_bpjs} · {row.nama_faskes}
                    </p>
                  </div>
                  <Badge tone={waiting ? "amber" : "green"}>{row.status_serah}</Badge>
                </div>

                <div className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#3f5c75]">
                    <span>Resep #{row.id_resep} · {formatDate(row.tgl_resep)}</span>
                    <span>Dokter: {row.nama_dokter}</span>
                  </div>

                  <div className="mt-3 overflow-hidden rounded-xl border border-[#cfe0ef]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-[#f7fafd] text-xs text-[#3f5c75]">
                          <th className="px-3 py-2 font-semibold">Obat</th>
                          <th className="px-3 py-2 font-semibold">Jumlah</th>
                          <th className="px-3 py-2 font-semibold">Stok</th>
                        </tr>
                      </thead>
                      <tbody>
                        {row.items.map((item) => {
                          const over = Number(item.stok) < Number(item.jumlah_obat);
                          return (
                            <tr key={item.id_detail_resep} className="border-t border-[#e2edf7]">
                              <td className="px-3 py-2.5">
                                <p className="font-semibold text-[#0b2d4d]">{item.nama_obat}</p>
                                <p className="text-xs text-[#3f5c75]">
                                  {item.dosis_aturan_pakai} · {item.bentuk_sediaan}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 font-semibold text-[#0b2d4d]">
                                {item.jumlah_obat} {item.satuan}
                              </td>
                              <td className={cn("px-3 py-2.5 font-semibold", over ? "text-[#b83227]" : "text-[#0b2d4d]")}>
                                {item.stok}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {row.catatan_resep ? (
                    <p className="mt-3 rounded-lg border border-[#e2edf7] bg-[#f7fafd] px-3.5 py-2.5 text-xs text-[#3f5c75]">
                      Catatan: {row.catatan_resep}
                    </p>
                  ) : null}

                  {waiting && insufficient ? (
                    <p className="mt-3 flex items-center gap-2 rounded-lg border border-[#e39d97] bg-[#fff5f5] px-3.5 py-2.5 text-xs text-[#b83227]">
                      <TriangleAlert size={14} aria-hidden="true" /> Stok tidak mencukupi. Tambah stok terlebih dahulu.
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#3f5c75]">
                      {row.status_serah === "Diserahkan" && row.diserahkan_pada
                        ? `Diserahkan ${formatDateTime(row.diserahkan_pada)}`
                        : waiting
                          ? canHandover
                            ? "Siap diverifikasi dan diserahkan."
                            : "Menunggu petugas apotek."
                          : ""}
                    </div>
                    {waiting && canHandover ? (
                      <button
                        type="button"
                        onClick={() => void handover(row)}
                        disabled={processing === row.id_resep || insufficient}
                        className={buttonPrimary}
                      >
                        {processing === row.id_resep ? (
                          <Loader2 size={16} aria-hidden="true" className="animate-spin" />
                        ) : (
                          <PackageCheck size={16} aria-hidden="true" />
                        )}
                        Serahkan Obat
                      </button>
                    ) : waiting ? (
                      <Badge tone="slate">Hanya Petugas Apotek</Badge>
                    ) : (
                      <button type="button" disabled className={buttonGhost}>
                        <CheckCircle2 size={15} aria-hidden="true" /> Selesai
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-6">
          <EmptyState
            title={filter === "Menunggu" ? "Tidak ada resep menunggu" : "Tidak ada resep"}
            description={
              filter === "Menunggu"
                ? "Semua resep sudah diserahkan atau belum ada resep baru."
                : "Coba ubah filter atau kata kunci pencarian."
            }
            icon={<Pill size={28} />}
          />
        </Card>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-[#cfe0ef] bg-white px-4 py-3 text-xs leading-relaxed text-[#3f5c75]">
        <ShieldCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[#1668a8]" />
        <span>
          Pengurangan stok dilakukan dalam transaksi database dan hanya untuk resep berstatus
          Menunggu. Menekan tombol dua kali tidak akan mengurangi stok dua kali.
        </span>
      </div>
    </div>
  );
}

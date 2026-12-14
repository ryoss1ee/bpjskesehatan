"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  FileText,
  MapPin,
  Printer,
  Search,
  Send,
  Trash2
} from "lucide-react";
import { apiGet, apiSend } from "@/lib/api";
import { formatDate, todayIso } from "@/lib/format";
import type { Rujukan } from "@/lib/types";
import {
  Badge,
  Card,
  EmptyState,
  Spinner,
  buttonDanger,
  buttonPrimary,
  cn,
  inputClass
} from "./ui";
import { RujukanPrintModal } from "./RujukanPrintModal";

export function RujukanManager({
  canCancel
}: {
  canCancel: boolean;
}) {
  const [rows, setRows] = useState<Rujukan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [printing, setPrinting] = useState<Rujukan | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setRows(await apiGet<Rujukan[]>("/api/rujukan"));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const today = todayIso();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.nama_peserta.toLowerCase().includes(q) ||
        row.no_kartu_bpjs.toLowerCase().includes(q) ||
        row.no_rujukan.toLowerCase().includes(q) ||
        row.nama_rs_tujuan.toLowerCase().includes(q) ||
        row.nama_penyakit.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const stats = useMemo(() => {
    const active = rows.filter((row) => row.masa_berlaku >= today).length;
    const thisMonth = rows.filter((row) => row.tgl_rujukan.slice(0, 7) === today.slice(0, 7)).length;
    return { total: rows.length, active, thisMonth };
  }, [rows, today]);

  async function cancel(row: Rujukan) {
    if (!window.confirm(`Batalkan surat rujukan ${row.no_rujukan}?`)) return;
    setNotice("");
    setError("");
    try {
      await apiSend(`/api/rujukan?no=${encodeURIComponent(row.no_rujukan)}`, "DELETE");
      setNotice(`Surat rujukan ${row.no_rujukan} dibatalkan.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold tracking-[0.02em] text-[#0b4d80]">
          Layanan
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a2f52] sm:text-3xl">
          Surat Rujukan Rumah Sakit
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#3f5c75]">
          Daftar rujukan yang diterbitkan dokter faskes tingkat 1, lengkap dengan masa
          berlaku 90 hari.
        </p>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-2xl border border-[#a7e3c6] bg-[#ecfdf5] px-4 py-3 text-sm text-[#0b6b43]">
          <CheckCircle2 size={16} /> {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-[#e39d97] bg-[#fff5f5] px-4 py-3 text-sm text-[#b83227]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total Rujukan", value: stats.total, icon: Send, tone: "bg-[#e6f0fa] text-[#0b4d80]" },
          { label: "Bulan Ini", value: stats.thisMonth, icon: CalendarClock, tone: "bg-[#dfeaf7] text-[#0b4d80]" },
          { label: "Masih Berlaku", value: stats.active, icon: CheckCircle2, tone: "bg-[#ecfdf5] text-[#0b6b43]" }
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
              <p className="text-[11px] text-[#3f5c75]">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4a6478]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari peserta, nomor rujukan, RS, atau diagnosis…"
            className={cn(inputClass, "pl-10")}
          />
        </div>
        <span className="text-[11px] text-[#4a6478]">{filtered.length} rujukan</span>
      </Card>

      {loading ? (
        <Spinner />
      ) : filtered.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((row) => {
            const expired = row.masa_berlaku < today;
            return (
              <Card key={row.no_rujukan} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0b4d80]">{row.no_rujukan}</span>
                      {expired ? <Badge tone="rose">Kedaluwarsa</Badge> : <Badge tone="green">Berlaku</Badge>}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#0b2d4d]">{row.nama_peserta}</p>
                    <p className="text-[10px] text-[#4a6478]">{row.no_kartu_bpjs} · {row.nama_penyakit}</p>
                  </div>
                  <Badge tone="slate">{row.kode_icd10_rujukan}</Badge>
                </div>

                <div className="mt-4 grid gap-2 text-xs text-[#3f5c75]">
                  <p className="flex items-start gap-2">
                    <Send size={14} className="mt-0.5 shrink-0 text-[#1668a8]" />
                    <span><span className="font-semibold">{row.nama_rs_tujuan}</span> · {row.poli_tujuan}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin size={14} className="mt-0.5 shrink-0 text-[#1668a8]" />
                    <span>{row.faskes_asal} · {row.kota_kabupaten}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CalendarClock size={14} className="mt-0.5 shrink-0 text-[#1668a8]" />
                    <span>{formatDate(row.tgl_rujukan)} s.d. {formatDate(row.masa_berlaku)}</span>
                  </p>
                </div>

                <p className="mt-3 rounded-xl bg-[#f7fafd] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#3f5c75]">
                  {row.alasan_rujukan}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] text-[#4a6478]">Dokter: {row.nama_dokter}</p>
                  <div className="flex flex-wrap gap-2">
                    {canCancel ? (
                      <button type="button" onClick={() => void cancel(row)} className={buttonDanger}>
                        <Trash2 size={13} /> Batalkan
                      </button>
                    ) : null}
                    <button type="button" onClick={() => setPrinting(row)} className={buttonPrimary}>
                      <Printer size={15} /> Cetak
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-6">
          <EmptyState
            title="Belum ada surat rujukan"
            description="Surat rujukan terbit saat dokter memilih tindak lanjut Rujuk RS pada pemeriksaan."
            icon={<FileText size={28} />}
          />
        </Card>
      )}

      {printing ? (
        <RujukanPrintModal row={printing} onClose={() => setPrinting(null)} />
      ) : null}
    </div>
  );
}

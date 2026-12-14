"use client";

import { useState } from "react";
import { CalendarClock, FileText, Printer, Send } from "lucide-react";
import { formatDate, todayIso } from "@/lib/format";
import type { Rujukan } from "@/lib/types";
import { Badge, Card, EmptyState, buttonPrimary } from "./ui";
import { RujukanPrintModal } from "./RujukanPrintModal";

/** Daftar surat rujukan milik peserta beserta tombol cetak surat. */
export function PortalRujukanList({ rows }: { rows: Rujukan[] }) {
  const [printing, setPrinting] = useState<Rujukan | null>(null);

  if (!rows.length) {
    return (
      <div className="p-6">
        <EmptyState
          title="Belum ada surat rujukan"
          description="Surat rujukan akan muncul di sini setelah Anda atau dokter faskes tingkat 1 menerbitkannya."
          icon={<FileText size={28} />}
        />
      </div>
    );
  }

  const today = todayIso();

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        {rows.map((row) => {
          const expired = row.masa_berlaku < today;
          return (
            <Card key={row.no_rujukan} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0b4d80]">{row.no_rujukan}</span>
                    {expired ? (
                      <Badge tone="rose">Kedaluwarsa</Badge>
                    ) : (
                      <Badge tone="green">Berlaku</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0b2d4d]">
                    {row.nama_rs_tujuan}
                  </p>
                  <p className="text-[10px] text-[#4a6478]">
                    {row.poli_tujuan} · {row.nama_penyakit}
                  </p>
                </div>
                <Badge tone="slate">{row.kode_icd10_rujukan}</Badge>
              </div>

              <div className="mt-4 flex items-start gap-2 text-xs text-[#3f5c75]">
                <CalendarClock size={14} className="mt-0.5 shrink-0 text-[#1668a8]" />
                <span>
                  {formatDate(row.tgl_rujukan)} s.d. {formatDate(row.masa_berlaku)}
                </span>
              </div>

              <p className="mt-3 rounded-xl bg-[#f7fafd] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#3f5c75]">
                {row.alasan_rujukan}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[10px] text-[#4a6478]">
                  <Send size={12} className="text-[#1668a8]" aria-hidden="true" />
                  {row.faskes_asal}
                </p>
                <button
                  type="button"
                  onClick={() => setPrinting(row)}
                  className={buttonPrimary}
                >
                  <Printer size={15} /> Cetak Surat
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {printing ? (
        <RujukanPrintModal row={printing} onClose={() => setPrinting(null)} />
      ) : null}
    </>
  );
}

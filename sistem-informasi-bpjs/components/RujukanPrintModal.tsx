"use client";

import { useEffect } from "react";
import { Printer, X } from "lucide-react";
import { buttonGhost, buttonPrimary } from "./ui";
import { SuratRujukanPrint } from "./SuratRujukanPrint";
import type { Rujukan } from "@/lib/types";

export function RujukanPrintModal({
  row,
  onClose
}: {
  row: Rujukan;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Surat rujukan ${row.no_rujukan}`}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0a2f52]/40 p-4 backdrop-blur-sm print:static print:overflow-visible print:bg-white print:p-0 print:backdrop-blur-none"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="mx-auto my-6 w-full max-w-3xl print:my-0 print:max-w-none">
        <div className="no-print mb-3 flex items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-sm">
          <div>
            <p className="text-sm font-bold text-[#0b2d4d]">Pratinjau Surat</p>
            <p className="text-[11px] text-[#4a6478]">Gunakan tombol cetak untuk menyimpan sebagai PDF.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={buttonGhost}>
              <X size={15} aria-hidden="true" /> Tutup
            </button>
            <button type="button" onClick={() => window.print()} className={buttonPrimary}>
              <Printer size={15} aria-hidden="true" /> Cetak
            </button>
          </div>
        </div>

        <SuratRujukanPrint row={row} />
      </div>
    </div>
  );
}

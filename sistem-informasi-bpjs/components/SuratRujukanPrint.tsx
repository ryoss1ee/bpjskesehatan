import { formatDate } from "@/lib/format";
import type { Rujukan } from "@/lib/types";

/** Area cetak surat rujukan rumah sakit. */
export function SuratRujukanPrint({ row }: { row: Rujukan }) {
  return (
    <div className="print-area rounded-2xl bg-white p-8 shadow-2xl sm:p-10">
      <div className="border-b-2 border-[#0b2d4d] pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-[0.02em] text-[#0b2d4d]">
              {row.faskes_asal}
            </p>
            <p className="mt-0.5 text-[10px] text-[#3f5c75]">
              Faskes Tingkat 1 · {row.kota_kabupaten}
            </p>
            <p className="text-[10px] text-[#3f5c75]">
              {row.alamat_faskes} · {row.kota_kabupaten}
            </p>
            <p className="text-[10px] text-[#3f5c75]">Telp. {row.no_telp_faskes}</p>
          </div>
          <div className="text-right text-[10px] text-[#3f5c75]">
            <p className="font-semibold text-[#0b2d4d]">SIMULASI</p>
            <p>Bukan dokumen resmi</p>
          </div>
        </div>
      </div>

      <div className="mt-5 text-center">
        <h3 className="text-base font-bold uppercase tracking-[0.02em] text-[#0b2d4d]">
          Surat Rujukan Peserta BPJS
        </h3>
        <p className="mt-1 text-[11px] text-[#3f5c75]">Nomor: {row.no_rujukan}</p>
      </div>

      <div className="mt-6 grid gap-x-6 gap-y-1.5 text-[11px] sm:grid-cols-2">
        {[
          ["Nama Peserta", row.nama_peserta],
          ["Nomor Kartu", row.no_kartu_bpjs],
          ["NIK", row.nik],
          ["Tanggal Rujukan", formatDate(row.tgl_rujukan)],
          ["Diagnosis", `${row.kode_icd10_rujukan}: ${row.nama_penyakit}`],
          ["Masa Berlaku", formatDate(row.masa_berlaku)],
          ["Dokter Pengirim", row.nama_dokter],
          ["NIP Dokter", row.nip],
          ["Spesialisasi", row.spesialisasi]
        ].map(([label, value]) => (
          <div key={label} className="flex gap-2">
            <span className="w-32 shrink-0 text-[#3f5c75]">{label}</span>
            <span className="font-medium text-[#0b2d4d]">: {value}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-[#dce9f5] bg-[#f8fbfe] p-4 text-[11px] leading-relaxed">
        <p className="text-[#3f5c75]">Dirujuk kepada:</p>
        <p className="mt-1 text-sm font-bold text-[#0b2d4d]">{row.nama_rs_tujuan}</p>
        <p className="font-medium text-[#0b4d80]">{row.poli_tujuan}</p>
        <p className="mt-3 text-[#3f5c75]">Alasan rujukan:</p>
        <p className="mt-1 text-[#3f5c75]">{row.alasan_rujukan}</p>
      </div>

      <p className="mt-5 text-[10px] leading-relaxed text-[#3f5c75]">
        Surat rujukan ini diterbitkan secara elektronik melalui Sistem
        Informasi BPJS & Rekam Medis. Nomor rujukan berlaku 90 hari.
      </p>

      <div className="mt-8 flex justify-end">
        <div className="text-center text-[11px]">
          <p className="text-[#3f5c75]">
            {row.kota_kabupaten}, {formatDate(row.tgl_rujukan)}
          </p>
          <p className="mt-1 text-[#3f5c75]">Dokter Pemeriksa</p>
          <div className="h-14" />
          <p className="font-bold text-[#0b2d4d]">{row.nama_dokter}</p>
          <p className="text-[10px] text-[#3f5c75]">
            SIP: {row.sip_dokter} · NIP: {row.nip}
          </p>
        </div>
      </div>
    </div>
  );
}

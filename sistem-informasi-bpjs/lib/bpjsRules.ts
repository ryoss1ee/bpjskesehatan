export type StatusKepesertaan = "Aktif" | "Non-Aktif";
export type JenisPelayanan = "Reguler" | "Darurat";
export type StatusBiaya = "Gratis BPJS" | "Berbayar Mandiri";

export function tentukanStatusBiaya(params: {
  statusKepesertaan: StatusKepesertaan;
  idFaskesTerdaftar: number | null;
  idFaskesPelayanan: number;
  jenisPelayanan: JenisPelayanan;
}): StatusBiaya {
  const { statusKepesertaan, idFaskesTerdaftar, idFaskesPelayanan, jenisPelayanan } = params;
  const terdaftar = idFaskesTerdaftar !== null && idFaskesTerdaftar !== undefined;

  if (
    statusKepesertaan === "Aktif" &&
    ((terdaftar && Number(idFaskesTerdaftar) === Number(idFaskesPelayanan)) ||
      jenisPelayanan === "Darurat")
  ) {
    return "Gratis BPJS";
  }

  return "Berbayar Mandiri";
}

/** Iuran nominal per bulan berdasarkan kelas rawat (simulasi). */
export const IURAN_PER_KELAS: Record<string, number> = {
  "1": 150000,
  "2": 100000,
  "3": 35000
};

export function iuranPerBulan(kelas: string): number {
  return IURAN_PER_KELAS[String(kelas)] ?? IURAN_PER_KELAS["3"];
}

export function hitungNominalTunggakan(kelas: string, bulan: number): number {
  return iuranPerBulan(kelas) * Math.max(0, Number(bulan) || 0);
}

export function hitungMasaBerlakuRujukan(tanggalRujukan: string): string {
  const date = new Date(`${tanggalRujukan}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return tanggalRujukan;
  date.setUTCDate(date.getUTCDate() + 90);
  return date.toISOString().slice(0, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function monthRange(month: string): { start: string; end: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  const now = new Date();
  const year = match ? Number(match[1]) : now.getUTCFullYear();
  const monthNumber = match ? Number(match[2]) : now.getUTCMonth() + 1;
  const safeMonth = Math.min(12, Math.max(1, monthNumber));
  const start = `${year}-${String(safeMonth).padStart(2, "0")}-01`;
  const nextYear = safeMonth === 12 ? year + 1 : year;
  const nextMonth = safeMonth === 12 ? 1 : safeMonth + 1;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  return { start, end };
}

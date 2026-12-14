import { NextResponse } from "next/server";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function ok(data: unknown, message = "Berhasil.", status = 200) {
  return NextResponse.json({ success: true, message, data }, { status });
}

export function fail(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: error.status }
    );
  }

  const mysqlError = error as { errno?: number; code?: string; message?: string };

  if (mysqlError?.errno === 1062 || mysqlError?.code === "ER_DUP_ENTRY") {
    return NextResponse.json(
      { success: false, message: "Data duplikat. Periksa kembali nilai unik yang diisi." },
      { status: 409 }
    );
  }

  if (mysqlError?.errno === 1451 || mysqlError?.code === "ER_ROW_IS_REFERENCED_2") {
    return NextResponse.json(
      { success: false, message: "Data masih digunakan oleh transaksi lain sehingga tidak dapat dihapus." },
      { status: 409 }
    );
  }

  if (mysqlError?.errno === 1452 || mysqlError?.code === "ER_NO_REFERENCED_ROW_2") {
    return NextResponse.json(
      { success: false, message: "Data referensi tidak valid atau belum tersedia." },
      { status: 422 }
    );
  }

  console.error("[API]", error);

  return NextResponse.json(
    { success: false, message: "Terjadi kesalahan pada server. Silakan coba lagi." },
    { status: 500 }
  );
}

export function requireText(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new ApiError(422, `${label} wajib diisi.`);
  }
  return value.trim();
}

export function toNumber(value: unknown, label: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new ApiError(422, `${label} tidak valid.`);
  }
  return parsed;
}

export function toMysqlDateTime(value: unknown): string {
  if (!value) {
    return new Date().toISOString().slice(0, 19).replace("T", " ");
  }
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(422, "Tanggal/jam tidak valid.");
  }
  return date.toISOString().slice(0, 19).replace("T", " ");
}

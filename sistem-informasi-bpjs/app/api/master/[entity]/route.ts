import type { NextRequest } from "next/server";
import { requireApiRole, requireApiStaff } from "@/lib/auth";
import { one, run, sql } from "@/lib/db";
import { ApiError, fail, ok } from "@/lib/http";
import { MASTER_META, coerceField, isMasterEntity } from "@/lib/master";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ entity: string }> }
) {
  try {
    const { entity } = await params;
    if (!isMasterEntity(entity)) {
      throw new ApiError(404, "Entitas master tidak ditemukan.");
    }
    await requireApiStaff();
    const meta = MASTER_META[entity];
    const search = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const values: unknown[] = [];
    let text = meta.listSql;

    if (search) {
      text += ` WHERE ${meta.searchColumns.map((column) => `${column} LIKE ?`).join(" OR ")}`;
      for (let i = 0; i < meta.searchColumns.length; i += 1) {
        values.push(`%${search}%`);
      }
    }

    text += ` ORDER BY ${meta.orderBy} LIMIT 500`;
    const rows = await sql(text, values);
    return ok(rows, "Data master berhasil diambil.");
  } catch (error) {
    return fail(error);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ entity: string }> }
) {
  try {
    const { entity } = await params;
    if (!isMasterEntity(entity)) {
      throw new ApiError(404, "Entitas master tidak ditemukan.");
    }
    const meta = MASTER_META[entity];
    await requireApiRole(meta.writeRoles);

    const body = (await request.json()) as Record<string, unknown>;
    const data: Record<string, unknown> = {};

    for (const field of meta.fields) {
      if (Object.prototype.hasOwnProperty.call(body, field.name)) {
        const value = coerceField(field, body[field.name]);
        // Field opsional non-nullable yang kosong dilewati agar DEFAULT kolom berlaku.
        if (value === null && !field.required && !field.nullable) continue;
        data[field.name] = value;
      }
      if (field.required && (data[field.name] === undefined || data[field.name] === null || data[field.name] === "")) {
        throw new ApiError(422, `Kolom ${field.name} wajib diisi.`);
      }
    }

    const keys = Object.keys(data);
    if (!keys.length) throw new ApiError(422, "Tidak ada data yang dikirim.");

    const columns = keys.map((key) => `\`${key}\``).join(", ");
    const placeholders = keys.map(() => "?").join(", ");
    const result = await run(
      `INSERT INTO \`${meta.table}\` (${columns}) VALUES (${placeholders})`,
      keys.map((key) => data[key])
    );

    const pkValue = meta.autoId ? result.insertId : data[meta.pk];
    const row = await one(`SELECT * FROM \`${meta.table}\` WHERE \`${meta.pk}\` = ?`, [pkValue]);
    return ok(row, "Data berhasil dibuat.", 201);
  } catch (error) {
    return fail(error);
  }
}

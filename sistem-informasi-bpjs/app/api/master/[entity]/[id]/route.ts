import type { NextRequest } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { one, run } from "@/lib/db";
import { ApiError, fail, ok } from "@/lib/http";
import { MASTER_META, coerceField, isMasterEntity } from "@/lib/master";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ entity: string; id: string }> }
) {
  try {
    const { entity, id } = await params;
    if (!isMasterEntity(entity)) {
      throw new ApiError(404, "Entitas master tidak ditemukan.");
    }
    const meta = MASTER_META[entity];
    await requireApiRole(meta.writeRoles);

    const body = (await request.json()) as Record<string, unknown>;
    const data: Record<string, unknown> = {};

    for (const field of meta.fields) {
      if (meta.immutableFields.includes(field.name)) continue;
      if (Object.prototype.hasOwnProperty.call(body, field.name)) {
        const value = coerceField(field, body[field.name]);
        // Field opsional non-nullable yang kosong tidak ikut diubah.
        if (value === null && !field.required && !field.nullable) continue;
        data[field.name] = value;
      }
    }

    const keys = Object.keys(data);
    if (!keys.length) throw new ApiError(422, "Tidak ada perubahan data.");

    const assignments = keys.map((key) => `\`${key}\` = ?`).join(", ");
    const result = await run(
      `UPDATE \`${meta.table}\` SET ${assignments} WHERE \`${meta.pk}\` = ?`,
      [...keys.map((key) => data[key]), id]
    );

    if (!result.affectedRows) {
      throw new ApiError(404, "Data tidak ditemukan.");
    }

    const row = await one(`SELECT * FROM \`${meta.table}\` WHERE \`${meta.pk}\` = ?`, [id]);
    return ok(row, "Data berhasil diperbarui.");
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ entity: string; id: string }> }
) {
  try {
    const { entity, id } = await params;
    if (!isMasterEntity(entity)) {
      throw new ApiError(404, "Entitas master tidak ditemukan.");
    }
    const meta = MASTER_META[entity];
    await requireApiRole(meta.writeRoles);

    const result = await run(
      `DELETE FROM \`${meta.table}\` WHERE \`${meta.pk}\` = ?`,
      [id]
    );

    if (!result.affectedRows) {
      throw new ApiError(404, "Data tidak ditemukan.");
    }

    return ok(null, "Data berhasil dihapus.");
  } catch (error) {
    return fail(error);
  }
}

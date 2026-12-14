import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { one } from "@/lib/db";
import { ApiError, fail } from "@/lib/http";
import { ROLE_META } from "@/lib/roles";
import { PESERTA_SESSION_PREFIX, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { findDemoUser } from "@/lib/users";

export const dynamic = "force-dynamic";

type PesertaLoginRow = {
  no_kartu_bpjs: string;
  nama_peserta: string;
  status_kepesertaan: "Aktif" | "Non-Aktif";
  kelas_rawat: "1" | "2" | "3";
  nama_faskes: string | null;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      username?: unknown;
      password?: unknown;
    };

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password) {
      throw new ApiError(422, "Username dan password wajib diisi.");
    }

    let user = findDemoUser(username, password);
    let cookieValue = user?.username ?? "";

    if (!user && password === "bpjs123") {
      const peserta = await one<PesertaLoginRow>(
        `SELECT p.no_kartu_bpjs, p.nama_peserta, p.status_kepesertaan, p.kelas_rawat, f.nama_faskes
         FROM peserta_bpjs p
         LEFT JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar
         WHERE p.no_kartu_bpjs = ? OR p.nik = ?`,
        [username, username]
      );
      if (peserta) {
        user = {
          username: peserta.no_kartu_bpjs,
          password,
          role: "peserta",
          name: peserta.nama_peserta,
          title: `Peserta BPJS ${peserta.status_kepesertaan}`,
          unit: `Kelas ${peserta.kelas_rawat} · ${peserta.nama_faskes ?? "Belum terdaftar faskes"}`,
          pesertaNoKartu: peserta.no_kartu_bpjs
        };
        cookieValue = `${PESERTA_SESSION_PREFIX}${peserta.no_kartu_bpjs}`;
      }
    }

    if (!user) {
      throw new ApiError(
        401,
        "Username/nomor kartu atau password salah. Gunakan akun demo atau nomor kartu/NIK peserta dengan password bpjs123."
      );
    }

    const response = NextResponse.json({
      success: true,
      message: `Selamat datang, ${user.name}.`,
      data: {
        username: user.username,
        name: user.name,
        title: user.title,
        unit: user.unit,
        role: user.role,
        home: ROLE_META[user.role].home
      }
    });

    response.cookies.set({
      name: SESSION_COOKIE,
      value: cookieValue,
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: SESSION_MAX_AGE
    });

    return response;
  } catch (error) {
    return fail(error);
  }
}

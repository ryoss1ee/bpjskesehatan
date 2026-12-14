import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "./db";
import { ApiError } from "./http";
import { ROLE_META, canAccess, type Role } from "./roles";
import { DEMO_USERS, type DemoUser } from "./users";

export const SESSION_COOKIE = "demo_session";
export const SESSION_MAX_AGE = 60 * 60 * 8;
export const PESERTA_SESSION_PREFIX = "peserta:";

type PesertaSessionRow = {
  no_kartu_bpjs: string;
  nama_peserta: string;
  status_kepesertaan: "Aktif" | "Non-Aktif";
  kelas_rawat: "1" | "2" | "3";
  tunggakan_bulan: number;
  nama_faskes: string | null;
};

/** Sesi demo: cookie berisi username atau prefix peserta:<no_kartu_bpjs>. */
export async function getSession(): Promise<DemoUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  if (token.startsWith(PESERTA_SESSION_PREFIX)) {
    const noKartu = token.slice(PESERTA_SESSION_PREFIX.length).trim();
    if (!noKartu) return null;
    const row = await one<PesertaSessionRow>(
      `SELECT p.no_kartu_bpjs, p.nama_peserta, p.status_kepesertaan, p.kelas_rawat, p.tunggakan_bulan, f.nama_faskes
       FROM peserta_bpjs p
       LEFT JOIN faskes_tingkat_1 f ON f.id_faskes = p.id_faskes_terdaftar
       WHERE p.no_kartu_bpjs = ?`,
      [noKartu]
    );
    if (!row) return null;
    const tunggakan = Number(row.tunggakan_bulan ?? 0);
    return {
      username: row.no_kartu_bpjs,
      password: "",
      role: "peserta",
      name: row.nama_peserta,
      title:
        row.status_kepesertaan === "Non-Aktif"
          ? tunggakan > 0
            ? `Peserta Non-Aktif · Tunggakan ${tunggakan} Bulan`
            : "Peserta Non-Aktif"
          : "Peserta BPJS Aktif",
      unit: `Kelas ${row.kelas_rawat} · ${row.nama_faskes ?? "Belum terdaftar faskes"}`,
      pesertaNoKartu: row.no_kartu_bpjs
    };
  }

  return DEMO_USERS.find((user) => user.username === token) ?? null;
}

/** Dipakai halaman di dalam layout yang sudah dijaga; redirect bila sesi hilang. */
export async function getRole(): Promise<Role> {
  const user = await getSession();
  if (!user) redirect("/login");
  return user.role;
}

export async function requireApiSession(): Promise<DemoUser> {
  const user = await getSession();
  if (!user) {
    throw new ApiError(401, "Sesi login tidak ditemukan. Silakan masuk terlebih dahulu.");
  }
  return user;
}

/** Endpoint operasional hanya untuk petugas; peserta memakai portal sendiri. */
export async function requireApiStaff(): Promise<DemoUser> {
  const user = await requireApiSession();
  if (user.role === "peserta") {
    throw new ApiError(403, "Portal peserta tidak memiliki akses ke data operasional faskes.");
  }
  return user;
}

export async function requireApiRole(allowed: Role[]): Promise<Role> {
  const user = await requireApiSession();
  if (!canAccess(user.role, allowed)) {
    throw new ApiError(403, "Akses ditolak. Peran ini tidak memiliki hak untuk aksi tersebut.");
  }
  return user.role;
}

/** Penjaga halaman: redirect ke login atau halaman utama sesuai peran. */
export async function requirePageRoles(allowed: Role[]): Promise<DemoUser> {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!canAccess(user.role, allowed)) redirect(ROLE_META[user.role].home);
  return user;
}

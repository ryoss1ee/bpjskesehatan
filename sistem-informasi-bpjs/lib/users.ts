import type { Role } from "./roles";

export type DemoUser = {
  username: string;
  password: string;
  role: Role;
  name: string;
  title: string;
  unit: string;
  /** Nomor kartu peserta yang terhubung dengan akun login peserta. */
  pesertaNoKartu?: string;
  /** Label ringkas pada kartu quick-fill di halaman login. */
  cardLabel?: string;
};

/**
 * Akun demo untuk prototipe. Tidak ada autentikasi produksi:
 * kredensial disimpan apa adanya dan hanya untuk simulasi RBAC.
 */
export const DEMO_USERS: DemoUser[] = [
  {
    username: "superadmin",
    password: "bpjs123",
    role: "superadmin",
    name: "Raden Kusuma",
    title: "Administrator Sistem",
    unit: "Simulasi BPJS Kesehatan"
  },
  {
    username: "admin.faskes",
    password: "bpjs123",
    role: "admin_faskes",
    name: "Dewi Anggraeni",
    title: "Admin Faskes Tingkat 1",
    unit: "Klinik Pratama Sehat Bersama"
  },
  {
    username: "dokter",
    password: "bpjs123",
    role: "dokter",
    name: "dr. Arif Prasetyo",
    title: "Dokter Umum",
    unit: "Puskesmas Menteng"
  },
  {
    username: "apotek",
    password: "bpjs123",
    role: "apotek",
    name: "Rina Marlina, S.Farm.",
    title: "Petugas Apotek",
    unit: "Apotek Faskes Jejaring"
  },
  {
    username: "manajemen",
    password: "bpjs123",
    role: "manajemen",
    name: "Bayu Pratama",
    title: "Analis Manajemen BPJS",
    unit: "Kantor Cabang Jakarta Pusat"
  },
  {
    username: "peserta",
    password: "bpjs123",
    role: "peserta",
    name: "Budi Santoso",
    title: "Peserta BPJS Aktif",
    unit: "Kelas 3 · Puskesmas Menteng",
    pesertaNoKartu: "0001234567890001",
    cardLabel: "Peserta Aktif"
  },
  {
    username: "peserta.tunggakan",
    password: "bpjs123",
    role: "peserta",
    name: "Ratna Puspita",
    title: "Peserta Non-Aktif · Tunggakan 2 Bulan",
    unit: "Kelas 2 · Puskesmas Koja",
    pesertaNoKartu: "0001234567890018",
    cardLabel: "Peserta · Tunggakan"
  },
  {
    username: "peserta.faskes",
    password: "bpjs123",
    role: "peserta",
    name: "Yusuf Maulana",
    title: "Peserta Non-Aktif · Belum Punya Faskes",
    unit: "Kelas 3 · Belum terdaftar faskes",
    pesertaNoKartu: "0001234567890017",
    cardLabel: "Peserta · Tanpa Faskes"
  }
];

export function findDemoUser(username: string, password: string): DemoUser | null {
  const normalized = username.trim().toLowerCase();
  const user = DEMO_USERS.find((item) => item.username.toLowerCase() === normalized);
  if (!user || user.password !== password) return null;
  return user;
}

export function findDemoUserByUsername(username: string): DemoUser | null {
  const normalized = username.trim().toLowerCase();
  return DEMO_USERS.find((item) => item.username.toLowerCase() === normalized) ?? null;
}

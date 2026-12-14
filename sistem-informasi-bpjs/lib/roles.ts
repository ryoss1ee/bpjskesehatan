export const ROLE_KEYS = [
  "superadmin",
  "admin_faskes",
  "dokter",
  "apotek",
  "manajemen",
  "peserta"
] as const;

export type Role = (typeof ROLE_KEYS)[number];

export const ROLE_META: Record<
  Role,
  { label: string; short: string; description: string; home: string }
> = {
  superadmin: {
    label: "Superadmin",
    short: "SA",
    description: "Akses penuh ke seluruh modul dan simulasi alur layanan.",
    home: "/dashboard"
  },
  admin_faskes: {
    label: "Admin Faskes",
    short: "AF",
    description: "Kelola master faskes, peserta, dokter, dan registrasi kunjungan.",
    home: "/kunjungan"
  },
  dokter: {
    label: "Dokter Pemeriksa",
    short: "DR",
    description: "Isi diagnosis ICD-10, resep, dan terbitkan surat rujukan.",
    home: "/kunjungan"
  },
  apotek: {
    label: "Petugas Apotek",
    short: "AP",
    description: "Kelola stok obat dan konfirmasi penyerahan resep.",
    home: "/apotek"
  },
  manajemen: {
    label: "Manajemen BPJS",
    short: "MG",
    description: "Pantau KPI, laporan rujukan, dan peserta tanpa kunjungan.",
    home: "/laporan"
  },
  peserta: {
    label: "Peserta BPJS",
    short: "PS",
    description: "Lihat kartu kepesertaan, tunggakan, faskes 1, dan riwayat layanan.",
    home: "/portal"
  }
};

export const ALL_ROLES: Role[] = [...ROLE_KEYS];

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  roles: Role[];
  group: "Utama" | "Portal" | "Master" | "Layanan" | "Analitik";
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: "layout-dashboard",
    roles: ["superadmin", "admin_faskes", "dokter", "apotek", "manajemen"],
    group: "Utama"
  },
  {
    href: "/portal",
    label: "Ringkasan Peserta",
    icon: "user-round",
    roles: ["peserta"],
    group: "Portal"
  },
  {
    href: "/portal/tunggakan",
    label: "Tunggakan",
    icon: "receipt-text",
    roles: ["peserta"],
    group: "Portal"
  },
  {
    href: "/portal/faskes-1",
    label: "Daftar Faskes 1",
    icon: "building-2",
    roles: ["peserta"],
    group: "Portal"
  },
  {
    href: "/portal/rujukan",
    label: "Rujukan & Surat",
    icon: "send",
    roles: ["peserta"],
    group: "Portal"
  },
  {
    href: "/master/faskes",
    label: "Faskes Tingkat 1",
    icon: "building-2",
    roles: ["superadmin", "admin_faskes", "manajemen"],
    group: "Master"
  },
  {
    href: "/master/peserta",
    label: "Peserta BPJS",
    icon: "users",
    roles: ["superadmin", "admin_faskes"],
    group: "Master"
  },
  {
    href: "/master/dokter",
    label: "Dokter",
    icon: "stethoscope",
    roles: ["superadmin", "admin_faskes"],
    group: "Master"
  },
  {
    href: "/master/icd10",
    label: "Diagnosis ICD-10",
    icon: "clipboard-list",
    roles: ["superadmin", "admin_faskes", "dokter", "manajemen"],
    group: "Master"
  },
  {
    href: "/master/obat",
    label: "Obat & Stok",
    icon: "pill",
    roles: ["superadmin", "apotek", "admin_faskes"],
    group: "Master"
  },
  {
    href: "/kunjungan",
    label: "Kunjungan",
    icon: "calendar-plus",
    roles: ["superadmin", "admin_faskes", "dokter"],
    group: "Layanan"
  },
  {
    href: "/apotek",
    label: "Apotek",
    icon: "package-check",
    roles: ["superadmin", "apotek"],
    group: "Layanan"
  },
  {
    href: "/rujukan",
    label: "Rujukan RS",
    icon: "send",
    roles: ["superadmin", "dokter", "manajemen"],
    group: "Layanan"
  },
  {
    href: "/laporan",
    label: "Laporan Analitik",
    icon: "chart-no-axes-combined",
    roles: ["superadmin", "manajemen", "admin_faskes"],
    group: "Analitik"
  }
];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLE_KEYS as readonly string[]).includes(value);
}

export function canAccess(role: Role, allowed: Role[]): boolean {
  return role === "superadmin" || allowed.includes(role);
}

export function roleLabel(role: Role): string {
  return ROLE_META[role].label;
}

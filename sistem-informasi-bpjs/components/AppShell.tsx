"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  CalendarPlus,
  ChartNoAxesCombined,
  ClipboardList,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Pill,
  ReceiptText,
  Send,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  X
} from "lucide-react";
import { NAV_ITEMS, ROLE_META, type Role } from "@/lib/roles";
import { cn } from "./ui";

const ICONS = {
  "layout-dashboard": LayoutDashboard,
  "user-round": UserRound,
  "receipt-text": ReceiptText,
  "building-2": Building2,
  users: Users,
  stethoscope: Stethoscope,
  "clipboard-list": ClipboardList,
  pill: Pill,
  "calendar-plus": CalendarPlus,
  "package-check": PackageCheck,
  send: Send,
  "chart-no-axes-combined": ChartNoAxesCombined
} as const;

const GROUP_ORDER = ["Utama", "Portal", "Master", "Layanan", "Analitik"] as const;

export type PesertaMenuFlags = {
  isNonAktif: boolean;
  hasTunggakan: boolean;
  noFaskes: boolean;
};

export function AppShell({
  role,
  user,
  pesertaFlags,
  children
}: {
  role: Role;
  user: { name: string; title: string };
  pesertaFlags?: PesertaMenuFlags;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const allowed = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        // Grup Portal hanya untuk akun peserta: halaman /portal/* memakai
        // sesi peserta dan akan mengembalikan petugas ke dashboard.
        if (item.group === "Portal") {
          if (role !== "peserta") return false;
        } else if (role !== "superadmin" && !item.roles.includes(role)) {
          return false;
        }
        if (role === "peserta" && pesertaFlags) {
          if (item.href === "/portal/tunggakan") {
            return pesertaFlags.isNonAktif || pesertaFlags.hasTunggakan;
          }
          if (item.href === "/portal/faskes-1") {
            return pesertaFlags.isNonAktif && pesertaFlags.noFaskes;
          }
        }
        return true;
      }),
    [role, pesertaFlags]
  );

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      items: allowed.filter((item) => item.group === group)
    })).filter((entry) => entry.items.length > 0);
  }, [allowed]);

  const current =
    NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)) ??
    null;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f2f7fc]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1500px]">
        <aside
          aria-label="Navigasi utama"
          className={cn(
            "fixed inset-y-0 left-0 z-40 w-[268px] transform border-r border-[#cfe0ef] bg-white p-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2">
              <Link href="/" className="flex min-h-[44px] items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-[#1668a8] text-white"
                >
                  <HeartPulse size={20} />
                </span>
                <span>
                  <span className="block text-sm font-bold tracking-tight text-[#0b2d4d]">
                    MediCare BPJS
                  </span>
                  <span className="block text-xs text-[#3f5c75]">Rekam Medis Digital</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  menuButtonRef.current?.focus();
                }}
                className="grid h-11 w-11 place-items-center rounded-lg text-[#3f5c75] transition hover:bg-[#eaf1f9] hover:text-[#0b4d80] active:bg-[#d6e7f7] lg:hidden"
                aria-label="Tutup menu"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-6 flex-1 space-y-5 overflow-y-auto pb-4 pr-1">
              {grouped.map((entry) => (
                <div key={entry.group}>
                  <p className="px-3 text-xs font-semibold tracking-[0.04em] text-[#4a6478]">
                    {entry.group}
                  </p>
                  <div className="mt-1.5 space-y-1">
                    {entry.items.map((item) => {
                      const Icon = ICONS[item.icon as keyof typeof ICONS] ?? Activity;
                      const active =
                        pathname === item.href ||
                        (item.href !== "/portal" && pathname.startsWith(`${item.href}/`));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex min-h-[44px] items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium transition",
                            active
                              ? "border-[#1668a8] bg-[#1668a8] text-white"
                              : "border-transparent text-[#3f5c75] hover:bg-[#eaf1f9] hover:text-[#0b4d80] active:bg-[#d6e7f7]"
                          )}
                        >
                          <Icon
                            size={17}
                            aria-hidden="true"
                            className={active ? "text-white" : "text-[#0b4d80]"}
                          />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="rounded-xl border border-[#cfe0ef] bg-[#f2f7fc] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0b4d80]">
                <ShieldCheck size={14} aria-hidden="true" />
                Informasi Layanan
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3f5c75]">
                Sistem informasi pelayanan kesehatan terintegrasi BPJS.
              </p>
            </div>
          </div>
        </aside>

        {open ? (
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => {
              setOpen(false);
              menuButtonRef.current?.focus();
            }}
            className="fixed inset-0 z-30 bg-[#0a2f52]/40 lg:hidden"
          />
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-[#cfe0ef] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  ref={menuButtonRef}
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-expanded={open}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5b7fa3] bg-white px-3 text-xs font-semibold text-[#0b2d4d] transition hover:border-[#0b4d80] hover:bg-[#f0f5fb] lg:hidden"
                  aria-label="Buka menu navigasi"
                >
                  <Menu size={18} aria-hidden="true" />
                  <span>Menu</span>
                </button>
                <div>
                  <p className="text-xs font-medium text-[#4a6478]">
                    Sistem Informasi BPJS
                  </p>
                  <p className="text-sm font-semibold text-[#0b2d4d]">
                    {current?.label ?? "Dashboard"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href="/"
                  className="hidden min-h-[44px] items-center rounded-lg border border-[#5b7fa3] bg-white px-3.5 text-xs font-semibold text-[#0b2d4d] transition hover:border-[#0b4d80] hover:bg-[#f0f5fb] hover:text-[#0b4d80] sm:inline-flex"
                >
                  Landing Page
                </Link>
                <div
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#cfe0ef] bg-white px-2.5 py-1"
                  title={user.title}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                    {ROLE_META[role].short}
                  </span>
                  <span className="hidden min-w-0 leading-tight sm:block">
                    <span className="block max-w-[150px] truncate text-xs font-semibold text-[#0b2d4d]">
                      {user.name}
                    </span>
                    <span className="block max-w-[150px] truncate text-xs text-[#3f5c75]">
                      {ROLE_META[role].label}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#3f5c75] transition hover:bg-[#fff5f5] hover:text-[#b83227] active:bg-[#fde8e6]"
                    aria-label={`Keluar dari akun ${user.name}`}
                    title="Keluar"
                  >
                    <LogOut size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>

          <footer className="border-t border-[#cfe0ef] bg-white px-4 py-4 text-center text-xs text-[#3f5c75] sm:px-6">
            © {new Date().getFullYear()} MediCare BPJS · Informasi layanan kesehatan terintegrasi
          </footer>
        </div>
      </div>
    </div>
  );
}

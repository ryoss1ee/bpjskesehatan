"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  UserRound
} from "lucide-react";
import { ROLE_META } from "@/lib/roles";
import { DEMO_USERS } from "@/lib/users";
import { RevealHeading } from "@/components/motion/RevealHeading";
import { Reveal } from "@/components/motion/Reveal";
import { buttonPrimary, cn } from "./ui";

const STAFF_USERS = DEMO_USERS.filter((user) => user.role !== "peserta");
const PESERTA_USERS = DEMO_USERS.filter((user) => user.role === "peserta");

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const payload = (await response.json()) as {
        success?: boolean;
        message?: string;
        data?: { home?: string };
      };

      if (!response.ok || !payload.success || !payload.data?.home) {
        throw new Error(payload.message || "Tidak dapat masuk. Periksa kembali data Anda.");
      }

      router.push(payload.data.home);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <p className="text-xs font-semibold text-[#0b4d80]">
        Portal Petugas &amp; Peserta
      </p>

      <RevealHeading
        as="h1"
        className="mt-2 text-3xl font-bold tracking-tight text-[#0a2f52] sm:text-[34px]"
      >
        Masuk ke sistem
      </RevealHeading>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#3f5c75]">
        Masukkan akun demo petugas, akun demo peserta, atau nomor kartu BPJS/NIK peserta
        dengan password <span className="font-semibold text-[#0b2d4d]">bpjs123</span>.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <div>
          <label htmlFor="username" className="mb-1.5 block text-xs font-semibold text-[#0b2d4d]">
            Username atau No. Kartu / NIK Peserta
          </label>
          <div className="relative">
            <UserRound
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3f5c75]"
            />
            <input
              id="username"
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="mis. superadmin, peserta, atau 0001234567890017"
              className="min-h-[44px] w-full rounded-lg border border-[#52759a] bg-white py-2.5 pl-11 pr-4 text-sm text-[#0b2d4d] transition placeholder:text-[#4a6478] focus:border-[#0b4d80] focus:ring-2 focus:ring-[#0b4d80]/25"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[#0b2d4d]">
            Password
          </label>
          <div className="relative">
            <LockKeyhole
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3f5c75]"
            />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Masukkan password"
              className="min-h-[44px] w-full rounded-lg border border-[#52759a] bg-white py-2.5 pl-11 pr-12 text-sm text-[#0b2d4d] transition placeholder:text-[#4a6478] focus:border-[#0b4d80] focus:ring-2 focus:ring-[#0b4d80]/25"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-[#3f5c75] transition hover:bg-[#eaf1f9] hover:text-[#0b4d80] active:bg-[#d6e7f7]"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-[#e39d97] bg-[#fff5f5] px-3.5 py-2.5 text-xs font-medium text-[#b83227]"
          >
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className={cn(buttonPrimary, "w-full")}
        >
          {loading ? <Loader2 size={17} aria-hidden="true" className="animate-spin" /> : null}
          {loading ? "Memeriksa akun…" : "Masuk ke Sistem"}
        </button>
      </form>

      <div className="mt-7 rounded-2xl border border-[#cfe0ef] bg-[#f2f7fc] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#0b4d80]">Akun demo cepat</p>
          <span className="rounded-md border border-[#cfe0ef] bg-white px-2.5 py-1 text-xs font-medium text-[#3f5c75]">
            password: <span className="font-bold text-[#0b4d80]">bpjs123</span>
          </span>
        </div>
        <p className="mt-2 text-xs text-[#4a6478]">
          Klik kartu untuk mengisi username dan password otomatis.
        </p>

        <p className="mt-3 text-xs font-semibold text-[#3f5c75]">
          Petugas Faskes &amp; Manajemen
        </p>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {STAFF_USERS.map((user, index) => (
            <Reveal key={user.username} delay={index * 0.04}>
              <button
                type="button"
                aria-pressed={username === user.username}
                onClick={() => {
                  setUsername(user.username);
                  setPassword(user.password);
                  setError("");
                }}
                className={cn(
                  "flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border bg-white px-3 py-2 text-left transition hover:border-[#0b4d80] hover:bg-[#f0f5fb] active:bg-[#e6f0fa]",
                  username === user.username
                    ? "border-[#1668a8] ring-2 ring-[#1668a8]/25"
                    : "border-[#cfe0ef]"
                )}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                  {ROLE_META[user.role].short}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-[#0b2d4d]">
                    {ROLE_META[user.role].label}
                  </span>
                  <span className="block truncate text-xs text-[#3f5c75]">{user.username}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#cfe0ef] pt-3">
          <p className="text-xs font-semibold text-[#3f5c75]">
            Peserta BPJS
          </p>
          <span className="text-xs text-[#4a6478]">
            Tiga skenario peserta
          </span>
        </div>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {PESERTA_USERS.map((user, index) => (
            <Reveal key={user.username} delay={0.2 + index * 0.04}>
              <button
                type="button"
                title={`Username: ${user.username}`}
                aria-pressed={username === user.username}
                onClick={() => {
                  setUsername(user.username);
                  setPassword(user.password);
                  setError("");
                }}
                className={cn(
                  "flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border bg-white px-3 py-2 text-left transition hover:border-[#0b4d80] hover:bg-[#f0f5fb] active:bg-[#e6f0fa]",
                  username === user.username
                    ? "border-[#1668a8] ring-2 ring-[#1668a8]/25"
                    : "border-[#cfe0ef]"
                )}
              >
                <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#e6f0fa] text-xs font-bold text-[#0b4d80]">
                  {initials(user.name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-[#0b2d4d]">
                    {user.cardLabel ?? ROLE_META[user.role].label}
                  </span>
                  <span className="block truncate text-xs text-[#3f5c75]">{user.name}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[#3f5c75]">
        <CheckCircle2 size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[#0b6b43]" />
        <span>
          Pilih akun untuk masuk ke portal layanan atau dashboard petugas.
        </span>
      </div>
    </div>
  );
}

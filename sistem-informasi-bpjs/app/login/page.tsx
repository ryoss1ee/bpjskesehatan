import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  HeartPulse,
  ShieldCheck
} from "lucide-react";
import { LoginForm } from "@/components/LoginForm";
import { Reveal } from "@/components/motion/Reveal";
import { getSession } from "@/lib/auth";
import { ROLE_META } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Masuk | MediCare BPJS & Rekam Medis",
  description: "Portal login demo Sistem Informasi BPJS & Rekam Medis."
};

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(ROLE_META[session.role].home);

  return (
    <div className="min-h-screen bg-[#f2f7fc] px-4 py-6 text-[#0b2d4d] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="flex min-h-[44px] items-center gap-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 place-items-center rounded-xl bg-[#1668a8] text-white"
            >
              <HeartPulse size={20} />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight">MediCare</span>
              <span className="block text-xs font-medium text-[#3f5c75]">
                BPJS &amp; Rekam Medis
              </span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5b7fa3] bg-white px-4 py-2 text-xs font-semibold text-[#0b2d4d] transition hover:border-[#0b4d80] hover:bg-[#f0f5fb] hover:text-[#0b4d80]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Kembali ke beranda
          </Link>
        </header>

        <main className="mt-7 overflow-hidden rounded-2xl border border-[#cfe0ef] bg-white sm:mt-9 lg:grid lg:grid-cols-[1.04fr_0.96fr]">
          <Reveal y={24} className="p-6 sm:p-9 lg:p-11">
            <LoginForm />
          </Reveal>

          <Reveal
            delay={0.12}
            y={24}
            className="hidden bg-[#0a2f52] p-9 text-white lg:flex lg:flex-col lg:p-11"
          >
            <div>
              <p className="text-xs font-semibold tracking-[0.04em] text-[#dbeaf7]">
                Simulasi Akademik
              </p>
              <h2 className="font-display mt-3 text-3xl font-bold leading-tight tracking-tight">
                Satu pintu untuk seluruh alur pelayanan.
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#dbeaf7]">
                Registrasi, pemeriksaan dokter, resep, apotek, hingga rujukan rumah sakit
                dalam satu sistem yang terhubung.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-[#dbeaf7]">
                {[
                  "Lima peran petugas dan portal peserta BPJS",
                  "Portal peserta: cek tunggakan & daftar faskes 1",
                  "Rekam medis ICD-10 primer & sekunder",
                  "Resep multi-item, stok apotek, dan rujukan 90 hari"
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[#9fd0f2]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto pt-8">
              <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#0b4d80] p-2">
                <Image
                  src="/images/doctor-hero.svg"
                  alt="Ilustrasi dokter layanan BPJS"
                  width={900}
                  height={1100}
                  priority
                  fetchPriority="high"
                  unoptimized
                  className="h-64 w-full rounded-xl object-cover object-[50%_18%]"
                />
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#0b4d80] px-4 py-3 text-xs leading-relaxed text-[#dbeaf7]">
                <ShieldCheck size={15} aria-hidden="true" className="shrink-0 text-[#9fd0f2]" />
                <span>
                  Sistem informasi pelayanan kesehatan terintegrasi.
                </span>
              </div>
            </div>
          </Reveal>
        </main>

        <footer className="mt-6 text-center text-xs text-[#3f5c75]">
          © {new Date().getFullYear()} MediCare BPJS · Informasi layanan kesehatan
        </footer>
      </div>
    </div>
  );
}

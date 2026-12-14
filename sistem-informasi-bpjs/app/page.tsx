import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardPlus,
  Clock3,
  FileText,
  HeartPulse,
  Hospital,
  MapPin,
  PackageCheck,
  Phone,
  Pill,
  Send,
  ShieldCheck,
  Stethoscope,
  UserRoundPlus,
  Users
} from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { RevealHeading } from "@/components/motion/RevealHeading";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

export const metadata: Metadata = {
  title: "MediCare: Layanan BPJS & Rekam Medis",
  description:
    "Layanan faskes tingkat 1, portal peserta BPJS, dan rekam medis digital terintegrasi."
};

const navLinks = [
  { label: "Beranda", href: "#beranda" },
  { label: "Layanan", href: "#layanan" },
  { label: "Alur", href: "#alur" },
  { label: "Dokter", href: "#dokter" },
  { label: "Laporan", href: "#laporan" }
];

const stats = [
  { value: "6", label: "Faskes Tingkat 1" },
  { value: "18", label: "Peserta Terdaftar" },
  { value: "12", label: "Dokter Aktif" },
  { value: "26", label: "Kunjungan Tercatat" }
];

const features = [
  {
    icon: UserRoundPlus,
    title: "Registrasi & Portal Peserta",
    description:
      "Peserta dapat masuk untuk melihat kartu BPJS, mengelola iuran, dan mendaftar faskes 1.",
    tag: "Peserta & Admin"
  },
  {
    icon: ClipboardPlus,
    title: "Pemeriksaan & ICD-10",
    description:
      "Dokter mengisi keluhan, diagnosis primer dan sekunder, hingga resep multi-item dalam satu layar.",
    tag: "Dokter"
  },
  {
    icon: Pill,
    title: "Apotek & Stok Obat",
    description:
      "Serah terima resep mengurangi stok secara otomatis dan mencegah pengurangan ganda.",
    tag: "Petugas Apotek"
  },
  {
    icon: Send,
    title: "Rujukan Rumah Sakit",
    description:
      "Surat rujukan terbit lengkap dengan poli tujuan, alasan klinis, dan masa berlaku 90 hari.",
    tag: "Dokter"
  }
];

const services = [
  {
    icon: ShieldCheck,
    title: "Verifikasi Status Biaya",
    text: "Aturan otomatis: peserta aktif di faskes terdaftar atau kondisi darurat memperoleh Gratis BPJS. Selain itu Berbayar Mandiri."
  },
  {
    icon: FileText,
    title: "Rekam Medis Digital",
    text: "Seluruh diagnosis, resep, dan rujukan tersimpan rapi dan dapat ditelusuri kembali per kunjungan."
  },
  {
    icon: ChartNoAxesCombined,
    title: "Laporan Analitik",
    text: "Top 5 diagnosis dirujuk per bulan dan daftar peserta aktif tanpa kunjungan menggunakan NOT EXISTS."
  }
];

const specialities = [
  "Dokter Umum",
  "Penyakit Dalam",
  "Anak",
  "Jantung",
  "Gigi",
  "Kulit"
];

const schedule = [
  { day: "Senin - Jumat", time: "08.00 - 14.00", service: "Poli Umum & Gigi" },
  { day: "Senin - Jumat", time: "14.00 - 20.00", service: "Poli Penyakit Dalam" },
  { day: "Sabtu", time: "08.00 - 12.00", service: "Poli Anak & Jantung" },
  { day: "Darurat", time: "24 jam", service: "IGD Faskes Jejaring" }
];

const doctors = [
  {
    name: "dr. Arif Prasetyo",
    role: "Dokter Umum",
    faskes: "Puskesmas Menteng",
    image: "/images/doctor-1.svg"
  },
  {
    name: "dr. Maya Anggraini",
    role: "Spesialis Anak",
    faskes: "Puskesmas Grogol Petamburan",
    image: "/images/doctor-2.svg"
  },
  {
    name: "dr. Bambang Wibowo",
    role: "Penyakit Dalam",
    faskes: "Klinik Pratama Sehat Bersama",
    image: "/images/doctor-3.svg"
  }
];

const steps = [
  {
    title: "Registrasi Kunjungan",
    text: "Admin memilih peserta dan dokter. Sistem langsung menetapkan status biaya.",
    icon: CalendarCheck2
  },
  {
    title: "Pemeriksaan Dokter",
    text: "Diagnosis ICD-10 primer & sekunder dicatat, resep dan rujukan disiapkan.",
    icon: Stethoscope
  },
  {
    title: "Serah Terima Obat",
    text: "Petugas apotek memverifikasi stok lalu menyerahkan obat. Stok berkurang otomatis.",
    icon: PackageCheck
  },
  {
    title: "Rujukan & Tindak Lanjut",
    text: "Jika diperlukan, surat rujukan RS dicetak dengan masa berlaku 90 hari.",
    icon: Hospital
  }
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f2f7fc] text-[#0b2d4d]">
      <header className="sticky top-0 z-50 border-b border-[#cfe0ef] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-h-[44px] items-center gap-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 place-items-center rounded-xl bg-[#1668a8] text-white"
            >
              <HeartPulse size={20} />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight">MediCare</span>
              <span className="block text-xs font-medium text-[#3f5c75] whitespace-nowrap">
                BPJS &amp; Rekam Medis
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              aria-label="Masuk ke Portal"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#1668a8] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0b4d80] active:bg-[#0a2f52]"
            >
              <span className="sm:hidden">Masuk</span>
              <span className="hidden sm:inline">Masuk ke Portal</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section id="beranda" className="border-b border-[#0b4d80] bg-[#0b4d80] text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
            <div>
              <p className="text-xs font-semibold tracking-[0.04em] text-[#cfe3f5]">
                Prototipe Layanan Faskes Tingkat 1
              </p>

              <RevealHeading
                as="h1"
                className="font-display mt-3 text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-[56px]"
              >
                Sehat terlindungi, rekam medis terintegrasi.
              </RevealHeading>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#dbeaf7] sm:text-base">
                Satu alur terhubung mulai dari portal peserta, registrasi kunjungan,
                pemeriksaan dokter, resep obat, hingga rujukan rumah sakit dengan aturan
                status biaya otomatis.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0b4d80] transition hover:bg-[#dbeaf7] focus-visible:outline-[#dbeaf7] active:bg-[#c7e0f5]"
                >
                  Masuk ke Portal
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a
                  href="#alur"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10 focus-visible:outline-[#dbeaf7]"
                >
                  <Activity size={17} aria-hidden="true" />
                  Lihat Alur Layanan
                </a>
              </div>

              <p className="mt-9 text-xs font-medium text-[#bcd6f0]">
                Ringkasan layanan
              </p>
              <div className="mt-3 grid max-w-xl grid-cols-2 gap-4 border-t border-white/20 pt-5 sm:grid-cols-4">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <p className="text-2xl font-bold tracking-tight text-white">{stat.value}</p>
                    <p className="mt-0.5 text-xs leading-tight text-[#dbeaf7]">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mx-auto w-full max-w-[440px]">
              <div className="rounded-2xl bg-[#155e95] p-3 sm:p-4">
                <div className="overflow-hidden rounded-xl bg-white p-2">
                  <Image
                    src="/images/doctor-hero.svg"
                    alt="Dokter tersenyum siap melayani peserta BPJS"
                    width={900}
                    height={1100}
                    priority
                    fetchPriority="high"
                    unoptimized
                    className="h-[360px] w-full rounded-lg object-cover object-top sm:h-[420px]"
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#0b4d80]/40 px-3 py-2.5 ring-1 ring-inset ring-white/20">
                    <p className="text-[#dbeaf7]">Aturan biaya</p>
                    <p className="mt-0.5 font-bold text-white">Gratis BPJS / Mandiri</p>
                  </div>
                  <div className="rounded-lg bg-[#0b4d80]/40 px-3 py-2.5 ring-1 ring-inset ring-white/20">
                    <p className="text-[#dbeaf7]">Layanan Faskes 1</p>
                    <p className="mt-0.5 font-bold text-white">Terintegrasi</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="layanan" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <p className="text-xs font-semibold text-[#0b4d80]">Layanan Inti</p>
              <RevealHeading className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0a2f52]">
                Semua peran faskes dan peserta dalam satu alur
              </RevealHeading>
              <p className="mt-3 text-sm leading-relaxed text-[#3f5c75]">
                Dirancang mengikuti alur nyata faskes tingkat 1, dari portal peserta
                hingga meja registrasi, pemeriksaan dokter, apotek, dan rujukan.
              </p>
            </div>

            <div className="divide-y divide-[#cfe0ef] overflow-hidden rounded-2xl border border-[#cfe0ef] bg-white">
              {features.map((feature, index) => (
                <Reveal
                  key={feature.title}
                  delay={index * 0.06}
                  className="flex items-start gap-4 p-5"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6f0fa] text-[#0b4d80]"
                  >
                    <feature.icon size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0b2d4d]">{feature.title}</h3>
                      <span className="rounded-md border border-[#cfe0ef] bg-[#f2f7fc] px-2.5 py-0.5 text-xs font-semibold text-[#0b4d80]">
                        {feature.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#3f5c75]">
                      {feature.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-[#cfe0ef] bg-white py-14 lg:py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
            <div className="space-y-3">
              {services.map((service, index) => (
                <Reveal
                  key={service.title}
                  delay={index * 0.07}
                  hover
                  className="flex items-start gap-4 rounded-2xl border border-[#cfe0ef] bg-[#f2f7fc] p-5"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1668a8] text-white"
                  >
                    <service.icon size={19} />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#0b2d4d]">{service.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#3f5c75]">{service.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold text-[#0b4d80]">Aturan Sistem</p>
              <RevealHeading className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0a2f52]">
                Aturan layanan yang konsisten, data yang dapat ditelusuri
              </RevealHeading>
              <p className="mt-3 text-sm leading-relaxed text-[#3f5c75]">
                Setiap transaksi mengikuti formula yang sama. Kepesertaan aktif di faskes
                terdaftar atau kunjungan darurat otomatis tercatat sebagai Gratis BPJS.
              </p>

              <div className="mt-6 space-y-2.5">
                {[
                  "Portal peserta untuk cek tunggakan dan daftar faskes tingkat 1",
                  "Diagnosis multi-ICD-10 dalam satu kunjungan",
                  "Resep multi-item dengan pengurangan stok idempoten",
                  "Surat rujukan dengan masa berlaku 90 hari"
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[#0b6b43]" />
                    <p className="text-sm text-[#0b2d4d]">{item}</p>
                  </div>
                ))}
              </div>

              <Link
                href="/laporan"
                className="mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1668a8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b4d80]"
              >
                Buka Laporan Analitik
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section id="alur" className="bg-[#155e95] py-14 text-white lg:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.04em] text-[#cfe3f5]">Alur Layanan</p>
              <RevealHeading className="font-display mt-2 text-3xl font-bold">
                Empat tahap, satu catatan rekam medis
              </RevealHeading>
            </div>

            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <Reveal
                  as="li"
                  key={step.title}
                  delay={index * 0.08}
                  className="rounded-2xl border border-white/20 bg-[#0b4d80]/35 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      aria-hidden="true"
                      className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-white"
                    >
                      <step.icon size={19} />
                    </span>
                    <span className="text-2xl font-bold text-[#cfe3f5]">0{index + 1}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-white">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#dbeaf7]">{step.text}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-y border-[#cfe0ef] bg-white py-14 lg:py-16">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <p className="text-xs font-semibold text-[#0b4d80]">Spesialisasi</p>
              <RevealHeading className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0a2f52]">
                Ditangani tenaga medis yang tepat
              </RevealHeading>
              <p className="mt-3 text-sm leading-relaxed text-[#3f5c75]">
                Faskes tingkat 1 kami memiliki dokter umum dan dokter spesialis jejaring
                untuk kebutuhan konsultasi lanjutan.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {specialities.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-xl border border-[#cfe0ef] bg-[#f2f7fc] px-4 py-3"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-8 w-8 place-items-center rounded-lg bg-white text-[#0b4d80]"
                    >
                      <Stethoscope size={15} />
                    </span>
                    <span className="text-xs font-semibold text-[#0b2d4d]">{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#cfe0ef] bg-[#e6f0fa] px-4 py-3 text-xs font-medium text-[#0b4d80]">
                <MapPin size={15} aria-hidden="true" />
                Jejaring 6 faskes di Jakarta, Tangerang, dan sekitarnya.
              </div>
            </div>

            <div className="rounded-2xl border border-[#cfe0ef] bg-[#f2f7fc] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0b4d80]">Jadwal Praktik</p>
                  <h3 className="font-display mt-1 text-xl font-bold text-[#0a2f52]">Jadwal layanan mingguan</h3>
                </div>
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-[#1668a8] text-white"
                >
                  <CalendarCheck2 size={19} />
                </span>
              </div>

              <div className="mt-5 space-y-2.5">
                {schedule.map((row) => (
                  <div
                    key={`${row.day}-${row.time}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cfe0ef] bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#0b2d4d]">{row.day}</p>
                      <p className="text-xs text-[#3f5c75]">{row.service}</p>
                    </div>
                    <span className="rounded-md border border-[#cfe0ef] bg-[#f2f7fc] px-3 py-1 text-xs font-semibold text-[#0b4d80]">
                      {row.time}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                href="/kunjungan"
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1668a8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b4d80]"
              >
                <CalendarCheck2 size={16} aria-hidden="true" />
                Buat Kunjungan Baru
              </Link>
               <p className="mt-2 text-center text-xs text-[#3f5c75]">
                Jadwal pada faskes berlaku sesuai kuota harian.
              </p>
            </div>
          </div>
        </section>

        <section id="dokter" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0b4d80]">Tim Medis</p>
              <RevealHeading className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0a2f52]">
                Tenaga medis kami
              </RevealHeading>
            </div>
            <p className="max-w-sm text-sm text-[#3f5c75]">
              Tenaga medis yang tersedia untuk konsultasi lanjutan.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doctor, index) => (
              <Reveal
                key={doctor.name}
                delay={index * 0.07}
                hover
                className="overflow-hidden rounded-2xl border border-[#cfe0ef] bg-white"
              >
                <div className="relative h-72 overflow-hidden bg-[#dcebf9]">
                  <Image
                    src={doctor.image}
                    alt={doctor.name}
                    width={600}
                    height={700}
                    unoptimized
                    className="h-full w-full object-cover object-[50%_18%]"
                  />
                  <span className="absolute left-3 top-3 rounded-md border border-[#cfe0ef] bg-white px-2.5 py-1 text-xs font-semibold text-[#0b4d80]">
                    {doctor.role}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 p-5">
                  <div>
                    <h3 className="text-sm font-bold text-[#0b2d4d]">{doctor.name}</h3>
                    <p className="mt-1 text-xs text-[#3f5c75]">{doctor.faskes}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="laporan" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="rounded-2xl bg-[#0a2f52] px-6 py-10 text-white sm:px-10 lg:px-12 lg:py-12">
            <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <p className="text-xs font-semibold text-[#dbeaf7]">
                  Analitik
                </p>
                <RevealHeading className="font-display mt-2 text-3xl font-bold tracking-tight">
                  Keputusan berbasis data kunjungan nyata di database.
                </RevealHeading>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#dbeaf7]">
                  Tim BPJS dapat memantau diagnosis yang paling sering dirujuk setiap
                  bulan serta menemukan peserta aktif yang belum pernah berkunjung.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/laporan"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#0a2f52] transition hover:bg-[#e6f0fa] focus-visible:outline-[#dbeaf7]"
                  >
                    Lihat Laporan
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/rujukan"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/35 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-[#dbeaf7]"
                  >
                    <Send size={16} aria-hidden="true" />
                    Daftar Rujukan
                  </Link>
                </div>
              </div>

               <div className="rounded-xl border border-white/20 bg-[#0b4d80] p-5">
                 <p className="text-xs font-semibold text-[#dbeaf7]">
                   Ringkasan Layanan
                 </p>
                 <div className="mt-3 space-y-2.5">
                  {[
                    { label: "Total kunjungan", value: "26", icon: CalendarCheck2 },
                    { label: "Resep tercatat", value: "26", icon: Pill },
                    { label: "Rujukan terbit", value: "17", icon: Hospital },
                    { label: "Peserta aktif tanpa kunjungan", value: "4", icon: Users }
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between rounded-lg bg-white/10 px-4 py-3"
                    >
                      <span className="flex items-center gap-2 text-xs text-[#dbeaf7]">
                        <row.icon size={15} aria-hidden="true" />
                        {row.label}
                      </span>
                      <span className="text-sm font-bold text-white">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#cfe0ef] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-[#1668a8] text-white"
                >
                  <HeartPulse size={20} />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0b2d4d]">MediCare BPJS</p>
                  <p className="text-xs text-[#3f5c75]">Rekam Medis Digital</p>
                </div>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#3f5c75]">
                Sistem informasi pelayanan BPJS dan rekam medis terintegrasi.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#0b2d4d]">Akses Cepat</p>
              <div className="mt-2.5 space-y-1 text-xs text-[#3f5c75]">
                <Link href="/login" className="block py-1 hover:text-[#0b4d80]">Masuk Portal / Petugas</Link>
                <Link href="/kunjungan" className="block py-1 hover:text-[#0b4d80]">Kunjungan</Link>
                <Link href="/apotek" className="block py-1 hover:text-[#0b4d80]">Apotek</Link>
                <Link href="/rujukan" className="block py-1 hover:text-[#0b4d80]">Rujukan RS</Link>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#0b2d4d]">Kontak</p>
              <div className="mt-2.5 space-y-2 text-xs text-[#3f5c75]">
                <p className="flex items-center gap-2"><Phone size={13} aria-hidden="true" /> 021-3901234</p>
                <p className="flex items-center gap-2"><MapPin size={13} aria-hidden="true" /> Jakarta Pusat</p>
                <p className="flex items-center gap-2"><Clock3 size={13} aria-hidden="true" /> Senin - Sabtu</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#e2edf7] pt-5 text-xs text-[#3f5c75] sm:flex-row">
            <p>© {new Date().getFullYear()} MediCare BPJS.</p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck size={14} aria-hidden="true" />
              Informasi layanan kesehatan terpadu.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

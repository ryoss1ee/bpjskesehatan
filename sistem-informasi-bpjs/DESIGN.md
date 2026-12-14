# DESIGN.md — MediCare BPJS & Rekam Medis

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2

## Reading
Reading this as: Prototipe layanan kesehatan faskes tingkat 1 dan portal peserta BPJS untuk pasien dan tenaga medis Indonesia, dengan gaya dokumentasi klinis yang tenang, bersih, dan terstruktur, dial ENERGY 1 / RHYTHM 2 / MOTION 2.

## Identitas & Prinsip
- **Karakter**: Layanan publik kesehatan yang rapi, dapat dibaca cepat saat registrasi pasien, pemeriksaan dokter, atau pengecekan iuran peserta.
- **Palet (2 warna inti + 1 aksen, semua pasangan teks memenuhi WCAG AA >= 4.5:1)**:
  - Dasar netral: `#f2f7fc` (latar aplikasi), `#ffffff` (permukaan kartu), `#0b2d4d` (teks utama, 14.03:1 di atas putih), `#3f5c75` / `#4a6478` (teks sekunder, 6.20–7.00:1 di atas putih).
  - Inti merek: `#0b4d80` (biru navy untuk judul aksen, header aktif, focus ring 8.80:1 di atas putih) dan `#155e95` (biru sedang untuk pita alur layanan).
  - Aksen tunggal: `#1668a8` (hanya untuk CTA utama, status aktif sidebar, dan fokus kunci; kontras 5.87:1 dengan teks putih).
  - Biru dalam: `#0a2f52` untuk panel penutup, label cetak, dan teks di atas latar terang (13.62:1 di atas putih).
  - Teks di atas biru: `#dbeaf7` (7.17:1 di atas `#0b4d80`) dan `#cfe3f5` untuk label kecil.
  - Garis: `#cfe0ef` (dekoratif), `#52759a` (border input, 4.81:1) dan `#5b7fa3` (border kontrol sekunder, 4.19:1).
  - Semantik klinis: hijau (`#0b6b43` di `#ecfdf5`) untuk status Aktif / Gratis BPJS, kuning/amber (`#92400e` di `#fffbeb`) untuk peringatan/menunggu, merah (`#b83227` di `#fff5f5`) untuk status Non-Aktif/darurat.
- **Tipografi**:
  - Sans utama: `"Segoe UI", "Helvetica Neue", Arial, sans-serif` — dipilih agar angka NIK/no. kartu, tabel klinis, dan form berbahasa Indonesia tampil tajam di desktop lokal tanpa bergantung pada font eksternal atau font default model (`Inter`).
  - Display serif: `"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif` — hanya untuk judul landing dan panel masuk, mengikuti rujukan identitas layanan publik BPJS. Aplikasi yang padat data tetap memakai sans.
  - Mono: hanya untuk kode medis/kartu (`no_kartu_bpjs`, `kode_icd10`), tidak dipakai untuk judul.
  - Label menggunakan sentence case atau tracking wajar (`0.04em` maks), tanpa uppercase ekstrem.
- **Skala Radius (terstruktur per peran komponen)**:
  - `6px` (`rounded-md`): badge status dan chip ringkas.
  - `8px` (`rounded-lg`): input, select, tombol kontrol tabel/sekunder.
  - `12px` (`rounded-xl`): tombol CTA utama dan panel ringkasan.
  - `16px` (`rounded-2xl`): kartu section dan modal (tidak memakai `rounded-full` untuk CTA/kartu).
- **Elevasi, Glass, dan Gerak (`MOTION 2`, gerak diminta pemilik proyek)**:
  - Kartu duduk datar dengan border `#cfe0ef` (`1px solid`); bayangan lembut hanya dipakai pada modal/drawer yang melayang di atas konten (R-12).
  - Tidak memakai orbs blur dekoratif atau efek glass berlapis; maksimal satu elemen header sticky memakai latar solid-translusen ringan jika dibutuhkan (R-10).
  - **GSAP + ScrollTrigger** (`components/motion/RevealHeading.tsx`): judul `h1`/`h2` landing dan judul masuk muncul per kata saat discroll. Reveal sekali jalan, tanpa pin atau scrub yang mengunci halaman, agar judul selalu terbaca penuh setelah animasi selesai.
  - **Motion** (`components/motion/Reveal.tsx`, `motion/react`): kartu masuk sekali (`whileInView`, geser 16-22px, stagger 0.04-0.08 detik) dan hover angkat 4px hanya pada kartu yang berdiri sendiri (kartu layanan, dokter, kartu peserta, kartu ringkasan angka).
  - **Lenis** (`components/motion/SmoothScroll.tsx`): smooth scroll hanya di halaman landing, dengan offset anchor 72px mengikuti header sticky. Sengaja tidak dipasang di layar aplikasi agar tabel panjang, modal, form, dan navigasi keyboard tetap responsif.
  - Tanpa animasi pada: tabel dan baris data, form serta input, radio pilihan faskes, alert error, sidebar/header, dan status langsung. Elemen bergerak di dalam `.print-area` (kartu angka laporan) dipaksa `opacity: 1` dan `transform: none` saat `@media print`, sehingga cetakan tidak pernah kosong walau belum pernah discroll.
  - Nol animasi loop/melayang. Seluruh gerak berhenti di bawah `prefers-reduced-motion: reduce` lewat `MotionConfig reducedMotion="user"` untuk Motion serta pengecekan `matchMedia` untuk GSAP dan Lenis (R-19, R-39).
- **Ikonografi**:
  - Menggunakan `lucide-react` khusus untuk simbol layanan medis dan navigasi fungsional (kalender, stetoskop, obat, rujukan, tanda terima), tanpa ikon AI dekoratif (`Sparkles`).

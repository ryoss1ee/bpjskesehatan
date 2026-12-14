# Sistem Informasi Pelayanan BPJS & Rekam Medis

Prototipe aplikasi pelayanan BPJS Kesehatan dan rekam medis untuk **faskes tingkat 1**.
Dibangun dengan Next.js App Router, TypeScript, Tailwind CSS, dan MySQL. Seluruh data
merupakan **data dummy** untuk simulasi akademik/portofolio dan **bukan sistem resmi
BPJS Kesehatan**.

![Stack](https://img.shields.io/badge/Next.js-16.5-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3-61dafb?logo=react)
![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479a1?logo=mysql)

---

## Fitur Utama

| Modul | Deskripsi |
| --- | --- |
| Landing page | Halaman publik bergaya healthcare dengan ilustrasi dokter kartun, layanan, alur, jadwal, tim dokter |
| Login | Portal masuk dengan 8 akun demo (5 petugas + 3 peserta) sesuai peran, sesi cookie, dan logout |
| Portal peserta | Kartu kepesertaan digital, ringkasan riwayat layanan, menu tunggakan, dan pendaftaran faskes 1 |
| Dashboard | KPI kunjungan, peserta aktif, resep menunggu, rujukan, tren 6 bulan, stok kritis |
| Master data | CRUD faskes, peserta (termasuk NIK), dokter (termasuk NIP), ICD-10, dan obat |
| Kunjungan | Registrasi peserta + dokter, penentuan status biaya otomatis |
| Pemeriksaan dokter | Diagnosis ICD-10 primer & sekunder, resep multi-item, rujukan RS |
| Apotek | Daftar resep, verifikasi stok, serah terima idempoten |
| Rujukan RS | Daftar surat rujukan + pratinjau/cetak surat |
| Laporan | Top 5 diagnosis dirujuk per bulan, peserta aktif tanpa kunjungan, kinerja faskes |

## Aturan Bisnis Inti

### 1. Status biaya

```ts
Gratis BPJS jika:
  status_kepesertaan === "Aktif" &&
  (id_faskes_terdaftar === id_faskes_pelayanan || jenis_pelayanan === "Darurat")

Selain itu: Berbayar Mandiri
```

Implementasi: `lib/bpjsRules.ts` → `tentukanStatusBiaya()`.
Faskes pelayanan diturunkan dari dokter yang memeriksa (3NF: `kunjungan_berobat`
tidak menyimpan `id_faskes` redundan).

### 2. Diagnosis multi-ICD-10

Satu kunjungan dapat memiliki banyak diagnosis melalui tabel `detail_diagnosis`,
dengan satu diagnosis **Primer** dan sisanya **Sekunder**.

### 3. Resep multi-item & stok

`resep_obat` (header) + `detail_resep` (item). Stok berkurang saat petugas apotek
menekan **Serahkan Obat**. Status `Menunggu → Diserahkan` dijaga dalam transaksi
database dan dicek ulang dengan `FOR UPDATE`, sehingga pengurangan stok bersifat
idempoten (tidak dobel saat tombol ditekan dua kali).

### 4. Rujukan RS

Satu kunjungan maksimal satu surat rujukan (`UNIQUE id_kunjungan`). Masa berlaku
otomatis **+90 hari** dari tanggal rujukan dan tidak boleh lebih awal dari tanggal
rujukan (`CHECK`).

## Login & Peran Demo

Akses area aplikasi melalui `/login`. Setiap akun demo memiliki peran dan hak tulis
berbeda. Sesi disimpan pada cookie `demo_session` (httpOnly, berlaku 8 jam).
Tidak ada autentikasi produksi; ini murni simulasi RBAC.

| Peran | Username | Password | Fokus | Hak tulis |
| --- | --- | --- | --- | --- |
| Superadmin | `superadmin` | `bpjs123` | Semua modul | Semua |
| Admin Faskes | `admin.faskes` | `bpjs123` | Master, registrasi kunjungan | Faskes, peserta, dokter, ICD-10, obat, kunjungan |
| Dokter | `dokter` | `bpjs123` | Pemeriksaan, diagnosis, resep, rujukan | ICD-10, pemeriksaan, rujukan |
| Petugas Apotek | `apotek` | `bpjs123` | Stok & serah terima obat | Obat, serah terima resep |
| Manajemen BPJS | `manajemen` | `bpjs123` | Dashboard & laporan | Batalkan rujukan |
| Peserta (aktif) | `peserta` | `bpjs123` | Portal peserta: Budi Santoso, aktif & sudah punya faskes 1 | Simulasi pelunasan & pendaftaran faskes |
| Peserta (tunggakan) | `peserta.tunggakan` | `bpjs123` | Portal peserta: Ratna Puspita, Non-Aktif, 2 bulan tunggakan | Simulasi pelunasan & pendaftaran faskes |
| Peserta (tanpa faskes) | `peserta.faskes` | `bpjs123` | Portal peserta: Yusuf Maulana, Non-Aktif, 3 bulan tunggakan, belum punya faskes 1 | Simulasi pelunasan & pendaftaran faskes |

Menu portal peserta menyesuaikan kondisi data:

- **Ringkasan Peserta** (`/portal`) — kartu BPJS, status, kelas rawat, faskes terdaftar,
  dan riwayat kunjungan.
- **Tunggakan** (`/portal/tunggakan`) — muncul untuk peserta Non-Aktif atau yang masih
  memiliki tunggakan; menampilkan nominal iuran per kelas dan tombol pelunasan simulasi.
- **Daftar Faskes 1** (`/portal/faskes-1`) — muncul untuk peserta Non-Aktif yang belum
  terdaftar di faskes 1 mana pun.

Simulasi iuran bulanan: Kelas 1 = Rp150.000, Kelas 2 = Rp100.000, Kelas 3 = Rp35.000.
Pelunasan tunggakan hanya simulasi: tunggakan menjadi 0 dan status kepesertaan kembali
Aktif. Pendaftaran faskes 1 hanya dapat dilakukan sekali dari portal; perubahan faskes
dilakukan melalui kantor BPJS pada skenario nyata.

Tombol **Keluar** di header mengakhiri sesi dan mengembalikan Anda ke halaman login.

## Skema Database (10 Tabel)

1. `faskes_tingkat_1`
2. `peserta_bpjs` (+ `kelas_rawat` dan `tunggakan_bulan` via `ALTER TABLE`, NIK unik,
   `id_faskes_terdaftar` boleh `NULL` untuk peserta yang belum terdaftar faskes)
3. `dokter` (+ `nip` unik sebagai nomor induk pegawai)
4. `diagnosis_icd10`
5. `obat`
6. `kunjungan_berobat`
7. `detail_diagnosis` — jembatan M:N kunjungan ↔ ICD-10
8. `resep_obat` — header resep, status serah
9. `detail_resep` — jembatan M:N resep ↔ obat
10. `surat_rujukan_rs`

DDL lengkap: `database/schema.sql`. Query analitik: `database/queries.sql`.

## Struktur Proyek

```
sistem-informasi-bpjs/
├── app/
│   ├── page.tsx                 # landing page
│   ├── login/                   # portal login demo
│   ├── (app)/                   # area ber-sidebar (wajib sesi)
│   │   ├── dashboard/
│   │   ├── portal/              # portal peserta: ringkasan, tunggakan, faskes 1
│   │   ├── master/[entity]/     # CRUD generik 5 master
│   │   ├── kunjungan/[id]/      # rekam medis & pemeriksaan
│   │   ├── apotek/
│   │   ├── rujukan/
│   │   └── laporan/
│   └── api/                     # REST API
├── components/                  # AppShell, LoginForm, MasterManager, dll.
├── lib/                         # db, auth, users, rules, types, format
├── database/                    # schema.sql, queries.sql
├── scripts/                     # reset-db.mjs, check-db.mjs
└── public/images/               # aset hero & dokter
```

## Menjalankan Aplikasi

### Prasyarat

- Node.js ≥ 20.9
- MySQL 8.0+ / MariaDB 10.4+ berjalan di `127.0.0.1:3306`

### 1. Konfigurasi environment

Salin `.env.example` menjadi `.env.local` lalu sesuaikan:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=bpjs
DB_PASSWORD=bpjs123
DB_NAME=db_bpjs_rekam_medis
DB_ADMIN_USER=root
DB_ADMIN_PASSWORD=
```

`DB_ADMIN_USER` hanya dipakai `npm run db:reset` untuk membuat database/user.
Jika user MySQL Anda tidak punya hak membuat user, siapkan database dan user
secara manual lalu isi `DB_USER`/`DB_PASSWORD`.

### 2. Reset & seed database

```bash
npm install
npm run db:reset
npm run db:check
```

Perintah ini membuat database `db_bpjs_rekam_medis`, menerapkan 10 tabel, dan
mengisi data dummy (6 faskes, 18 peserta, 12 dokter, 18 ICD-10, 16 obat,
26 kunjungan, resep, dan rujukan). Tiga peserta dummy disiapkan khusus untuk
skenario portal: satu aktif, satu Non-Aktif dengan tunggakan, dan satu Non-Aktif
yang belum memiliki faskes 1.

### 3. Jalankan

```bash
npm run dev     # http://localhost:3000
npm run build   # verifikasi produksi
npm start       # server produksi
```

Buka `http://localhost:3000/login`, pilih salah satu akun demo (klik kartu akun untuk
mengisi otomatis), lalu masuk. Password semua akun demo: `bpjs123`.

## Ringkasan API

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/dashboard` | KPI & ringkasan bulan berjalan |
| GET | `/api/options` | Opsi faskes, dokter, ICD-10, obat, peserta |
| GET/POST | `/api/master/[entity]` | List & create master |
| PATCH/DELETE | `/api/master/[entity]/[id]` | Update & delete master |
| GET/POST | `/api/kunjungan` | List & registrasi kunjungan |
| GET/POST | `/api/kunjungan/[id]` | Detail rekam medis & simpan pemeriksaan |
| GET/POST | `/api/apotek` | List resep & serah terima obat |
| GET/DELETE | `/api/rujukan` | List & batalkan rujukan |
| GET | `/api/laporan?bulan=YYYY-MM` | Laporan analitik bulanan |
| POST | `/api/auth/login` | Masuk dengan akun demo |
| POST | `/api/auth/logout` | Keluar & hapus sesi |

## Catatan Teknis

- Koneksi MySQL memakai `mysql2/promise` connection pool (`lib/db.ts`).
- Transaksi dipakai untuk simpan pemeriksaan dan serah terima obat.
- Login demo memakai cookie sesi `httpOnly`; seluruh endpoint data menolak request
  tanpa sesi (401) dan hak tulis tetap divalidasi per peran (403). Sesi peserta
  hanya boleh mengakses halaman `/portal`; seluruh API operasional petugas
  menolak peran `peserta`.
- Aksi peserta (pelunasan tunggakan dan pendaftaran faskes 1) dijalankan sebagai
  server action dengan pemeriksaan sesi; ID peserta tidak diambil dari input klien.
- Tanggal disimpan sebagai `DATETIME`/`DATE`; pool memakai `dateStrings: true`
  untuk menghindari pergeseran zona waktu.
- Halaman laporan dan surat rujukan memiliki gaya cetak A4 (`@media print`).
- `mysql2` memerlukan `allowPublicKeyRetrieval` untuk autentikasi
  `caching_sha2_password` pada koneksi lokal tanpa TLS.

## Disclaimer

> Aplikasi ini adalah **prototipe/simulasi** untuk pembelajaran dan portofolio.
> Tidak terafiliasi dengan BPJS Kesehatan. Seluruh nama peserta, dokter, faskes,
> nomor kartu, diagnosis, resep, dan rujukan adalah **data dummy**. Jangan
> menggunakan aplikasi ini untuk pelayanan atau klaim sesungguhnya.

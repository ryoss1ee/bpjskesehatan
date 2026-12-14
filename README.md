# JKN Digital Health Service

Website **simulasi** layanan kesehatan berbasis blueprint `Blueprint_Website_JKN_Digital.pdf`, dengan entitas klinis lengkap, tiga aturan bisnis wajib, dan dua kueri target.

> ⚠️ **Bukan produk resmi BPJS Kesehatan.** Seluruh data adalah dummy dan tidak terhubung dengan sistem BPJS Kesehatan. QR kartu digital, nomor VA, dan surat rujukan hanya untuk identifikasi internal prototipe.

## Tech stack

| Lapisan | Teknologi |
|---|---|
| Frontend | React 18 + Vite, CSS design-token, React Router, Lucide, qrcode.react |
| Backend | Node.js + Express, JWT, password hashing `scrypt`, RBAC (`peserta` / `admin`) |
| Database | **MySQL 8 / MariaDB** dengan driver `mysql2/promise`, koneksi pool, transaksi InnoDB |
| Konfigurasi | `.env` via `dotenv` (host, port, user, password, database, JWT secret) |
| Testing | `backend/tests/smoke-test.mjs` |

Tidak lagi menggunakan SQLite / `node:sqlite`.

## Menjalankan aplikasi

### 1. Dependensi

```bash
npm run install:all
```

### 2. Konfigurasi database

File `.env` sudah dibuat untuk instance lokal:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=jkn
DB_PASSWORD=jknpass
DB_NAME=jkn_digital
JWT_SECRET=jkn-digital-demo-secret-ganti-di-production
PORT=4000
```

Untuk komputer lain, salin `.env.example` menjadi `.env`, lalu sesuaikan. Backend otomatis membuat database bila belum ada.

Instance MySQL lokal prototipe berada di `C:\BPJS\mysql-data` dengan konfigurasi `C:\BPJS\mysql\my.ini`. MySQL **tidak** dipasang sebagai Windows service; launcher `scripts/server.ps1` akan menyalakannya otomatis bila port 3306 belum aktif.

### 3. Isi data dummy

```bash
npm run reset:db
```

Perintah ini menghapus dan membuat ulang 26 tabel MySQL serta mengisi data dummy:
`17 peserta, 10 faskes, 12 dokter, 15 kunjungan bulan ini, 8 rujukan bulan ini`.

### 4. Jalankan server

```bash
# Disarankan: menyalakan MySQL + API sekaligus, tahan terhadap timeout sesi
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/server.ps1 start

# Cek status
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/server.ps1 status

# Restart / hentikan
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/server.ps1 restart
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/server.ps1 stop
```

Buka `http://localhost:4000`.

Alternatif pengembangan:

```bash
npm run dev          # backend, menganggap MySQL sudah aktif
npm run dev:frontend # Vite di http://localhost:5173 (proxy /api ke :4000)
npm start            # API + frontend build, menganggap MySQL sudah aktif
```

Akun demo:

| Role | Username | Password |
|---|---|---|
| Peserta | `peserta1` … `peserta11` | `peserta123` |
| Admin | `admin` | `admin123` |

## Fitur utama

### Peserta
- Login/registrasi, dashboard, profil & keluarga, kartu digital dengan QR dummy (cetak/PDF).
- Pencarian faskes & dokter + filter kategori/kota + tautan peta OpenStreetMap.
- Pendaftaran antrean online (nomor antrean otomatis, batal antrean).
- Kunjungan berobat: **banyak diagnosis ICD-10** dan **resep dengan banyak obat** dalam satu kunjungan.
- Surat rujukan rumah sakit yang diterbitkan otomatis oleh sistem (dapat dicetak).
- Tagihan/VA simulasi, riwayat pembayaran, pengaduan, artikel edukasi.

### Admin
- Dashboard statistik & tren kunjungan.
- Laporan **5 diagnosis terbanyak yang dirujuk ke RS pada bulan tertentu** (`INNER JOIN`, `COUNT()`, `ORDER BY`).
- Laporan **peserta aktif yang belum pernah kunjungan** (`NOT EXISTS`).
- Manajemen peserta, data master (faskes, dokter, ICD-10, obat), antrean, pengaduan, dan audit log.

## Aturan bisnis

1. **Faskes wajib & gratis.** `POST /api/visits` dan `POST /api/queues` menolak kunjungan non-darurat di luar `registered_faskes_id` peserta (HTTP 422). Kunjungan di faskes terdaftar berflag `is_free = 1`. Flag `is_emergency = true` mengizinkan faskes/RS lain dengan `is_free = 0`.
2. **Multi-diagnosis & multi-obat.** `visit_diagnoses` (N:M kunjungan ↔ ICD-10) dan `prescriptions` + `prescription_items` (resep ↔ obat). Satu kunjungan dapat memiliki beberapa diagnosis dan item resep.
3. **Rujukan otomatis.** `referral` / `needs_referral` membuat nomor `RJ-YYYYMM-NNN`, memvalidasi RS tujuan, dan mengubah status kunjungan menjadi `dirujuk`.

Detail: [`docs/business-rules.md`](docs/business-rules.md).

## Kueri target

| Kueri | SQL MySQL | Padanan DQL |
|---|---|---|
| 5 diagnosis terbanyak dirujuk ke RS pada bulan tertentu | [`database/queries.sql`](database/queries.sql), `backend/src/dql/queries.js` | [`docs/dql-queries.md`](docs/dql-queries.md) |
| Peserta aktif tanpa kunjungan sama sekali | [`database/queries.sql`](database/queries.sql), `backend/src/dql/queries.js` | [`docs/dql-queries.md`](docs/dql-queries.md) |

Endpoint:
- `GET /api/admin/reports/top-referred-diagnoses?month=YYYY-MM`
- `GET /api/admin/reports/active-without-visit`

> `database/queries.sql` memakai variabel `@start` / `@end` agar bisa dijalankan langsung di klien MySQL. Backend memakai placeholder `?` yang sama secara semantik. Kueri DQL/Doctrine disediakan sebagai padanan akademik karena runtime aplikasi berbasis Node, bukan PHP/Doctrine.

## Struktur proyek

```text
.
├── backend/
│   ├── src/
│   │   ├── app.js           # Express API + static frontend
│   │   ├── db.js            # pool MySQL, helper async, transaksi, schema runner
│   │   ├── seed.js          # data dummy
│   │   ├── auth.js          # hash, JWT, RBAC, audit
│   │   ├── dql/queries.js   # SQL target + padanan DQL
│   │   ├── routes/          # auth, lookups, participants, visits, dll.
│   │   ├── services/visitService.js
│   │   └── utils/
│   └── tests/smoke-test.mjs
├── database/
│   ├── schema.sql           # 26 tabel MySQL/InnoDB
│   ├── queries.sql          # 2 kueri target
├── frontend/src/
├── docs/
├── mysql/
│   ├── my.ini               # konfigurasi MySQL lokal
│   ├── error.log
│   └── mysqld.pid
├── mysql-data/              # data file InnoDB (di-gitignore)
├── scripts/server.ps1       # launcher MySQL + API
└── .env
```

## Pengujian

Dengan MySQL dan backend berjalan:

```bash
node backend/tests/smoke-test.mjs
```

Smoke test memverifikasi login, lookup, penolakan pelanggaran aturan faskes, pengecualian darurat, multi-diagnosis, multi-obat, penerbitan rujukan, dan kedua kueri target.

## Keamanan & privasi

- Password di-hash dengan `scrypt` + salt acak; token JWT berlaku 7 hari.
- RBAC: peserta hanya dapat mengakses data medisnya sendiri; admin dapat mengakses semua data.
- Audit log untuk aksi penting.
- Kredensial database dan JWT secret dibaca dari `.env`, bukan kode sumber.
- Untuk produksi: gunakan HTTPS, user database dengan hak minimum, secret acak, backup, dan kebijakan perlindungan data pribadi yang sesuai.

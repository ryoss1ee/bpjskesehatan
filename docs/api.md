# Ringkasan API

Base URL: `http://localhost:4000/api`. Semua respons berbentuk `{ success, message, data }`.
Endpoint selain `/auth/login`, `/auth/register`, dan `/lookups/*` memerlukan header `Authorization: Bearer <token>`.

## Autentikasi

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/auth/login` | Login `username` atau `email` + `password` |
| POST | `/auth/register` | Registrasi peserta baru (data dummy) |
| GET | `/auth/me` | Akun + data peserta yang sedang login |

## Lookup (publik)

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/lookups/facilities?q=&category=&city=&faskes1=1` | Cari faskes |
| GET | `/lookups/facilities/:id` | Detail faskes + dokter |
| GET | `/lookups/doctors?q=&facility_id=&poli_id=` | Daftar dokter |
| GET | `/lookups/poli` | Daftar poli |
| GET | `/lookups/icd10?q=` | Daftar kode ICD-10 |
| GET | `/lookups/medicines?q=` | Daftar obat |
| GET | `/lookups/schedules/:doctorId` | Jadwal praktik dokter |
| GET | `/lookups/articles` | Artikel/edukasi |

## Peserta

| Method | Endpoint | Hak | Keterangan |
|---|---|---|---|
| GET | `/participants/me` | peserta | Data kepesertaan sendiri |
| GET | `/participants/:id` | peserta/admin | Detail peserta |
| GET | `/participants/:id/family` | peserta/admin | Anggota keluarga |
| GET | `/participants` | admin | Semua peserta |
| POST | `/participants` | admin | Tambah peserta |
| PATCH | `/participants/:id/status` | admin | Aktif / nonaktif |

## Antrean

| Method | Endpoint | Hak | Keterangan |
|---|---|---|---|
| GET | `/queues` | peserta/admin | Antrean (peserta hanya melihat sendiri) |
| POST | `/queues` | peserta/admin | Buat antrean; validasi aturan faskes |
| PATCH | `/queues/:id/status` | admin | `menunggu`/`dipanggil`/`selesai`/`batal` |
| DELETE | `/queues/:id` | peserta/admin | Batalkan antrean |

## Kunjungan, resep, rujukan

| Method | Endpoint | Hak | Keterangan |
|---|---|---|---|
| GET | `/visits` | peserta/admin | Riwayat kunjungan + ringkasan jumlah diagnosis/resep/rujukan |
| GET | `/visits/:id` | peserta/admin | Detail diagnosis & item resep |
| POST | `/visits` | peserta/admin | Buat kunjungan (multi-diagnosis, resep, rujukan otomatis) |
| POST | `/visits/:id/referral` | peserta/admin | Terbitkan rujukan susulan |
| GET | `/referrals` | peserta/admin | Surat rujukan |
| GET | `/referrals/:id` | peserta/admin | Detail surat + daftar diagnosis |
| PATCH | `/referrals/:id/status` | admin | `diterbitkan`/`diterima`/`selesai` |

## Pembayaran & pengaduan

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/payments` | Tagihan (VA simulasi) |
| GET | `/payments/history` | Riwayat pembayaran |
| GET | `/payments/:id` | Detail tagihan |
| GET | `/complaints` | Pengaduan |
| POST | `/complaints` | Buat pengaduan |
| PATCH | `/complaints/:id/status` | Admin: perbarui status + tanggapan |
| GET | `/complaints/notifications` | Notifikasi akun |
| PATCH | `/complaints/notifications/:id/read` | Tandai dibaca |

## Admin & laporan

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/admin/stats` | KPI dashboard + tren bulanan |
| GET | `/admin/reports/top-referred-diagnoses?month=YYYY-MM` | **Target kueri 1** (INNER JOIN, COUNT, ORDER BY) |
| GET | `/admin/reports/active-without-visit` | **Target kueri 2** (NOT EXISTS) |
| GET | `/admin/audit-logs` | Audit log |
| POST | `/admin/:entity` | Tambah `facilities`/`doctors`/`icd10`/`medicines` |
| PATCH | `/admin/:entity/:id` | Ubah data master |
| DELETE | `/admin/:entity/:id` | Hapus data master (gagal bila masih dipakai) |

## Contoh error validasi aturan bisnis

```json
{
  "success": false,
  "message": "Aturan faskes: peserta terdaftar di Puskesmas Jatinegara. Silakan berobat di faskes tersebut atau gunakan flag darurat."
}
```

Status code yang sering dipakai: `401` (belum login), `403` (role/akses), `404` (data tidak ada), `409` (duplikat/konflik), `422` (validasi aturan bisnis).

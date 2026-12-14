# Aturan Bisnis — Implementasi Teknis

## 1. Peserta wajib berobat gratis di faskes tingkat 1 terdaftar, kecuali darurat

**Implementasi:** `backend/src/services/visitService.js` → `assertFaskesRule()`, dipakai oleh:

- `POST /api/visits` (kunjungan berobat)
- `POST /api/queues` (pendaftaran antrean)

**Logika:**

```
JIKA is_emergency = 0:
    faskes harus ber-category faskes1 DAN id = participants.registered_faskes_id
    jika tidak -> HTTP 422
    is_free = 1, service_cost = 0
JIKA is_emergency = 1:
    faskes boleh berbeda (mis. IGD RS)
    is_free = 0, service_cost = nilai input (default 0)
```

Pesan error juga menyebut nama faskes terdaftar peserta agar use case jelas.

**Contoh penolakan (smoke test):**

```
POST /api/visits
{
  "participant_id": 1,
  "facility_id": 7,          // RS, bukan faskes terdaftar
  "diagnosis_codes": ["A09"]
}
-> 422 Aturan faskes: peserta terdaftar di Puskesmas Jatinegara...
```

**Contoh pengecualian darurat:**

```
POST /api/visits
{
  "participant_id": 1,
  "facility_id": 7,
  "is_emergency": true,
  "diagnosis_codes": ["A09"]
}
-> 201, is_free = 0
```

## 2. Satu kunjungan dapat menghasilkan lebih dari satu diagnosis ICD-10 dan resep obat

**Model relasional:**

```
visits 1 ─── N visit_diagnoses N ─── 1 icd10_codes
visits 1 ─── N prescriptions   N ─── 1 medicines  (melalui prescription_items)
```

- `visit_diagnoses` memiliki `UNIQUE(visit_id, icd10_id)` dan kolom `diagnosis_order` (`utama`/`sekunder`).
- `prescription_items` memiliki `UNIQUE(prescription_id, medicine_id)` serta dosis, frekuensi, dan lama hari.
- Endpoint menerima `diagnosis_codes: ["J06.9","R50.9"]` dan `prescriptions: [{ items: [...] }]`.
- Validasi: minimal satu diagnosis; kode ICD-10 dan id obat harus ada di master data.
- Semua insert dibungkus satu transaksi InnoDB (`START TRANSACTION` / `COMMIT` / `ROLLBACK`) pada satu koneksi MySQL; helper `dbAll`/`dbGet`/`dbRun` otomatis memakai koneksi transaksi yang sama.

## 3. Sistem menerbitkan surat rujukan RS apabila kasus tidak dapat ditangani di faskes 1

**Implementasi:** `issueReferral()` di `backend/src/services/visitService.js`.

- Dipicu oleh `referral` (objek) atau `needs_referral: true` saat `POST /api/visits`.
- Juga tersedia `POST /api/visits/:id/referral` untuk penerbitan susulan.
- Nomor dibuat otomatis: `RJ-YYYYMM-NNN` (urutan per bulan).
- Validasi: `to_facility_id` harus tabel `health_facilities` dengan `category = 'rs'`.
- Status kunjungan berubah menjadi `dirujuk`.
- Surat dapat dilihat dan dicetak di halaman **Surat Rujukan** (`/referrals`).

**Contoh payload:**

```json
{
  "participant_id": 1,
  "facility_id": 1,
  "visit_date": "2026-11-25",
  "complaint": "Sesak napas berulang",
  "diagnosis_codes": ["J45.9", "J06.9"],
  "prescriptions": [{ "items": [{ "medicine_id": 5, "quantity": 10 }] }],
  "referral": {
    "to_facility_id": 8,
    "reason": "Serangan asma berulang, perlu rawat inap"
  }
}
```

**Hasil:** satu kunjungan, dua diagnosis, satu resep, satu surat rujukan dengan nomor otomatis.

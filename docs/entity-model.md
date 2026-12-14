# Model Data / ERD (termasuk entitas tambahan)

Blueprint memuat 19 tabel awal. Proyek ini mempertahankan tabel-tabel tersebut dan menambahkan 4 tabel klinis wajib: `visits`, `visit_diagnoses`, `prescriptions`, `prescription_items`, `referrals`, `icd10_codes`, `medicines` (sebagian sudah merupakan turunan langsung dari permintaan entitas).

## Entitas utama yang diminta

| No | Entitas | Tabel | Relasi kunci |
|---|---|---|---|
| 1 | Peserta BPJS | `participants` | `user_id`, `registered_faskes_id` → `health_facilities` |
| 2 | Faskes tingkat 1 | `health_facilities` (`category='faskes1'`) | 1:N `doctors`, 1:N `queues`, 1:N `visits` |
| 3 | Dokter | `doctors` | N:1 `health_facilities`, N:1 `poli`, 1:N `doctor_schedules` |
| 4 | Kunjungan berobat | `visits` | N:1 `participants`, N:1 `health_facilities`, 1:N `visit_diagnoses`, 1:N `prescriptions`, 1:1 `referrals` |
| 5 | Diagnosis ICD-10 | `icd10_codes` + `visit_diagnoses` | N:M `visits` ↔ `icd10_codes` |
| 6 | Obat | `medicines` | 1:N `prescription_items` |
| 7 | Resep obat | `prescriptions` + `prescription_items` | N:1 `visits`, N:M `prescriptions` ↔ `medicines` |
| 8 | Surat rujukan RS | `referrals` | 1:1 `visits`, N:1 `participants`, N:1 faskes asal & RS tujuan |

## Diagram relasi inti (ringkas)

```
roles 1 ── N users 1 ── 0..1 participants 1 ── N family_members
                                  │
                                  ├── N queues ── N health_facilities
                                  ├── N payments ── N payment_history
                                  ├── N complaints
                                  ├── N visits ── N visit_diagnoses ── N icd10_codes
                                  │       ├── N prescriptions ── N prescription_items ── N medicines
                                  │       └── 0..1 referrals ── N health_facilities (RS tujuan)
                                  └── N notifications (via users)

poli 1 ── N doctors 1 ── N doctor_schedules ; doctors N ── 1 health_facilities
```

## Kardinalitas penting

- Satu **kunjungan** → **banyak** diagnosis ICD-10 (tabel `visit_diagnoses`).
- Satu **kunjungan** → **banyak** resep; satu **resep** → **banyak** obat (`prescription_items`).
- Satu **kunjungan** → **maksimal satu** surat rujukan (`UNIQUE(visit_id)` pada `referrals`).
- Satu **peserta** → satu faskes tingkat 1 terdaftar (`registered_faskes_id`).
- Peserta aktif **tanpa baris di `visits`** menjadi hasil kueri `NOT EXISTS`.

## Daftar lengkap tabel

`users`, `roles`, `participants`, `family_members`, `health_facilities`, `doctors`, `poli`, `doctor_schedules`, `queues`, `payments`, `payment_history`, `virtual_accounts`, `screenings`, `consultations`, `complaints`, `notifications`, `articles`, `surgery_schedules`, **`icd10_codes`**, **`visits`** *(menggantikan konsep `medical_records`)*, **`visit_diagnoses`**, **`prescriptions`**, **`prescription_items`**, **`referrals`**, **`audit_logs`**. Nomor VA simulasi juga tersedia sebagai kolom `va_number` pada `payments`.

Skema lengkap: [`database/schema.sql`](../database/schema.sql).

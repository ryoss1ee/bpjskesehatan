# Kueri Target — SQL MySQL (dieksekusi) dan DQL (padanan Doctrine ORM)

Runtime aplikasi menggunakan **Node.js + MySQL 8 / MariaDB** melalui `mysql2/promise`, sehingga yang dijalankan backend adalah SQL. Karena spesifikasi meminta **DQL**, berikut padanan dalam **Doctrine Query Language** (gaya ORM PHP/Symfony/Laravel-Doctrine) untuk kedua kueri tersebut. Keduanya memakai klausa yang diminta: `INNER JOIN`, `COUNT()`, `ORDER BY`, dan `NOT EXISTS`.

---

## Kueri 1 — 5 diagnosis terbanyak yang dirujuk ke RS pada bulan tertentu

### SQL MySQL — dieksekusi oleh backend

File: `database/queries.sql` dan `backend/src/dql/queries.js` (`SQL_TOP_REFERRED_DIAGNOSES`).

Versi backend memakai placeholder `?`, dipanggil dengan `[start, end]`:

```sql
SELECT
    d.code AS icd10_code,
    d.name AS diagnosis_name,
    d.category AS category,
    COUNT(vd.id) AS total_rujukan
FROM referrals r
INNER JOIN visits v            ON v.id = r.visit_id
INNER JOIN visit_diagnoses vd  ON vd.visit_id = v.id
INNER JOIN icd10_codes d       ON d.id = vd.icd10_id
INNER JOIN health_facilities f ON f.id = r.to_facility_id
WHERE r.issue_date >= ?
  AND r.issue_date <  ?
  AND f.category = 'rs'
GROUP BY d.id, d.code, d.name, d.category
ORDER BY total_rujukan DESC, d.code ASC
LIMIT 5;
```

Versi `database/queries.sql` memakai `@start` / `@end` agar bisa langsung dijalankan di klien MySQL:

```sql
SET @start = '2026-11-01';
SET @end   = '2026-12-01';
```

### DQL — padanan Doctrine ORM

```php
SELECT d.code, d.name, COUNT(vd.id) AS total_rujukan
FROM App\Entity\VisitDiagnosis vd
INNER JOIN vd.visit v
INNER JOIN v.icd10 d
INNER JOIN App\Entity\Referral r WITH r.visit = v
INNER JOIN r.toFacility f
WHERE r.issueDate >= :start
  AND r.issueDate < :end
  AND f.category = 'rs'
GROUP BY d.id, d.code, d.name
ORDER BY total_rujukan DESC, d.code ASC
```

Dengan QueryBuilder:

```php
$qb->select('d.code, d.name, COUNT(vd.id) AS total_rujukan')
   ->from(VisitDiagnosis::class, 'vd')
   ->innerJoin('vd.visit', 'v')
   ->innerJoin('v.icd10', 'd')
   ->innerJoin(Referral::class, 'r', Join::WITH, 'r.visit = v')
   ->innerJoin('r.toFacility', 'f')
   ->where('r.issueDate >= :start AND r.issueDate < :end')
   ->andWhere('f.category = :rs')
   ->groupBy('d.id, d.code, d.name')
   ->orderBy('total_rujukan', 'DESC')
   ->addOrderBy('d.code', 'ASC')
   ->setMaxResults(5);
```

**Endpoint:** `GET /api/admin/reports/top-referred-diagnoses?month=2026-11`

---

## Kueri 2 — Peserta BPJS aktif yang belum pernah kunjungan berobat sama sekali

### SQL MySQL — dieksekusi oleh backend

File: `database/queries.sql` dan `backend/src/dql/queries.js` (`SQL_ACTIVE_PARTICIPANTS_WITHOUT_VISIT`).

```sql
SELECT
    p.id,
    p.number AS nomor_peserta,
    p.name AS nama,
    p.membership_type AS jenis_peserta,
    f.name AS faskes_terdaftar
FROM participants p
LEFT JOIN health_facilities f ON f.id = p.registered_faskes_id
WHERE p.status = 'aktif'
  AND NOT EXISTS (
      SELECT 1
      FROM visits v
      WHERE v.participant_id = p.id
  )
ORDER BY p.name ASC;
```

### DQL — padanan Doctrine ORM

```php
SELECT p.id, p.number, p.name, p.status
FROM App\Entity\Participant p
WHERE p.status = 'aktif'
  AND NOT EXISTS (
      SELECT v.id
      FROM App\Entity\Visit v
      WHERE v.participant = p
  )
ORDER BY p.name ASC
```

Alternatif bila `NOT EXISTS` tidak didukung versi Doctrine tertentu (semantically setara):

```php
SELECT p.id, p.number, p.name
FROM App\Entity\Participant p
LEFT JOIN p.visits v
WHERE p.status = 'aktif' AND v.id IS NULL
ORDER BY p.name ASC
```

**Endpoint:** `GET /api/admin/reports/active-without-visit`

---

## Catatan pemetaan entitas

| SQL table | Doctrine entity |
|---|---|
| `referrals` | `App\Entity\Referral` (`visit`, `participant`, `toFacility`) |
| `visits` | `App\Entity\Visit` (`participant`, `facility`, `doctor`) |
| `visit_diagnoses` | `App\Entity\VisitDiagnosis` (`visit`, `icd10`) |
| `icd10_codes` | `App\Entity\Icd10Code` |
| `health_facilities` | `App\Entity\HealthFacility` |
| `participants` | `App\Entity\Participant` |

Kedua kueri dapat dilihat langsung di UI: **Admin → Manajemen & Laporan → Laporan Kueri**, lalu klik *"Lihat kueri (SQL + DQL)"*.

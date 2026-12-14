-- =====================================================================
-- SISTEM INFORMASI PELAYANAN BPJS & REKAM MEDIS
-- Skema MySQL 8.0+ / MariaDB 10.4+ — 10 tabel fisik 3NF
-- Seluruh data yang diisi adalah DUMMY untuk prototipe akademik.
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS surat_rujukan_rs;
DROP TABLE IF EXISTS detail_resep;
DROP TABLE IF EXISTS resep_obat;
DROP TABLE IF EXISTS detail_diagnosis;
DROP TABLE IF EXISTS kunjungan_berobat;
DROP TABLE IF EXISTS obat;
DROP TABLE IF EXISTS diagnosis_icd10;
DROP TABLE IF EXISTS dokter;
DROP TABLE IF EXISTS peserta_bpjs;
DROP TABLE IF EXISTS faskes_tingkat_1;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Master faskes tingkat 1 -----------------------------------------
CREATE TABLE faskes_tingkat_1 (
    id_faskes       INT NOT NULL AUTO_INCREMENT,
    kode_faskes     VARCHAR(15) NOT NULL,
    nama_faskes     VARCHAR(100) NOT NULL,
    jenis_faskes    ENUM('Puskesmas', 'Klinik Pratama', 'Dokter Praktik Perorangan') NOT NULL,
    alamat_faskes   TEXT NOT NULL,
    kota_kabupaten  VARCHAR(60) NOT NULL,
    no_telp_faskes  VARCHAR(20) NOT NULL,
    CONSTRAINT pk_faskes PRIMARY KEY (id_faskes),
    CONSTRAINT uq_kode_faskes UNIQUE (kode_faskes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Master peserta BPJS ----------------------------------------------
CREATE TABLE peserta_bpjs (
    no_kartu_bpjs       VARCHAR(16) NOT NULL,
    nik                 VARCHAR(16) NOT NULL,
    nama_peserta        VARCHAR(100) NOT NULL,
    tgl_lahir           DATE NOT NULL,
    jenis_kelamin       ENUM('L', 'P') NOT NULL,
    alamat_peserta      TEXT NOT NULL,
    no_telp_peserta     VARCHAR(20) NOT NULL,
    status_kepesertaan  ENUM('Aktif', 'Non-Aktif') NOT NULL DEFAULT 'Aktif',
    id_faskes_terdaftar INT NULL,
    CONSTRAINT pk_peserta PRIMARY KEY (no_kartu_bpjs),
    CONSTRAINT uq_peserta_nik UNIQUE (nik),
    CONSTRAINT fk_peserta_faskes FOREIGN KEY (id_faskes_terdaftar)
        REFERENCES faskes_tingkat_1(id_faskes)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Master dokter ----------------------------------------------------
CREATE TABLE dokter (
    id_dokter       INT NOT NULL AUTO_INCREMENT,
    sip_dokter      VARCHAR(30) NOT NULL,
    nip             VARCHAR(20) NOT NULL,
    nama_dokter     VARCHAR(100) NOT NULL,
    spesialisasi    VARCHAR(50) NOT NULL DEFAULT 'Dokter Umum',
    no_telp_dokter  VARCHAR(20) NOT NULL,
    id_faskes       INT NOT NULL,
    CONSTRAINT pk_dokter PRIMARY KEY (id_dokter),
    CONSTRAINT uq_dokter_sip UNIQUE (sip_dokter),
    CONSTRAINT uq_dokter_nip UNIQUE (nip),
    CONSTRAINT fk_dokter_faskes FOREIGN KEY (id_faskes)
        REFERENCES faskes_tingkat_1(id_faskes)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Master diagnosis ICD-10 -----------------------------------------
CREATE TABLE diagnosis_icd10 (
    kode_icd10          VARCHAR(10) NOT NULL,
    nama_penyakit       VARCHAR(150) NOT NULL,
    kategori_penyakit   VARCHAR(60) NOT NULL,
    CONSTRAINT pk_diagnosis PRIMARY KEY (kode_icd10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Master obat ------------------------------------------------------
CREATE TABLE obat (
    kode_obat       VARCHAR(15) NOT NULL,
    nama_obat       VARCHAR(100) NOT NULL,
    bentuk_sediaan  VARCHAR(30) NOT NULL,
    satuan          VARCHAR(20) NOT NULL,
    stok            INT NOT NULL,
    ditanggung_bpjs ENUM('Ya', 'Tidak') NOT NULL DEFAULT 'Ya',
    CONSTRAINT pk_obat PRIMARY KEY (kode_obat),
    CONSTRAINT chk_obat_stok CHECK (stok >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Transaksi kunjungan berobat (3NF, tanpa id_faskes redundan) ------
CREATE TABLE kunjungan_berobat (
    id_kunjungan    INT NOT NULL AUTO_INCREMENT,
    no_kartu_bpjs   VARCHAR(16) NOT NULL,
    id_dokter       INT NOT NULL,
    tgl_kunjungan   DATETIME NOT NULL,
    keluhan_utama   TEXT NOT NULL,
    jenis_pelayanan ENUM('Reguler', 'Darurat') NOT NULL DEFAULT 'Reguler',
    status_biaya    ENUM('Gratis BPJS', 'Berbayar Mandiri') NOT NULL DEFAULT 'Gratis BPJS',
    tindak_lanjut   ENUM('Selesai', 'Rujuk RS') NOT NULL DEFAULT 'Selesai',
    CONSTRAINT pk_kunjungan PRIMARY KEY (id_kunjungan),
    CONSTRAINT fk_kunjungan_peserta FOREIGN KEY (no_kartu_bpjs)
        REFERENCES peserta_bpjs(no_kartu_bpjs)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_kunjungan_dokter FOREIGN KEY (id_dokter)
        REFERENCES dokter(id_dokter)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Jembatan M:N kunjungan dengan ICD-10 -----------------------------
CREATE TABLE detail_diagnosis (
    id_detail_diag  INT NOT NULL AUTO_INCREMENT,
    id_kunjungan    INT NOT NULL,
    kode_icd10      VARCHAR(10) NOT NULL,
    jenis_diagnosis ENUM('Primer', 'Sekunder') NOT NULL,
    catatan_klinis  TEXT,
    CONSTRAINT pk_detail_diag PRIMARY KEY (id_detail_diag),
    CONSTRAINT uq_kunjungan_icd10 UNIQUE (id_kunjungan, kode_icd10),
    CONSTRAINT fk_detdiag_kunjungan FOREIGN KEY (id_kunjungan)
        REFERENCES kunjungan_berobat(id_kunjungan)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_detdiag_icd10 FOREIGN KEY (kode_icd10)
        REFERENCES diagnosis_icd10(kode_icd10)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Header resep obat (1 kunjungan : 0..1 resep) ----------------------
CREATE TABLE resep_obat (
    id_resep        INT NOT NULL AUTO_INCREMENT,
    id_kunjungan    INT NOT NULL,
    tgl_resep       DATE NOT NULL,
    catatan_resep   TEXT,
    status_serah    ENUM('Menunggu', 'Diserahkan') NOT NULL DEFAULT 'Menunggu',
    diserahkan_pada DATETIME NULL,
    CONSTRAINT pk_resep PRIMARY KEY (id_resep),
    CONSTRAINT uq_resep_kunjungan UNIQUE (id_kunjungan),
    CONSTRAINT fk_resep_kunjungan FOREIGN KEY (id_kunjungan)
        REFERENCES kunjungan_berobat(id_kunjungan)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Jembatan M:N resep dengan obat -----------------------------------
CREATE TABLE detail_resep (
    id_detail_resep     INT NOT NULL AUTO_INCREMENT,
    id_resep            INT NOT NULL,
    kode_obat           VARCHAR(15) NOT NULL,
    jumlah_obat         INT NOT NULL,
    dosis_aturan_pakai  VARCHAR(80) NOT NULL,
    CONSTRAINT pk_detail_resep PRIMARY KEY (id_detail_resep),
    CONSTRAINT uq_resep_obat UNIQUE (id_resep, kode_obat),
    CONSTRAINT chk_detail_resep_jumlah CHECK (jumlah_obat > 0),
    CONSTRAINT fk_detresep_resep FOREIGN KEY (id_resep)
        REFERENCES resep_obat(id_resep)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_detresep_obat FOREIGN KEY (kode_obat)
        REFERENCES obat(kode_obat)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Surat rujukan RS (1 kunjungan : 0..1 surat) ---------------------
CREATE TABLE surat_rujukan_rs (
    no_rujukan          VARCHAR(25) NOT NULL,
    id_kunjungan        INT NOT NULL,
    kode_icd10_rujukan  VARCHAR(10) NOT NULL,
    nama_rs_tujuan      VARCHAR(100) NOT NULL,
    poli_tujuan         VARCHAR(60) NOT NULL,
    tgl_rujukan         DATE NOT NULL,
    masa_berlaku        DATE NOT NULL,
    alasan_rujukan      TEXT NOT NULL,
    CONSTRAINT pk_rujukan PRIMARY KEY (no_rujukan),
    CONSTRAINT uq_rujukan_kunjungan UNIQUE (id_kunjungan),
    CONSTRAINT chk_rujukan_tanggal CHECK (masa_berlaku >= tgl_rujukan),
    CONSTRAINT fk_rujukan_kunjungan FOREIGN KEY (id_kunjungan)
        REFERENCES kunjungan_berobat(id_kunjungan)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_rujukan_icd10 FOREIGN KEY (kode_icd10_rujukan)
        REFERENCES diagnosis_icd10(kode_icd10)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2 perintah ALTER TABLE wajib sesuai Tahap 4 -------------------------
ALTER TABLE peserta_bpjs
    ADD COLUMN kelas_rawat ENUM('1', '2', '3') NOT NULL DEFAULT '3'
        AFTER status_kepesertaan,
    ADD COLUMN tunggakan_bulan TINYINT UNSIGNED NOT NULL DEFAULT 0
        AFTER kelas_rawat,
    MODIFY COLUMN id_faskes_terdaftar INT NULL;

ALTER TABLE surat_rujukan_rs
    MODIFY COLUMN poli_tujuan VARCHAR(100) NOT NULL;

-- Index pendukung query analitik & pencarian --------------------------
CREATE INDEX idx_peserta_faskes ON peserta_bpjs(id_faskes_terdaftar);
CREATE INDEX idx_peserta_status ON peserta_bpjs(status_kepesertaan);
CREATE INDEX idx_dokter_faskes ON dokter(id_faskes);
CREATE INDEX idx_kunjungan_peserta ON kunjungan_berobat(no_kartu_bpjs);
CREATE INDEX idx_kunjungan_dokter ON kunjungan_berobat(id_dokter);
CREATE INDEX idx_kunjungan_tgl ON kunjungan_berobat(tgl_kunjungan);
CREATE INDEX idx_detail_diag_icd ON detail_diagnosis(kode_icd10);
CREATE INDEX idx_detail_resep_obat ON detail_resep(kode_obat);
CREATE INDEX idx_resep_tgl ON resep_obat(tgl_resep);
CREATE INDEX idx_rujukan_tgl ON surat_rujukan_rs(tgl_rujukan);
CREATE INDEX idx_rujukan_icd ON surat_rujukan_rs(kode_icd10_rujukan);

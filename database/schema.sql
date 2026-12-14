-- =====================================================================
-- JKN DIGITAL HEALTH SERVICE - SKEMA MySQL 8 / MariaDB
-- Semua data adalah DUMMY untuk prototipe/portofolio.
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS consultations;
DROP TABLE IF EXISTS screenings;
DROP TABLE IF EXISTS surgery_schedules;
DROP TABLE IF EXISTS virtual_accounts;
DROP TABLE IF EXISTS payment_history;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS referrals;
DROP TABLE IF EXISTS prescription_items;
DROP TABLE IF EXISTS prescriptions;
DROP TABLE IF EXISTS visit_diagnoses;
DROP TABLE IF EXISTS visits;
DROP TABLE IF EXISTS queues;
DROP TABLE IF EXISTS doctor_schedules;
DROP TABLE IF EXISTS medicines;
DROP TABLE IF EXISTS icd10_codes;
DROP TABLE IF EXISTS doctors;
DROP TABLE IF EXISTS poli;
DROP TABLE IF EXISTS family_members;
DROP TABLE IF EXISTS participants;
DROP TABLE IF EXISTS health_facilities;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

CREATE TABLE roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  role_id INT UNSIGNED NOT NULL,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE health_facilities (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(30) NOT NULL, -- faskes1 | rs | klinik | dokter_praktik
  is_faskes_tingkat_1 TINYINT(1) NOT NULL DEFAULT 0,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  phone VARCHAR(30),
  operating_hours VARCHAR(120),
  services TEXT,
  latitude DOUBLE,
  longitude DOUBLE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE participants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED UNIQUE,
  number VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  birth_date DATE NOT NULL,
  gender CHAR(1) NOT NULL, -- L / P
  status VARCHAR(20) NOT NULL DEFAULT 'aktif', -- aktif | nonaktif
  membership_type VARCHAR(20) NOT NULL, -- PBI | PPU | PBPU
  class CHAR(1) NOT NULL DEFAULT '3',
  registered_faskes_id INT UNSIGNED,
  phone VARCHAR(30),
  address VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_participants_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_participants_faskes FOREIGN KEY (registered_faskes_id) REFERENCES health_facilities(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE family_members (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  relationship VARCHAR(30) NOT NULL,
  birth_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'aktif',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_family_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE poli (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE doctors (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  facility_id INT UNSIGNED NOT NULL,
  poli_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  specialization VARCHAR(100) NOT NULL,
  license_no VARCHAR(50) UNIQUE,
  phone VARCHAR(30),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_doctors_facility FOREIGN KEY (facility_id) REFERENCES health_facilities(id) ON DELETE RESTRICT,
  CONSTRAINT fk_doctors_poli FOREIGN KEY (poli_id) REFERENCES poli(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE doctor_schedules (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  doctor_id INT UNSIGNED NOT NULL,
  day_of_week TINYINT UNSIGNED NOT NULL, -- 1 = Senin ... 7 = Minggu
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  quota INT NOT NULL DEFAULT 20,
  CONSTRAINT fk_schedules_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE queues (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  facility_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED,
  poli_id INT UNSIGNED,
  schedule_id INT UNSIGNED,
  queue_date DATE NOT NULL,
  queue_number VARCHAR(20) NOT NULL,
  complaint TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'menunggu', -- menunggu | dipanggil | selesai | batal
  is_emergency TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_queues_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE RESTRICT,
  CONSTRAINT fk_queues_facility FOREIGN KEY (facility_id) REFERENCES health_facilities(id) ON DELETE RESTRICT,
  CONSTRAINT fk_queues_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  CONSTRAINT fk_queues_poli FOREIGN KEY (poli_id) REFERENCES poli(id) ON DELETE SET NULL,
  CONSTRAINT fk_queues_schedule FOREIGN KEY (schedule_id) REFERENCES doctor_schedules(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE icd10_codes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  chapter CHAR(2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medicines (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  form VARCHAR(50) NOT NULL,
  strength VARCHAR(50) NOT NULL,
  unit VARCHAR(30) NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  is_prb TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ENTITAS INTI TAMBAHAN: kunjungan berobat
CREATE TABLE visits (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  facility_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED,
  visit_date DATE NOT NULL,
  complaint TEXT NOT NULL,
  is_emergency TINYINT(1) NOT NULL DEFAULT 0,
  is_free TINYINT(1) NOT NULL DEFAULT 1,
  service_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'selesai', -- selesai | perlu_rujukan | dirujuk
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_visits_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE RESTRICT,
  CONSTRAINT fk_visits_facility FOREIGN KEY (facility_id) REFERENCES health_facilities(id) ON DELETE RESTRICT,
  CONSTRAINT fk_visits_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Satu kunjungan -> banyak diagnosis ICD-10 (ATURAN BISNIS 2)
CREATE TABLE visit_diagnoses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  visit_id INT UNSIGNED NOT NULL,
  icd10_id INT UNSIGNED NOT NULL,
  diagnosis_order VARCHAR(20) NOT NULL DEFAULT 'sekunder', -- utama | sekunder
  notes TEXT,
  CONSTRAINT uq_visit_diagnoses UNIQUE (visit_id, icd10_id),
  CONSTRAINT fk_visit_diag_visit FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
  CONSTRAINT fk_visit_diag_icd FOREIGN KEY (icd10_id) REFERENCES icd10_codes(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Satu kunjungan -> satu atau lebih resep; satu resep -> banyak obat (ATURAN BISNIS 2)
CREATE TABLE prescriptions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  visit_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED,
  prescription_date DATE NOT NULL,
  notes TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'aktif',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prescriptions_visit FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
  CONSTRAINT fk_prescriptions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE prescription_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  prescription_id INT UNSIGNED NOT NULL,
  medicine_id INT UNSIGNED NOT NULL,
  quantity INT NOT NULL,
  dosage VARCHAR(100) NOT NULL,
  frequency VARCHAR(100) NOT NULL,
  duration_days INT NOT NULL,
  instructions TEXT,
  CONSTRAINT uq_prescription_items UNIQUE (prescription_id, medicine_id),
  CONSTRAINT fk_prescription_items_prescription FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE,
  CONSTRAINT fk_prescription_items_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ENTITAS INTI TAMBAHAN: surat rujukan rumah sakit (ATURAN BISNIS 3)
CREATE TABLE referrals (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(30) NOT NULL UNIQUE,
  visit_id INT UNSIGNED NOT NULL UNIQUE,
  participant_id INT UNSIGNED NOT NULL,
  from_facility_id INT UNSIGNED NOT NULL,
  to_facility_id INT UNSIGNED NOT NULL,
  reason TEXT NOT NULL,
  diagnosis_summary TEXT NOT NULL,
  issue_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'diterbitkan', -- diterbitkan | diterima | selesai
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_referrals_visit FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
  CONSTRAINT fk_referrals_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE RESTRICT,
  CONSTRAINT fk_referrals_from FOREIGN KEY (from_facility_id) REFERENCES health_facilities(id) ON DELETE RESTRICT,
  CONSTRAINT fk_referrals_to FOREIGN KEY (to_facility_id) REFERENCES health_facilities(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  period CHAR(7) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  due_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'belum_bayar',
  va_number VARCHAR(30) NOT NULL UNIQUE,
  paid_at DATETIME,
  CONSTRAINT fk_payments_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment_history (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  payment_id INT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  method VARCHAR(50) NOT NULL,
  transaction_no VARCHAR(50) NOT NULL UNIQUE,
  paid_at DATETIME NOT NULL,
  CONSTRAINT fk_payment_history_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE complaints (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  category VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'menunggu', -- menunggu | diproses | ditanggapi | selesai
  response TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaints_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE articles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  category VARCHAR(50) NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL,
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE virtual_accounts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  payment_id INT UNSIGNED,
  number VARCHAR(50) NOT NULL UNIQUE,
  bank VARCHAR(50) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_virtual_accounts_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE screenings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  questionnaire TEXT NOT NULL,
  result VARCHAR(100) NOT NULL,
  recommendation TEXT,
  screening_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_screenings_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE consultations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  participant_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'menunggu',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_consultations_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
  CONSTRAINT fk_consultations_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE surgery_schedules (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  facility_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED,
  patient_name VARCHAR(150) NOT NULL,
  procedure_name VARCHAR(200) NOT NULL,
  schedule_date DATE NOT NULL,
  room VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'dijadwalkan',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_surgery_facility FOREIGN KEY (facility_id) REFERENCES health_facilities(id) ON DELETE RESTRICT,
  CONSTRAINT fk_surgery_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED,
  action VARCHAR(50) NOT NULL,
  entity VARCHAR(50) NOT NULL,
  entity_id INT UNSIGNED,
  details TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_participants_faskes ON participants(registered_faskes_id);
CREATE INDEX idx_participants_status ON participants(status);
CREATE INDEX idx_visits_participant ON visits(participant_id);
CREATE INDEX idx_visits_facility ON visits(facility_id);
CREATE INDEX idx_visits_visit_date ON visits(visit_date);
CREATE INDEX idx_visit_diagnoses_icd ON visit_diagnoses(icd10_id);
CREATE INDEX idx_referrals_issue_date ON referrals(issue_date);
CREATE INDEX idx_referrals_participant ON referrals(participant_id);
CREATE INDEX idx_queues_participant ON queues(participant_id);
CREATE INDEX idx_queues_queue_date ON queues(queue_date);

SET FOREIGN_KEY_CHECKS = 1;

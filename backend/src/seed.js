import { applySchema, closePool, dbAll, dbRun, transaction } from './db.js';
import { hashPassword } from './auth.js';

const reset = process.argv.includes('--reset');

async function insert(table, columns, values) {
  const cols = columns.map((col) => `\`${col}\``).join(', ');
  const placeholders = values.map(() => '?').join(', ');
  const result = await dbRun(`INSERT INTO \`${table}\` (${cols}) VALUES (${placeholders})`, values);
  return Number(result.insertId);
}

function dateInMonth(day, monthOffset = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + monthOffset, day).toISOString().slice(0, 10);
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

async function seed() {
  await applySchema(reset);
  const existingRows = await dbAll('SELECT COUNT(*) AS total FROM users');
  const existing = existingRows[0].total;
  if (existing > 0 && !reset) {
    console.log('Seed dilation: database sudah berisi data. Gunakan npm run reset:db untuk mengulang.');
    return;
  }

  await transaction(async () => {
    // role & akun demo -------------------------------------------------
    const adminRole = await insert('roles', ['name', 'description'], ['admin', 'Administrator sistem']);
    const memberRole = await insert('roles', ['name', 'description'], ['peserta', 'Peserta / anggota']);
    const adminPass = hashPassword('admin123');
    const memberPass = hashPassword('peserta123');

    const adminId = await insert(
      'users',
      ['role_id', 'username', 'email', 'password_hash', 'full_name'],
      [adminRole, 'admin', 'admin@jkn-demo.local', adminPass, 'Administrator JKN Digital']
    );

    // fasilitas kesehatan ---------------------------------------------
    const facilities = [
      ['FKT-001', 'Puskesmas Mintohardjo', 'faskes1', 1, 'Jl. Bendungan Hilir No. 12', 'Jakarta Pusat', '021-5701234', 'Senin–Sabtu 08.00–16.00', 'Poli Umum, Gigi, Anak', -6.2251, 106.8211],
      ['FKT-002', 'Puskesmas Kebayoran Baru', 'faskes1', 1, 'Jl. Sultan Hasanuddin No. 45', 'Jakarta Selatan', '021-7392011', 'Senin–Sabtu 08.00–15.30', 'Poli Umum, Kebidanan', -6.2411, 106.8090],
      ['FKT-003', 'Puskesmas Jatinegara', 'faskes1', 1, 'Jl. Raya Jatinegara Barat No. 77', 'Jakarta Timur', '021-8193344', 'Senin–Jumat 08.00–16.00', 'Poli Umum, Penyakit Dalam', -6.2146, 106.8812],
      ['FKT-004', 'Puskesmas Tanjung Priok', 'faskes1', 1, 'Jl. Yos Sudarso No. 88', 'Jakarta Utara', '021-4301122', 'Senin–Sabtu 07.30–15.00', 'Poli Umum, Anak', -6.1421, 106.8809],
      ['FKT-005', 'Puskesmas Grogol Petamburan', 'faskes1', 1, 'Jl. Raya Grogol No. 10', 'Jakarta Barat', '021-5661200', 'Senin–Sabtu 08.00–16.00', 'Poli Umum, Gigi', -6.1591, 106.7753],
      ['FKT-006', 'Klinik Pratama Sehat Bersama', 'faskes1', 1, 'Jl. Melati No. 5', 'Tangerang', '021-5521888', 'Senin–Sabtu 08.00–17.00', 'Poli Umum, Penyakit Dalam', -6.1781, 106.6369],
      ['RS-001', 'RSUD Dr. Moewardi', 'rs', 0, 'Jl. Colonel Sugiono No. 1', 'Surakarta', '0271-632234', '24 jam', 'IGD, Rawat Inap, Penyakit Dalam', -7.5507, 110.8055],
      ['RS-002', 'RS Umum Pusat Nasional', 'rs', 0, 'Jl. Kemandoran No. 9', 'Jakarta Selatan', '021-7501234', '24 jam', 'IGD, Jantung, Anak', -6.2290, 106.7901],
      ['RS-003', 'RSUD Koja', 'rs', 0, 'Jl. Deli No. 4', 'Jakarta Utara', '021-4207711', '24 jam', 'IGD, Bedah, Penyakit Dalam', -6.1204, 106.8806],
      ['KLN-001', 'Klinik Spesialis Nusantara', 'klinik', 0, 'Jl. Sudirman No. 30', 'Jakarta Pusat', '021-29031111', 'Senin–Jumat 09.00–18.00', 'Spesialis Jantung, Kulit', -6.2254, 106.8092]
    ];
    const facilityIds = [];
    for (const f of facilities) {
      facilityIds.push(
        await insert(
          'health_facilities',
          ['code', 'name', 'category', 'is_faskes_tingkat_1', 'address', 'city', 'phone', 'operating_hours', 'services', 'latitude', 'longitude'],
          f
        )
      );
    }

    // poli & dokter ----------------------------------------------------
    const poliIds = [
      await insert('poli', ['code', 'name'], ['UMU', 'Poli Umum']),
      await insert('poli', ['code', 'name'], ['GIG', 'Poli Gigi']),
      await insert('poli', ['code', 'name'], ['ANAK', 'Poli Anak']),
      await insert('poli', ['code', 'name'], ['PD', 'Poli Penyakit Dalam']),
      await insert('poli', ['code', 'name'], ['KIA', 'Poli Kebidanan'])
    ];
    const doctors = [
      ['dr. Arif Prasetyo', 'Umum', 1, 0, 'SIP-1001'],
      ['dr. Siti Rahmawati', 'Umum', 2, 3, 'SIP-1002'],
      ['dr. Bambang Wibowo', 'Penyakit Dalam', 3, 3, 'SIP-1003'],
      ['dr. Maya Anggraini', 'Anak', 4, 2, 'SIP-1004'],
      ['dr. Hendra Gunawan', 'Umum', 5, 4, 'SIP-1005'],
      ['dr. Retno Lestari', 'Gigi', 6, 1, 'SIP-1006'],
      ['dr. Fahrul Razi', 'Umum', 6, 0, 'SIP-1007'],
      ['dr. Sp. Andi Kurniawan', 'Penyakit Dalam', 7, 3, 'SIP-1008'],
      ['dr. Sp. Nina Suryani', 'Jantung', 8, 3, 'SIP-1009'],
      ['dr. Sp. Rizky Ananda', 'Bedah', 9, 3, 'SIP-1010'],
      ['dr. Sp. Dewi Kartika', 'Kulit', 10, 4, 'SIP-1011'],
      ['dr. Yoga Pratama', 'Umum', 1, 0, 'SIP-1012']
    ];
    const doctorIds = [];
    for (let i = 0; i < doctors.length; i += 1) {
      const d = doctors[i];
      doctorIds.push(
        await insert(
          'doctors',
          ['name', 'specialization', 'facility_id', 'poli_id', 'license_no', 'phone'],
          [d[0], d[1], facilityIds[d[2] - 1], poliIds[d[3]], d[4], `021-800${1000 + i}`]
        )
      );
    }
    for (let i = 0; i < doctorIds.length; i += 1) {
      const doctorId = doctorIds[i];
      for (let day = 1; day <= 5; day += 1) {
        await insert(
          'doctor_schedules',
          ['doctor_id', 'day_of_week', 'start_time', 'end_time', 'quota'],
          [doctorId, day, i % 2 ? '08:00' : '13:00', i % 2 ? '12:00' : '17:00', 20]
        );
      }
    }

    // ICD-10 & obat ----------------------------------------------------
    const icd = [
      ['A09', 'Diare dan gastroenteritis infektif lain', 'Penyakit infektif', '01'],
      ['J06.9', 'Infeksi saluran napas atas akut, tidak spesifik', 'Penyakit saluran napas', '10'],
      ['J18.9', 'Pneumonia, tidak spesifik', 'Penyakit saluran napas', '10'],
      ['I10', 'Hipertensi esensial ( Primer )', 'Penyakit jantung', '11'],
      ['E11.9', 'Diabetes mellitus tipe 2 tanpa komplikasi', 'Penyakit endokrin', '04'],
      ['J45.9', 'Asma, tidak spesifik', 'Penyakit saluran napas', '10'],
      ['K29.7', 'Gastritis, tidak spesifik', 'Penyakit pencernaan', '11'],
      ['M54.5', 'Nyeri punggung bawah', 'Penyakit otot', '13'],
      ['R50.9', 'Demam, tidak spesifik', 'Gejala dan tanda', '18'],
      ['N39.0', 'Infeksi saluran kemih, tidak spesifik', 'Penyakit ginjal', '14'],
      ['K59.1', 'Sindrom iritasi usus', 'Penyakit pencernaan', '11'],
      ['H66.9', 'Otitis media akut, tidak spesifik', 'Penyakit telinga', '08'],
      ['L20.9', 'Dermatitis atopik, tidak spesifik', 'Penyakit kulit', '12'],
      ['G43.9', 'Migrain, tidak spesifik', 'Penyakit saraf', '06'],
      ['I25.1', 'Penyakit jantung aterosklerotik', 'Penyakit jantung', '11'],
      ['J44.9', 'Penyakit paru obstruktif kronik, tidak spesifik', 'Penyakit saluran napas', '10'],
      ['R07.9', 'Nyeri dada, tidak spesifik', 'Gejala dan tanda', '18'],
      ['Z00.0', 'Pemeriksaan kesehatan umum', 'Faktor kesehatan', '21']
    ];
    const icdIds = {};
    for (const row of icd) {
      icdIds[row[0]] = await insert('icd10_codes', ['code', 'name', 'category', 'chapter'], row);
    }

    const medicines = [
      ['OB-001', 'Paracetamol', 'Tablet', '500 mg', 'tablet', 250, 500, 0],
      ['OB-002', 'Amoxicillin', 'Kapsul', '500 mg', 'kapsul', 1200, 300, 0],
      ['OB-003', 'Ibuprofen', 'Tablet', '400 mg', 'tablet', 900, 400, 0],
      ['OB-004', 'Omeprazole', 'Kapsul', '20 mg', 'kapsul', 1500, 200, 0],
      ['OB-005', 'Salbutamol', 'Tablet', '4 mg', 'tablet', 700, 250, 1],
      ['OB-006', 'Amlodipine', 'Tablet', '5 mg', 'tablet', 600, 350, 1],
      ['OB-007', 'Metformin', 'Tablet', '500 mg', 'tablet', 800, 400, 1],
      ['OB-008', 'Cetirizine', 'Tablet', '10 mg', 'tablet', 400, 300, 0],
      ['OB-009', 'ORS', 'Serbuk', '200 ml', 'bungkus', 300, 600, 0],
      ['OB-010', 'Vitamin C', 'Tablet', '500 mg', 'tablet', 350, 800, 0],
      ['OB-011', 'Ceftriaxone', 'Injeksi', '1 g', 'vial', 8500, 100, 0],
      ['OB-012', 'Hydrochlorothiazide', 'Tablet', '25 mg', 'tablet', 500, 300, 1],
      ['OB-013', 'Mupirocin', 'Salep', '2%', 'tube', 4500, 80, 0],
      ['OB-014', 'Domperidone', 'Tablet', '10 mg', 'tablet', 650, 250, 0],
      ['OB-015', 'Naproxen', 'Tablet', '500 mg', 'tablet', 950, 200, 0],
      ['OB-016', 'Glucose', 'Infus', '5% 500 ml', 'flask', 12000, 60, 0]
    ];
    const medicineIds = [];
    for (const m of medicines) {
      medicineIds.push(
        await insert(
          'medicines',
          ['code', 'name', 'form', 'strength', 'unit', 'price', 'stock', 'is_prb'],
          m
        )
      );
    }

    // peserta ----------------------------------------------------------
    const participantsData = [
      ['Budi Santoso', '1988-04-12', 'L', 'PPU', '3', 1],
      ['Siti Aminah', '1990-09-23', 'P', 'PBI', '3', 2],
      ['Agus Setiawan', '1979-01-05', 'L', 'PBPU', '2', 3],
      ['Dewi Lestari', '1995-11-17', 'P', 'PPU', '3', 4],
      ['Rizky Pratama', '1985-06-30', 'L', 'PBPU', '1', 5],
      ['Nurul Hidayah', '1992-02-14', 'P', 'PBI', '3', 6],
      ['Slamet Riyadi', '1972-08-08', 'L', 'PPU', '2', 1],
      ['Fitri Handayani', '1989-12-19', 'P', 'PBI', '3', 2],
      ['Hendra Wijaya', '1981-03-27', 'L', 'PBPU', '1', 3],
      ['Maya Sari', '1997-07-02', 'P', 'PPU', '3', 4],
      ['Joko Susilo', '1968-05-21', 'L', 'PBI', '3', 5],
      ['Ani widening', '1993-10-11', 'P', 'PPU', '3', 6],
      ['Fajar Nugroho', '1986-01-31', 'L', 'PBPU', '2', 1],
      ['Lina Marlina', '1991-04-09', 'P', 'PBI', '3', 2],
      ['Roni Saputra', '1984-09-15', 'L', 'PPU', '3', 3],
      ['Tina Anggraini', '1998-02-28', 'P', 'PBPU', '3', 4]
    ];
    const participantIds = [];
    const userIds = [];
    for (let i = 0; i < participantsData.length; i += 1) {
      const p = participantsData[i];
      const userId = await insert(
        'users',
        ['role_id', 'username', 'email', 'password_hash', 'full_name'],
        [memberRole, `peserta${i + 1}`, `peserta${i + 1}@jkn-demo.local`, memberPass, p[0]]
      );
      userIds.push(userId);
      participantIds.push(
        await insert(
          'participants',
          ['user_id', 'number', 'name', 'birth_date', 'gender', 'status', 'membership_type', 'class', 'registered_faskes_id', 'phone', 'address'],
          [userId, `0001${String(2345678900 + i)}`, p[0], p[1], p[2], 'aktif', p[3], p[4], facilityIds[p[5] - 1], `0812${String(10000000 + i)}`, `Jl. Contoh No. ${i + 1}, Jakarta`]
        )
      );
    }
    // satu peserta nonaktif untuk pengujian filter status
    await insert(
      'participants',
      ['number', 'name', 'birth_date', 'gender', 'status', 'membership_type', 'class', 'registered_faskes_id'],
      ['0001999999999', 'Peserta Nonaktif', '1980-01-01', 'L', 'nonaktif', 'PPU', '3', facilityIds[0]]
    );

    const families = [
      [0, 'Siti Pasangan', 'Pasangan', '1990-01-01'],
      [0, 'Budi Jr.', 'Anak', '2015-03-03'],
      [1, 'Aminah Jr.', 'Anak', '2018-05-05'],
      [2, 'Setiawan Pasangan', 'Pasangan', '1982-02-02'],
      [4, 'Pratama Jr.', 'Anak', '2016-06-06']
    ];
    for (const f of families) {
      await insert('family_members', ['participant_id', 'name', 'relationship', 'birth_date'], [participantIds[f[0]], f[1], f[2], f[3]]);
    }

    // pembayaran simulasi ----------------------------------------------
    for (let i = 0; i < participantIds.length; i += 1) {
      const pid = participantIds[i];
      const period = currentMonth();
      const paid = i % 3 !== 0;
      const payId = await insert(
        'payments',
        ['participant_id', 'period', 'amount', 'due_date', 'status', 'va_number', 'paid_at'],
        [pid, period, 350000, `${period}-15`, paid ? 'lunas' : 'belum_bayar', `8808${String(100000000 + i)}`, paid ? dateInMonth(5) : null]
      );
      if (paid) {
        await insert(
          'payment_history',
          ['payment_id', 'amount', 'method', 'transaction_no', 'paid_at'],
          [payId, 350000, i % 2 ? 'Virtual Account' : 'Autodebit', `TRX-${String(9000 + i)}`, dateInMonth(5)]
        );
      }
    }

    // kunjungan, diagnosis ganda, resep, dan rujukan --------------------
    let referralSeq = 0;
    async function createVisit({ pIndex, doctorIndex, day, monthOffset = 0, complaint, codes, medicines: meds = [], referral = null, emergency = false }) {
      const participantId = participantIds[pIndex];
      const facilityId = emergency ? facilityIds[6 + (referral ? 0 : 1)] : facilityIds[Number(participantsData[pIndex][5]) - 1];
      const visitId = await insert(
        'visits',
        ['participant_id', 'facility_id', 'doctor_id', 'visit_date', 'complaint', 'is_emergency', 'is_free', 'service_cost', 'status', 'notes'],
        [participantId, facilityId, doctorIds[doctorIndex], dateInMonth(day, monthOffset), complaint, emergency ? 1 : 0, emergency ? 0 : 1, emergency ? 150000 : 0, referral ? 'dirujuk' : 'selesai', emergency ? 'Kunjungan darurat di IGD' : null]
      );
      for (let idx = 0; idx < codes.length; idx += 1) {
        const code = codes[idx];
        await insert(
          'visit_diagnoses',
          ['visit_id', 'icd10_id', 'diagnosis_order', 'notes'],
          [visitId, icdIds[code], idx === 0 ? 'utama' : 'sekunder', null]
        );
      }
      if (meds.length) {
        const prescriptionId = await insert(
          'prescriptions',
          ['visit_id', 'doctor_id', 'prescription_date', 'notes'],
          [visitId, doctorIds[doctorIndex], dateInMonth(day, monthOffset), 'Resep simulasi - bukan resep medis resmi']
        );
        for (let idx = 0; idx < meds.length; idx += 1) {
          const med = meds[idx];
          await insert(
            'prescription_items',
            ['prescription_id', 'medicine_id', 'quantity', 'dosage', 'frequency', 'duration_days', 'instructions'],
            [prescriptionId, medicineIds[med], idx === 0 ? 10 : 20, idx === 0 ? '1 tablet' : '1 kapsul', '3x sehari setelah makan', 5, 'Habiskan obat sesuai anjuran']
          );
        }
      }
      if (referral) {
        referralSeq += 1;
        await insert(
          'referrals',
          ['number', 'visit_id', 'participant_id', 'from_facility_id', 'to_facility_id', 'reason', 'diagnosis_summary', 'issue_date', 'status'],
          [
            `RJ-${currentMonth().replace('-', '')}-${String(referralSeq).padStart(3, '0')}`,
            visitId,
            participantId,
            facilityId,
            facilityIds[referral.toFacility],
            referral.reason,
            codes.map((c) => `${c} ${icd.find((x) => x[0] === c)[1]}`).join('; '),
            dateInMonth(day, monthOffset),
            'diterbitkan'
          ]
        );
      }
      return visitId;
    }

    // bulan berjalan: cukup data untuk kueri TOP 5 diagnosis rujukan
    await createVisit({ pIndex: 0, doctorIndex: 0, day: 3, complaint: 'Demam dan batuk 3 hari', codes: ['J06.9', 'R50.9'], medicines: [0, 1], referral: { toFacility: 6, reason: 'Infeksi saluran napas dengan demam tinggi tidak membaik' } });
    await createVisit({ pIndex: 1, doctorIndex: 1, day: 5, complaint: 'Sesak napas, riwayat asma', codes: ['J45.9', 'J06.9'], medicines: [4, 9], referral: { toFacility: 7, reason: 'Serangan asma berulang, perlu rawat inap' } });
    await createVisit({ pIndex: 2, doctorIndex: 2, day: 6, complaint: 'Tekanan darah tinggi, pusing', codes: ['I10', 'I25.1'], medicines: [5, 11], referral: { toFacility: 6, reason: 'Hipertensi dengan dugaan komplikasi jantung' } });
    await createVisit({ pIndex: 3, doctorIndex: 7, day: 8, complaint: 'Nyeri dada', codes: ['R07.9', 'I25.1'], medicines: [0], referral: { toFacility: 7, reason: 'Nyeri dada perlu pemeriksaan jantung lanjutan' } });
    await createVisit({ pIndex: 4, doctorIndex: 3, day: 9, complaint: 'Pneumonia anak', codes: ['J18.9', 'R50.9'], medicines: [1, 9], referral: { toFacility: 8, reason: 'Pneumonia pada anak memerlukan perawatan RS' } });
    await createVisit({ pIndex: 5, doctorIndex: 4, day: 11, complaint: 'Diare dan mual', codes: ['A09', 'K59.1'], medicines: [8, 0], referral: { toFacility: 6, reason: 'Dehidrasi ringan, perlu observasi' } });
    await createVisit({ pIndex: 6, doctorIndex: 5, day: 12, complaint: 'Gusi bengkak', codes: ['K29.7'], medicines: [3, 0] });
    await createVisit({ pIndex: 7, doctorIndex: 6, day: 14, complaint: 'Kencing manis, gula darah tinggi', codes: ['E11.9', 'N39.0'], medicines: [6, 1], referral: { toFacility: 7, reason: 'Diabetes dengan infeksi saluran kemih berulang' } });
    await createVisit({ pIndex: 8, doctorIndex: 11, day: 15, complaint: 'Nyeri punggung bawah', codes: ['M54.5'], medicines: [14, 2] });
    await createVisit({ pIndex: 9, doctorIndex: 1, day: 17, complaint: 'Infeksi telinga', codes: ['H66.9'], medicines: [1, 0] });
    await createVisit({ pIndex: 10, doctorIndex: 2, day: 18, complaint: 'Batuk kronis', codes: ['J44.9', 'J06.9'], medicines: [4, 0], referral: { toFacility: 8, reason: 'Penyakit paru kronis dengan kemungkinan eksaserbasi' } });
    await createVisit({ pIndex: 11, doctorIndex: 4, day: 19, complaint: 'Alergi kulit', codes: ['L20.9'], medicines: [7, 12] });
    await createVisit({ pIndex: 0, doctorIndex: 0, day: 20, complaint: 'Migrain berulang', codes: ['G43.9'], medicines: [2, 0] });
    await createVisit({ pIndex: 3, doctorIndex: 3, day: 21, complaint: 'Pemeriksaan rutin', codes: ['Z00.0'], medicines: [9] });
    await createVisit({ pIndex: 7, doctorIndex: 10, day: 22, complaint: 'Kecelakaan lalu lintas, luka dada', codes: ['R07.9', 'J18.9'], medicines: [15, 10], referral: { toFacility: 8, reason: 'Trauma dada darurat' }, emergency: true });

    // bulan sebelumnya (untuk perbandingan grafik)
    await createVisit({ pIndex: 1, doctorIndex: 1, day: 4, monthOffset: -1, complaint: 'Demam', codes: ['R50.9'], medicines: [0], referral: { toFacility: 6, reason: 'Demam tidak turun' } });
    await createVisit({ pIndex: 2, doctorIndex: 2, day: 7, monthOffset: -1, complaint: 'Hipertensi', codes: ['I10'], medicines: [5], referral: { toFacility: 7, reason: 'Tekanan darah tidak terkontrol' } });
    await createVisit({ pIndex: 4, doctorIndex: 3, day: 10, monthOffset: -1, complaint: 'Batuk', codes: ['J06.9'], medicines: [0, 9] });
    await createVisit({ pIndex: 5, doctorIndex: 4, day: 13, monthOffset: -1, complaint: 'Gastritis', codes: ['K29.7'], medicines: [3], referral: { toFacility: 6, reason: 'Nyeri lambung berulang' } });
    await createVisit({ pIndex: 6, doctorIndex: 5, day: 16, monthOffset: -1, complaint: 'Sakit gigi', codes: ['K29.7'], medicines: [0] });
    await createVisit({ pIndex: 8, doctorIndex: 11, day: 20, monthOffset: -1, complaint: 'Pusing', codes: ['G43.9'], medicines: [2] });

    // pengaduan, notifikasi, artikel -----------------------------------
    const complaints = [[0, 'Layanan', 'Antrean terlalu lama', 'Mohon informasi estimasi waktu tunggu.', 'diproses'], [1, 'Faskes', 'Informasi jadwal dokter', 'Jadwal dokter di halaman tidak sesuai.', 'selesai'], [2, 'Pembayaran', 'Tagihan bulan ini', 'Status tagihan belum lunas.', 'menunggu']];
    for (const c of complaints) {
      await insert('complaints', ['participant_id', 'category', 'title', 'description', 'status'], [participantIds[c[0]], c[1], c[2], c[3], c[4]]);
    }
    const notificationParticipants = participantsData.slice(0, 6);
    for (let i = 0; i < notificationParticipants.length; i += 1) {
      const p = notificationParticipants[i];
      await insert('notifications', ['user_id', 'title', 'message', 'is_read'], [userIds[i], 'Info layanan', `Halo ${p[0]}, kartu digital dan riwayat pelayanan Anda sudah tersedia.`, i % 2]);
    }
    const articles = [
      ['Panduan Berobat Gratis di Faskes Tingkat Pertama', 'panduan-berobat-faskes-1', 'Panduan', 'Peserta wajib berobat terlebih dahulu di faskes tingkat 1 yang terdaftar.', 'Kunjungan ke faskes tingkat 1 sesuai terdaftar menjadi syarat layanan tanpa biaya. Keadaan darurat dapat langsung ke IGD rumah sakit.'],
      ['Mengenal Surat Rujukan Digital', 'surat-rujukan-digital', 'Layanan', 'Surat rujukan diterbitkan sistem ketika kasus tidak dapat ditangani di faskes 1.', 'Surat rujukan berisi nomor, diagnosis, faskes asal, dan rumah sakit tujuan. Simpan nomor rujukan untuk keperluan administrasi.'],
      ['Tips Menjaga Tekanan Darah', 'tips-tekanan-darah', 'Edukasi', 'Gaya hidup sehat membantu mengontrol hipertensi.', 'Kurangi garam, olahraga teratur, dan periksa tekanan darah secara berkala di faskes terdekat.']
    ];
    for (const a of articles) {
      await insert('articles', ['title', 'slug', 'category', 'summary', 'body'], a);
    }

    // audit contoh
    await insert('audit_logs', ['user_id', 'action', 'entity', 'entity_id', 'details'], [adminId, 'SEED', 'database', null, 'Data dummy awal berhasil dibuat']);

    console.log('Seed selesai: 17 peserta, 10 faskes, 12 dokter, 15 kunjungan bulan ini, 8 rujukan bulan ini.');
    console.log('Login demo -> admin / admin123  |  peserta1 / peserta123');
  });
}

try {
  await seed();
} catch (err) {
  console.error('Seed gagal:', err);
  process.exitCode = 1;
} finally {
  await closePool();
}

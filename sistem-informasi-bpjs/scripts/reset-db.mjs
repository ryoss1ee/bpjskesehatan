import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
dotenv.config({ path: path.join(root, ".env.local"), quiet: true });

const DB = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "bpjs",
  password: process.env.DB_PASSWORD || "bpjs123",
  name: process.env.DB_NAME || "db_bpjs_rekam_medis",
  adminUser: process.env.DB_ADMIN_USER || "root",
  adminPassword: process.env.DB_ADMIN_PASSWORD || ""
};

function pad(value, length = 2) {
  return String(value).padStart(length, "0");
}

function dateOnly(monthInfo, day) {
  return `${monthInfo.year}-${pad(monthInfo.month)}-${pad(day)}`;
}

function dateTime(monthInfo, day, hour = 9, minute = 0) {
  return `${dateOnly(monthInfo, day)} ${pad(hour)}:${pad(minute)}:00`;
}

function plusDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function tentukanStatusBiaya({ statusKepesertaan, idFaskesTerdaftar, idFaskesPelayanan, jenisPelayanan }) {
  const terdaftar = idFaskesTerdaftar !== null && idFaskesTerdaftar !== undefined;
  if (
    statusKepesertaan === "Aktif" &&
    ((terdaftar && Number(idFaskesTerdaftar) === Number(idFaskesPelayanan)) ||
      jenisPelayanan === "Darurat")
  ) {
    return "Gratis BPJS";
  }
  return "Berbayar Mandiri";
}

async function main() {
  const admin = await mysql.createConnection({
    host: DB.host,
    port: DB.port,
    user: DB.adminUser,
    password: DB.adminPassword,
    multipleStatements: false,
    allowPublicKeyRetrieval: true
  });

  await admin.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );

  try {
    await admin.query(
      `CREATE USER IF NOT EXISTS '${DB.user}'@'127.0.0.1' IDENTIFIED BY '${DB.password.replace(/'/g, "''")}'`
    );
    await admin.query(
      `CREATE USER IF NOT EXISTS '${DB.user}'@'localhost' IDENTIFIED BY '${DB.password.replace(/'/g, "''")}'`
    );
    await admin.query(`GRANT ALL PRIVILEGES ON \`${DB.name}\`.* TO '${DB.user}'@'127.0.0.1'`);
    await admin.query(`GRANT ALL PRIVILEGES ON \`${DB.name}\`.* TO '${DB.user}'@'localhost'`);
    await admin.query("FLUSH PRIVILEGES");
  } catch (error) {
    console.warn("Peringatan: tidak dapat membuat user database otomatis:", error.message);
  }

  await admin.end();

  const conn = await mysql.createConnection({
    host: DB.host,
    port: DB.port,
    user: DB.user,
    password: DB.password,
    database: DB.name,
    dateStrings: true,
    multipleStatements: false,
    charset: "utf8mb4",
    allowPublicKeyRetrieval: true
  });

  try {
    const schema = fs
      .readFileSync(path.join(root, "database", "schema.sql"), "utf8")
      .replace(/--[^\n]*/g, "");
    const statements = schema
      .split(/;\s*(?:\r?\n|$)/)
      .map((statement) => statement.trim())
      .filter(Boolean);

    for (const statement of statements) {
      await conn.query(statement);
    }

    async function insert(table, data) {
      const keys = Object.keys(data);
      const columns = keys.map((key) => `\`${key}\``).join(", ");
      const placeholders = keys.map(() => "?").join(", ");
      const [result] = await conn.query(
        `INSERT INTO \`${table}\` (${columns}) VALUES (${placeholders})`,
        keys.map((key) => data[key])
      );
      return result.insertId;
    }

    // -----------------------------------------------------------------
    // Master faskes
    // -----------------------------------------------------------------
    const faskesData = [
      {
        kode_faskes: "FKT-001",
        nama_faskes: "Puskesmas Menteng",
        jenis_faskes: "Puskesmas",
        alamat_faskes: "Jl. Menteng Raya No. 12",
        kota_kabupaten: "Jakarta Pusat",
        no_telp_faskes: "021-3901234"
      },
      {
        kode_faskes: "FKT-002",
        nama_faskes: "Puskesmas Kebayoran Baru",
        jenis_faskes: "Puskesmas",
        alamat_faskes: "Jl. Sultan Hasanuddin No. 45",
        kota_kabupaten: "Jakarta Selatan",
        no_telp_faskes: "021-7392011"
      },
      {
        kode_faskes: "FKT-003",
        nama_faskes: "Klinik Pratama Sehat Bersama",
        jenis_faskes: "Klinik Pratama",
        alamat_faskes: "Jl. Raya Jatinegara Barat No. 77",
        kota_kabupaten: "Jakarta Timur",
        no_telp_faskes: "021-8193344"
      },
      {
        kode_faskes: "FKT-004",
        nama_faskes: "Puskesmas Grogol Petamburan",
        jenis_faskes: "Puskesmas",
        alamat_faskes: "Jl. Raya Grogol No. 10",
        kota_kabupaten: "Jakarta Barat",
        no_telp_faskes: "021-5661200"
      },
      {
        kode_faskes: "FKT-005",
        nama_faskes: "Klinik Pratama Bina Sehat",
        jenis_faskes: "Klinik Pratama",
        alamat_faskes: "Jl. Melati No. 5",
        kota_kabupaten: "Tangerang",
        no_telp_faskes: "021-5521888"
      },
      {
        kode_faskes: "FKT-006",
        nama_faskes: "Puskesmas Koja",
        jenis_faskes: "Puskesmas",
        alamat_faskes: "Jl. Deli No. 4",
        kota_kabupaten: "Jakarta Utara",
        no_telp_faskes: "021-4207711"
      }
    ];

    const faskesIds = [];
    for (const row of faskesData) {
      faskesIds.push(await insert("faskes_tingkat_1", row));
    }

    // -----------------------------------------------------------------
    // Master peserta BPJS (16 aktif, 2 non-aktif)
    // Dua peserta non-aktif memiliki tunggakan; satu di antaranya belum
    // terdaftar di faskes tingkat 1 mana pun (id_faskes_terdaftar NULL).
    // -----------------------------------------------------------------
    // -----------------------------------------------------------------
    // Master peserta BPJS (100 peserta)
    // -----------------------------------------------------------------
    const names = ["Budi", "Siti", "Agus", "Dewi", "Joko", "Rina", "Andi", "Maya", "Eko", "Ani"];
    const lastNames = ["Santoso", "Puspita", "Wibowo", "Pratama", "Sari", "Hidayat", "Kurniawan", "Utami", "Wijaya", "Putri"];
    const cities = ["Jakarta", "Surabaya", "Bandung", "Medan", "Semarang", "Makassar", "Palembang", "Tangerang", "Bekasi", "Depok"];
    
    const pesertaData = []; // untuk visitSpecs (maks 12 record)
    
    for (let i = 0; i < 100; i++) {
      const name = `${names[i % names.length]} ${lastNames[i % lastNames.length]} ${i + 1}`;
      const faskes = (i % 5) + 1;
      const isNonAktif = i % 20 === 0;

      await insert("peserta_bpjs", {
        no_kartu_bpjs: `000123456789${pad(i + 1, 4)}`,
        nik: `317101${pad(100000 + i, 10)}`,
        nama_peserta: name,
        tgl_lahir: `19${String(80 + (i % 20)).padStart(2, '0')}-01-01`,
        jenis_kelamin: i % 2 === 0 ? "L" : "P",
        alamat_peserta: `Jl. Contoh No. ${i + 1}, ${cities[i % cities.length]}`,
        no_telp_peserta: `0812${pad(10000000 + i, 8)}`,
        status_kepesertaan: isNonAktif ? "Non-Aktif" : "Aktif",
        kelas_rawat: String((i % 3) + 1),
        tunggakan_bulan: isNonAktif ? 3 : 0,
        id_faskes_terdaftar: i === 99 ? null : faskes
      });
      
      // Simpan untuk visitSpecs (format: [nama, tglLahir, jk, status, kelas, faskesIndex, tunggakan])
      if (i < 12) {
        pesertaData.push([name, `19${String(80 + (i % 20)).padStart(2, '0')}-01-01`, i % 2 === 0 ? "L" : "P", isNonAktif ? "Non-Aktif" : "Aktif", String((i % 3) + 1), isNonAktif ? null : faskes, isNonAktif ? 3 : 0]);
      }
    }

    // -----------------------------------------------------------------
    // Master dokter
    // -----------------------------------------------------------------
    const dokterData = [
      ["SIP-1001", "198504122010011001", "dr. Arif Prasetyo", "Dokter Umum", 0],
      ["SIP-1002", "198711232012012002", "dr. Siti Rahmawati", "Dokter Umum", 1],
      ["SIP-1003", "197608142006011003", "dr. Bambang Wibowo", "Penyakit Dalam", 2],
      ["SIP-1004", "198902052014012004", "dr. Maya Anggraini", "Anak", 3],
      ["SIP-1005", "198305192009011005", "dr. Hendra Gunawan", "Dokter Umum", 4],
      ["SIP-1006", "199001302015012006", "dr. Retno Lestari", "Gigi", 5],
      ["SIP-1007", "198812112013011007", "dr. Fahrul Razi", "Dokter Umum", 0],
      ["SIP-1008", "198207172007011008", "dr. Andi Kurniawan", "Penyakit Dalam", 1],
      ["SIP-1009", "197904232005012009", "dr. Nina Suryani", "Jantung", 2],
      ["SIP-1010", "198610092011011010", "dr. Rizky Ananda", "Bedah", 3],
      ["SIP-1011", "199104182016012011", "dr. Dewi Kartika", "Kulit", 4],
      ["SIP-1012", "199208272018011012", "dr. Yoga Pratama", "Dokter Umum", 5]
    ];

    const dokterIds = [];
    for (let i = 0; i < dokterData.length; i += 1) {
      const [sip, nip, nama, spesialisasi, faskesIndex] = dokterData[i];
      dokterIds.push(
        await insert("dokter", {
          sip_dokter: sip,
          nip,
          nama_dokter: nama,
          spesialisasi,
          no_telp_dokter: `021-800${pad(1000 + i, 4)}`,
          id_faskes: faskesIds[faskesIndex]
        })
      );
    }

    // -----------------------------------------------------------------
    // Master ICD-10
    // -----------------------------------------------------------------
    const icdData = [
      ["A09", "Diare dan gastroenteritis infektif lain", "Penyakit infektif"],
      ["J06.9", "Infeksi saluran napas atas akut, tidak spesifik", "Penyakit saluran napas"],
      ["J18.9", "Pneumonia, tidak spesifik", "Penyakit saluran napas"],
      ["I10", "Hipertensi esensial (primer)", "Penyakit jantung"],
      ["E11.9", "Diabetes mellitus tipe 2 tanpa komplikasi", "Penyakit endokrin"],
      ["J45.9", "Asma, tidak spesifik", "Penyakit saluran napas"],
      ["K29.7", "Gastritis, tidak spesifik", "Penyakit pencernaan"],
      ["M54.5", "Nyeri punggung bawah", "Penyakit otot"],
      ["R50.9", "Demam, tidak spesifik", "Gejala dan tanda"],
      ["N39.0", "Infeksi saluran kemih, tidak spesifik", "Penyakit ginjal"],
      ["K59.1", "Sindrom iritasi usus", "Penyakit pencernaan"],
      ["H66.9", "Otitis media akut, tidak spesifik", "Penyakit telinga"],
      ["L20.9", "Dermatitis atopik, tidak spesifik", "Penyakit kulit"],
      ["G43.9", "Migrain, tidak spesifik", "Penyakit saraf"],
      ["I25.1", "Penyakit jantung aterosklerotik", "Penyakit jantung"],
      ["J44.9", "Penyakit paru obstruktif kronik, tidak spesifik", "Penyakit saluran napas"],
      ["R07.9", "Nyeri dada, tidak spesifik", "Gejala dan tanda"],
      ["Z00.0", "Pemeriksaan kesehatan umum", "Faktor kesehatan"]
    ];

    for (const [kode, nama, kategori] of icdData) {
      await insert("diagnosis_icd10", {
        kode_icd10: kode,
        nama_penyakit: nama,
        kategori_penyakit: kategori
      });
    }

    // -----------------------------------------------------------------
    // Master obat (beberapa stok dibuat rendah untuk demo apotek)
    // -----------------------------------------------------------------
    const obatData = [
      ["OB-001", "Paracetamol", "Tablet", "tablet", 250, "Ya"],
      ["OB-002", "Amoxicillin", "Kapsul", "kapsul", 180, "Ya"],
      ["OB-003", "Ibuprofen", "Tablet", "tablet", 140, "Ya"],
      ["OB-004", "Omeprazole", "Kapsul", "kapsul", 95, "Ya"],
      ["OB-005", "Salbutamol", "Tablet", "tablet", 120, "Ya"],
      ["OB-006", "Amlodipine", "Tablet", "tablet", 110, "Ya"],
      ["OB-007", "Metformin", "Tablet", "tablet", 130, "Ya"],
      ["OB-008", "Cetirizine", "Tablet", "tablet", 90, "Ya"],
      ["OB-009", "ORS", "Serbuk", "bungkus", 160, "Ya"],
      ["OB-010", "Vitamin C", "Tablet", "tablet", 200, "Tidak"],
      ["OB-011", "Ceftriaxone", "Injeksi", "vial", 8, "Ya"],
      ["OB-012", "Hydrochlorothiazide", "Tablet", "tablet", 75, "Ya"],
      ["OB-013", "Mupirocin", "Salep", "tube", 5, "Tidak"],
      ["OB-014", "Domperidone", "Tablet", "tablet", 60, "Ya"],
      ["OB-015", "Naproxen", "Tablet", "tablet", 48, "Ya"],
      ["OB-016", "Glucose", "Infus", "flask", 4, "Ya"]
    ];

    for (const [kode, nama, bentuk, satuan, stok, ditanggung] of obatData) {
      await insert("obat", {
        kode_obat: kode,
        nama_obat: nama,
        bentuk_sediaan: bentuk,
        satuan,
        stok,
        ditanggung_bpjs: ditanggung
      });
    }

    // -----------------------------------------------------------------
    // Transaksi kunjungan + diagnosis + resep + rujukan
    // -----------------------------------------------------------------
    const now = new Date();
    const current = { year: now.getFullYear(), month: now.getMonth() + 1 };
    const previous = new Date(Date.UTC(current.year, current.month - 2, 1));
    const previousInfo = { year: previous.getUTCFullYear(), month: previous.getUTCMonth() + 1 };

    const referralCounter = new Map();
    function nextReferralNumber(monthInfo) {
      const key = `${monthInfo.year}${pad(monthInfo.month)}`;
      const next = (referralCounter.get(key) || 0) + 1;
      referralCounter.set(key, next);
      return `RJ-${key}-${pad(next, 3)}`;
    }

    const rsList = [
      "RSUD Dr. Moewardi",
      "RS Umum Pusat Nasional",
      "RSUD Koja",
      "RS Siloam Kebon Jeruk",
      "RSCM Kencana"
    ];

    const visitSpecs = [
      { month: "current", p: 0, d: 0, day: 1, hour: 8, complaint: "Demam dan batuk tiga hari", jenis: "Reguler", codes: ["J06.9", "R50.9"], meds: [["OB-001", 10, "3x sehari 1 tablet"], ["OB-002", 10, "3x sehari 1 kapsul"]], referral: { rs: 0, poli: "Poli Paru", reason: "Infeksi saluran napas dengan demam tinggi tidak membaik" } },
      { month: "current", p: 1, d: 1, day: 1, hour: 10, complaint: "Sesak napas, riwayat asma", jenis: "Reguler", codes: ["J45.9", "J06.9"], meds: [["OB-005", 10, "3x sehari 1 tablet"], ["OB-008", 10, "1x sehari 1 tablet"]], referral: { rs: 1, poli: "Poli Paru", reason: "Serangan asma berulang, perlu rawat inap" } },
      { month: "current", p: 2, d: 2, day: 2, hour: 9, complaint: "Tekanan darah tinggi dan pusing", jenis: "Reguler", codes: ["I10", "I25.1"], meds: [["OB-006", 10, "1x sehari 1 tablet"], ["OB-012", 10, "1x sehari 1 tablet"]], referral: { rs: 0, poli: "Poli Jantung", reason: "Hipertensi dengan dugaan komplikasi jantung" } },
      { month: "current", p: 3, d: 3, day: 2, hour: 13, complaint: "Nyeri dada kiri", jenis: "Reguler", codes: ["R07.9", "I25.1"], meds: [["OB-001", 10, "3x sehari 1 tablet"]], referral: { rs: 1, poli: "Poli Jantung", reason: "Nyeri dada perlu pemeriksaan jantung lanjutan" } },
      { month: "current", p: 4, d: 8, day: 3, hour: 2, complaint: "Sesak napas berat dan demam", jenis: "Darurat", codes: ["J18.9", "R50.9"], meds: [["OB-002", 10, "3x sehari 1 kapsul"], ["OB-009", 6, "Sesuai kebutuhan"]], referral: { rs: 2, poli: "IGD", reason: "Pneumonia dengan sesak napas, perlu observasi RS" } },
      { month: "current", p: 5, d: 4, day: 3, hour: 15, complaint: "Diare dan mual sejak kemarin", jenis: "Reguler", codes: ["A09", "K59.1"], meds: [["OB-009", 6, "Sesuai kebutuhan"], ["OB-001", 10, "3x sehari 1 tablet"]], referral: { rs: 0, poli: "Poli Penyakit Dalam", reason: "Dehidrasi ringan, perlu observasi" } },
      { month: "current", p: 6, d: 0, day: 4, hour: 9, complaint: "Nyeri lambung berulang", jenis: "Reguler", codes: ["K29.7"], meds: [["OB-004", 10, "2x sehari 1 kapsul"]] },
      { month: "current", p: 7, d: 1, day: 4, hour: 11, complaint: "Gula darah tinggi dan nyeri saat buang air kecil", jenis: "Reguler", codes: ["E11.9", "N39.0"], meds: [["OB-007", 10, "2x sehari 1 tablet"], ["OB-002", 10, "3x sehari 1 kapsul"]], referral: { rs: 1, poli: "Poli Penyakit Dalam", reason: "Diabetes dengan infeksi saluran kemih berulang" } },
      { month: "current", p: 8, d: 2, day: 5, hour: 8, complaint: "Nyeri punggung bawah", jenis: "Reguler", codes: ["M54.5"], meds: [["OB-003", 10, "2x sehari 1 tablet"], ["OB-015", 5, "1x sehari 1 tablet"]] },
      { month: "current", p: 9, d: 3, day: 5, hour: 10, complaint: "Infeksi telinga dan demam", jenis: "Reguler", codes: ["H66.9"], meds: [["OB-002", 10, "3x sehari 1 kapsul"], ["OB-001", 10, "3x sehari 1 tablet"]] },
      { month: "current", p: 10, d: 7, day: 6, hour: 1, complaint: "Batuk kronis dan sesak", jenis: "Darurat", codes: ["J44.9", "J06.9"], meds: [["OB-005", 10, "3x sehari 1 tablet"], ["OB-001", 10, "3x sehari 1 tablet"]], referral: { rs: 2, poli: "Poli Paru", reason: "Penyakit paru kronis dengan kemungkinan eksaserbasi" } },
      { month: "current", p: 11, d: 5, day: 6, hour: 14, complaint: "Gatal dan ruam pada kulit", jenis: "Reguler", codes: ["L20.9"], meds: [["OB-008", 10, "1x sehari 1 tablet"], ["OB-013", 1, "Oleskan 2x sehari"]] },
      { month: "current", p: 0, d: 0, day: 7, hour: 9, complaint: "Batuk pilek berulang", jenis: "Reguler", codes: ["J06.9"], meds: [["OB-001", 10, "3x sehari 1 tablet"]], referral: { rs: 0, poli: "Poli Paru", reason: "Keluhan saluran napas berulang perlu evaluasi" } },
      { month: "current", p: 1, d: 1, day: 7, hour: 11, complaint: "Sesak napas saat aktivitas", jenis: "Reguler", codes: ["J45.9"], meds: [["OB-005", 10, "3x sehari 1 tablet"]], referral: { rs: 1, poli: "Poli Paru", reason: "Asma belum terkontrol dengan terapi awal" } },
      { month: "current", p: 2, d: 2, day: 8, hour: 8, complaint: "Kontrol tekanan darah", jenis: "Reguler", codes: ["I10"], meds: [["OB-006", 10, "1x sehari 1 tablet"]] },
      { month: "current", p: 4, d: 9, day: 8, hour: 2, complaint: "Nyeri dada setelah kecelakaan", jenis: "Darurat", codes: ["R07.9", "J18.9"], meds: [["OB-011", 1, "Injeksi sesuai instruksi"]], referral: { rs: 2, poli: "IGD Bedah", reason: "Trauma dada darurat, perlu pemeriksaan radiologi" } },
      { month: "current", p: 3, d: 9, day: 9, hour: 10, complaint: "Diare dan lemas", jenis: "Reguler", codes: ["A09"], meds: [["OB-009", 6, "Sesuai kebutuhan"]], referral: { rs: 0, poli: "Poli Penyakit Dalam", reason: "Diare dengan dehidrasi, perlu observasi" } },
      { month: "current", p: 5, d: 4, day: 9, hour: 13, complaint: "Nyeri saat buang air kecil", jenis: "Reguler", codes: ["N39.0"], meds: [["OB-002", 10, "3x sehari 1 kapsul"]], referral: { rs: 1, poli: "Poli Penyakit Dalam", reason: "Infeksi saluran kemih berulang" } },
      { month: "current", p: 9, d: 3, day: 10, hour: 9, complaint: "Kontrol ruam kulit", jenis: "Reguler", codes: ["L20.9"], meds: [["OB-008", 10, "1x sehari 1 tablet"]] },
      { month: "current", p: 8, d: 2, day: 10, hour: 14, complaint: "Nyeri punggung setelah mengangkat beban", jenis: "Reguler", codes: ["M54.5"], meds: [["OB-003", 10, "2x sehari 1 tablet"]] },

      { month: "previous", p: 1, d: 1, day: 3, hour: 9, complaint: "Demam dan menggigil", jenis: "Reguler", codes: ["R50.9"], meds: [["OB-001", 10, "3x sehari 1 tablet"]], referral: { rs: 0, poli: "Poli Penyakit Dalam", reason: "Demam tidak turun setelah terapi awal" } },
      { month: "previous", p: 2, d: 2, day: 5, hour: 10, complaint: "Tekanan darah tidak terkontrol", jenis: "Reguler", codes: ["I10"], meds: [["OB-006", 10, "1x sehari 1 tablet"]], referral: { rs: 1, poli: "Poli Jantung", reason: "Tekanan darah tidak terkontrol" } },
      { month: "previous", p: 4, d: 8, day: 7, hour: 13, complaint: "Batuk pilek", jenis: "Reguler", codes: ["J06.9"], meds: [["OB-001", 10, "3x sehari 1 tablet"], ["OB-009", 6, "Sesuai kebutuhan"]] },
      { month: "previous", p: 5, d: 4, day: 9, hour: 8, complaint: "Nyeri lambung", jenis: "Reguler", codes: ["K29.7"], meds: [["OB-004", 10, "2x sehari 1 kapsul"]], referral: { rs: 0, poli: "Poli Penyakit Dalam", reason: "Nyeri lambung berulang" } },
      { month: "previous", p: 6, d: 0, day: 12, hour: 11, complaint: "Sakit gigi", jenis: "Reguler", codes: ["K29.7"], meds: [["OB-001", 10, "3x sehari 1 tablet"]] },
      { month: "previous", p: 8, d: 2, day: 15, hour: 15, complaint: "Pusing berulang", jenis: "Reguler", codes: ["G43.9"], meds: [["OB-003", 10, "2x sehari 1 tablet"]], referral: { rs: 1, poli: "Poli Saraf", reason: "Migrain berulang perlu evaluasi lanjutan" } }
    ];

    let visitCount = 0;
    let referralCount = 0;
    let prescriptionCount = 0;

    for (const spec of visitSpecs) {
      visitCount += 1;
      const monthInfo = spec.month === "current" ? current : previousInfo;
      const [namaPeserta, , , statusKepesertaan, , faskesIndex] = pesertaData[spec.p];
      const dokterRow = dokterData[spec.d];
      const idFaskesTerdaftar = faskesIndex === null ? null : faskesIds[faskesIndex];
      const idFaskesPelayanan = faskesIds[dokterRow[3]];
      const statusBiaya = tentukanStatusBiaya({
        statusKepesertaan,
        idFaskesTerdaftar,
        idFaskesPelayanan,
        jenisPelayanan: spec.jenis
      });
      const noKartu = `000123456789${pad(spec.p + 1, 4)}`;
      const tglKunjungan = dateTime(monthInfo, spec.day, spec.hour);
      const tglDate = dateOnly(monthInfo, spec.day);

      const visitId = await insert("kunjungan_berobat", {
        no_kartu_bpjs: noKartu,
        id_dokter: dokterIds[spec.d],
        tgl_kunjungan: tglKunjungan,
        keluhan_utama: spec.complaint,
        jenis_pelayanan: spec.jenis,
        status_biaya: statusBiaya,
        tindak_lanjut: spec.referral ? "Rujuk RS" : "Selesai"
      });

      for (let i = 0; i < spec.codes.length; i += 1) {
        await insert("detail_diagnosis", {
          id_kunjungan: visitId,
          kode_icd10: spec.codes[i],
          jenis_diagnosis: i === 0 ? "Primer" : "Sekunder",
          catatan_klinis: i === 0 ? `Diagnosis utama untuk ${namaPeserta}` : "Diagnosis penyerta"
        });
      }

      if (spec.meds.length) {
        prescriptionCount += 1;
        const handover = spec.month === "previous" || visitCount % 4 === 0;
        const resepId = await insert("resep_obat", {
          id_kunjungan: visitId,
          tgl_resep: tglDate,
          catatan_resep: "Resep simulasi. Bukan resep medis resmi.",
          status_serah: handover ? "Diserahkan" : "Menunggu",
          diserahkan_pada: handover ? `${tglDate} 16:00:00` : null
        });

        for (const [kodeObat, jumlah, dosis] of spec.meds) {
          await insert("detail_resep", {
            id_resep: resepId,
            kode_obat: kodeObat,
            jumlah_obat: jumlah,
            dosis_aturan_pakai: dosis
          });

          if (handover) {
            await conn.query(
              "UPDATE obat SET stok = GREATEST(stok - ?, 0) WHERE kode_obat = ?",
              [jumlah, kodeObat]
            );
          }
        }
      }

      if (spec.referral) {
        referralCount += 1;
        const noRujukan = nextReferralNumber(monthInfo);
        await insert("surat_rujukan_rs", {
          no_rujukan: noRujukan,
          id_kunjungan: visitId,
          kode_icd10_rujukan: spec.codes[0],
          nama_rs_tujuan: rsList[spec.referral.rs],
          poli_tujuan: spec.referral.poli,
          tgl_rujukan: tglDate,
          masa_berlaku: plusDays(tglDate, 90),
          alasan_rujukan: spec.referral.reason
        });
      }
    }

    const [counts] = await conn.query(
      `SELECT
        (SELECT COUNT(*) FROM faskes_tingkat_1) AS faskes,
        (SELECT COUNT(*) FROM peserta_bpjs) AS peserta,
        (SELECT COUNT(*) FROM dokter) AS dokter,
        (SELECT COUNT(*) FROM diagnosis_icd10) AS icd10,
        (SELECT COUNT(*) FROM obat) AS obat,
        (SELECT COUNT(*) FROM kunjungan_berobat) AS kunjungan,
        (SELECT COUNT(*) FROM detail_diagnosis) AS diagnosis,
        (SELECT COUNT(*) FROM resep_obat) AS resep,
        (SELECT COUNT(*) FROM surat_rujukan_rs) AS rujukan`
    );

    console.log("Database siap:", DB.name);
    console.log(counts);
    console.log(`Seed selesai: ${visitCount} kunjungan, ${prescriptionCount} resep, ${referralCount} rujukan.`);
  } finally {
    await conn.end();
  }
}

main().catch((error) => {
  console.error("Reset database gagal:", error);
  process.exitCode = 1;
});

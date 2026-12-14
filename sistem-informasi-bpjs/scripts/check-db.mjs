import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "..", ".env.local"), quiet: true });

const tables = [
  "faskes_tingkat_1",
  "peserta_bpjs",
  "dokter",
  "diagnosis_icd10",
  "obat",
  "kunjungan_berobat",
  "detail_diagnosis",
  "resep_obat",
  "detail_resep",
  "surat_rujukan_rs"
];

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "bpjs",
  password: process.env.DB_PASSWORD || "bpjs123",
  database: process.env.DB_NAME || "db_bpjs_rekam_medis",
  dateStrings: true,
  allowPublicKeyRetrieval: true
});

try {
  console.log(`Database: ${process.env.DB_NAME || "db_bpjs_rekam_medis"}`);
  for (const table of tables) {
    const [rows] = await conn.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
    console.log(`  ${table.padEnd(22)} ${rows[0].total}`);
  }

  const [status] = await conn.query(
    `SELECT status_biaya, COUNT(*) AS total FROM kunjungan_berobat GROUP BY status_biaya`
  );
  console.log("\nStatus biaya:");
  for (const row of status) console.log(`  ${row.status_biaya.padEnd(20)} ${row.total}`);

  const [tanpa] = await conn.query(
    `SELECT COUNT(*) AS total FROM peserta_bpjs p
     WHERE p.status_kepesertaan = 'Aktif'
       AND NOT EXISTS (SELECT 1 FROM kunjungan_berobat k WHERE k.no_kartu_bpjs = p.no_kartu_bpjs)`
  );
  console.log(`\nPeserta aktif tanpa kunjungan: ${tanpa[0].total}`);
} finally {
  await conn.end();
}

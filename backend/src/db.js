import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
dotenv.config({ path: path.join(ROOT, '.env') });

export const DB_NAME = String(process.env.DB_NAME || 'jkn_digital').replace(/[^A-Za-z0-9_]/g, '') || 'jkn_digital';

const baseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'jkn',
  password: process.env.DB_PASSWORD || 'jknpass',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 10),
  queueLimit: 0,
  dateStrings: true,
  timezone: '+00:00',
  charset: 'utf8mb4'
};

async function ensureDatabase() {
  const connection = await mysql.createConnection({ ...baseConfig, database: undefined });
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await connection.end();
  }
}

await ensureDatabase();

export const pool = mysql.createPool({ ...baseConfig, database: DB_NAME });

/** Koneksi transaksi aktif, kalau ada. */
const scope = new AsyncLocalStorage();
const executor = () => scope.getStore() || pool;

export async function dbAll(sql, params = []) {
  const [rows] = await executor().query(sql, params);
  return rows;
}

export async function dbGet(sql, params = []) {
  const rows = await dbAll(sql, params);
  return rows[0];
}

export async function dbRun(sql, params = []) {
  const [result] = await executor().query(sql, params);
  return result; // ResultSetHeader: insertId, affectedRows, warningStatus
}

/**
 * Transaksi MySQL pada satu koneksi. Semua dbAll/dbGet/dbRun di dalam callback
 * otomatis memakai koneksi yang sama melalui AsyncLocalStorage.
 */
export async function transaction(fn) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await scope.run(connection, () => fn());
    await connection.commit();
    return result;
  } catch (error) {
    try { await connection.rollback(); } catch { /* abaikan rollback gagal */ }
    throw error;
  } finally {
    connection.release();
  }
}

function cleanStatements(sql) {
  return sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((part) =>
      part
        .split(/\r?\n/)
        .filter((line) => !/^\s*--/.test(line))
        .join('\n')
        .trim()
    )
    .filter(Boolean);
}

export async function applySchema(force = false) {
  const exists = await dbGet(
    'SELECT 1 AS ok FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?',
    ['referrals']
  );
  if (exists && !force) return;

  const connection = await pool.getConnection();
  try {
    const schema = fs.readFileSync(path.join(ROOT, 'database', 'schema.sql'), 'utf8');
    for (const statement of cleanStatements(schema)) {
      await connection.query(statement);
    }
  } finally {
    connection.release();
  }
}

export async function closePool() {
  await pool.end();
}

export function isoDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function monthRange(month) {
  // month: YYYY-MM
  const [year, mon] = String(month || '').split('-').map(Number);
  if (!year || !mon || mon < 1 || mon > 12) {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth() + 1;
    return {
      month: `${y}-${String(m).padStart(2, '0')}`,
      start: `${y}-${String(m).padStart(2, '0')}-01`,
      end: new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
    };
  }
  const start = `${year}-${String(mon).padStart(2, '0')}-01`;
  const end = new Date(Date.UTC(year, mon, 1)).toISOString().slice(0, 10);
  return { month: `${year}-${String(mon).padStart(2, '0')}`, start, end };
}

import mysql from "mysql2/promise";

const globalForPool = globalThis as unknown as { bpjsPool?: mysql.Pool };

function createPool() {
  return mysql.createPool({
    host: process.env.DB_HOST || "gateway01.ap-southeast-1.prod.aws.tidbcloud.com",
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER || "3cBnU6WYMNrJyWY.root",
    password: process.env.DB_PASSWORD || "wqDEoXvDk1Qs6JLc",
    database: process.env.DB_NAME || "db_bpjs_rekam_medis",
    ssl: {
  minVersion: 'TLSv1.2',
  rejectUnauthorized: true,
},
    
waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_LIMIT || 10),
    queueLimit: 0,
    dateStrings: true,
    timezone: "+00:00",
    charset: "utf8mb4",
    allowPublicKeyRetrieval: true,
    
  });
}

export const pool = globalForPool.bpjsPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForPool.bpjsPool = pool;
}

export async function sql<T = Record<string, unknown>>(
  queryText: string,
  params: unknown[] = []
): Promise<T[]> {
  const [rows] = await pool.query(queryText, params);
  return rows as T[];
}

export async function one<T = Record<string, unknown>>(
  queryText: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await sql<T>(queryText, params);
  return rows[0];
}

export async function run(
  queryText: string,
  params: unknown[] = []
): Promise<mysql.ResultSetHeader> {
  const [result] = await pool.query(queryText, params);
  return result as mysql.ResultSetHeader;
}

export async function transaction<T>(
  callback: (connection: mysql.PoolConnection) => Promise<T>
): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // abaikan rollback yang gagal
    }
    throw error;
  } finally {
    connection.release();
  }
}

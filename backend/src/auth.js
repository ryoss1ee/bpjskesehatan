import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { dbGet, dbRun } from './db.js';

const SECRET = process.env.JWT_SECRET || 'jkn-digital-demo-secret-ganti-di-production';
const TOKEN_AGE = '7d';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(candidate, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role_name, name: user.full_name },
    SECRET,
    { expiresIn: TOKEN_AGE }
  );
}

export async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
  try {
    const payload = jwt.verify(token, SECRET);
    const user = await dbGet(
      `SELECT u.id, u.username, u.email, u.full_name, u.is_active, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      [payload.id]
    );
    if (!user || !user.is_active) return res.status(401).json({ message: 'Akun tidak aktif.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Sesi berakhir. Silakan login kembali.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role_name)) {
      return res.status(403).json({ message: 'Akses ditolak. Hak akses tidak mencukupi.' });
    }
    next();
  };
}

export async function audit(req, action, entity, entityId, details) {
  try {
    await dbRun(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)`,
      [req?.user?.id ?? null, action, entity, entityId ?? null, details ?? null]
    );
  } catch {
    // audit bukan jalur kritis untuk prototipe
  }
}

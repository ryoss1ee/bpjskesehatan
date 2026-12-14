import { Router } from 'express';
import { dbGet, dbRun } from '../db.js';
import { authenticate, hashPassword, signToken, verifyPassword } from '../auth.js';
import { ApiError, asyncHandler, success } from '../utils/http.js';

const router = Router();

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, email, password } = req.body || {};
    const identity = username || email;
    const user = await dbGet(
      `SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.username = ? OR u.email = ?`,
      [identity, identity]
    );
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new ApiError(401, 'Username/email atau password salah.');
    }
    if (!user.is_active) throw new ApiError(403, 'Akun dinonaktifkan.');
    const participant = await dbGet('SELECT * FROM participants WHERE user_id = ?', [user.id]);
    const token = signToken(user);
    return success(res, {
      token,
      user: { id: user.id, name: user.full_name, username: user.username, email: user.email, role: user.role_name },
      participant
    }, 'Login berhasil.');
  })
);

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { username, email, password, full_name } = req.body || {};
    if (!username || !email || !password || !full_name) {
      throw new ApiError(422, 'Semua field wajib diisi.');
    }
    if (String(password).length < 6) throw new ApiError(422, 'Password minimal 6 karakter.');
    if (await dbGet('SELECT id FROM users WHERE username = ? OR email = ?', [username, email])) {
      throw new ApiError(409, 'Username atau email sudah terdaftar.');
    }
    const memberRole = await dbGet("SELECT id FROM roles WHERE name = 'peserta'");
    const userResult = await dbRun(
      `INSERT INTO users (role_id, username, email, password_hash, full_name) VALUES (?, ?, ?, ?, ?)`,
      [memberRole.id, username, email, hashPassword(password), full_name]
    );
    const userId = Number(userResult.insertId);
    const number = `0002${Date.now().toString().slice(-10)}`;
    const participantResult = await dbRun(
      `INSERT INTO participants (user_id, number, name, birth_date, gender, status, membership_type, class)
       VALUES (?, ?, ?, ?, ?, 'aktif', 'PBPU', '3')`,
      [userId, number, full_name, '1990-01-01', 'L']
    );
    const participantId = Number(participantResult.insertId);
    const user = await dbGet('SELECT * FROM users WHERE id = ?', [userId]);
    return success(res, {
      token: signToken({ ...user, role_name: 'peserta' }),
      user: { id: user.id, name: user.full_name, username: user.username, email: user.email, role: 'peserta' },
      participant: await dbGet('SELECT * FROM participants WHERE id = ?', [participantId])
    }, 'Registrasi berhasil.', 201);
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const participant = await dbGet('SELECT * FROM participants WHERE user_id = ?', [req.user.id]);
    const user = {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
      name: req.user.full_name,
      full_name: req.user.full_name,
      role: req.user.role_name
    };
    return success(res, { user, participant }, 'Data akun.');
  })
);

export default router;

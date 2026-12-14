import { dbGet } from '../db.js';
import { ApiError } from './http.js';

export async function ownParticipant(req) {
  if (req.user.role_name === 'admin') return null;
  const participant = await dbGet('SELECT * FROM participants WHERE user_id = ?', [req.user.id]);
  if (!participant) throw new ApiError(404, 'Data peserta untuk akun ini belum tersedia.');
  return participant;
}

export async function canAccessParticipant(req, participantId) {
  if (req.user.role_name === 'admin') return true;
  const own = await ownParticipant(req);
  return own && own.id === Number(participantId);
}

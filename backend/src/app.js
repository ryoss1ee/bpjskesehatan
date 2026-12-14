import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { applySchema, ROOT } from './db.js';
import { ApiError } from './utils/http.js';
import authRoutes from './routes/auth.js';
import lookupRoutes from './routes/lookups.js';
import participantRoutes from './routes/participants.js';
import queueRoutes from './routes/queues.js';
import visitRoutes from './routes/visits.js';
import referralRoutes from './routes/referrals.js';
import paymentRoutes from './routes/payments.js';
import complaintRoutes from './routes/complaints.js';
import adminRoutes from './routes/admin.js';

await applySchema();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'JKN Digital API siap.', version: '1.0.0' }));

app.use('/api/auth', authRoutes);
app.use('/api/lookups', lookupRoutes);
app.use('/api/participants', participantRoutes);
app.use('/api/queues', queueRoutes);
app.use('/api/visits', visitRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' }));

// Frontend build disajikan oleh Express bila tersedia
const dist = path.join(ROOT, 'frontend', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err instanceof ApiError ? err.status : err.status || 500;
  const message = err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.';
  if (status >= 500) console.error(err);
  return res.status(status).json({ success: false, message, ...(err.extra || {}) });
});

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => {
  console.log(`JKN Digital API berjalan di http://localhost:${PORT}`);
});

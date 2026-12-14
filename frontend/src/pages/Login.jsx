import { useState } from 'react';
import { Activity, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { Alert, Button, Field } from '../components/ui';

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '', full_name: '', email: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login({ username: form.username, password: form.password });
      else await register({ username: form.username, email: form.email, password: form.password, full_name: form.full_name });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const useDemo = async (username, password) => {
    setBusy(true);
    setError('');
    try {
      await login({ username, password });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-brand"><div className="brand-mark"><Activity size={24} /></div><strong>JKN Digital</strong></div>
        <div className="auth-hero">
          <span className="pill">Layanan Kesehatan Digital</span>
          <h1>Satu pintu akses layanan kesehatan peserta.</h1>
          <p>Lihat kepesertaan, kartu digital, antrean faskes, kunjungan berobat, resep obat, hingga surat rujukan dalam satu tempat.</p>
        </div>
        <div className="auth-features">
          <div><ShieldCheck size={18} /> Terdaftar di faskes tingkat 1</div>
          <div><Activity size={18} /> Diagnosis ICD-10 & resep digital</div>
          <div><ArrowRight size={18} /> Rujukan rumah sakit otomatis</div>
        </div>
        <p className="auth-disclaimer">Website simulasi untuk portofolio. Bukan produk resmi BPJS Kesehatan dan tidak terhubung dengan sistem BPJS.</p>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <div className="auth-heading">
            <h2>{mode === 'login' ? 'Selamat datang kembali' : 'Buat akun peserta'}</h2>
            <p>{mode === 'login' ? 'Masuk untuk mengakses layanan kesehatan Anda.' : 'Registrasi akan membuat data peserta dummy.'}</p>
          </div>

          {error && <Alert tone="danger">{error}</Alert>}

          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && (
              <>
                <Field label="Nama lengkap">
                  <div className="input-icon"><UserRound size={17} /><input value={form.full_name} onChange={update('full_name')} placeholder="Nama sesuai identitas" required /></div>
                </Field>
                <Field label="Email">
                  <div className="input-icon"><Mail size={17} /><input type="email" value={form.email} onChange={update('email')} placeholder="nama@email.com" required /></div>
                </Field>
              </>
            )}
            <Field label="Username">
              <div className="input-icon"><UserRound size={17} /><input value={form.username} onChange={update('username')} placeholder="Username atau email" required /></div>
            </Field>
            <Field label="Password" hint={mode === 'register' ? 'Minimal 6 karakter.' : undefined}>
              <div className="input-icon">
                <LockKeyhole size={17} />
                <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={update('password')} placeholder="Masukkan password" required />
                <button type="button" className="input-action" onClick={() => setShowPassword((v) => !v)} aria-label="Tampilkan password">
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>
            <Button type="submit" className="auth-submit" disabled={busy}>
              {busy ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Daftar & Masuk'} <ArrowRight size={17} />
            </Button>
          </form>

          <div className="auth-switch">
            {mode === 'login' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
            <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
              {mode === 'login' ? 'Registrasi' : 'Masuk'}
            </button>
          </div>

          {mode === 'login' && (
            <div className="demo-box">
              <p>Akun demo</p>
              <div className="demo-buttons">
                <button onClick={() => useDemo('peserta1', 'peserta123')} disabled={busy}><UserRound size={15} /> Peserta</button>
                <button onClick={() => useDemo('admin', 'admin123')} disabled={busy}><ShieldCheck size={15} /> Admin</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

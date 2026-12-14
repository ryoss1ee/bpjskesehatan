import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';
import { api, formatDate } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Badge, Button, Card, DataTable, Field, Loading, PageHeader } from '../components/ui';

export default function Queue() {
  const { user, participant } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [participants, setParticipants] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [poli, setPoli] = useState([]);
  const [queues, setQueues] = useState([]);
  const [form, setForm] = useState({ participant_id: '', facility_id: '', doctor_id: '', poli_id: '', queue_date: new Date().toISOString().slice(0, 10), complaint: '', is_emergency: false });
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadQueues = () => api('/queues').then(setQueues).catch(() => {});

  useEffect(() => {
    let active = true;
    Promise.all([
      api('/lookups/facilities?faskes1=1'), api('/lookups/doctors'), api('/lookups/poli'),
      isAdmin ? api('/participants') : Promise.resolve([]),
      api('/queues')
    ]).then(([f, d, p, parts, q]) => {
      if (!active) return;
      setFacilities(f); setDoctors(d); setPoli(p); setParticipants(parts); setQueues(q);
      const registered = f.find((item) => item.id === participant?.registered_faskes_id);
      setForm((prev) => ({
        ...prev,
        participant_id: participant?.id || parts[0]?.id || '',
        facility_id: String(registered?.id || f[0]?.id || ''),
        doctor_id: d.find((doc) => doc.facility_id === (registered?.id || f[0]?.id))?.id || ''
      }));
    }).catch(() => {}).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [isAdmin, participant]);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setMessage(null);
    try {
      const created = await api('/queues', { method: 'POST', body: form });
      await loadQueues();
      setMessage(`Antrean berhasil dibuat dengan nomor ${created.queue_number}.`);
      setForm((prev) => ({ ...prev, complaint: '' }));
    } catch (err) {
      setError(err.message);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm('Batalkan antrean ini?')) return;
    await api(`/queues/${id}`, { method: 'DELETE' });
    await loadQueues();
  };

  if (loading) return <Loading />;

  return (
    <>
      <PageHeader title="Antrean Online" subtitle="Daftar kunjungan ke faskes tingkat 1 terdaftar." badge={isAdmin ? 'Admin' : 'Peserta'} />

      <div className="two-col align-start">
        <Card title="Pendaftaran antrean" subtitle="Lengkapi data berikut untuk mendapatkan nomor antrean.">
          <Alert tone="info" title="Aturan faskes">
            Peserta aktif wajib berobat di <strong>{participant?.faskes_name || 'faskes terdaftar'}</strong> tanpa biaya. Centang darurat hanya untuk keadaan darurat.
          </Alert>
          {error && <Alert tone="danger">{error}</Alert>}
          {message && <Alert tone="success"><CheckCircle2 size={16} /> {message}</Alert>}
          <form onSubmit={submit} className="form-grid">
            {isAdmin && (
              <Field label="Peserta">
                <select value={form.participant_id} onChange={(e) => setForm({ ...form, participant_id: e.target.value })} required>
                  {participants.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.number}</option>)}
                </select>
              </Field>
            )}
            <Field label="Faskes tingkat 1">
              <select value={form.facility_id} onChange={(e) => {
                const fid = Number(e.target.value);
                setForm({ ...form, facility_id: e.target.value, doctor_id: doctors.find((d) => d.facility_id === fid)?.id || '' });
              }} required>
                {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </Field>
            <Field label="Poli">
              <select value={form.poli_id} onChange={(e) => setForm({ ...form, poli_id: e.target.value })}>
                <option value="">Pilih poli (opsional)</option>
                {poli.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Dokter">
              <select value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}>
                <option value="">Pilih dokter (opsional)</option>
                {doctors.filter((d) => !form.facility_id || d.facility_id === Number(form.facility_id)).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialization}</option>)}
              </select>
            </Field>
            <Field label="Tanggal kunjungan">
              <input type="date" value={form.queue_date} onChange={(e) => setForm({ ...form, queue_date: e.target.value })} required />
            </Field>
            <Field label="Keluhan singkat" className="full">
              <textarea rows="3" value={form.complaint} onChange={(e) => setForm({ ...form, complaint: e.target.value })} placeholder="Contoh: demam dan batuk sejak 2 hari" />
            </Field>
            <label className="check-line full warning">
              <input type="checkbox" checked={form.is_emergency} onChange={(e) => setForm({ ...form, is_emergency: e.target.checked })} />
              <span><AlertTriangle size={15} /> Keadaan darurat (boleh di luar faskes terdaftar)</span>
            </label>
            <Button type="submit" className="full"><CalendarCheck size={16} /> Daftar Antrean</Button>
          </form>
        </Card>

        <Card title="Antrean saya" subtitle="Status pendaftaran dan riwayat antrean.">
          <DataTable
            dense
            columns={[
              { key: 'queue_number', label: 'No.', render: (r) => <strong>{r.queue_number}</strong> },
              { key: 'queue_date', label: 'Tanggal', render: (r) => formatDate(r.queue_date) },
              { key: 'facility_name', label: 'Faskes' },
              { key: 'doctor_name', label: 'Dokter', render: (r) => r.doctor_name || '-' },
              { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { key: 'action', label: '', render: (r) => r.status === 'menunggu' ? <button className="link-danger" onClick={() => cancel(r.id)}><XCircle size={15} /> Batal</button> : '-' }
            ]}
            rows={queues}
            empty="Belum ada antrean."
          />
        </Card>
      </div>
    </>
  );
}

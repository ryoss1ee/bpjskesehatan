import { useEffect, useState } from 'react';
import { MessageSquareText, Plus, Send } from 'lucide-react';
import { api, formatDate } from '../api';
import { Alert, Badge, Button, Card, DataTable, Field, Loading, Modal, PageHeader } from '../components/ui';

export default function Complaints() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ category: 'Layanan', title: '', description: '' });

  const load = () => api('/complaints').then(setRows).catch(() => {});
  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    try {
      await api('/complaints', { method: 'POST', body: form });
      await load();
      setShow(false);
      setForm({ category: 'Layanan', title: '', description: '' });
    } catch (err) { setError(err.message); }
  };

  if (loading) return <Loading />;

  return (
    <>
      <PageHeader title="Pengaduan" subtitle="Sampaikan keluhan layanan dan pantau statusnya." badge="Simulasi">
        <Button onClick={() => setShow(true)}><Plus size={16} /> Buat Pengaduan</Button>
      </PageHeader>

      <Card title="Riwayat pengaduan" subtitle={`${rows.length} laporan tercatat.`}>
        <DataTable
          columns={[
            { key: 'title', label: 'Judul', render: (r) => <strong>{r.title}</strong> },
            { key: 'category', label: 'Kategori' },
            { key: 'created_at', label: 'Tanggal', render: (r) => formatDate(r.created_at) },
            { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            { key: 'response', label: 'Tanggapan', render: (r) => r.response || '-' }
          ]}
          rows={rows}
          empty="Belum ada pengaduan."
        />
      </Card>

      {show && (
        <Modal title="Buat Pengaduan" subtitle="Laporan Anda akan tersimpan pada data simulasi." onClose={() => setShow(false)}>
          {error && <Alert tone="danger">{error}</Alert>}
          <form onSubmit={submit} className="form-grid">
            <Field label="Kategori">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['Layanan', 'Faskes', 'Pembayaran', 'Antrean', 'Lainnya'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Judul" className="full"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ringkas keluhan Anda" required /></Field>
            <Field label="Deskripsi" className="full"><textarea rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Jelaskan secara detail" required /></Field>
            <div className="form-actions full"><Button type="button" variant="ghost" onClick={() => setShow(false)}>Batal</Button><Button type="submit"><Send size={16} /> Kirim</Button></div>
          </form>
        </Modal>
      )}
    </>
  );
}

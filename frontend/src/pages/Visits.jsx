import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { api, formatDate } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Badge, Button, Card, DataTable, Field, Loading, Modal, PageHeader, TextRow } from '../components/ui';

const emptyItem = () => ({ medicine_id: '', quantity: 1, dosage: '1 tablet', frequency: '3x sehari', duration_days: 3 });

export default function Visits() {
  const { user, participant } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [icd, setIcd] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);

  const resetForm = () => {
    const registered = facilities.find((f) => f.id === participant?.registered_faskes_id) || facilities.find((f) => f.is_faskes_tingkat_1);
    setForm({
      participant_id: participant?.id || participants[0]?.id || '',
      facility_id: registered?.id || '',
      doctor_id: '',
      visit_date: new Date().toISOString().slice(0, 10),
      complaint: '',
      is_emergency: false,
      diagnosis_codes: [''],
      items: [emptyItem()],
      needs_referral: false,
      to_facility_id: facilities.find((f) => f.category === 'rs')?.id || '',
      reason: '',
      notes: ''
    });
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api('/visits'), api('/lookups/icd10'), api('/lookups/medicines'), api('/lookups/facilities'),
      api('/lookups/doctors'), isAdmin ? api('/participants') : Promise.resolve([])
    ]).then(([v, i, m, f, d, p]) => {
      if (!active) return;
      setRows(v); setIcd(i); setMedicines(m); setFacilities(f); setDoctors(d); setParticipants(p);
      const registered = f.find((item) => item.id === participant?.registered_faskes_id) || f.find((item) => item.is_faskes_tingkat_1);
      setForm({
        participant_id: participant?.id || p[0]?.id || '',
        facility_id: registered?.id || '',
        doctor_id: '',
        visit_date: new Date().toISOString().slice(0, 10),
        complaint: '', is_emergency: false, diagnosis_codes: [''], items: [emptyItem()],
        needs_referral: false, to_facility_id: f.find((item) => item.category === 'rs')?.id || '', reason: '', notes: ''
      });
    }).catch(() => {}).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [isAdmin, participant]);

  const openDetail = async (row) => {
    const data = await api(`/visits/${row.id}`);
    setDetail(data);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const codes = form.diagnosis_codes.filter(Boolean);
    if (!codes.length) { setError('Minimal satu diagnosis ICD-10 wajib dipilih.'); return; }
    try {
      const payload = {
        participant_id: form.participant_id,
        facility_id: form.facility_id,
        doctor_id: form.doctor_id || null,
        visit_date: form.visit_date,
        complaint: form.complaint || 'Pemeriksaan umum',
        is_emergency: form.is_emergency,
        notes: form.notes || null,
        diagnosis_codes: codes,
        prescriptions: [{ items: form.items.filter((it) => it.medicine_id), notes: 'Resep simulasi' }],
        referral: form.needs_referral ? { to_facility_id: form.to_facility_id, reason: form.reason || 'Kasus tidak dapat ditangani di faskes tingkat 1' } : null
      };
      await api('/visits', { method: 'POST', body: payload });
      setRows(await api('/visits'));
      setShowForm(false);
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading || !form) return <Loading />;

  return (
    <>
      <PageHeader title="Kunjungan Berobat" subtitle="Catatan kunjungan, diagnosis ICD-10 ganda, resep obat, dan rujukan." badge="Data Medis">
        <Button onClick={() => { setError(''); setShowForm(true); }}><Plus size={16} /> Tambah Kunjungan</Button>
      </PageHeader>

      <Alert tone="warning" title="Kunjungan gratis di faskes terdaftar">
        Sistem menolak kunjungan non-darurat di luar faskes tingkat 1 tempat peserta terdaftar. Jika kasus tidak dapat ditangani, centang opsi rujukan untuk menerbitkan surat rujukan rumah sakit.
      </Alert>

      <Card title="Riwayat kunjungan" subtitle={`${rows.length} kunjungan tercatat.`}>
        <DataTable
          columns={[
            { key: 'visit_date', label: 'Tanggal', render: (r) => formatDate(r.visit_date) },
            { key: 'participant_name', label: 'Peserta', render: (r) => isAdmin ? <strong>{r.participant_name}</strong> : '-' },
            { key: 'facility_name', label: 'Faskes' },
            { key: 'doctor_name', label: 'Dokter', render: (r) => r.doctor_name || '-' },
            { key: 'diagnosis', label: 'Diagnosis', render: (r) => <Badge tone="info">{r.total_diagnosis} ICD-10</Badge> },
            { key: 'resep', label: 'Resep', render: (r) => `${r.total_resep} resep` },
            { key: 'is_free', label: 'Biaya', render: (r) => <Badge>{r.is_free ? 'Gratis' : 'Darurat'}</Badge> },
            { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            { key: 'detail', label: '', render: (r) => <button className="text-link" onClick={() => openDetail(r)}>Detail</button> }
          ]}
          rows={rows}
          empty="Belum ada kunjungan berobat."
          onRowClick={openDetail}
        />
      </Card>

      {showForm && (
        <Modal title="Tambah Kunjungan Berobat" subtitle="Satu kunjungan dapat memiliki beberapa diagnosis dan obat." onClose={() => setShowForm(false)} width="860px">
          {error && <Alert tone="danger">{error}</Alert>}
          <form onSubmit={submit} className="form-grid">
            {isAdmin && (
              <Field label="Peserta">
                <select value={form.participant_id} onChange={(e) => {
                  const pid = Number(e.target.value);
                  const p = participants.find((x) => x.id === pid);
                  setForm({ ...form, participant_id: e.target.value, facility_id: p?.registered_faskes_id || form.facility_id });
                }} required>
                  {participants.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.number}</option>)}
                </select>
              </Field>
            )}
            <Field label="Tanggal kunjungan"><input type="date" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} required /></Field>
            <Field label="Faskes" hint="Non-darurat harus sama dengan faskes terdaftar.">
              <select value={form.facility_id} onChange={(e) => setForm({ ...form, facility_id: e.target.value })} required>
                {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} {f.is_faskes_tingkat_1 ? '(Faskes 1)' : ''}</option>)}
              </select>
            </Field>
            <Field label="Dokter">
              <select value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}>
                <option value="">Pilih dokter</option>
                {doctors.filter((d) => !form.facility_id || d.facility_id === Number(form.facility_id)).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialization}</option>)}
              </select>
            </Field>
            <Field label="Keluhan" className="full"><textarea rows="2" value={form.complaint} onChange={(e) => setForm({ ...form, complaint: e.target.value })} placeholder="Keluhan utama pasien" /></Field>

            <div className="form-section full">
              <div className="section-head"><h3>Diagnosis ICD-10</h3><button type="button" className="btn btn-outline btn-sm" onClick={() => setForm({ ...form, diagnosis_codes: [...form.diagnosis_codes, ''] })}><Plus size={14} /> Tambah diagnosis</button></div>
              {form.diagnosis_codes.map((code, i) => (
                <div className="repeater-row" key={i}>
                  <span className="row-index">{i === 0 ? 'Utama' : `Ke-${i + 1}`}</span>
                  <select value={code} onChange={(e) => {
                    const next = [...form.diagnosis_codes]; next[i] = e.target.value; setForm({ ...form, diagnosis_codes: next });
                  }} required>
                    <option value="">Pilih kode ICD-10</option>
                    {icd.map((item) => <option key={item.id} value={item.code}>{item.code} · {item.name}</option>)}
                  </select>
                  {form.diagnosis_codes.length > 1 && <button type="button" className="icon-btn danger" onClick={() => setForm({ ...form, diagnosis_codes: form.diagnosis_codes.filter((_, idx) => idx !== i) })}><Trash2 size={15} /></button>}
                </div>
              ))}
            </div>

            <div className="form-section full">
              <div className="section-head"><h3>Resep obat</h3><button type="button" className="btn btn-outline btn-sm" onClick={() => setForm({ ...form, items: [...form.items, emptyItem()] })}><Plus size={14} /> Tambah obat</button></div>
              {form.items.map((item, i) => (
                <div className="repeater-row multi" key={i}>
                  <select value={item.medicine_id} onChange={(e) => {
                    const next = [...form.items]; next[i] = { ...item, medicine_id: e.target.value }; setForm({ ...form, items: next });
                  }}>
                    <option value="">Pilih obat</option>
                    {medicines.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.strength} {m.unit}</option>)}
                  </select>
                  <input type="number" min="1" value={item.quantity} onChange={(e) => { const next = [...form.items]; next[i] = { ...item, quantity: e.target.value }; setForm({ ...form, items: next }); }} placeholder="Jumlah" />
                  <input value={item.dosage} onChange={(e) => { const next = [...form.items]; next[i] = { ...item, dosage: e.target.value }; setForm({ ...form, items: next }); }} placeholder="Dosis" />
                  <input value={item.frequency} onChange={(e) => { const next = [...form.items]; next[i] = { ...item, frequency: e.target.value }; setForm({ ...form, items: next }); }} placeholder="Frekuensi" />
                  <input type="number" min="1" value={item.duration_days} onChange={(e) => { const next = [...form.items]; next[i] = { ...item, duration_days: e.target.value }; setForm({ ...form, items: next }); }} placeholder="Hari" />
                  {form.items.length > 1 && <button type="button" className="icon-btn danger" onClick={() => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) })}><Trash2 size={15} /></button>}
                </div>
              ))}
            </div>

            <div className="form-section full">
              <label className="check-line warning"><input type="checkbox" checked={form.is_emergency} onChange={(e) => setForm({ ...form, is_emergency: e.target.checked })} /><span><AlertTriangle size={15} /> Kunjungan darurat (pengecualian aturan faskes)</span></label>
              <label className="check-line"><input type="checkbox" checked={form.needs_referral} onChange={(e) => setForm({ ...form, needs_referral: e.target.checked })} /><span><FileText size={15} /> Kasus tidak dapat ditangani di faskes 1 — terbitkan surat rujukan RS</span></label>
              {form.needs_referral && (
                <div className="form-grid inner">
                  <Field label="Rumah sakit tujuan">
                    <select value={form.to_facility_id} onChange={(e) => setForm({ ...form, to_facility_id: e.target.value })} required>
                      {facilities.filter((f) => f.category === 'rs').map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </Field>
                  <Field label="Alasan rujukan"><input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Alasan klinis rujukan" /></Field>
                </div>
              )}
            </div>

            <Field label="Catatan tambahan" className="full"><textarea rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <div className="form-actions full"><Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Batal</Button><Button type="submit"><Stethoscope size={16} /> Simpan Kunjungan</Button></div>
          </form>
        </Modal>
      )}

      {detail && (
        <Modal title={`Detail Kunjungan #${detail.id}`} subtitle={`${formatDate(detail.visit_date)} · ${detail.facility_name}`} onClose={() => setDetail(null)} width="880px">
          <div className="info-grid">
            <TextRow label="Peserta" value={`${detail.participant_name} · ${detail.participant_number}`} />
            <TextRow label="Dokter" value={detail.doctor_name || '-'} />
            <TextRow label="Keluhan" value={detail.complaint} />
            <TextRow label="Keadaan" value={detail.is_emergency ? 'Darurat' : 'Non-darurat'} />
            <TextRow label="Biaya" value={detail.is_free ? 'Gratis (faskes terdaftar)' : `Berbayar (${detail.service_cost})`} />
            <TextRow label="Status" value={<Badge>{detail.status}</Badge>} />
          </div>
          <h3 className="subhead">Diagnosis ICD-10 ({detail.diagnoses.length})</h3>
          <DataTable dense columns={[
            { key: 'code', label: 'Kode', render: (r) => <strong>{r.code}</strong> },
            { key: 'name', label: 'Nama diagnosis' },
            { key: 'diagnosis_order', label: 'Urutan', render: (r) => <Badge>{r.diagnosis_order}</Badge> }
          ]} rows={detail.diagnoses} />
          <h3 className="subhead">Resep obat ({detail.prescriptions.length})</h3>
          {detail.prescriptions.map((p) => (
            <div className="prescription-block" key={p.id}>
              <p className="muted">Resep #{p.id} · {formatDate(p.prescription_date)}</p>
              <DataTable dense columns={[
                { key: 'name', label: 'Obat', render: (r) => <strong>{r.name} <small>{r.code}</small></strong> },
                { key: 'dosage', label: 'Dosis' },
                { key: 'frequency', label: 'Frekuensi' },
                { key: 'duration_days', label: 'Lama', render: (r) => `${r.duration_days} hari` },
                { key: 'quantity', label: 'Jumlah' }
              ]} rows={p.items} />
            </div>
          ))}
          {detail.referral && (
            <Alert tone="info" title={`Surat rujukan ${detail.referral.number}`}>
              Ditujukan ke <strong>{detail.referral.to_facility_name}</strong> · {detail.referral.reason}
              <Link to="/referrals" className="text-link"> Lihat surat rujukan</Link>
            </Alert>
          )}
          {!detail.prescriptions.length && <p className="muted">Tidak ada resep pada kunjungan ini.</p>}
        </Modal>
      )}
    </>
  );
}

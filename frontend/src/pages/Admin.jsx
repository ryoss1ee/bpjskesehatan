import { useEffect, useState } from 'react';
import { Activity, Building2, ClipboardList, Code2, Database, FileBarChart, Plus, RefreshCw, ShieldCheck, UserRound, Users } from 'lucide-react';
import { api, currentMonth, formatDate } from '../api';
import { Alert, Badge, Button, Card, DataTable, Field, Loading, Modal, PageHeader, StatCard } from '../components/ui';

const masterConfig = {
  facilities: {
    label: 'Faskes',
    fields: [
      { key: 'code', label: 'Kode' }, { key: 'name', label: 'Nama' },
      { key: 'category', label: 'Kategori', type: 'select', options: ['faskes1', 'rs', 'klinik'] },
      { key: 'is_faskes_tingkat_1', label: 'Faskes tingkat 1', type: 'number', placeholder: '1 atau 0' },
      { key: 'address', label: 'Alamat' }, { key: 'city', label: 'Kota' }, { key: 'phone', label: 'Telepon' }
    ]
  },
  doctors: {
    label: 'Dokter',
    fields: [
      { key: 'name', label: 'Nama dokter' }, { key: 'specialization', label: 'Spesialisasi' },
      { key: 'facility_id', label: 'ID Faskes', type: 'number' }, { key: 'poli_id', label: 'ID Poli', type: 'number' },
      { key: 'license_no', label: 'Nomor SIP' }
    ]
  },
  icd10: {
    label: 'ICD-10',
    fields: [{ key: 'code', label: 'Kode' }, { key: 'name', label: 'Nama penyakit' }, { key: 'category', label: 'Kategori' }, { key: 'chapter', label: 'Bab' }]
  },
  medicines: {
    label: 'Obat',
    fields: [
      { key: 'code', label: 'Kode' }, { key: 'name', label: 'Nama obat' }, { key: 'form', label: 'Bentuk' },
      { key: 'strength', label: 'Kekuatan' }, { key: 'unit', label: 'Satuan' }, { key: 'price', label: 'Harga', type: 'number' }, { key: 'stock', label: 'Stok', type: 'number' }
    ]
  }
};

export default function Admin() {
  const [tab, setTab] = useState('laporan');
  const [month, setMonth] = useState(currentMonth());
  const [topRows, setTopRows] = useState([]);
  const [withoutVisit, setWithoutVisit] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [queues, setQueues] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [audit, setAudit] = useState([]);
  const [master, setMaster] = useState({});
  const [masterTab, setMasterTab] = useState('facilities');
  const [showAdd, setShowAdd] = useState(false);
  const [newData, setNewData] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    const [top, none] = await Promise.all([
      api(`/admin/reports/top-referred-diagnoses?month=${month}`),
      api('/admin/reports/active-without-visit')
    ]);
    setTopRows(top.rows); setWithoutVisit(none.rows);
  };

  const loadAll = async () => {
    const [p, q, c, a, f, d, i, m] = await Promise.all([
      api('/participants'), api('/queues'), api('/complaints'), api('/admin/audit-logs'),
      api('/lookups/facilities'), api('/lookups/doctors'), api('/lookups/icd10'), api('/lookups/medicines')
    ]);
    setParticipants(p); setQueues(q); setComplaints(c); setAudit(a);
    setMaster({ facilities: f, doctors: d, icd10: i, medicines: m });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try { await Promise.all([loadReports(), loadAll()]); } catch { /* handled by UI state */ }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => { if (!loading) loadReports().catch(() => {}); }, [month]);

  const toggleStatus = async (row) => {
    const status = row.status === 'aktif' ? 'nonaktif' : 'aktif';
    await api(`/participants/${row.id}/status`, { method: 'PATCH', body: { status } });
    setParticipants(await api('/participants'));
    setWithoutVisit((await api('/admin/reports/active-without-visit')).rows);
  };

  const updateQueue = async (row, status) => {
    await api(`/queues/${row.id}/status`, { method: 'PATCH', body: { status } });
    setQueues(await api('/queues'));
  };

  const updateComplaint = async (row, status) => {
    await api(`/complaints/${row.id}/status`, { method: 'PATCH', body: { status, response: `Ditanggapi admin: ${status}` } });
    setComplaints(await api('/complaints'));
  };

  const submitMaster = async (e) => {
    e.preventDefault(); setError('');
    try {
      await api(`/admin/${masterTab}`, { method: 'POST', body: newData });
      const endpoint = masterTab === 'facilities' ? 'facilities' : masterTab === 'doctors' ? 'doctors' : masterTab;
      const updated = await api(`/lookups/${endpoint}`);
      setMaster((prev) => ({ ...prev, [masterTab]: updated }));
      setShowAdd(false); setNewData({});
    } catch (err) { setError(err.message); }
  };

  if (loading) return <Loading label="Memuat dashboard admin..." />;
  const max = Math.max(1, ...topRows.map((r) => Number(r.total_rujukan)));

  return (
    <>
      <PageHeader title="Manajemen & Laporan" subtitle="Kelola data master, peserta, dan kueri analitik sistem." badge="Admin">
        <Button variant="outline" onClick={() => { loadReports(); loadAll(); }}><RefreshCw size={16} /> Muat ulang</Button>
      </PageHeader>

      <div className="tabs">
        {[
          ['laporan', 'Laporan Kueri', FileBarChart], ['peserta', 'Data Peserta', Users],
          ['master', 'Data Master', Database], ['aktivitas', 'Aktivitas', Activity]
        ].map(([key, label, Icon]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}><Icon size={16} /> {label}</button>
        ))}
      </div>

      {tab === 'laporan' && (
        <>
          <div className="two-col align-start">
            <Card title="5 Diagnosis Terbanyak yang Dirujuk ke RS" subtitle={`Bulan ${month} · INNER JOIN + COUNT() + ORDER BY`}>
              <div className="field-inline">
                <Field label="Periode bulan"><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
              </div>
              {topRows.length ? (
                <div className="rank-list">
                  {topRows.map((row, i) => (
                    <div className="rank-row" key={row.icd10_code}>
                      <span className="rank-num">{i + 1}</span>
                      <div className="rank-main">
                        <div className="rank-head"><strong>{row.icd10_code}</strong><span>{row.total_rujukan} rujukan</span></div>
                        <p>{row.diagnosis_name}</p>
                        <div className="progress"><span style={{ width: `${(row.total_rujukan / max) * 100}%` }} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p className="muted">Tidak ada rujukan pada bulan ini.</p>}
              <details className="query-details">
                <summary><Code2 size={15} /> Lihat kueri (SQL + DQL)</summary>
                <pre>{`SELECT d.code, d.name, COUNT(vd.id) AS total_rujukan
FROM referrals r
INNER JOIN visits v ON v.id = r.visit_id
INNER JOIN visit_diagnoses vd ON vd.visit_id = v.id
INNER JOIN icd10_codes d ON d.id = vd.icd10_id
WHERE r.issue_date >= ? AND r.issue_date < ?
GROUP BY d.id, d.code, d.name
ORDER BY total_rujukan DESC
LIMIT 5;

-- DQL (Doctrine)
SELECT d.code, d.name, COUNT(vd.id) AS total_rujukan
FROM VisitDiagnosis vd
INNER JOIN vd.visit v
INNER JOIN v.icd10 d
INNER JOIN Referral r WITH r.visit = v
WHERE r.issueDate >= :start AND r.issueDate < :end
GROUP BY d.id, d.code, d.name
ORDER BY total_rujukan DESC`}</pre>
              </details>
            </Card>

            <Card title="Peserta Aktif Tanpa Kunjungan" subtitle="NOT EXISTS · belum pernah berobat sama sekali" >
              <div className="big-number">{withoutVisit.length}<span> peserta</span></div>
              <Alert tone="warning" title="Tindak lanjut">
                Peserta aktif ini belum memiliki catatan kunjungan. Data dapat dipakai untuk simulasi kampanye skrining atau edukasi layanan.
              </Alert>
              <details className="query-details">
                <summary><Code2 size={15} /> Lihat kueri (SQL + DQL)</summary>
                <pre>{`SELECT p.number, p.name
FROM participants p
WHERE p.status = 'aktif'
  AND NOT EXISTS (
    SELECT 1 FROM visits v WHERE v.participant_id = p.id
  )
ORDER BY p.name ASC;

-- DQL (Doctrine)
SELECT p.id, p.number, p.name
FROM Participant p
WHERE p.status = 'aktif'
  AND NOT EXISTS (
    SELECT v.id FROM Visit v WHERE v.participant = p
  )
ORDER BY p.name ASC`}</pre>
              </details>
            </Card>
          </div>
          <Card title="Daftar peserta aktif tanpa kunjungan" subtitle="Hasil kueri NOT EXISTS.">
            <DataTable
              columns={[
                { key: 'nomor_peserta', label: 'Nomor peserta', render: (r) => <strong>{r.nomor_peserta}</strong> },
                { key: 'nama', label: 'Nama' },
                { key: 'jenis_peserta', label: 'Jenis' },
                { key: 'faskes_terdaftar', label: 'Faskes terdaftar' }
              ]}
              rows={withoutVisit}
              empty="Semua peserta aktif sudah pernah melakukan kunjungan."
            />
          </Card>
        </>
      )}

      {tab === 'peserta' && (
        <Card title="Data peserta" subtitle={`${participants.length} peserta terdaftar.`}>
          <DataTable
            dense
            columns={[
              { key: 'number', label: 'Nomor', render: (r) => <strong>{r.number}</strong> },
              { key: 'name', label: 'Nama' },
              { key: 'membership_type', label: 'Jenis' },
              { key: 'class', label: 'Kelas', render: (r) => `Kelas ${r.class}` },
              { key: 'faskes_name', label: 'Faskes' },
              { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { key: 'action', label: '', render: (r) => <button className="text-link" onClick={() => toggleStatus(r)}>{r.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button> }
            ]}
            rows={participants}
          />
        </Card>
      )}

      {tab === 'master' && (
        <>
          <div className="tabs inner-tabs">
            {Object.entries(masterConfig).map(([key, cfg]) => (
              <button key={key} className={masterTab === key ? 'active' : ''} onClick={() => { setMasterTab(key); setNewData({}); }}>{cfg.label}</button>
            ))}
            <Button size="sm" onClick={() => { setError(''); setShowAdd(true); }}><Plus size={15} /> Tambah</Button>
          </div>
          <Card title={`Data ${masterConfig[masterTab].label}`} subtitle={`${(master[masterTab] || []).length} record.`}>
            <DataTable
              dense
              columns={masterConfig[masterTab].fields.slice(0, 6).map((f) => ({ key: f.key, label: f.label }))}
              rows={master[masterTab] || []}
            />
          </Card>
        </>
      )}

      {tab === 'aktivitas' && (
        <div className="two-col align-start">
          <Card title="Antrean terbaru" subtitle="Pantau dan perbarui status antrean.">
            <DataTable dense columns={[
              { key: 'queue_number', label: 'No.' }, { key: 'participant_name', label: 'Peserta' },
              { key: 'facility_name', label: 'Faskes' }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { key: 'action', label: '', render: (r) => <select value="" onChange={(e) => e.target.value && updateQueue(r, e.target.value)}><option value="">Ubah...</option><option value="dipanggil">Dipanggil</option><option value="selesai">Selesai</option><option value="batal">Batal</option></select> }
            ]} rows={queues.slice(0, 15)} />
          </Card>
          <Card title="Pengaduan masuk" subtitle="Perbarui status tanggapan.">
            <DataTable dense columns={[
              { key: 'title', label: 'Judul' }, { key: 'participant_name', label: 'Peserta' },
              { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { key: 'action', label: '', render: (r) => <select value="" onChange={(e) => e.target.value && updateComplaint(r, e.target.value)}><option value="">Ubah...</option><option value="diproses">Diproses</option><option value="ditanggapi">Ditanggapi</option><option value="selesai">Selesai</option></select> }
            ]} rows={complaints.slice(0, 15)} />
          </Card>
        </div>
      )}

      {tab === 'aktivitas' && (
        <Card title="Audit log" subtitle="Catatan aktivitas penting sistem.">
          <DataTable dense columns={[
            { key: 'created_at', label: 'Waktu', render: (r) => formatDate(r.created_at) },
            { key: 'action', label: 'Aksi', render: (r) => <Badge tone="info">{r.action}</Badge> },
            { key: 'entity', label: 'Entitas' }, { key: 'entity_id', label: 'ID' }, { key: 'details', label: 'Detail', render: (r) => <small>{r.details || '-'}</small> }
          ]} rows={audit.slice(0, 20)} />
        </Card>
      )}

      {showAdd && (
        <Modal title={`Tambah ${masterConfig[masterTab].label}`} subtitle="Data baru akan tersimpan pada database simulasi." onClose={() => setShowAdd(false)}>
          {error && <Alert tone="danger">{error}</Alert>}
          <form onSubmit={submitMaster} className="form-grid">
            {masterConfig[masterTab].fields.map((f) => (
              <Field key={f.key} label={f.label}>
                {f.type === 'select' ? (
                  <select value={newData[f.key] || ''} onChange={(e) => setNewData({ ...newData, [f.key]: e.target.value })}>
                    <option value="">Pilih</option>
                    {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input type={f.type || 'text'} value={newData[f.key] ?? ''} placeholder={f.placeholder || ''} onChange={(e) => setNewData({ ...newData, [f.key]: e.target.value })} required />
                )}
              </Field>
            ))}
            <div className="form-actions full"><Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>Batal</Button><Button type="submit">Simpan</Button></div>
          </form>
        </Modal>
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import { FileText, Printer, ShieldCheck } from 'lucide-react';
import { api, formatDate } from '../api';
import { Alert, Badge, Button, Card, DataTable, Loading, Modal, PageHeader, TextRow } from '../components/ui';

export default function Referrals() {
  const [rows, setRows] = useState([]);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/referrals').then(setRows).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const open = async (row) => setDetail(await api(`/referrals/${row.id}`));

  if (loading) return <Loading />;

  return (
    <>
      <PageHeader title="Surat Rujukan" subtitle="Dokumen rujukan rumah sakit yang diterbitkan sistem." badge="Otomatis">
        <span className="count-chip"><FileText size={15} /> {rows.length} surat</span>
      </PageHeader>

      <Alert tone="info" title="Aturan penerbitan">
        Surat rujukan diterbitkan ketika kasus tidak dapat ditangani di faskes tingkat 1. Nomor rujukan dibuat otomatis oleh sistem dengan format <strong>RJ-BULANTAHUN-URUT</strong>.
      </Alert>

      <Card title="Daftar surat rujukan" subtitle="Klik baris untuk melihat dan mencetak surat.">
        <DataTable
          columns={[
            { key: 'number', label: 'Nomor rujukan', render: (r) => <strong>{r.number}</strong> },
            { key: 'issue_date', label: 'Tanggal', render: (r) => formatDate(r.issue_date) },
            { key: 'participant_name', label: 'Peserta' },
            { key: 'from_facility_name', label: 'Faskes asal' },
            { key: 'to_facility_name', label: 'RS tujuan' },
            { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            { key: 'action', label: '', render: (r) => <button className="text-link" onClick={() => open(r)}>Lihat</button> }
          ]}
          rows={rows}
          empty="Belum ada surat rujukan."
          onRowClick={open}
        />
      </Card>

      {detail && (
        <Modal title={`Surat Rujukan ${detail.number}`} subtitle="Dokumen simulasi - bukan surat resmi" onClose={() => setDetail(null)} width="820px">
          <div className="letter-actions">
            <Button onClick={() => window.print()}><Printer size={16} /> Cetak Surat</Button>
          </div>
          <div className="letter printable" id="print-letter">
            <div className="letter-head">
              <div className="letter-logo"><ShieldCheck size={26} /><div><strong>JKN DIGITAL</strong><span>Health Service (Simulasi)</span></div></div>
              <div className="letter-meta">
                <span>No. {detail.number}</span>
                <span>{formatDate(detail.issue_date)}</span>
              </div>
            </div>
            <hr />
            <h2>SURAT RUJUKAN PELAYANAN KESEHATAN</h2>
            <p className="letter-intro">Dengan hormat, kami rujuk pasien berikut untuk mendapatkan pelayanan lanjutan:</p>
            <div className="info-grid">
              <TextRow label="Nama peserta" value={detail.participant_name} />
              <TextRow label="Nomor peserta" value={detail.participant_number} />
              <TextRow label="Tanggal lahir" value={formatDate(detail.birth_date)} />
              <TextRow label="Jenis kelamin" value={detail.gender === 'L' ? 'Laki-laki' : 'Perempuan'} />
              <TextRow label="Faskes asal" value={detail.from_facility_name} />
              <TextRow label="Rumah sakit tujuan" value={detail.to_facility_name} />
            </div>
            <div className="letter-block">
              <span>Diagnosis (ICD-10)</span>
              <p>{detail.diagnosis_summary}</p>
            </div>
            <div className="letter-block">
              <span>Alasan rujukan</span>
              <p>{detail.reason}</p>
            </div>
            <p className="letter-note">Surat ini merupakan hasil simulasi sistem. Tidak berlaku sebagai surat rujukan resmi BPJS Kesehatan.</p>
            <div className="letter-sign">
              <div><span>Petugas Faskes</span><strong>(...........................)</strong></div>
              <div><span>Mengetahui, Peserta</span><strong>(...........................)</strong></div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

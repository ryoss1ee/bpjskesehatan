import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, IdCard, Printer, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Badge, Button, Card, Field, PageHeader } from '../components/ui';

export default function DigitalCard() {
  const { participant } = useAuth();
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState('');

  useEffect(() => {
    if (!participant) return;
    api(`/participants/${participant.id}/family`).then((rows) => {
      setMembers(rows);
      setSelected('utama');
    }).catch(() => {});
  }, [participant]);

  if (!participant) return <Alert tone="warning">Kartu digital hanya tersedia untuk akun peserta.</Alert>;

  const isMember = selected !== 'utama';
  const member = members.find((m) => String(m.id) === String(selected));
  const cardName = isMember ? member?.name : participant.name;
  const cardNumber = isMember ? `${participant.number}-${String(member?.id).padStart(2, '0')}` : participant.number;
  const cardBirth = isMember ? member?.birth_date : participant.birth_date;
  const qrValue = `JKN-DEMO|${cardNumber}|${cardName}|${participant.status}`;

  return (
    <>
      <PageHeader title="Kartu Digital" subtitle="Kartu peserta simulasi untuk keperluan identifikasi internal prototipe." badge="Simulasi">
        <Button variant="outline" onClick={() => window.print()}><Printer size={16} /> Cetak / PDF</Button>
      </PageHeader>

      <Alert tone="warning" title="Bukan kartu BPJS resmi">
        QR code di halaman ini hanya identifikasi internal prototipe, bukan QR resmi BPJS Kesehatan.
      </Alert>

      <div className="card-layout">
        <Card title="Pilih peserta" subtitle="Tampilkan kartu peserta utama atau anggota keluarga.">
          <Field label="Kepesertaan">
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="utama">{participant.name} (Peserta Utama)</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.relationship})</option>)}
            </select>
          </Field>
          <div className="info-grid">
            <div className="text-row"><span>Status</span><Badge>{participant.status}</Badge></div>
            <div className="text-row"><span>Jenis peserta</span><strong>{participant.membership_type}</strong></div>
            <div className="text-row"><span>Kelas</span><strong>{participant.class}</strong></div>
            <div className="text-row"><span>Faskes</span><strong>{participant.faskes_name || '-'}</strong></div>
          </div>
          <Button variant="ghost" onClick={() => window.print()}><Download size={16} /> Unduh sebagai PDF (cetak)</Button>
        </Card>

        <div className="digital-card-wrap">
          <div className="digital-card" id="print-card">
            <div className="digital-card-top">
              <div className="card-logo"><ShieldCheck size={22} /><span>JKN Digital</span></div>
              <div className="card-type">KARTU PESERTA<br /><small>SIMULASI</small></div>
            </div>
            <div className="digital-card-strip">HEALTH SERVICE · DEMO CARD</div>
            <div className="digital-card-body">
              <div className="card-details">
                <span className="card-label">NAMA PESERTA</span>
                <strong>{cardName}</strong>
                <div className="card-two">
                  <div><span className="card-label">NOMOR PESERTA</span><strong>{cardNumber}</strong></div>
                  <div><span className="card-label">TANGGAL LAHIR</span><strong>{cardBirth || '-'}</strong></div>
                </div>
                <div className="card-two">
                  <div><span className="card-label">STATUS</span><strong>{participant.status.toUpperCase()}</strong></div>
                  <div><span className="card-label">KELAS</span><strong>{participant.class}</strong></div>
                </div>
              </div>
              <div className="card-qr">
                <QRCodeSVG value={qrValue} size={108} bgColor="#ffffff" fgColor="#253449" level="M" />
                <span>QR Identifikasi Demo</span>
              </div>
            </div>
            <div className="digital-card-foot">
              <span>{participant.faskes_name || 'Faskes belum ditentukan'}</span>
              <span><IdCard size={13} /> {participant.membership_type}</span>
            </div>
          </div>
          <p className="card-caption">Tunjukkan kartu ini saat pendaftaran antrean di faskes simulasi.</p>
        </div>
      </div>
    </>
  );
}

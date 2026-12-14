import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, IdCard, Phone, ShieldCheck, UserRound, Users } from 'lucide-react';
import { api, formatDate } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Badge, Card, DataTable, Loading, PageHeader, TextRow } from '../components/ui';

export default function Profile() {
  const { participant, user } = useAuth();
  const [family, setFamily] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!participant) { setLoading(false); return; }
    api(`/participants/${participant.id}/family`).then(setFamily).catch(() => {}).finally(() => setLoading(false));
  }, [participant]);

  if (loading) return <Loading />;
  if (!participant) return <Alert tone="warning">Akun admin tidak memiliki data peserta pribadi.</Alert>;

  return (
    <>
      <PageHeader title="Profil & Keluarga" subtitle="Informasi kepesertaan simulasi dan anggota keluarga terhubung." badge="Data Dummy">
        <Link to="/card" className="btn btn-primary btn-md"><IdCard size={16} /> Kartu Digital</Link>
      </PageHeader>

      <div className="two-col align-start">
        <Card title="Data peserta" subtitle="Identitas dan status kepesertaan.">
          <div className="profile-banner">
            <div className="avatar large">{(participant.name || 'P')[0]}</div>
            <div>
              <h3>{participant.name}</h3>
              <p>{participant.number}</p>
              <div className="hero-tags"><Badge>{participant.status}</Badge><Badge tone="info">{participant.membership_type}</Badge></div>
            </div>
          </div>
          <div className="info-grid">
            <TextRow label="Tanggal lahir" value={formatDate(participant.birth_date)} />
            <TextRow label="Jenis kelamin" value={participant.gender === 'L' ? 'Laki-laki' : 'Perempuan'} />
            <TextRow label="Kelas perawatan" value={`Kelas ${participant.class}`} />
            <TextRow label="Nomor peserta" value={participant.number} />
            <TextRow label="Telepon" value={participant.phone || '-'} />
            <TextRow label="Alamat" value={participant.address || '-'} />
          </div>
        </Card>

        <Card title="Faskes & akun" subtitle="Faskes tingkat 1 yang menjadi tempat berobat.">
          <div className="info-highlight">
            <Building2 size={22} />
            <div>
              <span>Faskes tingkat 1 terdaftar</span>
              <strong>{participant.faskes_name || '-'}</strong>
              <small>{participant.faskes_address || '-'}</small>
            </div>
          </div>
          <div className="info-grid">
            <TextRow label="Username" value={user?.username} />
            <TextRow label="Email akun" value={user?.email} />
            <TextRow label="Status faskes" value={participant.faskes_category === 'faskes1' ? 'Faskes Tingkat 1' : '-'} />
            <TextRow label="Kontak faskes" value={participant.faskes_phone || '-'} />
          </div>
          <Alert tone="info" title="Catatan">
            Perubahan pada halaman ini hanya bersifat simulasi lokal dan tidak mengubah data kepesertaan resmi BPJS Kesehatan.
          </Alert>
        </Card>
      </div>

      <Card title="Anggota keluarga" subtitle={`${family.length} orang terhubung dengan peserta ini.`}>
        <DataTable
          columns={[
            { key: 'name', label: 'Nama', render: (r) => <strong>{r.name}</strong> },
            { key: 'relationship', label: 'Hubungan' },
            { key: 'birth_date', label: 'Tanggal lahir', render: (r) => formatDate(r.birth_date) },
            { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> }
          ]}
          rows={family}
          empty="Belum ada anggota keluarga terdaftar."
        />
      </Card>
    </>
  );
}

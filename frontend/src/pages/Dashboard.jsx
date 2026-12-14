import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowUpRight, Building2, CalendarCheck, ClipboardList, CreditCard, FileHeart, IdCard,
  MessageSquareText, Search, ShieldCheck, Stethoscope, UserRound, Wallet
} from 'lucide-react';
import { api, formatDate } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, Badge, Card, Loading, PageHeader, StatCard } from '../components/ui';

const quickAccess = [
  { to: '/card', label: 'Kartu Digital', icon: IdCard, tone: 'primary' },
  { to: '/queue', label: 'Buat Antrean', icon: CalendarCheck, tone: 'blue' },
  { to: '/facilities', label: 'Cari Faskes', icon: Search, tone: 'teal' },
  { to: '/visits', label: 'Riwayat Kunjungan', icon: ClipboardList, tone: 'violet' },
  { to: '/payments', label: 'Info Iuran', icon: Wallet, tone: 'amber' },
  { to: '/complaints', label: 'Pengaduan', icon: MessageSquareText, tone: 'rose' }
];

export default function Dashboard() {
  const { user, participant } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [data, setData] = useState(null);
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (isAdmin) {
          const stats = await api('/admin/stats');
          if (active) setAdminStats(stats);
        } else {
          const [visits, referrals, payments, queues] = await Promise.all([
            api('/visits'), api('/referrals'), api('/payments'), api('/queues')
          ]);
          if (active) setData({ visits, referrals, payments, queues });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [isAdmin]);

  if (loading) return <Loading />;

  if (isAdmin) {
    const s = adminStats?.stats || {};
    return (
      <>
        <PageHeader title="Ringkasan Sistem" subtitle="Statistik operasional dan aktivitas layanan simulasi." badge="Admin">
          <Link to="/admin" className="btn btn-primary btn-md">Buka Laporan <ArrowUpRight size={16} /></Link>
        </PageHeader>
        <div className="stat-grid">
          <StatCard icon={UserRound} label="Total peserta aktif" value={s.total_peserta ?? '-'} tone="primary" />
          <StatCard icon={Stethoscope} label="Kunjungan bulan ini" value={s.kunjungan_bulan_ini ?? '-'} tone="blue" />
          <StatCard icon={CalendarCheck} label="Antrean hari ini" value={s.antrean_hari_ini ?? '-'} tone="teal" />
          <StatCard icon={Building2} label="Fasilitas kesehatan" value={s.fasilitas_kesehatan ?? '-'} tone="amber" />
          <StatCard icon={FileHeart} label="Surat rujukan" value={s.surat_rujukan ?? '-'} tone="rose" />
          <StatCard icon={MessageSquareText} label="Pengaduan masuk" value={s.pengaduan_masuk ?? '-'} tone="violet" />
        </div>
        <Card title="Tren kunjungan per bulan" subtitle="Enam bulan terakhir (data simulasi)">
          <div className="bar-chart">
            {(adminStats?.trend || []).map((item) => (
              <div className="bar-col" key={item.month}>
                <div className="bar-value">{item.total}</div>
                <div className="bar" style={{ height: `${Math.max(8, item.total * 9)}px` }} />
                <span>{item.month}</span>
              </div>
            ))}
          </div>
        </Card>
      </>
    );
  }

  const unpaid = (data?.payments || []).filter((p) => p.status === 'belum_bayar');
  const upcoming = (data?.queues || []).filter((q) => q.status === 'menunggu').slice(0, 3);

  return (
    <>
      <PageHeader title={`Halo, ${participant?.name?.split(' ')[0] || user?.name || 'Peserta'}`} subtitle="Ringkasan kepesertaan dan akses layanan kesehatan Anda." badge="Peserta" />

      <div className="dashboard-hero">
        <div>
          <span className="eyebrow">KARTU PESERTA</span>
          <h2>{participant?.name}</h2>
          <p>Nomor peserta <strong>{participant?.number}</strong></p>
          <div className="hero-tags">
            <Badge>{participant?.status}</Badge>
            <Badge tone="info">{participant?.membership_type}</Badge>
            <Badge tone="neutral">Kelas {participant?.class}</Badge>
          </div>
        </div>
        <div className="hero-faskes">
          <Building2 size={22} />
          <div>
            <span>Faskes tingkat 1 terdaftar</span>
            <strong>{participant?.faskes_name || 'Belum ditentukan'}</strong>
          </div>
          <Link to="/card" className="hero-link">Lihat kartu <ArrowUpRight size={15} /></Link>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard icon={Stethoscope} label="Total kunjungan" value={data?.visits?.length ?? 0} tone="primary" />
        <StatCard icon={FileHeart} label="Surat rujukan" value={data?.referrals?.length ?? 0} tone="rose" />
        <StatCard icon={CalendarCheck} label="Antrean menunggu" value={upcoming.length} tone="teal" />
        <StatCard icon={CreditCard} label="Tagihan belum dibayar" value={unpaid.length} tone="amber" />
      </div>

      <Alert tone="info" title="Aturan layanan">
        Kunjungan berobat gratis hanya di <strong>faskes tingkat 1 tempat Anda terdaftar</strong>. Keadaan darurat dapat langsung ke IGD rumah sakit. Jika kasus tidak dapat ditangani di faskes, sistem akan menerbitkan surat rujukan.
      </Alert>

      <Card title="Akses cepat" subtitle="Pilih layanan yang ingin digunakan.">
        <div className="quick-grid">
          {quickAccess.map(({ to, label, icon: Icon, tone }) => (
            <Link key={to} to={to} className="quick-item">
              <span className={`quick-icon quick-${tone}`}><Icon size={20} /></span>
              <span>{label}</span>
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      </Card>

      <div className="two-col">
        <Card title="Kunjungan terakhir" subtitle="Riwayat pelayanan kesehatan Anda.">
          {(data?.visits || []).length ? (
            <div className="mini-list">
              {data.visits.slice(0, 4).map((v) => (
                <div className="mini-row" key={v.id}>
                  <div className="mini-icon"><Stethoscope size={17} /></div>
                  <div className="mini-main">
                    <strong>{v.facility_name}</strong>
                    <span>{formatDate(v.visit_date)} · {v.total_diagnosis} diagnosis · {v.total_resep} resep</span>
                  </div>
                  <Badge>{v.status}</Badge>
                </div>
              ))}
            </div>
          ) : <p className="muted">Belum ada kunjungan.</p>}
          <Link to="/visits" className="text-link">Lihat semua riwayat <ArrowUpRight size={14} /></Link>
        </Card>
        <Card title="Antrean berjalan" subtitle="Status pendaftaran antrean Anda.">
          {upcoming.length ? (
            <div className="mini-list">
              {upcoming.map((q) => (
                <div className="mini-row" key={q.id}>
                  <div className="mini-icon"><CalendarCheck size={17} /></div>
                  <div className="mini-main">
                    <strong>{q.facility_name}</strong>
                    <span>{formatDate(q.queue_date)} · Nomor {q.queue_number}</span>
                  </div>
                  <Badge>{q.status}</Badge>
                </div>
              ))}
            </div>
          ) : <p className="muted">Tidak ada antrean aktif.</p>}
          <Link to="/queue" className="text-link">Buat antrean baru <ArrowUpRight size={14} /></Link>
        </Card>
      </div>

      <Card title="Artikel terbaru" subtitle="Informasi dan edukasi kesehatan.">
        <ArticlesPreview />
      </Card>
    </>
  );
}

function ArticlesPreview() {
  const [articles, setArticles] = useState([]);
  useEffect(() => { api('/lookups/articles').then(setArticles).catch(() => {}); }, []);
  return (
    <div className="article-preview">
      {articles.slice(0, 3).map((a) => (
        <Link to="/articles" key={a.id} className="article-tile">
          <span className="tag">{a.category}</span>
          <strong>{a.title}</strong>
          <p>{a.summary}</p>
        </Link>
      ))}
    </div>
  );
}

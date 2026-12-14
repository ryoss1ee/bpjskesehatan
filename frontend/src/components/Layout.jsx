import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, CalendarCheck, ClipboardList, FileText, LayoutDashboard, LogOut, Menu,
  MessageSquareText, Newspaper, IdCard, Building2, ShieldCheck, Stethoscope, UserRound, Wallet, X
} from 'lucide-react';
import { useAuth } from '../AuthContext';

const memberNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'Profil & Keluarga', icon: UserRound },
  { to: '/card', label: 'Kartu Digital', icon: IdCard },
  { to: '/facilities', label: 'Faskes & Dokter', icon: Building2 },
  { to: '/queue', label: 'Antrean Online', icon: CalendarCheck },
  { to: '/visits', label: 'Kunjungan Berobat', icon: Stethoscope },
  { to: '/referrals', label: 'Surat Rujukan', icon: FileText },
  { to: '/payments', label: 'Iuran & Pembayaran', icon: Wallet },
  { to: '/complaints', label: 'Pengaduan', icon: MessageSquareText },
  { to: '/articles', label: 'Informasi', icon: Newspaper }
];

const adminNav = [
  { to: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/admin', label: 'Manajemen & Laporan', icon: ShieldCheck },
  { to: '/facilities', label: 'Data Faskes', icon: Building2 },
  { to: '/visits', label: 'Riwayat Pelayanan', icon: ClipboardList },
  { to: '/articles', label: 'Informasi', icon: Newspaper }
];

const titles = {
  dashboard: 'Dashboard', profile: 'Profil Peserta', card: 'Kartu Digital', facilities: 'Faskes & Dokter',
  queue: 'Antrean Online', visits: 'Kunjungan Berobat', referrals: 'Surat Rujukan', payments: 'Iuran & Pembayaran',
  complaints: 'Pengaduan', articles: 'Informasi & Edukasi', admin: 'Manajemen & Laporan'
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const nav = user?.role === 'admin' ? adminNav : memberNav;
  const segment = location.pathname.split('/')[1];
  const title = titles[segment] || 'JKN Digital';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Activity size={22} /></div>
          <div>
            <strong>JKN Digital</strong>
            <span>Health Service</span>
          </div>
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
        </div>
        <nav className="side-nav">
          <p className="nav-label">MENU {user?.role === 'admin' ? 'ADMIN' : 'PESERTA'}</p>
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="demo-note">
            <ShieldCheck size={16} />
            <span>Prototipe dengan data dummy. Tidak terhubung ke BPJS Kesehatan.</span>
          </div>
        </div>
      </aside>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu size={20} /></button>
            <div>
              <p className="topbar-title">{title}</p>
              <p className="topbar-sub">JKN Digital Health Service</p>
            </div>
          </div>
          <div className="topbar-right">
            <button className="icon-btn" onClick={() => navigate('/complaints')} aria-label="Notifikasi"><Bell size={19} /></button>
            <div className="user-chip">
              <div className="avatar">{(user?.name || 'U').slice(0, 1).toUpperCase()}</div>
              <div className="user-meta">
                <strong>{user?.name}</strong>
                <span>{user?.role === 'admin' ? 'Administrator' : 'Peserta'}</span>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}><LogOut size={16} /> Keluar</button>
          </div>
        </header>

        <main className="content">{children}</main>

        <nav className="bottom-nav">
          {[nav[0], nav[3] || nav[1], nav[4] || nav[2], nav[5] || nav[2]].filter(Boolean).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `bottom-item ${isActive ? 'active' : ''}`}>
              <Icon size={19} />
              <span>{label.split(' ')[0]}</span>
            </NavLink>
          ))}
          <button className="bottom-item" onClick={() => setOpen(true)}><Menu size={19} /><span>Menu</span></button>
        </nav>
      </div>
    </div>
  );
}

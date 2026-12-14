import { Navigate, Route, Routes } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { useAuth } from './AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import DigitalCard from './pages/DigitalCard';
import Facilities from './pages/Facilities';
import Queue from './pages/Queue';
import Visits from './pages/Visits';
import Referrals from './pages/Referrals';
import Payments from './pages/Payments';
import Complaints from './pages/Complaints';
import Articles from './pages/Articles';
import Admin from './pages/Admin';

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash"><Activity className="spin" size={32} /><p>Menyiapkan JKN Digital...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash"><Activity className="spin" size={32} /><p>Menyiapkan JKN Digital...</p></div>;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace /> : <Login />} />
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/profile" element={<Protected><Profile /></Protected>} />
      <Route path="/card" element={<Protected><DigitalCard /></Protected>} />
      <Route path="/facilities" element={<Protected><Facilities /></Protected>} />
      <Route path="/queue" element={<Protected><Queue /></Protected>} />
      <Route path="/visits" element={<Protected><Visits /></Protected>} />
      <Route path="/referrals" element={<Protected><Referrals /></Protected>} />
      <Route path="/payments" element={<Protected><Payments /></Protected>} />
      <Route path="/complaints" element={<Protected><Complaints /></Protected>} />
      <Route path="/articles" element={<Protected><Articles /></Protected>} />
      <Route path="/admin" element={<Protected adminOnly><Admin /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

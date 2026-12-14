import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Info, ReceiptText, Wallet } from 'lucide-react';
import { api, formatDate, formatMoney } from '../api';
import { Alert, Badge, Card, DataTable, Loading, PageHeader, StatCard } from '../components/ui';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('tagihan');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api('/payments'), api('/payments/history')]).then(([p, h]) => {
      setPayments(p); setHistory(h);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;
  const unpaid = payments.filter((p) => p.status === 'belum_bayar');
  const total = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <>
      <PageHeader title="Iuran & Pembayaran" subtitle="Informasi tagihan dan riwayat transaksi simulasi." badge="Simulasi" />

      <div className="stat-grid three">
        <StatCard icon={Wallet} label="Total tagihan" value={formatMoney(total)} tone="primary" />
        <StatCard icon={CreditCard} label="Belum dibayar" value={unpaid.length} tone="amber" />
        <StatCard icon={CheckCircle2} label="Riwayat transaksi" value={history.length} tone="teal" />
      </div>

      <Alert tone="info" title="Nomor Virtual Account simulasi">
        Nomor VA pada halaman ini hanya contoh. Lakukan pembayaran melalui kanal resmi BPJS Kesehatan untuk tagihan sebenarnya.
      </Alert>

      <div className="tabs">
        <button className={tab === 'tagihan' ? 'active' : ''} onClick={() => setTab('tagihan')}><ReceiptText size={16} /> Tagihan</button>
        <button className={tab === 'riwayat' ? 'active' : ''} onClick={() => setTab('riwayat')}><CheckCircle2 size={16} /> Riwayat Pembayaran</button>
      </div>

      {tab === 'tagihan' ? (
        <Card title="Tagihan iuran" subtitle={`${payments.length} tagihan ditemukan.`}>
          <DataTable
            columns={[
              { key: 'period', label: 'Periode', render: (r) => <strong>{r.period}</strong> },
              { key: 'amount', label: 'Jumlah', render: (r) => formatMoney(r.amount) },
              { key: 'due_date', label: 'Jatuh tempo', render: (r) => formatDate(r.due_date) },
              { key: 'va_number', label: 'VA simulasi', render: (r) => <code>{r.va_number}</code> },
              { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { key: 'paid_at', label: 'Dibayar', render: (r) => formatDate(r.paid_at) }
            ]}
            rows={payments}
            empty="Belum ada tagihan."
          />
        </Card>
      ) : (
        <Card title="Riwayat pembayaran" subtitle="Transaksi yang tercatat pada data simulasi.">
          <DataTable
            columns={[
              { key: 'transaction_no', label: 'No. transaksi', render: (r) => <strong>{r.transaction_no}</strong> },
              { key: 'period', label: 'Periode' },
              { key: 'amount', label: 'Jumlah', render: (r) => formatMoney(r.amount) },
              { key: 'method', label: 'Metode' },
              { key: 'paid_at', label: 'Tanggal', render: (r) => formatDate(r.paid_at) }
            ]}
            rows={history}
            empty="Belum ada riwayat pembayaran."
          />
        </Card>
      )}
      <p className="footer-note"><Info size={14} /> Data keuangan pada website ini seluruhnya dummy untuk keperluan demonstrasi.</p>
    </>
  );
}

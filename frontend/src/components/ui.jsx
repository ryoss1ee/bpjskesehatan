import { X, Inbox, Loader2 } from 'lucide-react';

export function Card({ title, subtitle, action, children, className = '', padded = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={padded ? 'card-body' : ''}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, badge, children }) {
  return (
    <div className="page-head">
      <div>
        <div className="page-title-row">
          <h1>{title}</h1>
          {badge && <Badge tone="info">{badge}</Badge>}
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }) {
  const normalized = String(children || '')
    .toLowerCase()
    .replace(/\s+/g, '_');
  const map = {
    aktif: 'success', lunas: 'success', selesai: 'success', diterima: 'success', dipanggil: 'info',
    belum_bayar: 'warning', menunggu: 'warning', diproses: 'info', ditanggapi: 'info', diterbitkan: 'info',
    nonaktif: 'danger', batal: 'danger', dirujuk: 'danger', perlu_rujukan: 'warning',
    utama: 'info', sekunder: 'neutral', darurat: 'danger', gratis: 'success', berbayar: 'warning'
  };
  const finalTone = tone === 'neutral' ? map[normalized] || 'neutral' : tone;
  return <span className={`badge badge-${finalTone}`}>{children}</span>;
}

export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} btn-${size} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'primary' }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon stat-${tone}`}>{Icon && <Icon size={20} strokeWidth={2} />}</div>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </div>
  );
}

export function Field({ label, hint, children, className = '', ...rest }) {
  return (
    <label className={`field ${className}`} {...rest}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

export function DataTable({ columns, rows, empty = 'Belum ada data.', onRowClick, dense = false }) {
  if (!rows?.length) return <EmptyState message={empty} />;
  return (
    <div className="table-wrap">
      <table className={`data-table ${dense ? 'dense' : ''}`}>
        <thead>
          <tr>{columns.map((col) => <th key={col.key}>{col.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id ?? i} onClick={onRowClick ? () => onRowClick(row) : undefined} className={onRowClick ? 'clickable' : ''}>
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row) : row[col.key] ?? '-'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ message = 'Belum ada data.', icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <Icon size={28} />
      <p>{message}</p>
    </div>
  );
}

export function Loading({ label = 'Memuat data...' }) {
  return (
    <div className="loading-state">
      <Loader2 className="spin" size={22} />
      <span>{label}</span>
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children, width = '760px' }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" style={{ maxWidth: width }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Alert({ tone = 'info', title, children }) {
  return (
    <div className={`alert alert-${tone}`}>
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  );
}

export function TextRow({ label, value }) {
  return (
    <div className="text-row">
      <span>{label}</span>
      <strong>{value ?? '-'}</strong>
    </div>
  );
}

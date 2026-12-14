import { useEffect, useState } from 'react';
import { Building2, Clock3, MapPin, Phone, Search, Stethoscope } from 'lucide-react';
import { api } from '../api';
import { Badge, Button, Card, EmptyState, Field, Loading, Modal, PageHeader, TextRow } from '../components/ui';

const categories = [
  { value: '', label: 'Semua kategori' },
  { value: 'faskes1', label: 'Faskes Tingkat 1' },
  { value: 'rs', label: 'Rumah Sakit' },
  { value: 'klinik', label: 'Klinik' }
];

export default function Facilities() {
  const [filters, setFilters] = useState({ q: '', category: '', city: '', faskes1: false });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.category) params.set('category', filters.category);
    if (filters.city) params.set('city', filters.city);
    if (filters.faskes1) params.set('faskes1', '1');
    api(`/lookups/facilities?${params}`).then((data) => active && setRows(data)).catch(() => {}).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [filters]);

  const openDetail = async (facility) => {
    const data = await api(`/lookups/facilities/${facility.id}`);
    setDetail(data);
  };

  return (
    <>
      <PageHeader title="Faskes & Dokter" subtitle="Cari fasilitas kesehatan dan lihat dokter pratiknya." badge="Data Dummy">
        <span className="count-chip"><Building2 size={15} /> {rows.length} faskes</span>
      </PageHeader>

      <Card title="Pencarian fasilitas" subtitle="Filter berdasarkan nama, kategori, atau kota.">
        <div className="filter-grid">
          <Field label="Kata kunci">
            <div className="input-icon"><Search size={17} /><input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Nama faskes atau alamat" /></div>
          </Field>
          <Field label="Kategori">
            <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Kota">
            <input value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} placeholder="Mis. Jakarta" />
          </Field>
          <label className="check-line">
            <input type="checkbox" checked={filters.faskes1} onChange={(e) => setFilters({ ...filters, faskes1: e.target.checked })} />
            Hanya faskes tingkat 1
          </label>
        </div>
      </Card>

      {loading ? <Loading /> : rows.length === 0 ? <EmptyState message="Faskes tidak ditemukan. Coba kata kunci lain." /> : (
        <div className="facility-grid">
          {rows.map((f) => (
            <article className="facility-card" key={f.id}>
              <div className="facility-head">
                <div className="facility-icon"><Building2 size={21} /></div>
                <div>
                  <h3>{f.name}</h3>
                  <span className="facility-code">{f.code}</span>
                </div>
              </div>
              <div className="facility-meta">
                <span><MapPin size={14} /> {f.address}, {f.city}</span>
                <span><Clock3 size={14} /> {f.operating_hours}</span>
                <span><Stethoscope size={14} /> {f.services}</span>
              </div>
              <div className="facility-tags">
                <Badge tone={f.is_faskes_tingkat_1 ? 'success' : 'info'}>{f.is_faskes_tingkat_1 ? 'Faskes Tingkat 1' : f.category === 'rs' ? 'Rumah Sakit' : 'Faskes Lanjutan'}</Badge>
                {f.phone && <span className="muted"><Phone size={13} /> {f.phone}</span>}
              </div>
              <Button variant="outline" size="sm" onClick={() => openDetail(f)}>Lihat detail & dokter</Button>
            </article>
          ))}
        </div>
      )}

      {detail && (
        <Modal title={detail.name} subtitle={`${detail.address}, ${detail.city}`} onClose={() => setDetail(null)}>
          <div className="info-grid">
            <TextRow label="Kode" value={detail.code} />
            <TextRow label="Kategori" value={detail.category} />
            <TextRow label="Telepon" value={detail.phone} />
            <TextRow label="Jam operasional" value={detail.operating_hours} />
            <TextRow label="Layanan" value={detail.services} />
            <TextRow label="Koordinat" value={detail.latitude ? `${detail.latitude}, ${detail.longitude}` : '-'} />
          </div>
          {detail.latitude && (
            <a className="text-link" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${detail.latitude}&mlon=${detail.longitude}#map=16/${detail.latitude}/${detail.longitude}`}>
              Lihat peta lokasi (OpenStreetMap)
            </a>
          )}
          <h3 className="subhead">Dokter yang berpraktik</h3>
          {detail.doctors?.length ? (
            <div className="doctor-list">
              {detail.doctors.map((d) => (
                <div className="doctor-row" key={d.id}>
                  <div className="mini-icon"><Stethoscope size={16} /></div>
                  <div><strong>{d.name}</strong><span>{d.specialization} · {d.license_no}</span></div>
                </div>
              ))}
            </div>
          ) : <p className="muted">Belum ada dokter terdaftar di faskes ini.</p>}
        </Modal>
      )}
    </>
  );
}

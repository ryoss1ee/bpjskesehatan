import { useEffect, useState } from 'react';
import { BookOpen, Newspaper } from 'lucide-react';
import { api, formatDate } from '../api';
import { Card, Loading, PageHeader } from '../components/ui';

export default function Articles() {
  const [articles, setArticles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/lookups/articles').then(setArticles).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <>
      <PageHeader title="Informasi & Edukasi" subtitle="Berita, panduan layanan, dan tips kesehatan." badge="Konten Dummy" />
      <div className="article-grid">
        {articles.map((article) => (
          <article className="article-card" key={article.id}>
            <div className="article-icon"><Newspaper size={22} /></div>
            <span className="tag">{article.category}</span>
            <h3>{article.title}</h3>
            <p>{article.summary}</p>
            <div className="article-foot">
              <span>{formatDate(article.published_at)}</span>
              <button className="text-link" onClick={() => setSelected(article)}>Baca selengkapnya</button>
            </div>
          </article>
        ))}
      </div>
      {selected && (
        <Card title={selected.title} subtitle={`${selected.category} · ${formatDate(selected.published_at)}`}>
          <div className="article-body"><BookOpen size={18} /><p>{selected.body}</p></div>
          <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>Tutup artikel</button>
        </Card>
      )}
    </>
  );
}

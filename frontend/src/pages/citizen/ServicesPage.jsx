import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { servicesAPI } from '../../services/api';
import { localize } from '../../utils/locale';
import { Search, Clock, DollarSign, SlidersHorizontal, X } from 'lucide-react';

const DIFFICULTIES = ['easy', 'medium', 'hard'];

export default function ServicesPage() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category_id = searchParams.get('category_id') || '';
  const difficulty = searchParams.get('difficulty') || '';

  const [searchInput, setSearchInput] = useState(q);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (q) params.q = q;
      if (category_id) params.category_id = category_id;
      if (difficulty) params.difficulty = difficulty;
      const { data } = await servicesAPI.list(params);
      setServices(data.data);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [q, category_id, difficulty, page]);

  useEffect(() => { fetchServices(); }, [fetchServices]);
  useEffect(() => { servicesAPI.categories().then(({ data }) => setCategories(data)).catch(() => {}); }, []);

  const setFilter = (key, val) => {
    const p = new URLSearchParams(searchParams);
    if (val) p.set(key, val); else p.delete(key);
    p.delete('page');
    setSearchParams(p);
    setPage(1);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setFilter('q', searchInput);
  };

  const difficultyColor = { easy: '#065f46', medium: '#92400e', hard: '#991b1b' };
  const difficultyBg = { easy: '#d1fae5', medium: '#fef3c7', hard: '#fee2e2' };

  return (
    <div style={{ paddingTop: 'var(--nav-height)', minHeight: '100vh', background: 'var(--color-cream)' }}>
      {/* Header */}
      <div className="zellige-bg" style={{ padding: '3rem 0 4rem' }}>
        <div className="container text-center" style={{ color: 'white' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', marginBottom: 8 }}>{t('services.title')}</h1>
          <p style={{ opacity: .8 }}>{t('services.subtitle')}</p>
          <form onSubmit={handleSearch} style={{ marginTop: 28 }}>
            <div className="search-bar" style={{ maxWidth: 560, margin: '0 auto' }}>
              <Search size={18} color="var(--color-gray)" />
              <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t('hero.search_placeholder')} />
              <button type="submit" className="btn btn-primary">{t('common.search')}</button>
            </div>
          </form>
        </div>
      </div>

      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div className="services-layout" style={{ display: 'flex', gap: 24 }}>

          {/* Sidebar Filters */}
          <aside className={`services-sidebar ${filterOpen ? 'open' : ''}`} style={{ width: 240, flexShrink: 0 }}>
            <div className="card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-lg)', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h3 style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <SlidersHorizontal size={16} color="var(--color-red)" /> Catégories
                </h3>
                <button className="btn btn-ghost btn-sm services-filter-close" onClick={() => setFilterOpen(false)} style={{ display: 'none' }}>
                  <X size={16} />
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button className={`category-pill ${!category_id ? 'active' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => { setFilter('category_id', ''); setFilterOpen(false); }}>
                  {t('services.all')}
                </button>
                {categories.map((cat) => (
                  <button key={cat.id} className={`category-pill ${category_id === String(cat.id) ? 'active' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => { setFilter('category_id', String(cat.id)); setFilterOpen(false); }}>
                    {cat.icon} {localize(cat, 'name', i18n.language)}
                  </button>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-lg)' }}>
              <h3 style={{ fontWeight: 700, marginBottom: 12 }}>Difficulté</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button className={`category-pill ${!difficulty ? 'active' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => { setFilter('difficulty', ''); setFilterOpen(false); }}>
                  {t('services.difficulty.all')}
                </button>
                {DIFFICULTIES.map((d) => (
                  <button key={d} className={`category-pill ${difficulty === d ? 'active' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => { setFilter('difficulty', d); setFilterOpen(false); }}>
                    <span className={`difficulty-badge difficulty-${d}`}>{t(`services.difficulty.${d}`)}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Services Grid */}
          <main style={{ flex: 1, minWidth: 0 }}>
            <div className="flex-between mb-2" style={{ marginBottom: 20, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {/* Mobile filter toggle */}
                <button
                  className="btn btn-outline btn-sm services-filter-btn"
                  style={{ display: 'none' }}
                  onClick={() => setFilterOpen(!filterOpen)}
                >
                  <SlidersHorizontal size={15} /> {t('common.filter')}
                  {(category_id || difficulty) && (
                    <span style={{ background: 'var(--color-red)', color: 'white', borderRadius: '50%', width: 18, height: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '.65rem', fontWeight: 700 }}>
                      {(category_id ? 1 : 0) + (difficulty ? 1 : 0)}
                    </span>
                  )}
                </button>
                <span style={{ color: 'var(--color-gray)', fontSize: '.875rem' }}>
                  {total} service{total !== 1 ? 's' : ''} trouvé{total !== 1 ? 's' : ''}
                </span>
              </div>
              {(q || category_id || difficulty) && (
                <button className="btn btn-ghost btn-sm" onClick={() => { setSearchParams({}); setSearchInput(''); }}>
                  Effacer les filtres
                </button>
              )}
            </div>

            {loading ? (
              <div className="flex-center" style={{ minHeight: 300 }}>
                <div className="spinner" />
              </div>
            ) : services.length === 0 ? (
              <div className="flex-center" style={{ minHeight: 300, flexDirection: 'column', gap: 12, color: 'var(--color-gray)' }}>
                <span style={{ fontSize: '3rem' }}>🔍</span>
                <p>{t('services.no_results')}</p>
              </div>
            ) : (
              <div className="grid-3">
                {services.map((s) => (
                  <Link key={s.id} to={`/services/${s.id}`} style={{ textDecoration: 'none' }}>
                    <div className="service-card">
                      <div className="service-icon">{s.icon || '📋'}</div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                        <h3 style={{ fontWeight: 700, fontSize: '.95rem', lineHeight: 1.3, color: 'var(--color-dark)' }}>{localize(s, 'title', i18n.language)}</h3>
                        <span
                          className="difficulty-badge"
                          style={{ background: difficultyBg[s.difficulty], color: difficultyColor[s.difficulty], flexShrink: 0 }}
                        >
                          {t(`services.difficulty.${s.difficulty}`)}
                        </span>
                      </div>
                      <p style={{ color: 'var(--color-gray)', fontSize: '.8rem', lineHeight: 1.5, marginBottom: 12, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {localize(s, 'description', i18n.language)}
                      </p>
                      <div style={{ display: 'flex', gap: 12, fontSize: '.78rem', color: 'var(--color-gray)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={13} />{s.processing_time}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><DollarSign size={13} />{s.fee}</span>
                      </div>
                      {s.category_name && (
                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--color-gray-light)', fontSize: '.75rem', color: 'var(--color-gold)', fontWeight: 600 }}>
                          {localize(s, 'category_name', i18n.language) || s.category_name}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {total > 12 && (
              <div className="flex-center" style={{ gap: 8, marginTop: 32 }}>
                {Array.from({ length: Math.ceil(total / 12) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`btn ${p === page ? 'btn-primary' : 'btn-outline'} btn-sm`}
                    onClick={() => setPage(p)}
                    style={{ minWidth: 40 }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

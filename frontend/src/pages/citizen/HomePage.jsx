import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { servicesAPI } from '../../services/api';
import { localize } from '../../utils/locale';
import { Search, ArrowRight, CheckCircle } from 'lucide-react';

const STATS = [
  { key: 'stat_services', value: '120+', icon: '📋' },
  { key: 'stat_users', value: '15 000+', icon: '👥' },
  { key: 'stat_categories', value: '8', icon: '🗂️' },
];

const FEATURES = [
  { icon: '🔍', title: 'Recherche intelligente', desc: 'Trouvez instantanément la procédure dont vous avez besoin.' },
  { icon: '📄', title: 'Guides complets', desc: 'Chaque service inclut étapes, documents requis et délais.' },
  { icon: '🤖', title: 'Assistant IA', desc: 'Posez vos questions en langage naturel, 24h/24.' },
  { icon: '🌍', title: 'Multilingue', desc: 'Disponible en français, arabe, tamazight et anglais.' },
];

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    servicesAPI.categories().then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) navigate(`/services?q=${encodeURIComponent(query)}`);
  };

  return (
    <div>
      {/* ── Hero ─────────────────────────────────── */}
      <section className="hero">
        <div className="hero-pattern" />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 720, color: 'white' }}>
            {/* Moroccan ornament line */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ height: 2, width: 40, background: 'var(--color-gold)' }} />
              <span style={{ color: 'var(--color-gold)', fontSize: '.85rem', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                المملكة المغربية
              </span>
              <div style={{ height: 2, width: 40, background: 'var(--color-gold)' }} />
            </div>

            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 700, lineHeight: 1.1, marginBottom: 12 }}>
              {t('hero.title')}{' '}
              <span style={{ color: 'var(--color-gold)' }}>{t('hero.subtitle')}</span>
            </h1>

            <p style={{ fontSize: '1.15rem', opacity: .85, maxWidth: 580, marginBottom: 40, lineHeight: 1.7 }}>
              {t('hero.desc')}
            </p>

            {/* Search */}
            <form onSubmit={handleSearch}>
              <div className="search-bar">
                <Search size={20} color="var(--color-gray)" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('hero.search_placeholder')}
                />
                <button type="submit" className="btn btn-primary">
                  {t('hero.search_btn')} <ArrowRight size={16} />
                </button>
              </div>
            </form>

            {/* Stats */}
            <div style={{ display: 'flex', gap: 32, marginTop: 48, flexWrap: 'wrap' }}>
              {STATS.map((s) => (
                <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '1.5rem' }}>{s.icon}</span>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-gold)' }}>{s.value}</div>
                    <div style={{ fontSize: '.78rem', opacity: .7, textTransform: 'uppercase', letterSpacing: '.05em' }}>{t(`hero.${s.key}`)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Decorative arch bottom */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 80, background: 'var(--color-cream)', borderRadius: '50% 50% 0 0 / 80px 80px 0 0' }} />
      </section>

      {/* ── Categories ───────────────────────────── */}
      <section className="section" style={{ paddingTop: '3rem' }}>
        <div className="container">
          <div className="text-center mb-3">
            <p style={{ color: 'var(--color-gold)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.08em', fontSize: '.85rem' }}>Catégories</p>
            <h2 className="section-title">{t('services.title')}</h2>
            <div className="divider-gold" style={{ margin: '0.75rem auto 0' }} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginTop: 32 }}>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/services?category_id=${cat.id}`}
                className="category-pill"
                style={{ fontSize: '1rem' }}
              >
                <span>{cat.icon}</span>
                <span>{localize(cat, 'name', i18n.language)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────── */}
      <section className="section" style={{ background: 'white' }}>
        <div className="container">
          <div className="text-center mb-3">
            <p style={{ color: 'var(--color-gold)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.08em', fontSize: '.85rem' }}>Pourquoi nous choisir</p>
            <h2 className="section-title">Conçu pour les citoyens marocains</h2>
            <div className="divider-gold" style={{ margin: '0.75rem auto 0' }} />
          </div>
          <div className="grid-4 mt-4">
            {FEATURES.map((f, i) => (
              <div key={i} className="card-moroccan" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>{f.icon}</div>
                <h3 style={{ fontWeight: 700, marginBottom: 8, fontSize: '1rem' }}>{f.title}</h3>
                <p style={{ color: 'var(--color-gray)', fontSize: '.875rem', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────── */}
      <section className="section" style={{ background: 'var(--color-sand-light)' }}>
        <div className="container">
          <div className="text-center mb-3">
            <p style={{ color: 'var(--color-gold)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.08em', fontSize: '.85rem' }}>Abonnements</p>
            <h2 className="section-title">{t('packs.title')}</h2>
            <div className="divider-gold" style={{ margin: '0.75rem auto 0' }} />
            <p style={{ color: 'var(--color-gray)', marginTop: 8 }}>{t('packs.subtitle')}</p>
          </div>

          <div className="grid-3 mt-4" style={{ alignItems: 'start' }}>
            {['free', 'medium', 'premium'].map((pack) => (
              <div key={pack} className={`pack-card ${pack === 'medium' ? 'popular' : ''}`}>
                {pack === 'medium' && <div className="pack-badge">⭐ {t('packs.popular')}</div>}
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>
                  {pack === 'free' ? '🆓' : pack === 'medium' ? '🥈' : '👑'}
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 4 }}>{t(`packs.${pack}.name`)}</h3>
                {t(`packs.${pack}.price`) && (
                  <div className="pack-price" style={{ margin: '12px 0' }}>
                    {pack !== 'free' ? t(`packs.${pack}.price`).split('/')[0] : '0'}
                    <span>/{pack !== 'free' ? 'mois' : 'gratuit'}</span>
                  </div>
                )}
                <p style={{ color: 'var(--color-gray)', fontSize: '.875rem', marginBottom: 20 }}>{t(`packs.${pack}.desc`)}</p>
                <ul style={{ listStyle: 'none', textAlign: 'left', marginBottom: 24 }}>
                  {t(`packs.${pack}.features`, { returnObjects: true }).map((f, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: '.875rem' }}>
                      <CheckCircle size={16} color="var(--color-green)" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link to="/register" className={`btn ${pack === 'premium' ? 'btn-gold' : pack === 'medium' ? 'btn-primary' : 'btn-outline'} btn-lg`} style={{ width: '100%' }}>
                  {t('packs.subscribe')}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────────── */}
      <section style={{ background: 'linear-gradient(135deg, var(--color-red-dark), var(--color-dark))', padding: '4rem 0', textAlign: 'center', color: 'white' }}>
        <div className="container">
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🇲🇦</div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: 12 }}>
            Simplifiez vos démarches dès aujourd'hui
          </h2>
          <p style={{ opacity: .8, marginBottom: 32, maxWidth: 500, margin: '0 auto 32px' }}>
            Rejoignez des milliers de citoyens marocains qui utilisent Dalil Al Mouwatin.
          </p>
          <Link to="/register" className="btn btn-gold btn-lg">
            Commencer gratuitement <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────── */}
      <footer style={{ background: 'var(--color-dark)', color: 'rgba(255,255,255,.6)', padding: '2.5rem 0' }}>
        <div className="container flex-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ color: 'white', fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: 4 }}>دليل المواطن</div>
            <div style={{ fontSize: '.8rem' }}>Guide des Services Administratifs du Maroc</div>
          </div>
          <div style={{ fontSize: '.8rem' }}>
            © 2024 Dalil Al Mouwatin · Tous droits réservés
          </div>
        </div>
      </footer>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Menu, X } from 'lucide-react';

const LANGS = [
  { code: 'fr', label: 'FR' },
  { code: 'ar', label: 'ع' },
  { code: 'en', label: 'EN' },
];

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close menu on route change
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const setLang = (code) => {
    i18n.changeLanguage(code);
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = code;
  };

  return (
    <>
      <nav className="navbar">
        {/* Brand */}
        <Link to="/" className="navbar-brand">
          <div className="navbar-logo">🌙</div>
          <div>
            <div className="navbar-title">دليل المواطن</div>
            <div className="navbar-subtitle">Dalil Al Mouwatin</div>
          </div>
        </Link>

        {/* Desktop nav */}
        <ul className="navbar-nav navbar-nav-desktop">
          <li><NavLink to="/">{t('nav.home')}</NavLink></li>
          <li><NavLink to="/services">{t('nav.services')}</NavLink></li>
          {isAdmin && <li><NavLink to="/admin">{t('nav.admin')}</NavLink></li>}
          {user ? (
            <li>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                <LogOut size={15} />{t('nav.logout')}
              </button>
            </li>
          ) : (
            <>
              <li><NavLink to="/login">{t('nav.login')}</NavLink></li>
              <li><Link to="/register" className="btn btn-primary btn-sm">{t('nav.register')}</Link></li>
            </>
          )}
        </ul>

        {/* Lang switcher — always visible */}
        <div className="lang-switcher">
          {LANGS.map((l) => (
            <button
              key={l.code}
              className={`lang-btn ${i18n.language === l.code ? 'active' : ''}`}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Hamburger — mobile only */}
        <button
          className="navbar-hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile overlay */}
      {menuOpen && (
        <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />
      )}

      {/* Mobile drawer */}
      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        <div className="mobile-drawer-header">
          <div className="navbar-logo" style={{ width: 36, height: 36, fontSize: '1.2rem' }}>🌙</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '.95rem' }}>دليل المواطن</div>
            <div style={{ fontSize: '.65rem', color: 'var(--color-gold)', fontWeight: 600, letterSpacing: '.05em' }}>Dalil Al Mouwatin</div>
          </div>
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="mobile-drawer-nav">
          <NavLink to="/" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
            🏠 {t('nav.home')}
          </NavLink>
          <NavLink to="/services" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
            📋 {t('nav.services')}
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
              ⚙️ {t('nav.admin')}
            </NavLink>
          )}
        </nav>

        <div className="mobile-drawer-footer">
          {user ? (
            <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleLogout}>
              <LogOut size={16} /> {t('nav.logout')}
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link to="/login" className="btn btn-outline" style={{ width: '100%', textAlign: 'center' }}>{t('nav.login')}</Link>
              <Link to="/register" className="btn btn-primary" style={{ width: '100%', textAlign: 'center' }}>{t('nav.register')}</Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────
//  AdminSidebar.jsx
//  The fixed left sidebar shown in every admin page.
//  Contains: logo, logged-in user info, navigation links,
//  a language switcher (so admins can fill forms in any language),
//  and a logout button.
// ─────────────────────────────────────────────────────────────

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, Users, FileText, LogOut } from 'lucide-react';

// Navigation items: each has a route, an icon, and a translation key
const NAV = [
  { to: '/admin',          icon: <LayoutDashboard size={18} />, key: 'dashboard', end: true },
  { to: '/admin/services', icon: <FileText size={18} />,        key: 'services' },
  { to: '/admin/users',    icon: <Users size={18} />,           key: 'users' },
];

// The four supported languages shown in the switcher
const LANGS = [
  { code: 'fr',  label: 'FR',         title: 'Français'   },
  { code: 'ar',  label: 'ع',          title: 'العربية'    },
  { code: 'en',  label: 'EN',         title: 'English'    },
  { code: 'ber', label: 'ⴰⵎⴰ', title: 'Tamazight'  },
];

export default function AdminSidebar() {
  const { t, i18n } = useTranslation();   // t = translate function, i18n = language control
  const { user, logout } = useAuth();     // get current user info and logout function
  const navigate = useNavigate();         // used to redirect after logout

  // When admin clicks logout: clear session and go to home page
  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Change app language and set the page direction (RTL for Arabic)
  const setLang = (code) => {
    i18n.changeLanguage(code);
    document.documentElement.dir  = code === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = code;
  };

  return (
    <aside className="admin-sidebar">

      {/* ── Logo & app name ──────────────────────────── */}
      <div className="admin-sidebar-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Red rounded logo box with moon emoji */}
          <div style={{
            width: 40, height: 40,
            background: 'var(--color-red)',
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.25rem',
          }}>🌙</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '.95rem' }}>دليل المواطن</div>
            <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.5)', textTransform: 'uppercase', letterSpacing: '.06em' }}>
              Panel Admin
            </div>
          </div>
        </div>
      </div>

      {/* ── Logged-in user info ───────────────────────── */}
      <div style={{
        padding: '1rem 1.5rem',
        borderBottom: '1px solid rgba(255,255,255,.08)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        {/* Avatar: first letter of the admin's name */}
        <div style={{
          width: 36, height: 36,
          background: 'rgba(193,39,45,.3)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: '.9rem',
        }}>
          {user?.name?.[0]?.toUpperCase()}   {/* show first letter of name */}
        </div>
        <div>
          <div style={{ fontSize: '.85rem', fontWeight: 600 }}>{user?.name}</div>
          <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.5)' }}>Administrateur</div>
        </div>
      </div>

      {/* ── Navigation links ─────────────────────────── */}
      <nav className="admin-sidebar-nav">
        <div style={{
          fontSize: '.68rem', color: 'rgba(255,255,255,.35)',
          textTransform: 'uppercase', letterSpacing: '.1em',
          padding: '0.5rem 1rem', marginBottom: 4,
        }}>
          Navigation
        </div>

        {/* Render each nav item. NavLink auto-adds "active" class when on that route */}
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}   // "end" means only highlight on exact match (for /admin)
            className={({ isActive }) => `admin-sidebar-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{t(`admin.${item.key}`)}</span>
          </NavLink>
        ))}
      </nav>

      {/* ── Language switcher ────────────────────────── */}
      {/* Lets the admin switch UI language so they can fill service forms
          in the correct language (e.g. switch to Arabic to fill Arabic fields) */}
      <div style={{
        padding: '0.75rem 1rem',
        borderTop: '1px solid rgba(255,255,255,.08)',
      }}>
        <div style={{
          fontSize: '.68rem', color: 'rgba(255,255,255,.35)',
          textTransform: 'uppercase', letterSpacing: '.1em',
          marginBottom: 8,
        }}>
          Langue / لغة
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {LANGS.map((l) => (
            <button
              key={l.code}
              title={l.title}                                       // tooltip on hover
              onClick={() => setLang(l.code)}
              style={{
                padding: '0.3rem 0.6rem',
                borderRadius: 6,
                border: 'none',
                cursor: 'pointer',
                fontSize: '.75rem',
                fontWeight: 600,
                // Highlight the currently active language
                background: i18n.language === l.code
                  ? 'var(--color-red)'
                  : 'rgba(255,255,255,.1)',
                color: i18n.language === l.code
                  ? 'white'
                  : 'rgba(255,255,255,.6)',
                transition: 'all .2s',
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Logout button ────────────────────────────── */}
      <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(255,255,255,.08)' }}>
        <button
          onClick={handleLogout}
          className="admin-sidebar-item"
          style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <LogOut size={18} />
          <span>{t('nav.logout')}</span>
        </button>
      </div>

    </aside>
  );
}

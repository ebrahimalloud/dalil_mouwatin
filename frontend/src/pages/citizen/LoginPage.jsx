import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { t } = useTranslation();
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const user = await login(form.email, form.password);
      toast.success('Bienvenue !');
      navigate(user.role === 'admin' ? '/admin' : '/services');
    } catch (err) {
      toast.error(err.response?.data?.detail || t('common.error'));
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-sand-light)', paddingTop: 'var(--nav-height)', padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        {/* Card */}
        <div className="card auth-card" style={{ padding: '2.5rem' }}>
          {/* Logo */}
          <div className="text-center" style={{ marginBottom: 28 }}>
            <div style={{ fontSize: '3rem', marginBottom: 8 }}>🌙</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', marginBottom: 4 }}>{t('auth.login')}</h1>
            <p style={{ color: 'var(--color-gray)', fontSize: '.875rem' }}>Accédez à votre compte Dalil Al Mouwatin</p>
          </div>

          {/* Moroccan divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--color-gray-light)' }} />
            <span style={{ color: 'var(--color-gold)', fontSize: '1.2rem' }}>✦</span>
            <div style={{ flex: 1, height: 1, background: 'var(--color-gray-light)' }} />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">{t('auth.email')}</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray)' }} />
                <input
                  type="email"
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  placeholder="votre@email.ma"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.password')}</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray)' }} />
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingLeft: 36, paddingRight: 40 }}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-gray)' }}>
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
              {loading ? t('common.loading') : t('auth.login_btn')}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: '.875rem', color: 'var(--color-gray)' }}>
            {t('auth.no_account')}{' '}
            <Link to="/register" style={{ color: 'var(--color-red)', fontWeight: 600 }}>
              {t('auth.register')}
            </Link>
          </p>

          {/* Demo credentials */}
          <div style={{ marginTop: 20, padding: '0.75rem 1rem', background: 'var(--color-sand-light)', borderRadius: 8, fontSize: '.8rem', color: 'var(--color-gray)' }}>
            <strong>Admin démo:</strong> admin@dalil.ma / admin123
          </div>
        </div>
      </div>
    </div>
  );
}

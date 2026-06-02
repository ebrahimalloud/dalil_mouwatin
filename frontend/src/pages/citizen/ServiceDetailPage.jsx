import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { servicesAPI } from '../../services/api';
import { localize } from '../../utils/locale';
import { ArrowLeft, Clock, DollarSign, BookOpen, FileText, CheckSquare, AlertTriangle } from 'lucide-react';

export default function ServiceDetailPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const lang = i18n.language;

  useEffect(() => {
    servicesAPI.get(id)
      .then(({ data }) => setService(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex-center" style={{ minHeight: '100vh', paddingTop: 'var(--nav-height)' }}>
      <div className="spinner" />
    </div>
  );

  if (!service) return (
    <div className="flex-center" style={{ minHeight: '100vh', paddingTop: 'var(--nav-height)', flexDirection: 'column', gap: 12 }}>
      <span style={{ fontSize: '4rem' }}>😕</span>
      <p>Service introuvable</p>
      <Link to="/services" className="btn btn-primary">Retour aux services</Link>
    </div>
  );

  const title = localize(service, 'title', lang);
  const description = localize(service, 'description', lang);
  const steps = (lang === 'ar' ? service.steps_ar : lang === 'en' ? service.steps_fr : service.steps_fr) || [];
  const docs = (lang === 'ar' ? service.required_documents_ar : service.required_documents_fr) || [];

  const difficultyLabel = { easy: '✅ Facile', medium: '⚠️ Moyen', hard: '🔴 Difficile' };

  return (
    <div style={{ paddingTop: 'var(--nav-height)', minHeight: '100vh', background: 'var(--color-cream)' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid var(--color-gray-light)', padding: '1.5rem 0' }}>
        <div className="container">
          <Link to="/services" className="btn btn-ghost btn-sm" style={{ marginBottom: 12, paddingLeft: 0 }}>
            <ArrowLeft size={16} /> {t('common.back')}
          </Link>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20 }}>
            <div className="service-icon" style={{ width: 72, height: 72, fontSize: '2.25rem', flexShrink: 0 }}>
              {service.icon || '📋'}
            </div>
            <div>
              <div style={{ color: 'var(--color-gold)', fontSize: '.8rem', fontWeight: 600, marginBottom: 4 }}>
                {service.category_name}
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', marginBottom: 8 }}>{title}</h1>
              <p style={{ color: 'var(--color-gray)', maxWidth: 700, lineHeight: 1.7 }}>{description}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div className="service-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
          {/* Main content */}
          <div>
            {/* Steps */}
            {steps.length > 0 && (
              <div className="card" style={{ padding: '1.75rem', marginBottom: 20 }}>
                <h2 style={{ fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckSquare size={20} color="var(--color-red)" /> {t('services.steps')}
                </h2>
                <ol style={{ listStyle: 'none' }}>
                  {steps.map((step, i) => (
                    <li key={i} style={{ display: 'flex', gap: 16, paddingBottom: i < steps.length - 1 ? 20 : 0, marginBottom: i < steps.length - 1 ? 20 : 0, borderBottom: i < steps.length - 1 ? '1px solid var(--color-gray-light)' : 'none' }}>
                      <div style={{ width: 32, height: 32, background: 'var(--color-red)', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '.875rem', flexShrink: 0 }}>
                        {i + 1}
                      </div>
                      <p style={{ paddingTop: 6, lineHeight: 1.6, color: 'var(--color-dark)' }}>{step}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Required Documents */}
            {docs.length > 0 && (
              <div className="card" style={{ padding: '1.75rem' }}>
                <h2 style={{ fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={20} color="var(--color-red)" /> {t('services.documents')}
                </h2>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {docs.map((doc, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '0.75rem', background: 'var(--color-sand-light)', borderRadius: 8 }}>
                      <span style={{ color: 'var(--color-green)', flexShrink: 0 }}>✓</span>
                      <span style={{ fontSize: '.9rem' }}>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div>
            <div className="card moroccan-border" style={{ padding: '1.5rem', marginBottom: 16 }}>
              <h3 style={{ fontWeight: 700, marginBottom: 16, color: 'var(--color-dark)' }}>Informations pratiques</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 14, borderBottom: '1px solid var(--color-gray-light)' }}>
                  <div style={{ width: 36, height: 36, background: 'var(--color-sand)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={18} color="var(--color-red)" />
                  </div>
                  <div>
                    <div style={{ fontSize: '.75rem', color: 'var(--color-gray)', fontWeight: 600 }}>{t('services.time')}</div>
                    <div style={{ fontWeight: 600, fontSize: '.9rem' }}>{service.processing_time || 'Non spécifié'}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 14, borderBottom: '1px solid var(--color-gray-light)' }}>
                  <div style={{ width: 36, height: 36, background: 'var(--color-sand)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DollarSign size={18} color="var(--color-green)" />
                  </div>
                  <div>
                    <div style={{ fontSize: '.75rem', color: 'var(--color-gray)', fontWeight: 600 }}>{t('services.fee')}</div>
                    <div style={{ fontWeight: 600, fontSize: '.9rem', color: service.fee?.toLowerCase() === 'gratuit' || service.fee?.toLowerCase() === 'free' ? 'var(--color-green)' : 'inherit' }}>
                      {service.fee || 'Non spécifié'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, background: 'var(--color-sand)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AlertTriangle size={18} color="var(--color-gold)" />
                  </div>
                  <div>
                    <div style={{ fontSize: '.75rem', color: 'var(--color-gray)', fontWeight: 600 }}>Difficulté</div>
                    <div style={{ fontWeight: 600, fontSize: '.9rem' }}>{difficultyLabel[service.difficulty]}</div>
                  </div>
                </div>
              </div>
            </div>

            {service.legal_reference && (
              <div className="card" style={{ padding: '1.25rem', background: 'var(--color-sand-light)', border: '1px solid var(--color-sand-dark)' }}>
                <h3 style={{ fontWeight: 700, marginBottom: 8, fontSize: '.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <BookOpen size={16} color="var(--color-blue)" /> {t('services.legal')}
                </h3>
                <p style={{ fontSize: '.8rem', color: 'var(--color-gray)', lineHeight: 1.6 }}>{service.legal_reference}</p>
              </div>
            )}

            {service.tags && service.tags.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {service.tags.map((tag, i) => (
                    <span key={i} style={{ padding: '0.25rem 0.75rem', background: 'white', border: '1px solid var(--color-gray-light)', borderRadius: 'var(--radius-full)', fontSize: '.75rem', color: 'var(--color-gray)' }}>
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

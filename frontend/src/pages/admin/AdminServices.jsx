// ─────────────────────────────────────────────────────────────
//  AdminServices.jsx
//  Admin page for managing the service catalogue.
//
//  Features:
//  • Table listing all active services with edit / delete buttons
//  • Modal form to create or edit a service
//  • The form uses LANGUAGE TABS so the admin can fill content
//    in French, Arabic, English and Tamazight independently
//  • Fields: general metadata + per-language title, description,
//    steps (procedure) and required documents
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { servicesAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

// ── Language tab definitions ─────────────────────────────────
// Each tab contains: the language code, a display label, and the text direction
const LANG_TABS = [
  { code: 'general', label: null,      dir: 'ltr' },  // general/shared fields
  { code: 'fr',      label: '🇫🇷 FR',  dir: 'ltr' },
  { code: 'ar',      label: '🇲🇦 AR',  dir: 'rtl' },  // Arabic reads right-to-left
  { code: 'en',      label: '🇬🇧 EN',  dir: 'ltr' },
  { code: 'ber',     label: '⵰ BER',   dir: 'ltr' },
];

// ── Empty form state ─────────────────────────────────────────
// All the fields the form manages, grouped by language
const EMPTY = {
  category_id: '', icon: '📋',
  // French
  title_fr: '', description_fr: '', steps_fr: [], required_documents_fr: [],
  // Arabic
  title_ar: '', description_ar: '', steps_ar: [], required_documents_ar: [],
  // English
  title_en: '', description_en: '', steps_en: [], required_documents_en: [],
  // Tamazight
  title_ber: '', description_ber: '', steps_ber: [], required_documents_ber: [],
  // Shared / language-neutral
  processing_time: '', fee: '', difficulty: 'medium', legal_reference: '', tags: [],
};

// ── TagInput component ───────────────────────────────────────
// A small input that builds a list of items (steps, documents, tags).
// The user types an item and presses Enter to add it to the list.
// Each item shows an × button to remove it.
function TagInput({ label, value = [], onChange, placeholder, dir = 'ltr' }) {
  const [input, setInput] = useState('');   // text currently being typed

  // Add the typed value to the list when user presses Enter or clicks Add
  const add = () => {
    const v = input.trim();
    if (v && !value.includes(v)) {   // only add if non-empty and not a duplicate
      onChange([...value, v]);
      setInput('');                   // clear the text box after adding
    }
  };

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div style={{
        border: '1.5px solid var(--color-gray-light)',
        borderRadius: 'var(--radius-md)',
        padding: '0.5rem',
        background: 'white',
      }}>
        {/* Existing items displayed as chips with remove button */}
        {value.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
            {value.map((v, i) => (
              <span key={i} style={{
                display: 'flex', alignItems: 'center', gap: 4,
                background: 'var(--color-sand)', padding: '3px 10px',
                borderRadius: 'var(--radius-full)', fontSize: '.8rem',
                border: '1px solid var(--color-sand-dark)',
              }}>
                {/* Number badge so steps are visually ordered */}
                <span style={{ color: 'var(--color-red)', fontWeight: 700, fontSize: '.7rem' }}>{i + 1}.</span>
                {v}
                {/* Remove this item from the list */}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-gray)', lineHeight: 1, fontSize: '1rem' }}
                >×</button>
              </span>
            ))}
          </div>
        )}

        {/* Input row: text box + Add button */}
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            dir={dir}                              // RTL for Arabic inputs
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
            placeholder={placeholder}
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: '.875rem', direction: dir }}
          />
          <button type="button" onClick={add} className="btn btn-ghost btn-sm" style={{ padding: '0.2rem 0.6rem', fontSize: '.78rem' }}>
            + Add
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────
export default function AdminServices() {
  const { t, i18n } = useTranslation();

  // Services and categories fetched from the API
  const [services, setServices]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);

  // Modal state: null = closed, 'form' = open
  const [modal, setModal]   = useState(null);
  // ID of the service being edited (null when creating a new one)
  const [editing, setEditing] = useState(null);
  // Current form values
  const [form, setForm]     = useState(EMPTY);
  // Which language tab is active inside the form
  const [activeTab, setActiveTab] = useState('general');
  // Whether the save request is in progress
  const [saving, setSaving] = useState(false);

  // ── Fetch services and categories from the API ─────────────
  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: s }, { data: c }] = await Promise.all([
        servicesAPI.list({ limit: 100 }),   // fetch up to 100 services for the table
        servicesAPI.categories(),           // fetch all categories for the dropdown
      ]);
      setServices(s.data);
      setCategories(c);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  // ── Open form to create a new service ─────────────────────
  const openCreate = () => {
    setForm(EMPTY);         // start with blank fields
    setEditing(null);       // no existing ID
    setActiveTab('general');
    setModal('form');
  };

  // ── Open form pre-filled with an existing service ─────────
  const openEdit = (s) => {
    setForm({
      category_id:  s.category_id || '',
      icon:         s.icon || '📋',
      title_fr:     s.title_fr  || '', description_fr:  s.description_fr  || '',
      steps_fr:     s.steps_fr  || [], required_documents_fr:  s.required_documents_fr  || [],
      title_ar:     s.title_ar  || '', description_ar:  s.description_ar  || '',
      steps_ar:     s.steps_ar  || [], required_documents_ar:  s.required_documents_ar  || [],
      title_en:     s.title_en  || '', description_en:  s.description_en  || '',
      steps_en:     s.steps_en  || [], required_documents_en:  s.required_documents_en  || [],
      title_ber:    s.title_ber || '', description_ber: s.description_ber || '',
      steps_ber:    s.steps_ber || [], required_documents_ber: s.required_documents_ber || [],
      processing_time: s.processing_time || '',
      fee:             s.fee             || '',
      difficulty:      s.difficulty      || 'medium',
      legal_reference: s.legal_reference || '',
      tags:            s.tags            || [],
    });
    setEditing(s.id);
    setActiveTab('general');
    setModal('form');
  };

  // ── Delete a service (soft-delete on the server) ───────────
  const handleDelete = async (id) => {
    if (!window.confirm(t('admin.confirm_delete'))) return;
    try {
      await servicesAPI.delete(id);
      toast.success('Service supprimé');
      fetchServices();                     // refresh the table
    } catch {
      toast.error(t('common.error'));
    }
  };

  // ── Submit the form (create or update) ────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, category_id: form.category_id || null };
      if (editing) {
        await servicesAPI.update(editing, payload);   // PUT request
        toast.success('Service mis à jour');
      } else {
        await servicesAPI.create(payload);            // POST request
        toast.success('Service créé');
      }
      setModal(null);
      fetchServices();
    } catch (err) {
      toast.error(err.response?.data?.detail || t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  // ── Shortcut: update a single text field in the form state ─
  // Usage: f('title_fr') returns an onChange handler for that field
  const f = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  // Shortcut: update a list field (steps, documents, tags)
  const fl = (key) => (val) => setForm((prev) => ({ ...prev, [key]: val }));

  // ── Difficulty badge colours ───────────────────────────────
  const difficultyBg    = { easy: '#d1fae5', medium: '#fef3c7', hard: '#fee2e2' };
  const difficultyColor = { easy: '#065f46', medium: '#92400e', hard: '#991b1b' };

  // ── Tab label: "Général" uses translation, others use emoji+code ─
  const tabLabel = (tab) => {
    if (tab.code === 'general') return t('admin.lang_tab_general');
    return tab.label;
  };

  // ── Tab content: what to render inside each language tab ──
  const renderTabContent = () => {
    if (activeTab === 'general') {
      // General tab: fields that are language-neutral
      return (
        <div>
          {/* Category dropdown */}
          <div className="form-group">
            <label className="form-label">{t('admin.field_category')}</label>
            <select className="form-select" value={form.category_id} onChange={f('category_id')}>
              <option value="">— {t('admin.field_category')} —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name_fr}</option>
              ))}
            </select>
          </div>

          {/* Emoji icon */}
          <div className="form-group">
            <label className="form-label">{t('admin.field_icon')}</label>
            <input className="form-input" value={form.icon} onChange={f('icon')} placeholder="📋" style={{ fontSize: '1.5rem', width: 80 }} />
          </div>

          {/* Processing time and fee side by side */}
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">{t('admin.field_time')}</label>
              <input className="form-input" value={form.processing_time} onChange={f('processing_time')} placeholder="3-7 jours" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('admin.field_fee')}</label>
              <input className="form-input" value={form.fee} onChange={f('fee')} placeholder="Gratuit / 200 MAD" />
            </div>
          </div>

          {/* Difficulty dropdown */}
          <div className="form-group">
            <label className="form-label">{t('admin.field_difficulty')}</label>
            <select className="form-select" value={form.difficulty} onChange={f('difficulty')}>
              <option value="easy">{t('services.difficulty.easy')}</option>
              <option value="medium">{t('services.difficulty.medium')}</option>
              <option value="hard">{t('services.difficulty.hard')}</option>
            </select>
          </div>

          {/* Legal reference */}
          <div className="form-group">
            <label className="form-label">{t('admin.field_legal')}</label>
            <input className="form-input" value={form.legal_reference} onChange={f('legal_reference')} placeholder="Dahir n°…" />
          </div>

          {/* Search tags (shared across languages) */}
          <TagInput
            label={t('admin.field_tags')}
            value={form.tags}
            onChange={fl('tags')}
            placeholder="e.g. CIN, carte identité"
          />
        </div>
      );
    }

    // Per-language tabs: French, Arabic, English, Tamazight
    // We use the tab code (fr/ar/en/ber) to pick the right form fields
    const lang = activeTab;
    // RTL for Arabic
    const dir  = lang === 'ar' ? 'rtl' : 'ltr';

    return (
      <div dir={dir}>
        {/* Title */}
        <div className="form-group">
          <label className="form-label">
            {t('admin.field_title')}
            {lang === 'fr' && ' *'}   {/* mark French title as required */}
          </label>
          <input
            className="form-input"
            dir={dir}
            value={form[`title_${lang}`]}
            onChange={f(`title_${lang}`)}
            required={lang === 'fr'}     // only French title is mandatory
            placeholder={lang === 'ar' ? 'العنوان بالعربية' : lang === 'ber' ? 'Azwel s Tmazight' : `Title in ${lang.toUpperCase()}`}
          />
        </div>

        {/* Description */}
        <div className="form-group">
          <label className="form-label">{t('admin.field_desc')}</label>
          <textarea
            className="form-textarea"
            dir={dir}
            rows={3}
            value={form[`description_${lang}`]}
            onChange={f(`description_${lang}`)}
            placeholder={lang === 'ar' ? 'الوصف بالعربية' : lang === 'ber' ? 'Aglam s Tmazight' : `Description in ${lang.toUpperCase()}`}
          />
        </div>

        {/* Steps — ordered list of procedure steps */}
        <TagInput
          label={t('admin.field_steps')}
          value={form[`steps_${lang}`]}
          onChange={fl(`steps_${lang}`)}
          dir={dir}
          placeholder={lang === 'ar' ? 'أضف خطوة واضغط Enter' : lang === 'ber' ? 'Rnu taɣawsa, Entrée' : `Add a step and press Enter`}
        />

        {/* Required documents — list of documents the citizen needs */}
        <div style={{ marginTop: 8 }}>
          <TagInput
            label={t('admin.field_docs')}
            value={form[`required_documents_${lang}`]}
            onChange={fl(`required_documents_${lang}`)}
            dir={dir}
            placeholder={lang === 'ar' ? 'أضف وثيقة واضغط Enter' : lang === 'ber' ? 'Rnu asekkil, Entrée' : `Add a document and press Enter`}
          />
        </div>
      </div>
    );
  };

  // ── JSX ──────────────────────────────────────────────────────
  return (
    <div>
      {/* Page header: title + "Add service" button */}
      <div className="flex-between" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', marginBottom: 4 }}>
            {t('admin.services')}
          </h1>
          <p style={{ color: 'var(--color-gray)', fontSize: '.875rem' }}>
            {services.length} services actifs
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> {t('admin.add_service')}
        </button>
      </div>

      {/* ── Services table ─────────────────────────────── */}
      {loading ? (
        <div className="flex-center" style={{ minHeight: 300 }}>
          <div className="spinner" />
        </div>
      ) : (
        <div className="data-table-wrap" style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Icon</th>
                <th>Titre (FR)</th>
                <th>عنوان (AR)</th>
                <th>Catégorie</th>
                <th>Difficulté</th>
                <th>Délai</th>
                <th>Frais</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  {/* Emoji icon */}
                  <td style={{ fontSize: '1.5rem' }}>{s.icon}</td>

                  {/* French + Arabic titles stacked */}
                  <td>
                    <div style={{ fontWeight: 600, fontSize: '.875rem' }}>{s.title_fr}</div>
                    {s.title_ar && (
                      <div style={{ fontSize: '.75rem', color: 'var(--color-gray)', fontFamily: 'var(--font-arabic)', direction: 'rtl' }}>
                        {s.title_ar}
                      </div>
                    )}
                  </td>

                  {/* Arabic column */}
                  <td style={{ fontFamily: 'var(--font-arabic)', direction: 'rtl', fontSize: '.85rem' }}>
                    {s.title_ar || '—'}
                  </td>

                  {/* Category name */}
                  <td>
                    <span style={{ fontSize: '.8rem', color: 'var(--color-gold)', fontWeight: 600 }}>
                      {s.category_name || '—'}
                    </span>
                  </td>

                  {/* Difficulty badge */}
                  <td>
                    <span className={`difficulty-badge difficulty-${s.difficulty}`}>
                      {t(`services.difficulty.${s.difficulty}`)}
                    </span>
                  </td>

                  <td style={{ fontSize: '.85rem' }}>{s.processing_time}</td>
                  <td style={{ fontSize: '.85rem' }}>{s.fee}</td>

                  {/* Edit and Delete buttons */}
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} title={t('admin.edit')}>
                        <Pencil size={14} />
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(s.id)} title={t('admin.delete')}
                        style={{ color: 'var(--color-red)' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Create / Edit modal ─────────────────────────── */}
      {modal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" style={{ maxWidth: 680 }}>

            {/* Modal header */}
            <div className="flex-between" style={{ marginBottom: 20 }}>
              <h2 style={{ fontWeight: 700 }}>
                {editing ? t('admin.edit') + ' — Service' : t('admin.add_service')}
              </h2>
              <button onClick={() => setModal(null)} className="btn btn-ghost btn-sm">
                <X size={18} />
              </button>
            </div>

            {/* Language tabs row */}
            <div style={{
              display: 'flex', gap: 4, marginBottom: 20,
              borderBottom: '2px solid var(--color-gray-light)',
              paddingBottom: 0,
              flexWrap: 'wrap',
            }}>
              {LANG_TABS.map((tab) => (
                <button
                  key={tab.code}
                  type="button"
                  onClick={() => setActiveTab(tab.code)}
                  style={{
                    padding: '0.5rem 1rem',
                    border: 'none',
                    borderBottom: activeTab === tab.code ? '2px solid var(--color-red)' : '2px solid transparent',
                    background: 'none',
                    cursor: 'pointer',
                    fontSize: '.875rem',
                    fontWeight: activeTab === tab.code ? 700 : 500,
                    color:  activeTab === tab.code ? 'var(--color-red)' : 'var(--color-gray)',
                    marginBottom: -2,      // overlap the border-bottom of the container
                    transition: 'all .2s',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tabLabel(tab)}
                </button>
              ))}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              {/* Render current tab's fields */}
              {renderTabContent()}

              {/* Save / Cancel buttons at the bottom of the form */}
              <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? t('common.loading') : t('common.save')}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </div>
  );
}

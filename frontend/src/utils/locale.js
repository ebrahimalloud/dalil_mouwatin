// ─────────────────────────────────────────────────────────────
//  utils/locale.js  —  Language field picker
//
//  Database rows store text in four language columns:
//    title_fr, title_ar, title_en, title_ber
//
//  This helper picks the right column based on the active language
//  and falls back to French if the field is empty.
//
//  Usage:
//    localize(serviceObject, 'title', i18n.language)
//    // returns title_ar when lang='ar', title_en when lang='en', etc.
// ─────────────────────────────────────────────────────────────

export function localize(obj, field, lang) {
  // Build the column name by combining the field base name + language suffix
  // e.g. field='title', lang='ar'  →  key='title_ar'
  const key =
    lang === 'ar'  ? `${field}_ar`  :
    lang === 'en'  ? `${field}_en`  :
    lang === 'ber' ? `${field}_ber` :
                     `${field}_fr`;  // default: French

  // Return the value for the requested language.
  // If it is empty/null, fall back to French (always filled in by admin).
  return obj?.[key] || obj?.[`${field}_fr`] || '';
}

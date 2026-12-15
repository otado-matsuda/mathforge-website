import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations, LANGUAGES } from '../i18n/translations.js';
import { loadSetting, saveSetting } from '../utils/storage.js';

const DEFAULT_LANG = 'en-US';
const VALID_CODES = new Set(LANGUAGES.map((language) => language.code));
const RTL_LANGUAGES = new Set(['fa-IR', 'ar']);
const LOCALE_DICTIONARIES = {
  'en-US': translations.en,
  'en-GB': translations['en-GB'],
  'en-AU': translations['en-AU'],
  'fa-IR': translations.fa,
  'es-ES': translations.es,
  'de-DE': translations.de,
  'cs-CZ': translations.cs,
  'ru-RU': translations.ru,
  'tr-TR': translations.tr,
  ar: translations.ar,
};
const LanguageContext = createContext({
  lang: DEFAULT_LANG,
  dir: 'ltr',
  t: (key) => key,
  setLang: () => {},
  languages: LANGUAGES,
  formatDateTime: (value) => String(value),
  formatNumber: (value) => String(value),
  timeZone: 'UTC',
});

function readInitialLang() {
  try {
    const saved = loadSetting('lang', DEFAULT_LANG);
    if (saved === 'en') return 'en-US';
    if (saved === 'fa') return 'fa-IR';
    return VALID_CODES.has(saved) ? saved : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

function resolve(dictionary, key) {
  return key.split('.').reduce(
    (current, part) => (current && current[part] !== undefined ? current[part] : undefined),
    dictionary,
  );
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);
  const dir = RTL_LANGUAGES.has(lang) ? 'rtl' : 'ltr';
  const localeDictionary = LOCALE_DICTIONARIES[lang] || translations.en;

  const setLang = useCallback((next) => {
    if (VALID_CODES.has(next)) setLangState(next);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
    try {
      saveSetting('lang', lang);
    } catch {
      // The selected locale still works for this session if storage is unavailable.
    }
  }, [lang, dir]);

  const t = useCallback((key) => {
    const value = resolve(localeDictionary, key);
    return value !== undefined ? value : key;
  }, [localeDictionary]);

  const formatDateTime = useCallback((value, options = {}) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(lang, {
        dateStyle: 'medium',
        timeStyle: 'short',
        ...options,
      }).format(date);
    } catch {
      return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        ...options,
      }).format(date);
    }
  }, [lang]);

  const formatNumber = useCallback((value, options = {}) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return '';
    try {
      return new Intl.NumberFormat(lang, options).format(number);
    } catch {
      return new Intl.NumberFormat('en-US', options).format(number);
    }
  }, [lang]);

  const timeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);

  const value = useMemo(() => ({
    lang,
    dir,
    t,
    setLang,
    languages: LANGUAGES,
    formatDateTime,
    formatNumber,
    timeZone,
  }), [lang, dir, t, setLang, formatDateTime, formatNumber, timeZone]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

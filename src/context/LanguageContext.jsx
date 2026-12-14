import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations, LANGUAGES } from '../i18n/translations.js';
import { loadSetting, saveSetting } from '../utils/storage.js';

const DEFAULT_LANG = 'en-US';
const VALID_CODES = new Set(LANGUAGES.map((language) => language.code));
const BASE_LANGUAGE = { 'en-US':'en', 'en-GB':'en', 'en-AU':'en', 'es-ES':'en', 'de-DE':'en', 'cs-CZ':'en', 'ru-RU':'en', 'tr-TR':'en', 'fa-IR':'fa', ar:'en' };
const RTL_LANGUAGES = new Set(['fa-IR', 'ar']);
const LanguageContext = createContext({ lang:DEFAULT_LANG, dir:'ltr', t:(key)=>key, setLang:()=>{}, languages:LANGUAGES, formatDateTime:(value)=>String(value) });

function readInitialLang() {
  const saved = loadSetting('lang', DEFAULT_LANG);
  if (saved === 'en') return 'en-US';
  if (saved === 'fa') return 'fa-IR';
  return VALID_CODES.has(saved) ? saved : DEFAULT_LANG;
}
function resolve(dict, key) {
  return key.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);
  const dir = RTL_LANGUAGES.has(lang) ? 'rtl' : 'ltr';
  const baseLanguage = BASE_LANGUAGE[lang] || 'en';
  const localeDictionary = translations[baseLanguage] || translations.en;

  const setLang = useCallback((next) => {
    if (VALID_CODES.has(next)) setLangState(next);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
    saveSetting('lang', lang);
  }, [lang, dir]);

  const t = useCallback((key) => {
    const value = resolve(localeDictionary, key);
    if (value !== undefined) return value;
    const fallback = resolve(translations.en, key);
    return fallback !== undefined ? fallback : key;
  }, [localeDictionary]);

  const formatDateTime = useCallback((value, options = {}) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(lang, { dateStyle:'medium', timeStyle:'short', ...options }).format(date);
    } catch {
      return new Intl.DateTimeFormat('en-US', { dateStyle:'medium', timeStyle:'short', ...options }).format(date);
    }
  }, [lang]);

  const value = useMemo(() => ({ lang, dir, t, setLang, languages:LANGUAGES, formatDateTime }), [lang, dir, t, setLang, formatDateTime]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

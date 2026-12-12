import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations, LANGUAGES } from '../i18n/translations.js';
import { loadSetting, saveSetting } from '../utils/storage.js';

const DEFAULT_LANG = 'en';
const VALID_CODES = new Set(LANGUAGES.map((l) => l.code));

const LanguageContext = createContext({
  lang: DEFAULT_LANG,
  dir: 'ltr',
  t: (key) => key,
  setLang: () => {},
  languages: LANGUAGES,
});

function readInitialLang() {
  const saved = loadSetting('lang', DEFAULT_LANG);
  return VALID_CODES.has(saved) ? saved : DEFAULT_LANG;
}

/** Resolve a dotted key like "nav.home" inside a dictionary object. */
function resolve(dict, key) {
  return key.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);

  const dir = translations[lang]?.dir ?? 'ltr';

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
    saveSetting('lang', lang);
  }, [lang, dir]);

  const t = useCallback(
    (key) => {
      const value = resolve(translations[lang], key);
      if (value !== undefined) return value;
      // Fall back to English so missing keys never crash the UI.
      const fallback = resolve(translations.en, key);
      return fallback !== undefined ? fallback : key;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, dir, t, setLang: setLangState, languages: LANGUAGES }),
    [lang, dir, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { THEMES } from '../i18n/translations.js';
import { loadSetting, saveSetting } from '../utils/storage.js';

const DEFAULT_THEME = 'midnight';
const VALID_IDS = new Set(THEMES.map((t) => t.id));

const ThemeContext = createContext({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  themes: THEMES,
});

function readInitialTheme() {
  const saved = loadSetting('theme', DEFAULT_THEME);
  return VALID_IDS.has(saved) ? saved : DEFAULT_THEME;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const styles = getComputedStyle(document.documentElement);
      meta.setAttribute('content', styles.getPropertyValue('--bg').trim() || '#090B0E');
    }
    saveSetting('theme', theme);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: setThemeState,
      themes: THEMES,
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

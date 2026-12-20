import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { themePreviews } from '../../utils/themePreviews.js';
import { scrollToSection } from '../../utils/scroll.js';

/**
 * Global navigation header, shared by every page.
 * Contains: brand, primary navigation and a menu panel with the theme selector.
 */
export default function Header() {
  const { t, lang, setLang, languages } = useLanguage();
  const { theme, setTheme, themes } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [account, setAccount] = useState(null);
  const [accountChecked, setAccountChecked] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  // Keep the header account controls in sync with the server session.
  useEffect(() => {
    let active = true;
    const refreshAccount = () => fetch('/api-php/index.php?action=session', { credentials: 'same-origin', cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => { if (active) { setAccount(payload?.user || null); setAccountChecked(true); } })
      .catch(() => { if (active) { setAccount(null); setAccountChecked(true); } });
    refreshAccount();
    window.addEventListener('mathforge:auth-changed', refreshAccount);
    return () => { active = false; window.removeEventListener('mathforge:auth-changed', refreshAccount); };
  }, [location.pathname]);

  // Close the menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Escape closes the menu; focus is kept inside the panel while open.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const navItems = [
    { key: 'home', section: null },
    { key: 'tools', section: 'tools' },
    { key: 'about', section: 'about' },
  ];

  const handleNav = (e, item) => {
    e.preventDefault();
    setMenuOpen(false);
    if (item.section) {
      scrollToSection(navigate, item.section);
    } else {
      navigate('/');
    }
  };

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label={t('app.name')}>
            <Logo size={38} />
            <span className="brand-name">{t('app.name')}</span>
          </Link>

          <nav className="header-nav" aria-label={t('nav.menu')}>
            {navItems.map((item) => (
              <Link
                key={item.key}
                to="/"
                className="nav-link"
                onClick={(e) => handleNav(e, item)}
              >
                {t(`nav.${item.key}`)}
              </Link>
            ))}
            <Link to="/learning-lab" className="nav-link">Learning Lab</Link>
            <Link to="/math-ai" className="nav-link">{t('nav.mathAI')}</Link>
            <Link to="/articles" className="nav-link">{t('nav.articles')}</Link>
          </nav>

          <div className="header-actions">
            {accountChecked && !account && <div className="header-auth-actions">
              <Link to="/login" className="auth-nav-button">{t('nav.login')}</Link>
              <Link to="/signup" className="auth-nav-button primary">{t('nav.signup')}</Link>
            </div>}
            <button
              type="button"
              className="menu-btn"
              aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className={`menu-icon ${menuOpen ? 'open' : ''}`}>
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="menu-overlay" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      <aside
        ref={menuRef}
        className={`menu-panel ${menuOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal={menuOpen ? 'true' : undefined}
        aria-hidden={!menuOpen}
        aria-label={t('nav.menu')}
        tabIndex={menuOpen ? -1 : undefined}
      >
        <div className="menu-panel-header">
          <span className="menu-panel-title">{t('nav.menu')}</span>
          <button
            type="button"
            className="menu-close"
            aria-label={t('nav.closeMenu')}
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="menu-nav" aria-label={t('nav.menu')}>
          {accountChecked && !account && (
            <div className="menu-auth-actions">
              <Link to="/login" className="auth-nav-button" onClick={() => setMenuOpen(false)}>{t('nav.login')}</Link>
              <Link to="/signup" className="auth-nav-button primary" onClick={() => setMenuOpen(false)}>{t('nav.signup')}</Link>
            </div>
          )}
          {account && (
            <Link to="/profile" className="menu-account-link" onClick={() => setMenuOpen(false)}>
              <span className="menu-account-avatar">{(account.display_name || 'M').slice(0, 1).toUpperCase()}</span>
              <span><strong>{account.display_name}</strong><small>{account.email}</small></span>
            </Link>
          )}
          {navItems.map((item) => (
            <Link
              key={item.key}
              to="/"
              className="menu-nav-link"
              onClick={(e) => handleNav(e, item)}
            >
              {t(`nav.${item.key}`)}
            </Link>
          ))}
          <Link to="/profile" className="menu-nav-link" onClick={() => setMenuOpen(false)}>{t('nav.profile')}</Link>
          <Link to="/learning-lab" className="menu-nav-link" onClick={() => setMenuOpen(false)}>Learning Lab</Link>
          <Link to="/math-ai" className="menu-nav-link" onClick={() => setMenuOpen(false)}>Math AI</Link>
          <Link to="/articles" className="menu-nav-link" onClick={() => setMenuOpen(false)}>{t('nav.articles')}</Link>
        </nav>

        <details className="menu-section menu-accordion" open={languageOpen} onToggle={(event) => setLanguageOpen(event.currentTarget.open)}>
          <summary className="menu-section-title">{t('nav.language')}<span className="accordion-chevron" aria-hidden="true">⌄</span></summary>
          <div className="language-grid" role="group" aria-label={t('nav.language')}>
            {languages.map((language) => (
              <button key={language.code} type="button" className={`language-option ${lang === language.code ? 'active' : ''}`} aria-pressed={lang === language.code} onClick={() => setLang(language.code)}>
                <span>{language.label}</span>
                {lang === language.code && <span aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
        </details>

        <details className="menu-section menu-accordion" open={themeOpen} onToggle={(event) => setThemeOpen(event.currentTarget.open)}>
          <summary className="menu-section-title">{t('nav.theme')}<span className="accordion-chevron" aria-hidden="true">⌄</span></summary>
          <div className="theme-grid" role="radiogroup" aria-label={t('themes.label')}>
            {themes.map((th) => {
              const preview = themePreviews[th.id] || { bg: '#888', accent: '#fff' };
              return (
                <button
                  key={th.id}
                  type="button"
                  role="radio"
                  aria-checked={theme === th.id}
                  className={`theme-chip ${theme === th.id ? 'active' : ''}`}
                  onClick={() => setTheme(th.id)}
                  title={t(`themes.${th.id}`)}
                >
                  <span
                    className="theme-swatch"
                    style={{ background: preview.bg, borderColor: preview.accent }}
                  >
                    <span className="theme-swatch-dot" style={{ background: preview.accent }} />
                  </span>
                  <span className="theme-chip-label">{t(`themes.${th.id}`)}</span>
                </button>
              );
            })}
          </div>
        </details>
      </aside>
    </>
  );
}

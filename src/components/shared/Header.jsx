import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { themePreviews } from '../../utils/themePreviews.js';
import { scrollToSection } from '../../utils/scroll.js';

/**
 * Global navigation header, shared by every page.
 * Contains: brand, primary navigation, language selector and a menu
 * ("hamburger") panel with the theme selector.
 */
export default function Header() {
  const { t, lang, setLang, languages } = useLanguage();
  const { theme, setTheme, themes } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);

  // Close the menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [navigate]);

  // Escape closes the menu; focus is kept inside the panel while open.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    menuRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const navItems = [
    { key: 'home', section: null },
    { key: 'tools', section: 'tools' },
    { key: 'features', section: 'features' },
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
          </nav>

          <div className="header-actions">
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
        aria-modal="true"
        aria-label={t('nav.menu')}
        tabIndex={-1}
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
        </nav>

        <div className="menu-section">
          <div
            className="menu-section-title"
            role="button"
            tabIndex={0}
            aria-expanded={langOpen}
            onClick={() => setLangOpen((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setLangOpen((v) => !v);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              marginBottom: langOpen ? 12 : 0,
            }}
          >
            <span>{t('nav.language')}</span>
            <span
              aria-hidden="true"
              style={{
                fontSize: '0.9em',
                transform: langOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s',
              }}
            >
              ▾
            </span>
          </div>
          {langOpen && (
            <div className="lang-switch wide" role="group" aria-label={t('nav.language')}>
              {languages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className={`lang-btn ${lang === l.code ? 'active' : ''}`}
                  onClick={() => setLang(l.code)}
                  aria-pressed={lang === l.code}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="menu-section">
          <div className="menu-section-title">{t('nav.theme')}</div>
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
        </div>
      </aside>
    </>
  );
}

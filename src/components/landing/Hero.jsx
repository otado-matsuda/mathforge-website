import { Link } from 'react-router-dom';
import MathBackground from './MathBackground.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

/**
 * Hero section — the introduction to MathForge.
 * No calculator preview lives here; the tools have their own pages.
 */
export default function Hero() {
  const { t } = useLanguage();

  return (
    <section className="hero" id="home">
      <MathBackground />
      <div className="container hero-inner">
        <div className="hero-badge">
          <span className="hero-badge-dot" />
          {t('hero.badge')}
        </div>

        <h1 className="hero-title">{t('hero.title')}</h1>

        <p className="hero-desc">{t('hero.description')}</p>

        <div className="hero-actions">
          <Link to="/graphing-calculator" className="btn btn-primary hero-cta">
            {t('hero.ctaPrimary')}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 8h10M9 4l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <button
            type="button"
            className="btn btn-secondary hero-cta"
            onClick={() => document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            {t('hero.ctaSecondary')}
          </button>
        </div>

        <dl className="hero-stats">
          <div className="hero-stat">
            <dt className="hero-stat-value">{t('hero.stat1Value')}</dt>
            <dd className="hero-stat-label">{t('hero.stat1Label')}</dd>
          </div>
          <div className="hero-stat">
            <dt className="hero-stat-value">{t('hero.stat2Value')}</dt>
            <dd className="hero-stat-label">{t('hero.stat2Label')}</dd>
          </div>
          <div className="hero-stat">
            <dt className="hero-stat-value">{t('hero.stat3Value')}</dt>
            <dd className="hero-stat-label">{t('hero.stat3Label')}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

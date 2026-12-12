import { useLanguage } from '../../context/LanguageContext.jsx';

const FEATURE_KEYS = [
  'interactive',
  'graphing',
  'scientific',
  'expressions',
  'languages',
  'themes',
  'responsive',
];

const ICONS = {
  interactive: (
    <>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" strokeLinecap="round" />
      <circle cx="12" cy="12" r="5" />
    </>
  ),
  graphing: <path d="M4 19V5M4 19h16M6 15c2.5 0 3.2-8 6-8s3.2 5 5 5 2.6-2 3-2" strokeLinecap="round" strokeLinejoin="round" />,
  scientific: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" strokeLinecap="round" />
    </>
  ),
  expressions: (
    <>
      <path d="M5 7h6M8 7c0 4-1 6-3 8M8 7c0 5 3 7 6 9" strokeLinecap="round" />
      <path d="M13 11l6 6M19 11l-6 6" strokeLinecap="round" />
    </>
  ),
  languages: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.4 2.5 14.6 0 17M12 3.5c-2.5 2.4-2.5 14.6 0 17" />
    </>
  ),
  themes: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17c-4.7 0-8.5-3.8-8.5-8.5S7.3 3.5 12 3.5Z" fill="currentColor" stroke="none" opacity="0.9" />
    </>
  ),
  responsive: (
    <>
      <rect x="3" y="5" width="13" height="10" rx="1.8" />
      <rect x="15" y="9" width="6" height="10" rx="1.8" />
      <path d="M7 19h5" strokeLinecap="round" />
    </>
  ),
};

/** Features section — the main advantages of MathForge. */
export default function FeaturesSection() {
  const { t } = useLanguage();

  return (
    <section className="section features-section" id="features">
      <div className="container">
        <div className="section-head center">
          <span className="section-kicker">{t('features.kicker')}</span>
          <h2 className="section-title">{t('features.title')}</h2>
          <p className="section-subtitle">{t('features.subtitle')}</p>
        </div>

        <div className="features-grid">
          {FEATURE_KEYS.map((key) => (
            <div className="feature-item" key={key}>
              <span className="feature-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  {ICONS[key]}
                </svg>
              </span>
              <div>
                <h3 className="feature-title">{t(`features.items.${key}.title`)}</h3>
                <p className="feature-desc">{t(`features.items.${key}.description`)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

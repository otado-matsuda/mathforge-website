import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';

/* Consistent line icons for every tool card. */
const ICONS = {
  graphing: (
    <>
      <path d="M4 19V5M4 19h16" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M6 15c2.5 0 3.2-8 6-8s3.2 5 5 5 2.6-2 3-2" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  scientific: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" strokeWidth="1.7" />
      <path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
  analysis: (
    <>
      <path d="M14 4c-3.5 2-5 4-5 8s1.5 6 5 8" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M10 4h8M10 20h8" strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
  solver: (
    <>
      <path d="M4 8h5M4 16h5M15 8h5M15 16h5" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M7 8c0 4 3 4 3 4M17 16c0-4-3-4-3-4" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.4" strokeWidth="1.7" />
    </>
  ),
  geometry: (
    <>
      <path d="M12 4 20 19H4L12 4Z" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="13.5" r="2.4" strokeWidth="1.7" />
    </>
  ),
  matrices: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" strokeWidth="1.7" />
      <path d="M4 12h16M12 4v16M4 8h16M8 4v16" strokeWidth="1.2" />
    </>
  ),
};

const TOOL_KEYS = ['graphing', 'scientific', 'analysis', 'solver', 'geometry', 'matrices'];
const AVAILABLE = new Set(TOOL_KEYS);
const ROUTES = {
  graphing: '/graphing-calculator',
  scientific: '/scientific-calculator',
  analysis: '/analysis-calculator',
  solver: '/equation-solver',
  geometry: '/geometry-calculator',
  matrices: '/matrix-calculator',
};

/**
 * Mathematical tools section — modern feature cards.
 * Available tools navigate to their dedicated pages;
 * future tools are clearly marked and are not interactive.
 */
export default function ToolsSection() {
  const { t } = useLanguage();

  return (
    <section className="section tools-section" id="tools">
      <div className="container">
        <div className="section-head center">
          <span className="section-kicker">{t('tools.kicker')}</span>
          <h2 className="section-title">{t('tools.title')}</h2>
          <p className="section-subtitle">{t('tools.subtitle')}</p>
        </div>

        <div className="tools-grid">
          {TOOL_KEYS.map((key) => {
            const available = AVAILABLE.has(key);
            const icon = ICONS[key];

            return (
              <article
                key={key}
                className={`tool-card ${available ? '' : 'future'}`}
                tabIndex={available ? 0 : -1}
              >
                <div className="tool-card-top">
                  <span className="tool-icon" aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      {icon}
                    </svg>
                  </span>
                  <span className={`badge ${available ? 'badge-accent' : ''}`}>
                    {available ? t('tools.statusAvailable') : t('tools.statusFuture')}
                  </span>
                </div>

                <h3 className="tool-card-title">{t(`tools.cards.${key}.title`)}</h3>
                <p className="tool-card-desc">{t(`tools.cards.${key}.description`)}</p>

                {available ? (
                  <Link to={ROUTES[key]} className="tool-card-action">
                    {t('tools.actionOpen')}
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M3 8h10M9 4l4 4-4 4"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                ) : (
                  <span className="tool-card-action disabled" aria-disabled="true">
                    {t('tools.actionSoon')}
                  </span>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

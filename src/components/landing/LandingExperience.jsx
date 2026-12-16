import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MathBackground from './MathBackground.jsx';
import Logo from '../shared/Logo.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { articles } from '../../data/articles.js';
import { articleLocales } from '../../data/article-locales.js';
import euler from '../../assets/articles/euler.jpg';
import pythagoras from '../../assets/articles/pythagoras.svg';
import khwarizmi from '../../assets/articles/al-khwarizmi.svg';
import biruni from '../../assets/articles/al-biruni.svg';
import euclid from '../../assets/articles/euclid.svg';
import newton from '../../assets/articles/newton.svg';
import gauss from '../../assets/articles/gauss.svg';
import noether from '../../assets/articles/noether.jpg';
import ramanujan from '../../assets/articles/ramanujan.jpg';
import fibonacci from '../../assets/articles/fibonacci.jpg';

const SLOGAN = 'Mathematics, forged with precision.';
const KEYS = ['graphing', 'scientific', 'analysis', 'solver', 'geometry', 'matrices'];
const ROUTES = {
  graphing: '/graphing-calculator',
  scientific: '/scientific-calculator',
  analysis: '/analysis-calculator',
  solver: '/equation-solver',
  geometry: '/geometry-calculator',
  matrices: '/matrix-calculator',
};
const ARTWORK = { euler, pythagoras, 'al-khwarizmi': khwarizmi, 'al-biruni': biruni, euclid, newton, gauss, noether, ramanujan, fibonacci };

function Hero() {
  const { t } = useLanguage();
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(SLOGAN);
      return undefined;
    }
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTyped(SLOGAN.slice(0, index));
      if (index >= SLOGAN.length) window.clearInterval(timer);
    }, 48);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="hero hero-header-layout" id="home">
      <MathBackground />
      <div className="container hero-header-grid">
        <div className="hero-brand-column" aria-label={t('app.name')}>
          <Logo size={150} className="hero-motion-logo" />
          <span className="hero-brand-name">{t('app.name')}</span>
          <span className="hero-brand-tagline">{t('app.tagline')}</span>
        </div>

        <div className="hero-copy-column">
          <div className="hero-slogan-row">
            <h1 className="hero-slogan-title" aria-label={SLOGAN}>
              <span aria-hidden="true">{typed}</span>
              <span className="typing-caret" aria-hidden="true" />
            </h1>
          </div>
          <div className="hero-about-row" id="about">
            <span className="section-kicker">{t('about.kicker')}</span>
            <div className="hero-about-copy">
              <p>{t('about.text1')}</p>
              <p>{t('about.text2')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ToolIndex() {
  const { t } = useLanguage();
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!active) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [active]);

  return (
    <section className="section tools-section tools-compact" id="tools">
      <div className="container">
        <div className="tools-compact-head">
          <div>
            <span className="section-kicker">{t('tools.kicker')}</span>
            <h2 className="section-title">{t('tools.title')}</h2>
          </div>
          <span className="tools-compact-note">{t('tools.subtitle')}</span>
        </div>
        <div className="tools-quick-list">
          {KEYS.map((key, index) => (
            <button
              type="button"
              className={`tool-quick-link ${active === key ? 'active' : ''}`}
              key={key}
              onClick={() => setActive(active === key ? null : key)}
              aria-expanded={active === key}
              aria-controls="tool-detail-popover"
            >
              <span className="tool-quick-index">0{index + 1}</span>
              <span>{t(`tools.cards.${key}.title`)}</span>
              <span className="tool-quick-plus" aria-hidden="true">{active === key ? '−' : '+'}</span>
            </button>
          ))}
        </div>
        {active && (
          <aside className="tool-detail-popover" id="tool-detail-popover" role="dialog" aria-label={t(`tools.cards.${active}.title`)}>
            <button type="button" className="tool-detail-close" onClick={() => setActive(null)} aria-label="Close">×</button>
            <span className="section-kicker">{t('tools.statusAvailable')}</span>
            <h3>{t(`tools.cards.${active}.title`)}</h3>
            <p>{t(`tools.cards.${active}.description`)}</p>
            <Link to={ROUTES[active]} onClick={() => setActive(null)}>{t('tools.actionOpen')} ↗</Link>
          </aside>
        )}
      </div>
    </section>
  );
}

function ArticleShowcase() {
  const { lang } = useLanguage();
  // Articles are appended as they are published; newest additions appear first.
  const latestArticles = articles.slice(-3).reverse();
  const list = latestArticles.map((article) => ({
    ...article,
    ...(articleLocales[lang]?.[article.id] || {}),
  }));

  useEffect(() => {
    const nodes = document.querySelectorAll('.article-feature-row');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -35px 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [lang]);

  return (
    <section className="section article-showcase" id="articles">
      <div className="container">
        <div className="article-showcase-heading">
          <div>
            <span className="section-kicker">MATHFORGE JOURNAL</span>
            <h2 className="section-title">Ideas that shaped mathematics.</h2>
          </div>
          <Link to="/articles">Explore all articles ↗</Link>
        </div>
        <div className="article-feature-list">
          {list.map((article, index) => (
            <article className={`article-feature-row ${index % 2 ? 'reverse' : ''}`} key={article.id}>
              <Link to={`/articles/${article.id}`} className="article-feature-art" tabIndex={-1} aria-hidden="true">
                <img src={ARTWORK[article.id]} alt={article.imageAlt || article.name} loading="lazy" decoding="async" />
                <span>{String(index + 1).padStart(2, '0')}</span>
              </Link>
              <div className="article-feature-copy">
                <small>{article.years} · {article.field}</small>
                <h3>{article.name}</h3>
                <h4>{article.title}</h4>
                <p>{article.summary}</p>
                <Link to={`/articles/${article.id}`}>Read the story ↗</Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function LandingExperience() {
  return (
    <>
      <Hero />
      <ToolIndex />
      <ArticleShowcase />
    </>
  );
}

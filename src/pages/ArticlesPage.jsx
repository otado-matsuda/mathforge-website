import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { articles, articleUi } from '../data/articles.js';
import { articleLocales } from '../data/article-locales.js';
import eulerArtwork from '../assets/articles/euler.jpg';
import pythagorasArtwork from '../assets/articles/pythagoras.svg';
import alKhwarizmiArtwork from '../assets/articles/al-khwarizmi.svg';
import alBiruniArtwork from '../assets/articles/al-biruni.svg';
import euclidArtwork from '../assets/articles/euclid.svg';
import newtonArtwork from '../assets/articles/newton.svg';
import gaussArtwork from '../assets/articles/gauss.svg';
import noetherArtwork from '../assets/articles/noether.jpg';
import ramanujanArtwork from '../assets/articles/ramanujan.jpg';
import fibonacciArtwork from '../assets/articles/fibonacci.jpg';
import KaTeXView from '../components/shared/KaTeXView.jsx';

const ARTICLE_ARTWORK = {
  euler: eulerArtwork,
  pythagoras: pythagorasArtwork,
  'al-khwarizmi': alKhwarizmiArtwork,
  'al-biruni': alBiruniArtwork,
  euclid: euclidArtwork,
  newton: newtonArtwork,
  gauss: gaussArtwork,
  noether: noetherArtwork,
  ramanujan: ramanujanArtwork,
  fibonacci: fibonacciArtwork,
};

function Artwork({ article }) {
  return (
    <div className="article-art">
      <img src={ARTICLE_ARTWORK[article.image]} alt={article.imageAlt || article.name} loading="lazy" decoding="async" />
    </div>
  );
}

export default function ArticlesPage() {
  const { lang, dir } = useLanguage();
  const navigate = useNavigate();
  const { articleId } = useParams();
  const ui = articleUi[lang] || articleUi['en-US'];
  const [query, setQuery] = useState('');
  const [managedArticles, setManagedArticles] = useState([]);
  const [managedLoaded, setManagedLoaded] = useState(false);
  useEffect(() => { fetch('/api-php/index.php?action=articles').then(r => r.ok ? r.json() : null).then(d => { if (d?.articles) setManagedArticles(d.articles); }).catch(() => {}).finally(() => setManagedLoaded(true)); }, []);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const triggerRef = useRef(null);

  const localizedArticles = useMemo(() => articles.map((article) => ({
    ...article,
    ...(articleLocales[lang]?.[article.id] || {}),
  })), [lang]);
  const selected = localizedArticles.find((article) => article.id === articleId) || null;
  const managedSelected = managedArticles.find((article) => article.slug === articleId) || null;
  const selectedArticle = selected || managedSelected;
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(lang);
    return localizedArticles.filter((article) => [article.name, article.title, article.summary]
      .join(' ').toLocaleLowerCase(lang).includes(normalized));
  }, [query, lang, localizedArticles]);

  useEffect(() => {
    if (articleId && !selectedArticle && !managedLoaded) return undefined;
    if (articleId && !selectedArticle) {
      navigate('/articles', { replace: true });
      return undefined;
    }
    if (!selectedArticle) return undefined;
    const previousOverflow = document.body.style.overflow;
    closeButtonRef.current?.focus();
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        navigate('/articles', { replace: true });
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll(
        'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [selectedArticle, navigate, articleId, managedLoaded]);

  return (
    <main className="articles-page" dir={dir}>
      <section className="articles-hero">
        <span className="articles-eyebrow">MATHFORGE</span>
        <h1>{ui.title}</h1>
        <p>{ui.subtitle}</p>
        <label className="articles-search">
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ui.search}
            aria-label={ui.search}
          />
        </label>
      </section>

      <section className="articles-grid" aria-live="polite">
        {filtered.map((article) => (
          <article className="history-card" key={article.id}>
            <Artwork article={article} />
            <div className="history-card-content">
              <h2>{article.name}</h2>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <div className="history-card-meta">{article.years}</div>
              <button
                className="history-read"
                type="button"
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  navigate(`/articles/${article.id}`);
                }}
              >
                {ui.read} <span aria-hidden="true">↗</span>
              </button>
            </div>
          </article>
        ))}
        {!filtered.length && <p className="articles-empty">{ui.empty}</p>}
      </section>

      {managedArticles.length > 0 && <section className="articles-managed-section">
        <div className="articles-managed-heading"><span className="articles-eyebrow">MATHFORGE / LEARNING LIBRARY</span><h2>{lang.startsWith('fa') ? 'مقالات آموزشی' : 'Learning articles'}</h2></div>
        <div className="articles-grid">{managedArticles.filter(a => a.language === (lang.startsWith('fa') ? 'fa' : 'en')).map(article => (
          <article className="history-card" key={article.id}><div className="article-managed-art"><span>∑</span><small>{article.language.toUpperCase()}</small></div><div className="history-card-content"><h2>{article.title}</h2><p>{article.summary}</p><div className="history-card-meta">{article.language === 'fa' ? 'مقاله آموزشی' : 'Learning article'}</div><button className="history-read" type="button" onClick={(event) => { triggerRef.current = event.currentTarget; navigate('/articles/' + article.slug); }}>{ui.read} <span aria-hidden="true">↗</span></button></div></article>
        ))}</div>
      </section>}
      <p className="articles-disclaimer">{ui.disclaimer}</p>

      {selectedArticle && (
        <div
          className="article-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) navigate('/articles', { replace: true });
          }}
        >
          <section
            ref={dialogRef}
            className="article-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="article-modal-title"
          >
            <button
              ref={closeButtonRef}
              className="article-modal-close"
              type="button"
              onClick={() => navigate('/articles', { replace: true })}
              aria-label={ui.close}
            >
              ×
            </button>
            <div className="article-modal-cover">
              {selected ? <Artwork article={selected} /> : <div className="article-managed-cover-art">∑</div>}
              <div>
                <h2 id="article-modal-title">{selected ? selected.name : selectedArticle.title}</h2>
                <p>{selected ? selected.years : (selectedArticle.language === 'fa' ? 'مقاله آموزشی' : 'Learning article')}</p>
              </div>
            </div>
            <div className="article-modal-body">
              {selected ? <><h1>{selected.title}</h1><p className="article-lead">{selected.summary}</p><div className="article-formula" dir="ltr"><KaTeXView tex={selected.formula} display /></div>{selected.body.split('\n\n').map((paragraph, index) => <p key={index}>{paragraph}</p>)}<h3>{ui.sources}</h3><ol><li><a href={selected.url} target="_blank" rel="noreferrer">{selected.source} ↗</a></li><li><a href="https://mathshistory.st-andrews.ac.uk/" target="_blank" rel="noreferrer">MacTutor History of Mathematics — University of St Andrews ↗</a></li></ol></> : <><h1>{selectedArticle.title}</h1><p className="article-lead">{selectedArticle.summary}</p>{selectedArticle.content.split(/\n\n+/).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</>}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

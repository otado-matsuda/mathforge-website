import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { articles, articleUi } from '../data/articles.js';
import { articleLocales } from '../data/article-locales.js';

function Artwork({ article }) {
  return (
    <div className="article-art">
      <img src={article.image} alt={article.imageAlt || article.name} loading="lazy" />
    </div>
  );
}

export default function ArticlesPage() {
  const { lang, dir } = useLanguage();
  const ui = articleUi[lang] || articleUi['en-US'];
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const triggerRef = useRef(null);

  const localizedArticles = useMemo(() => articles.map((article) => ({
    ...article,
    ...(articleLocales[lang]?.[article.id] || {}),
  })), [lang]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(lang);
    return localizedArticles.filter((article) => [article.name, article.title, article.summary]
      .join(' ').toLocaleLowerCase(lang).includes(normalized));
  }, [query, lang, localizedArticles]);

  useEffect(() => {
    if (!selected) return undefined;
    const previousOverflow = document.body.style.overflow;
    closeButtonRef.current?.focus();
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSelected(null);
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
  }, [selected]);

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
              <span className="history-era">{article.era}</span>
              <h2>{article.name}</h2>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <div className="history-card-meta">{article.years}</div>
              <button
                className="history-read"
                type="button"
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelected(article);
                }}
              >
                {ui.read} <span aria-hidden="true">↗</span>
              </button>
            </div>
          </article>
        ))}
        {!filtered.length && <p className="articles-empty">{ui.empty}</p>}
      </section>

      <p className="articles-disclaimer">{ui.disclaimer}</p>

      {selected && (
        <div
          className="article-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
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
              onClick={() => setSelected(null)}
              aria-label={ui.close}
            >
              ×
            </button>
            <div className="article-modal-cover">
              <Artwork article={selected} />
              <div>
                <span className="history-era">{selected.era}</span>
                <h2 id="article-modal-title">{selected.name}</h2>
                <p>{selected.years} · {selected.field}</p>
              </div>
            </div>
            <div className="article-modal-body">
              <h1>{selected.title}</h1>
              <p className="article-lead">{selected.summary}</p>
              <div className="article-formula" dir="ltr">{selected.formula}</div>
              {selected.body.split('\n\n').map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              <h3>{ui.sources}</h3>
              <ol>
                <li><a href={selected.url} target="_blank" rel="noreferrer">{selected.source} ↗</a></li>
                <li><a href="https://mathshistory.st-andrews.ac.uk/" target="_blank" rel="noreferrer">MacTutor History of Mathematics — University of St Andrews ↗</a></li>
              </ol>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

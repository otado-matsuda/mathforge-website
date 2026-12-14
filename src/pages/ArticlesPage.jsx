import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { articles, articleUi } from '../data/articles.js';
import '../styles/articles.css';

function Artwork({ article }) {
  const initials = article.name.split(/\s+/).filter(Boolean).slice(0,2).map((part)=>part[0]).join('');
  return <div className="article-art" aria-hidden="true">
    <div className="article-art-orbit orbit-one"/><div className="article-art-orbit orbit-two"/>
    <span className="article-art-symbol">∑</span><span className="article-art-initials">{initials}</span>
    <span className="article-art-formula">{article.formula}</span>
  </div>;
}

export default function ArticlesPage() {
  const { lang, dir } = useLanguage();
  const ui = articleUi[lang] || articleUi['en-US'];
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const filtered = useMemo(() => articles.filter((a) => [a.name,a.title,a.field,a.era].join(' ').toLowerCase().includes(query.toLowerCase())), [query]);
  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setSelected(null); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [selected]);
  return <main className="articles-page" dir={dir}>
    <section className="articles-hero">
      <span className="articles-eyebrow">MATHFORGE · ARCHIVE</span>
      <h1>{ui.title}</h1><p>{ui.subtitle}</p>
      <label className="articles-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={ui.search} aria-label={ui.search}/></label>
    </section>
    <section className="articles-grid" aria-live="polite">
      {filtered.map((article) => <article className="history-card" key={article.id}>
        <Artwork article={article}/>
        <div className="history-card-content"><span className="history-era">{article.era}</span><h2>{article.name}</h2><h3>{article.title}</h3><p>{article.summary}</p><div className="history-card-meta">{article.years} <span>·</span> {article.field}</div><button className="history-read" type="button" onClick={()=>setSelected(article)}>{ui.read} <span aria-hidden="true">↗</span></button></div>
      </article>)}
      {!filtered.length && <p className="articles-empty">No mathematicians match this search.</p>}
    </section>
    <p className="articles-disclaimer">{ui.disclaimer}</p>
    {selected && <div className="article-modal-backdrop" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)setSelected(null);}}>
      <section className="article-modal" role="dialog" aria-modal="true" aria-labelledby="article-modal-title">
        <button className="article-modal-close" type="button" onClick={()=>setSelected(null)} aria-label={ui.close}>×</button>
        <div className="article-modal-cover"><Artwork article={selected}/><div><span className="history-era">{selected.era}</span><h2 id="article-modal-title">{selected.name}</h2><p>{selected.years} · {selected.field}</p></div></div>
        <div className="article-modal-body"><h1>{selected.title}</h1><p className="article-lead">{selected.summary}</p><div className="article-formula" dir="ltr">{selected.formula}</div>{selected.body.split('\n\n').map((paragraph,index)=><p key={index}>{paragraph}</p>)}<h3>{ui.sources}</h3><ol><li><a href={selected.url} target="_blank" rel="noreferrer">{selected.source} ↗</a></li><li><a href="https://mathshistory.st-andrews.ac.uk/" target="_blank" rel="noreferrer">MacTutor History of Mathematics — University of St Andrews ↗</a></li></ol></div>
      </section>
    </div>}
  </main>;
}

import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function MathAIPage() {
  const { t, dir } = useLanguage();
  const labels = t('mathAI');
  return (
    <main className="coming-soon-page" dir={dir}>
      <section className="coming-soon-card">
        <div className="coming-soon-mark" aria-hidden="true">∑</div>
        <span className="coming-soon-eyebrow">{labels.eyebrow}</span>
        <h1>{labels.title}</h1>
        <p>{labels.description}</p>
        <Link className="btn btn-primary" to="/">{labels.back}</Link>
      </section>
    </main>
  );
}

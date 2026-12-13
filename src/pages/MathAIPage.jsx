import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function MathAIPage() {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  return (
    <main className="coming-soon-page">
      <section className="coming-soon-card">
        <div className="coming-soon-mark" aria-hidden="true">∑</div>
        <span className="coming-soon-eyebrow">MATHFORGE / AI</span>
        <h1>Coming Soon</h1>
        <p>{fa
          ? 'فضای هوشمند ریاضی MathForge در حال آماده‌سازی است. به‌زودی با تجربه‌ای دقیق‌تر و کاربردی‌تر برمی‌گردد.'
          : 'MathForge AI is being prepared. We are working on a more reliable and useful mathematics experience.'}</p>
        <Link className="btn btn-primary" to="/">{fa ? 'بازگشت به صفحهٔ اصلی' : 'Back to home'}</Link>
      </section>
    </main>
  );
}

import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';

const tools = [
  { path: '/graphing-calculator', en: 'Graphing', fa: 'گرافیکی' },
  { path: '/scientific-calculator', en: 'Scientific', fa: 'علمی' },
  { path: '/equation-solver', en: 'Equation solver', fa: 'حل معادله' },
  { path: '/matrix-calculator', en: 'Matrices', fa: 'ماتریس' },
  { path: '/analysis-calculator', en: 'Analysis', fa: 'تحلیل' },
  { path: '/geometry-calculator', en: 'Geometry', fa: 'هندسه' },
];

export default function CalculatorMiniTab() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { lang } = useLanguage();
  const fa = lang.startsWith('fa');
  const active = tools.find((tool) => location.pathname.endsWith(tool.path));
  if (!active) return null;

  return (
    <div className={`calculator-mini-tab ${open ? 'is-open' : ''}`} dir={fa ? 'rtl' : 'ltr'}>
      {open && (
        <nav className="calculator-mini-menu" aria-label={fa ? 'ابزارهای محاسباتی' : 'Calculator tools'}>
          <strong>{fa ? 'ماشین‌حساب‌ها' : 'Calculators'}</strong>
          {tools.map((tool) => (
            <Link key={tool.path} to={tool.path} className={location.pathname.endsWith(tool.path) ? 'active' : ''} onClick={() => setOpen(false)}>
              {fa ? tool.fa : tool.en}
            </Link>
          ))}
        </nav>
      )}
      <button type="button" className="calculator-mini-trigger" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="calculator-mini-dot" />
        {fa ? active.fa : active.en}
        <span className="calculator-mini-chevron" aria-hidden="true">{open ? '⌄' : '⌃'}</span>
      </button>
    </div>
  );
}

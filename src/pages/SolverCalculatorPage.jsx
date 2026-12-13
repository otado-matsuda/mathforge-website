import { useMemo, useState } from 'react';
import { exactRoots } from '../engines/math/symbolicEngine.js';
import { findRoots, safeAt } from '../engines/math/numericalEngine.js';
import { parseExpression } from '../engines/parser/expressionParser.js';
import { prettyNumber } from '../utils/expressionUtils.js';
import { useLanguage } from '../context/LanguageContext.jsx';

const EXAMPLES = ['x^2 - 5x + 6 = 0', '2x + 3 = 7', 'x^3 - 8 = 0'];

function solveEquation(source) {
  const text = source.trim();
  const equalAt = text.indexOf('=');
  if (!text || equalAt < 0 || equalAt !== text.lastIndexOf('=')) {
    return { error: 'format' };
  }
  const left = text.slice(0, equalAt).trim();
  const right = text.slice(equalAt + 1).trim();
  if (!left || !right) return { error: 'format' };
  const expression = `(${left})-(${right})`;
  const exact = exactRoots(expression, 'x')
    .filter((item) => Number.isFinite(item.value))
    .sort((a, b) => a.value - b.value);
  const parsed = parseExpression(expression);
  let numeric = [];
  if (!parsed.error && parsed.kind === 'explicit') {
    numeric = findRoots((x) => safeAt((value) => parsed.y(value, {}), x), -100, 100, 1200);
  }
  const unique = [];
  for (const item of exact) {
    if (!unique.some((known) => Math.abs(known.value - item.value) < 1e-7)) unique.push(item);
  }
  for (const value of numeric) {
    if (!unique.some((known) => Math.abs(known.value - value) < 1e-5)) {
      unique.push({ exact: prettyNumber(value), value, approximate: true });
    }
  }
  unique.sort((a, b) => a.value - b.value);
  return { roots: unique, expression };
}

export default function SolverCalculatorPage() {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const [equation, setEquation] = useState('x^2 - 5x + 6 = 0');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const labels = useMemo(() => fa ? {
    title: 'حل‌کننده معادله', subtitle: 'ریشه‌های معادلات را به‌صورت نمادین و عددی پیدا کنید.',
    equation: 'معادله', solve: 'حل معادله', examples: 'نمونه‌ها', roots: 'پاسخ‌ها',
    noRoots: 'در بازه بررسی‌شده ریشه‌ای پیدا نشد.', exact: 'نمادین', approximate: 'تقریبی',
    format: 'معادله را با یک علامت مساوی وارد کنید؛ مثلاً 2x + 3 = 7.',
    note: 'حل عددی فقط ریشه‌های قابل تشخیص در بازهٔ −۱۰۰ تا ۱۰۰ را پیدا می‌کند.',
  } : {
    title: 'Equation Solver', subtitle: 'Find equation roots symbolically and numerically.',
    equation: 'Equation', solve: 'Solve equation', examples: 'Examples', roots: 'Solutions',
    noRoots: 'No roots were detected in the scanned interval.', exact: 'Symbolic', approximate: 'Approximate',
    format: 'Enter an equation with one equals sign, for example 2x + 3 = 7.',
    note: 'Numerical fallback scans for roots in the interval −100 to 100.',
  }, [fa]);

  const run = () => {
    const next = solveEquation(equation);
    if (next.error) {
      setError(labels.format);
      setResult(null);
    } else {
      setError('');
      setResult(next);
    }
  };

  return (
    <main className="advanced-page">
      <header className="advanced-heading">
        <span className="advanced-kicker">MATHFORGE / ALGEBRA</span>
        <h1>{labels.title}</h1>
        <p>{labels.subtitle}</p>
      </header>
      <section className="advanced-card">
        <label className="advanced-label" htmlFor="equation-input">{labels.equation}</label>
        <input id="equation-input" className="advanced-input math-ltr" dir="ltr" value={equation}
          onChange={(event) => setEquation(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') run(); }} />
        <div className="advanced-examples">
          <span>{labels.examples}:</span>
          {EXAMPLES.map((example) => <button type="button" key={example} onClick={() => { setEquation(example); setResult(null); setError(''); }}>{example}</button>)}
        </div>
        <button type="button" className="btn btn-primary advanced-submit" onClick={run}>{labels.solve}</button>
        {error && <p className="advanced-error" role="alert">{error}</p>}
      </section>
      <section className="advanced-card advanced-results" aria-live="polite">
        <h2>{labels.roots}</h2>
        {!result && <p className="advanced-muted">{fa ? 'معادله‌ای وارد کنید و دکمهٔ حل را بزنید.' : 'Enter an equation and select Solve.'}</p>}
        {result && result.roots.length === 0 && <p className="advanced-muted">{labels.noRoots}</p>}
        {result?.roots.map((root, index) => (
          <div className="advanced-result-row" key={index}>
            <strong className="math-ltr" dir="ltr">x = {root.exact}</strong>
            <span className="advanced-tag">{root.approximate ? labels.approximate : labels.exact}</span>
            <span className="advanced-muted math-ltr" dir="ltr">{prettyNumber(root.value)}</span>
          </div>
        ))}
        <p className="advanced-footnote">{labels.note}</p>
      </section>
    </main>
  );
}

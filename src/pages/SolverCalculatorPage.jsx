import { useState } from 'react';
import { solveEquation } from '../engines/math/solverEngine.js';
import { prettyNumber } from '../utils/expressionUtils.js';
import { useLanguage } from '../context/LanguageContext.jsx';

const EXAMPLES = ['x^2 - 5x + 6 = 0', '2x + 3 = 7', 'x^3 - 8 = 0'];

export default function SolverCalculatorPage() {
  const { t, dir } = useLanguage();
  const labels = t('solver');

  const [equation, setEquation] = useState('x^2 - 5x + 6 = 0');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const run = () => {
    const next = solveEquation(equation);
    if (!next.ok) {
      setError(labels.format);
      setResult(null);
    } else {
      setError('');
      setResult(next);
    }
  };

  return (
    <main className="advanced-page" dir={dir}>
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
        {!result && <p className="advanced-muted">{labels.prompt}</p>}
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

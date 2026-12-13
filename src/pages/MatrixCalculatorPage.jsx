import { useMemo, useState } from 'react';
import { parseMatrix, performMatrixOperation, summarizeData } from '../engines/math/matrixEngine.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { prettyNumber } from '../utils/expressionUtils.js';

function formatResult(value) {
  if (typeof value === 'number') return prettyNumber(value);
  return value.map((row) => row.map((cell) => prettyNumber(cell)));
}
export default function MatrixCalculatorPage() {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const labels = useMemo(() => fa ? {
    title: 'ماتریس‌ها و آمار', subtitle: 'عملیات ماتریسی و آمار توصیفی را در یک فضای کاری انجام دهید.',
    matrixA: 'ماتریس A (JSON)', matrixB: 'ماتریس B (JSON)', operation: 'عملیات', calculate: 'محاسبه',
    add: 'جمع', subtract: 'تفریق', multiply: 'ضرب', transpose: 'ترانهادهٔ A', determinant: 'دترمینان A', inverse: 'معکوس A',
    stats: 'آمار توصیفی', dataset: 'داده‌ها (با ویرگول جدا کنید)', analyze: 'تحلیل داده‌ها',
    count: 'تعداد', mean: 'میانگین', median: 'میانه', mode: 'نما', min: 'کمینه', max: 'بیشینه', range: 'دامنه', variance: 'واریانس جامعه', deviation: 'انحراف معیار جامعه',
    invalid: 'ورودی نامعتبر است. ماتریس را به‌شکل [[1,2],[3,4]] وارد کنید.',
    shape: 'ابعاد ماتریس‌ها برای این عملیات سازگار نیست.', square: 'این عملیات به ماتریس مربعی نیاز دارد.',
    singular: 'این ماتریس معکوس‌پذیر نیست.', number: 'فقط اعداد متناهی مجازند.', size: 'حداکثر اندازهٔ ماتریس ۸×۸ است.',
  } : {
    title: 'Matrices & Statistics', subtitle: 'Perform matrix operations and descriptive statistics in one workspace.',
    matrixA: 'Matrix A (JSON)', matrixB: 'Matrix B (JSON)', operation: 'Operation', calculate: 'Calculate',
    add: 'Add', subtract: 'Subtract', multiply: 'Multiply', transpose: 'Transpose A', determinant: 'Determinant A', inverse: 'Inverse A',
    stats: 'Descriptive statistics', dataset: 'Data (comma-separated)', analyze: 'Analyze data',
    count: 'Count', mean: 'Mean', median: 'Median', mode: 'Mode', min: 'Minimum', max: 'Maximum', range: 'Range', variance: 'Population variance', deviation: 'Population standard deviation',
    invalid: 'Invalid input. Enter a matrix like [[1,2],[3,4]].',
    shape: 'Matrix dimensions are incompatible for this operation.', square: 'This operation requires a square matrix.',
    singular: 'This matrix is singular and has no inverse.', number: 'Only finite numbers are supported.', size: 'Maximum matrix size is 8×8.',
  }, [fa]);
  const [matrixA, setMatrixA] = useState('[[1, 2], [3, 4]]');
  const [matrixB, setMatrixB] = useState('[[5, 6], [7, 8]]');
  const [operation, setOperation] = useState('multiply');
  const [matrixResult, setMatrixResult] = useState(null);
  const [matrixError, setMatrixError] = useState('');
  const [dataset, setDataset] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const [statsResult, setStatsResult] = useState(null);
  const [statsError, setStatsError] = useState('');

  const runMatrix = () => {
    try {
      const a = parseMatrix(matrixA);
      const b = ['add', 'subtract', 'multiply'].includes(operation) ? parseMatrix(matrixB) : null;
      setMatrixResult(formatResult(performMatrixOperation(a, b, operation)));
      setMatrixError('');
    } catch (error) {
      const key = error.message === 'shape' || error.message === 'square' || error.message === 'singular' || error.message === 'number' || error.message === 'size' ? error.message : 'invalid';
      setMatrixError(labels[key]);
      setMatrixResult(null);
    }
  };
  const runStats = () => {
    try {
      const values = dataset.split(',').map((item) => item.trim()).filter(Boolean).map(Number);
      if (!values.length || values.some((v) => !Number.isFinite(v))) throw new Error('number');
      setStatsResult(summarizeData(values));
      setStatsError('');
    } catch { setStatsError(labels.number); setStatsResult(null); }
  };

  const operations = ['add', 'subtract', 'multiply', 'transpose', 'determinant', 'inverse'];
  const statRows = statsResult ? [['count', statsResult.count], ['mean', statsResult.mean], ['median', statsResult.median], ['mode', statsResult.mode], ['min', statsResult.min], ['max', statsResult.max], ['range', statsResult.range], ['variance', statsResult.variance], ['deviation', statsResult.deviation]] : [];

  return (
    <main className="advanced-page">
      <header className="advanced-heading">
        <span className="advanced-kicker">MATHFORGE / LINEAR ALGEBRA</span>
        <h1>{labels.title}</h1><p>{labels.subtitle}</p>
      </header>
      <div className="advanced-two-column">
        <section className="advanced-card">
          <h2>{labels.operation}</h2>
          <label className="advanced-label" htmlFor="matrix-operation">{labels.operation}</label>
          <select id="matrix-operation" className="advanced-input" value={operation} onChange={(event) => setOperation(event.target.value)}>
            {operations.map((key) => <option value={key} key={key}>{labels[key]}</option>)}
          </select>
          <label className="advanced-label" htmlFor="matrix-a">{labels.matrixA}</label>
          <textarea id="matrix-a" className="advanced-input matrix-textarea math-ltr" dir="ltr" value={matrixA} onChange={(event) => setMatrixA(event.target.value)} spellCheck="false" />
          {['add', 'subtract', 'multiply'].includes(operation) && <>
            <label className="advanced-label" htmlFor="matrix-b">{labels.matrixB}</label>
            <textarea id="matrix-b" className="advanced-input matrix-textarea math-ltr" dir="ltr" value={matrixB} onChange={(event) => setMatrixB(event.target.value)} spellCheck="false" />
          </>}
          <button type="button" className="btn btn-primary advanced-submit" onClick={runMatrix}>{labels.calculate}</button>
          {matrixError && <p className="advanced-error" role="alert">{matrixError}</p>}
          {matrixResult !== null && <div className="matrix-output" aria-live="polite">
            {Array.isArray(matrixResult) ? matrixResult.map((row, i) => <div className="matrix-row math-ltr" dir="ltr" key={i}>{row.map((value, j) => <span key={j}>{value}</span>)}</div>) : <strong className="math-ltr" dir="ltr">{matrixResult}</strong>}
          </div>}
        </section>
        <section className="advanced-card">
          <h2>{labels.stats}</h2>
          <label className="advanced-label" htmlFor="stats-data">{labels.dataset}</label>
          <textarea id="stats-data" className="advanced-input matrix-textarea math-ltr" dir="ltr" value={dataset} onChange={(event) => setDataset(event.target.value)} />
          <button type="button" className="btn btn-primary advanced-submit" onClick={runStats}>{labels.analyze}</button>
          {statsError && <p className="advanced-error" role="alert">{statsError}</p>}
          {statRows.length > 0 && <dl className="stats-list">{statRows.map(([key, value]) => <div key={key}><dt>{labels[key]}</dt><dd className="math-ltr" dir="ltr">{typeof value === 'number' ? prettyNumber(value) : value}</dd></div>)}</dl>}
        </section>
      </div>
      <p className="advanced-footnote">{fa ? 'ورودی ماتریس باید آرایهٔ دوبعدی JSON و شامل اعداد باشد. واریانس و انحراف معیار بر اساس کل جامعه محاسبه می‌شوند.' : 'Matrices use two-dimensional JSON arrays of numbers. Variance and standard deviation are calculated for the full population.'}</p>
    </main>
  );
}

import { useState } from 'react';
import { parseMatrix, performMatrixOperation, summarizeData } from '../engines/math/matrixEngine.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { prettyNumber } from '../utils/expressionUtils.js';

const makeEmptyMatrix = (rows, cols) => Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''));

function formatResult(value) {
  if (typeof value === 'number') return prettyNumber(value);
  return value.map((row) => row.map((cell) => prettyNumber(cell)));
}

function MatrixEditor({ title, matrix, onChange, onResize, labels }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hoverSize, setHoverSize] = useState(null);
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;

  return (
    <div className="matrix-editor">
      <div className="matrix-editor-head">
        <strong>{title}</strong>
        <button type="button" className="btn btn-secondary matrix-insert-btn" onClick={() => setPickerOpen((open) => !open)}>
          {labels.insertMatrix}
        </button>
      </div>

      {pickerOpen && (
        <div className="matrix-size-picker matrix-word-picker">
          <div className="matrix-picker-heading">
            <strong>{labels.chooseSize}</strong>
            <span>{labels.sizeHint}</span>
          </div>
          <div className="matrix-picker-readout" aria-live="polite">
            {(hoverSize ?? { rows, cols }).rows} × {(hoverSize ?? { rows, cols }).cols}
          </div>
          <div className="matrix-size-grid" role="group" aria-label={labels.chooseSize} onMouseLeave={() => setHoverSize(null)}>
            {Array.from({ length: 10 }, (_, row) => Array.from({ length: 10 }, (_, col) => {
              const active = hoverSize ?? { rows, cols };
              const selected = row < active.rows && col < active.cols;
              return (
                <button
                  key={`${row}-${col}`}
                  type="button"
                  className={`matrix-size-cell ${selected ? 'selected' : ''}`}
                  aria-label={`${row + 1} × ${col + 1}`}
                  title={`${row + 1} × ${col + 1}`}
                  onMouseEnter={() => setHoverSize({ rows: row + 1, cols: col + 1 })}
                  onFocus={() => setHoverSize({ rows: row + 1, cols: col + 1 })}
                  onClick={() => { onResize(row + 1, col + 1); setPickerOpen(false); setHoverSize(null); }}
                />
              );
            }))}
          </div>
          <p className="matrix-size-current">{labels.selectedSize}: {rows} × {cols}</p>
        </div>
      )}

      <div className="matrix-entry-scroll" dir="ltr">
        <div className="matrix-entry-grid" style={{ '--matrix-columns': cols }}>
          {matrix.map((row, rowIndex) => row.map((value, colIndex) => (
            <input
              key={`${rowIndex}-${colIndex}`}
              type="number"
              step="any"
              inputMode="decimal"
              className="matrix-cell-input"
              aria-label={`${title}, ${labels.row} ${rowIndex + 1}, ${labels.column} ${colIndex + 1}`}
              placeholder="0"
              value={value}
              onChange={(event) => onChange(rowIndex, colIndex, event.target.value)}
            />
          )))}
        </div>
      </div>
      <p className="matrix-json-preview" dir="ltr">{JSON.stringify(matrix.map((row) => row.map((cell) => cell === '' ? null : Number(cell))))}</p>
    </div>
  );
}

function matrixToNumbers(matrix) {
  if (!matrix.length || matrix.some((row) => row.some((cell) => String(cell).trim() === ''))) throw new Error('number');
  const numeric = matrix.map((row) => row.map(Number));
  if (numeric.some((row) => row.some((cell) => !Number.isFinite(cell)))) throw new Error('number');
  // The calculation engine receives the same validated two-dimensional JSON structure.
  return parseMatrix(JSON.stringify(numeric));
}

export default function MatrixCalculatorPage() {
  const { t, dir } = useLanguage();
  const labels = t('matrix');

  const [matrixA, setMatrixA] = useState([[1, 2], [3, 4]]);
  const [matrixB, setMatrixB] = useState([[5, 6], [7, 8]]);
  const [operation, setOperation] = useState('multiply');
  const [matrixResult, setMatrixResult] = useState(null);
  const [matrixError, setMatrixError] = useState('');
  const [dataset, setDataset] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const [statsResult, setStatsResult] = useState(null);
  const [statsError, setStatsError] = useState('');

  const updateCell = (setter) => (rowIndex, colIndex, value) => {
    setter((current) => current.map((row, i) => i !== rowIndex ? row : row.map((cell, j) => j === colIndex ? value : cell)));
    setMatrixResult(null);
    setMatrixError('');
  };
  const resizeMatrix = (setter) => (rows, cols) => {
    setter(makeEmptyMatrix(rows, cols));
    setMatrixResult(null);
    setMatrixError('');
  };

  const runMatrix = () => {
    try {
      const a = matrixToNumbers(matrixA);
      const b = ['add', 'subtract', 'multiply'].includes(operation) ? matrixToNumbers(matrixB) : null;
      setMatrixResult(formatResult(performMatrixOperation(a, b, operation)));
      setMatrixError('');
    } catch (error) {
      const key = ['shape', 'square', 'singular', 'number'].includes(error.message) ? error.message : error.message === 'size' ? 'sizeError' : 'invalid';
      setMatrixError(labels[key] || labels.invalid);
      setMatrixResult(null);
    }
  };

  const runStats = () => {
    try {
      const values = dataset.split(',').map((item) => item.trim()).filter(Boolean).map(Number);
      if (!values.length || values.some((value) => !Number.isFinite(value))) throw new Error('number');
      setStatsResult(summarizeData(values));
      setStatsError('');
    } catch { setStatsError(labels.number); setStatsResult(null); }
  };

  const operations = ['add', 'subtract', 'multiply', 'transpose', 'determinant', 'inverse'];
  const statRows = statsResult ? [['count', statsResult.count], ['mean', statsResult.mean], ['median', statsResult.median], ['mode', statsResult.mode], ['min', statsResult.min], ['max', statsResult.max], ['range', statsResult.range], ['variance', statsResult.variance], ['deviation', statsResult.deviation]] : [];

  return (
    <main className="advanced-page" dir={dir}>
      <header className="advanced-heading">
        <span className="advanced-kicker">{labels.eyebrow}</span>
        <h1>{labels.title}</h1><p>{labels.subtitle}</p>
      </header>
      <div className="advanced-two-column">
        <section className="advanced-card">
          <h2>{labels.operation}</h2>
          <label className="advanced-label" htmlFor="matrix-operation">{labels.operation}</label>
          <select id="matrix-operation" className="advanced-input" value={operation} onChange={(event) => { setOperation(event.target.value); setMatrixResult(null); setMatrixError(''); }}>
            {operations.map((key) => <option value={key} key={key}>{labels[key]}</option>)}
          </select>

          <MatrixEditor title={labels.matrixA} matrix={matrixA} onChange={updateCell(setMatrixA)} onResize={resizeMatrix(setMatrixA)} labels={labels} />
          {['add', 'subtract', 'multiply'].includes(operation) && (
            <MatrixEditor title={labels.matrixB} matrix={matrixB} onChange={updateCell(setMatrixB)} onResize={resizeMatrix(setMatrixB)} labels={labels} />
          )}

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
      <p className="advanced-footnote">{labels.footer}</p>
    </main>
  );
}

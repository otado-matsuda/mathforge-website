import { useState } from 'react';
import KaTeXView from '../shared/KaTeXView.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  estimateDomain,
  estimateRange,
  findExtrema,
  findIntersections,
  findRoots,
  numericDerivative,
  safeAt,
} from '../../engines/math/numericalEngine.js';
import { exactRoots, symbolicDerivative, toLatex } from '../../engines/math/symbolicEngine.js';
import { prettyNumber } from '../../utils/expressionUtils.js';

/**
 * Graph analysis panel: roots, intercepts, extrema, intersections,
 * derivatives, tangent lines, point evaluation and domain/range.
 * Symbolic results where possible, numerical approximations otherwise.
 */
export default function AnalysisPanel({ rows, parsedById, viewport, onMarkers }) {
  const { t } = useLanguage();
  const usable = rows.filter((r) => r.source?.trim() && parsedById[r.id] && !parsedById[r.id].error);
  const [selectedId, setSelectedId] = useState(usable[0]?.id ?? '');
  const [results, setResults] = useState([]);
  const [x0, setX0] = useState('1');

  const selected = usable.find((r) => r.id === (selectedId || usable[0]?.id)) ?? usable[0];
  const parsed = selected ? parsedById[selected.id] : null;

  const params = selected
    ? { ...(parsed.paramDefaults || {}), ...(selected.params || {}) }
    : {};

  const activeExpr = parsed && (parsed.kind === 'explicit' || parsed.kind === 'piecewise') ? parsed : null;
  const xMin = viewport?.xMin ?? -10;
  const xMax = viewport?.xMax ?? 10;

  const push = (entry) => setResults((prev) => [entry, ...prev].slice(0, 24));
  const clearAll = () => {
    setResults([]);
    onMarkers([]);
  };

  const mark = (items) => onMarkers(items);

  const runRoots = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.roots'), lines: [t('calculator.analysis.error')] });
    const f = (x) => activeExpr.y(x, params);
    const numeric = findRoots(f, xMin, xMax);
    const exact = exactRoots(parsed.normalized, 'x');
    const lines = [];
    if (exact.length) {
      for (const e of exact.slice(0, 8)) {
        lines.push({
          tex: `x = ${toLatex(e.exact) ?? e.exact}`,
          note: t('calculator.analysis.exact'),
        });
      }
    }
    for (const r of numeric.slice(0, 10)) {
      lines.push({ tex: `x \\approx ${prettyNumber(r)}`, note: t('calculator.analysis.numeric') });
    }
    if (!lines.length) lines.push(t('calculator.analysis.noResults'));
    push({ title: t('calculator.analysis.roots'), lines });
    mark(numeric.slice(0, 10).map((r) => ({ type: 'point', x: r, y: 0, label: `x=${prettyNumber(r)}` })));
  };

  const runYIntercept = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.yIntercept'), lines: [t('calculator.analysis.error')] });
    const y = activeExpr.y(0, params);
    const ok = Number.isFinite(y);
    push({
      title: t('calculator.analysis.yIntercept'),
      lines: ok
        ? [{ tex: `f(0) = ${prettyNumber(y)}`, note: t('calculator.analysis.numeric') }]
        : [t('calculator.analysis.noResults')],
    });
    if (ok) mark([{ type: 'point', x: 0, y, label: `(0, ${prettyNumber(y)})` }]);
  };

  const runExtrema = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.extrema'), lines: [t('calculator.analysis.error')] });
    const f = (x) => activeExpr.y(x, params);
    const pts = findExtrema(f, xMin, xMax);
    const lines = pts.slice(0, 10).map((p) => ({
      tex: `(${prettyNumber(p.x)},\\; ${prettyNumber(p.y)})`,
      note: t(p.type === 'max' ? 'calculator.analysis.localMax' : 'calculator.analysis.localMin'),
    }));
    if (!lines.length) lines.push(t('calculator.analysis.noResults'));
    push({ title: t('calculator.analysis.extrema'), lines });
    mark(pts.slice(0, 10).map((p) => ({ type: 'point', x: p.x, y: p.y, label: prettyNumber(p.y) })));
  };

  const runCritical = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.critical'), lines: [t('calculator.analysis.error')] });
    const f = (x) => activeExpr.y(x, params);
    const deriv = (x) => numericDerivative(f, x);
    const pts = findRoots(deriv, xMin, xMax);
    const lines = pts.slice(0, 10).map((x) => {
      const y = safeAt(f, x);
      return {
        tex: `x = ${prettyNumber(x)}${Number.isFinite(y) ? `,\\; f(x) = ${prettyNumber(y)}` : ''}`,
        note: "f'(x) = 0",
      };
    });
    if (!lines.length) lines.push(t('calculator.analysis.noResults'));
    push({ title: t('calculator.analysis.critical'), lines });
    mark(
      pts
        .slice(0, 10)
        .map((x) => ({ type: 'point', x, y: safeAt(f, x), label: `x=${prettyNumber(x)}` }))
        .filter((m) => Number.isFinite(m.y))
    );
  };

  const runIntersections = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.intersections'), lines: [t('calculator.analysis.error')] });
    const f = (x) => activeExpr.y(x, params);
    const lines = [];
    const marks = [];
    for (const other of usable) {
      if (other.id === selected.id) continue;
      const otherParsed = parsedById[other.id];
      if (!otherParsed || (otherParsed.kind !== 'explicit' && otherParsed.kind !== 'piecewise')) continue;
      const otherParams = { ...(otherParsed.paramDefaults || {}), ...(other.params || {}) };
      const g = (x) => otherParsed.y(x, otherParams);
      const pts = findIntersections(f, g, xMin, xMax);
      for (const p of pts.slice(0, 6)) {
        lines.push({
          tex: `(${prettyNumber(p.x)},\\; ${prettyNumber(p.y)})`,
          note: `${parsed.normalized} = ${otherParsed.normalized}`,
        });
        marks.push({ type: 'point', x: p.x, y: p.y, label: `(${prettyNumber(p.x)}, ${prettyNumber(p.y)})` });
      }
    }
    if (!lines.length) lines.push(t('calculator.analysis.noResults'));
    push({ title: t('calculator.analysis.intersections'), lines });
    mark(marks.slice(0, 12));
  };

  const runDerivative = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.derivative'), lines: [t('calculator.analysis.error')] });
    const d = symbolicDerivative(parsed.normalized, 'x');
    const lines = d.ok
      ? [{ tex: `f'(x) = ${d.latex}`, note: t('calculator.analysis.exact') }]
      : [t('calculator.analysis.error')];
    push({ title: t('calculator.analysis.derivative'), lines });
  };

  const parseX0 = () => {
    const v = Number(x0);
    return Number.isFinite(v) ? v : null;
  };

  const runTangent = () => {
    const a = parseX0();
    if (!activeExpr || a === null) return push({ title: t('calculator.analysis.tangent'), lines: [t('calculator.analysis.error')] });
    const f = (x) => activeExpr.y(x, params);
    const yA = safeAt(f, a);
    const slope = numericDerivative(f, a);
    if (Number.isNaN(yA) || Number.isNaN(slope)) {
      return push({ title: `${t('calculator.analysis.tangent')} ${prettyNumber(a)}`, lines: [t('calculator.analysis.noResults')] });
    }
    push({
      title: `${t('calculator.analysis.tangent')} ${prettyNumber(a)}`,
      lines: [
        {
          tex: `y = ${prettyNumber(slope)}\\,(x - ${prettyNumber(a)}) + ${prettyNumber(yA)}`,
          note: t('calculator.analysis.numeric'),
        },
      ],
    });
    mark([{ type: 'tangent', x0: a, y0: yA, slope }]);
  };

  const runEvaluate = () => {
    const a = parseX0();
    if (!activeExpr || a === null) return push({ title: t('calculator.analysis.evaluate'), lines: [t('calculator.analysis.error')] });
    const y = activeExpr.y(a, params);
    const ok = Number.isFinite(y);
    push({
      title: `${t('calculator.analysis.evaluate')} ${prettyNumber(a)}`,
      lines: ok
        ? [{ tex: `f(${prettyNumber(a)}) = ${prettyNumber(y)}`, note: t('calculator.analysis.numeric') }]
        : [t('calculator.errors.domain')],
    });
    if (ok) mark([{ type: 'point', x: a, y, label: `(${prettyNumber(a)}, ${prettyNumber(y)})` }]);
  };

  const runDomainRange = () => {
    if (!activeExpr) return push({ title: t('calculator.analysis.domainRange'), lines: [t('calculator.analysis.error')] });
    const f = (x) => activeExpr.y(x, params);
    const dom = estimateDomain(f, xMin, xMax);
    const range = estimateRange(f, xMin, xMax);
    const lines = [];
    if (dom.length) {
      const text = dom.map(([a, b]) => `[${prettyNumber(a)}, ${prettyNumber(b)}]`).join(' ∪ ');
      lines.push({ tex: `x \\in ${text.replace(/∞/g, '\\infty')}`, note: t('calculator.analysis.approximate') });
    } else {
      lines.push(t('calculator.analysis.noResults'));
    }
    if (range) {
      lines.push({
        tex: `y \\in [${prettyNumber(range.min)},\\; ${prettyNumber(range.max)}]`,
        note: t('calculator.analysis.visibleWindow'),
      });
    }
    push({ title: t('calculator.analysis.domainRange'), lines });
  };

  if (!usable.length) {
    return (
      <section className="analysis-panel" id="analysis">
        <h2 className="panel-title">{t('calculator.analysis.title')}</h2>
        <p className="panel-empty">{t('calculator.emptyPanel')}</p>
      </section>
    );
  }

  return (
    <section className="analysis-panel">
      <h2 className="panel-title">{t('calculator.analysis.title')}</h2>

      <label className="analysis-select">
        <span className="panel-subtitle">{t('calculator.analysis.selectExpression')}</span>
        <select value={selected?.id ?? ''} onChange={(e) => setSelectedId(e.target.value)}>
          {usable.map((r) => (
            <option key={r.id} value={r.id} className="math-ltr" dir="ltr">
              {r.source}
            </option>
          ))}
        </select>
      </label>

      <div className="analysis-x0">
        <span className="panel-subtitle">x₀</span>
        <input
          type="number"
          step="0.5"
          value={x0}
          onChange={(e) => setX0(e.target.value)}
          aria-label="x0"
        />
      </div>

      <div className="analysis-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={runRoots}>{t('calculator.analysis.roots')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runYIntercept}>{t('calculator.analysis.yIntercept')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runExtrema}>{t('calculator.analysis.extrema')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runCritical}>{t('calculator.analysis.critical')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runIntersections}>{t('calculator.analysis.intersections')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runDerivative}>{t('calculator.analysis.derivative')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runTangent}>{t('calculator.analysis.tangent')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runEvaluate}>{t('calculator.analysis.evaluate')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runDomainRange}>{t('calculator.analysis.domainRange')}</button>
      </div>

      <div className="analysis-results">
        <div className="analysis-results-head">
          <span className="panel-subtitle">{t('calculator.analysis.title')}</span>
          <button type="button" className="link-btn" onClick={clearAll}>{t('calculator.analysis.clear')}</button>
        </div>
        {results.length === 0 ? (
          <p className="panel-empty">{t('calculator.analysis.runFirst')}</p>
        ) : (
          <ul className="analysis-list">
            {results.map((res, i) => (
              <li key={i} className="analysis-item">
                <div className="analysis-item-title">{res.title}</div>
                {res.lines.map((line, j) =>
                  typeof line === 'string' ? (
                    <div key={j} className="analysis-line">{line}</div>
                  ) : (
                    <div key={j} className="analysis-line">
                      <KaTeXView tex={line.tex} />
                      {line.note && <span className="analysis-note">{line.note}</span>}
                    </div>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

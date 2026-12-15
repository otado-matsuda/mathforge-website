import { useEffect, useMemo, useState } from 'react';
import KaTeXView from '../shared/KaTeXView.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { findRoots, findExtrema, numericDerivative, safeAt } from '../../engines/math/numericalEngine.js';
import { exactRoots, symbolicDerivative, toLatex } from '../../engines/math/symbolicEngine.js';
import { prettyNumber } from '../../utils/expressionUtils.js';

const finite = (v) => Number.isFinite(Number(v));
export default function AnalysisPanel({ rows, parsedById, viewport, onMarkers, onLimits, analysisLimits = {} }) {
  const { t } = useLanguage();
  const usable = rows.filter((r) => r.source?.trim() && parsedById[r.id] && !parsedById[r.id].error && ['explicit', 'piecewise'].includes(parsedById[r.id].kind));
  const [selectedId, setSelectedId] = useState('');
  const [compareId, setCompareId] = useState('');
  const [results, setResults] = useState([]);
  const [x0, setX0] = useState('1');
  const [limits, setLocalLimits] = useState({ domainMin: '', domainMax: '', rangeMin: '', rangeMax: '' });
  const [helpOpen, setHelpOpen] = useState(false);

  const selected = usable.find((r) => r.id === selectedId) ?? usable[0];
  const parsed = selected ? parsedById[selected.id] : null;
  const params = selected ? { ...(parsed?.paramDefaults || {}), ...(selected.params || {}) } : {};
  const viewMin = viewport?.xMin ?? -10;
  const viewMax = viewport?.xMax ?? 10;
  const currentLimits = selected ? (analysisLimits[selected.id] ?? {}) : {};
  const min = finite(currentLimits.domainMin) && currentLimits.domainMin !== '' ? Number(currentLimits.domainMin) : viewMin;
  const max = finite(currentLimits.domainMax) && currentLimits.domainMax !== '' ? Number(currentLimits.domainMax) : viewMax;
  const f = useMemo(() => parsed ? (x) => {
    if (x < min || x > max) return Number.NaN;
    const y = parsed.y(x, params);
    if (!Number.isFinite(y)) return Number.NaN;
    if (currentLimits.rangeMin !== '' && finite(currentLimits.rangeMin) && y < Number(currentLimits.rangeMin)) return Number.NaN;
    if (currentLimits.rangeMax !== '' && finite(currentLimits.rangeMax) && y > Number(currentLimits.rangeMax)) return Number.NaN;
    return y;
  } : null, [parsed, selected, min, max, currentLimits.domainMin, currentLimits.domainMax, currentLimits.rangeMin, currentLimits.rangeMax]);

  useEffect(() => {
    setLocalLimits({
      domainMin: currentLimits.domainMin ?? '',
      domainMax: currentLimits.domainMax ?? '',
      rangeMin: currentLimits.rangeMin ?? '',
      rangeMax: currentLimits.rangeMax ?? '',
    });
  }, [selected?.id]);
  const push = (title, lines) => setResults((prev) => [{ title, lines }, ...prev].slice(0, 18));
  const mark = (items) => onMarkers(items);
  const no = t('analysisLab.noResult');
  const exact = t('analysisLab.exact');
  const numeric = t('analysisLab.numeric');
  const rangeText = (a, b) => `[${prettyNumber(a)}, ${prettyNumber(b)}]`;

  const runDerivative = () => {
    if (!parsed) return;
    if (parsed.kind === 'piecewise') {
      const lines = (parsed.branches || []).map((branch, i) => {
        const d = symbolicDerivative(branch.source, 'x');
        return d.ok ? { tex: `\\frac{d}{dx}(${toLatex(branch.source) || branch.source}) = ${d.latex}`, note: `${t('analysisLab.branch')} ${i + 1}` } : { text: t('analysisLab.branchDerivativeUnavailable') };
      });
      push(t('analysisLab.piecewiseDerivative'), lines);
      return;
    }
    const d = symbolicDerivative(parsed.node?.toString?.() ?? parsed.normalized, 'x');
    push(t('analysisLab.functionDerivative'), d.ok ? [{ tex: `f'(x) = ${d.latex}`, note: exact }] : [{ text: t('analysisLab.symbolicFailed') }]);
  };

  const runRoots = () => {
    if (!f) return;
    const roots = findRoots(f, min, max);
    const exacts = parsed.kind === 'explicit' ? exactRoots(parsed.node?.toString?.() ?? parsed.normalized, 'x') : [];
    const lines = [
      ...exacts.filter((r) => Number.isFinite(r.value) && r.value >= min && r.value <= max).slice(0, 8).map((r) => ({ tex: `x = ${toLatex(r.exact) || r.exact}`, note: exact })),
      ...roots.slice(0, 8).map((r) => ({ tex: `x \\approx ${prettyNumber(r)}`, note: numeric })),
    ];
    push(t('analysisLab.roots'), lines.length ? lines : [{ text: no }]);
    mark(roots.map((x) => ({ type: 'point', x, y: 0, label: `x=${prettyNumber(x)}` })));
  };

  const runMonotonicity = () => {
    if (!f) return;
    const step = (max - min) / 500;
    if (!(step > 0)) return;
    const intervals = [];
    let start = min;
    let previous = null;
    let direction = 0;
    for (let i = 1; i <= 500; i += 1) {
      const x = min + i * step;
      const d = numericDerivative(f, x, step / 3);
      const next = !Number.isFinite(d) || Math.abs(d) < 1e-6 ? 0 : Math.sign(d);
      if (previous !== null && next !== direction) {
        if (direction !== 0 && x - start > step * 2) intervals.push({ a: start, b: x - step, direction });
        start = x - step;
        direction = next;
      } else if (previous === null) direction = next;
      previous = d;
    }
    if (direction !== 0 && max - start > step * 2) intervals.push({ a: start, b: max, direction });
    const lines = intervals.map((v) => ({ tex: `x \\in ${rangeText(v.a, v.b)}`, note: v.direction > 0 ? (t('analysisLab.increasing')) : (t('analysisLab.decreasing')) }));
    push(t('analysisLab.monotonicity'), lines.length ? lines : [{ text: t('analysisLab.noStableMonotonic') }]);
  };

  const runInverse = () => {
    if (!f) return;
    const samples = Array.from({ length: 201 }, (_, i) => min + ((max - min) * i) / 200).map((x) => ({ x, y: safeAt(f, x) })).filter((p) => Number.isFinite(p.y));
    let increasing = true;
    let decreasing = true;
    for (let i = 1; i < samples.length; i += 1) {
      if (samples[i].y <= samples[i - 1].y + 1e-7) increasing = false;
      if (samples[i].y >= samples[i - 1].y - 1e-7) decreasing = false;
    }
    const invertible = samples.length > 2 && (increasing || decreasing);
    push(t('analysisLab.invertibilityDomain'), [{ text: invertible ? (t('analysisLab.invertibleYes')) : (t('analysisLab.invertibleNo')), note: numeric }]);
  };

  const runCompare = () => {
    const other = usable.find((r) => r.id === compareId);
    if (!parsed || !other) return push(t('analysisLab.functionComparison'), [{ text: t('analysisLab.selectSecondFunction') }]);
    const op = parsedById[other.id];
    const otherParams = { ...(op.paramDefaults || {}), ...(other.params || {}) };
    const g = (x) => op.y(x, otherParams);
    const diff = (x) => safeAt(f, x) - safeAt(g, x);
    const roots = findRoots(diff, min, max);
    const cuts = [min, ...roots, max].sort((a, b) => a - b);
    const lines = [];
    for (let i = 0; i < cuts.length - 1; i += 1) {
      const a = cuts[i]; const b = cuts[i + 1]; const mid = (a + b) / 2;
      const delta = diff(mid);
      if (Number.isFinite(delta)) lines.push({ tex: `x \\in ${rangeText(a, b)}`, note: delta > 0 ? `${selected.source} > ${other.source}` : delta < 0 ? `${selected.source} < ${other.source}` : '=' });
    }
    push(t('analysisLab.compareFunctions'), lines.length ? lines : [{ text: no }]);
    mark(roots.map((x) => ({ type: 'point', x, y: safeAt(f, x), label: `x=${prettyNumber(x)}` })));
  };

  const runLimit = () => {
    const a = Number(x0);
    if (!f || !Number.isFinite(a)) return;
    const h = [1e-2, 1e-3, 1e-4, 1e-5];
    const left = h.map((v) => safeAt(f, a - v)).filter(Number.isFinite);
    const right = h.map((v) => safeAt(f, a + v)).filter(Number.isFinite);
    const l = left.at(-1); const r = right.at(-1);
    const same = Number.isFinite(l) && Number.isFinite(r) && Math.abs(l - r) < 1e-3 * (1 + Math.abs(l) + Math.abs(r));
    push(t('analysisLab.limitAt').replace('{x}', prettyNumber(a)), [{ tex: `\\lim_{x\\to ${prettyNumber(a)}} f(x) \\approx ${same ? prettyNumber((l + r) / 2) : (t('analysisLab.limitUnknown'))}`, note: numeric }, { text: `${t('analysisLab.left')}: ${left.length ? prettyNumber(l) : '—'} · ${t('analysisLab.right')}: ${right.length ? prettyNumber(r) : '—'}` }]);
  };

  const runContinuity = () => {
    const a = Number(x0);
    if (!f || !Number.isFinite(a)) return;
    const value = safeAt(f, a);
    const h = 1e-5;
    const left = safeAt(f, a - h);
    const right = safeAt(f, a + h);
    const continuous = Number.isFinite(value) && Number.isFinite(left) && Number.isFinite(right)
      && Math.abs(left - right) < 1e-3 * (1 + Math.abs(value))
      && Math.abs(right - value) < 1e-3 * (1 + Math.abs(value));
    push(t('analysisLab.continuityAt').replace('{x}', prettyNumber(a)), [{ text: continuous ? (t('analysisLab.continuousYes')) : (t('analysisLab.continuousNo')), note: numeric }]);
  };

  const runIntegral = () => {
    if (!f || !(max > min)) return;
    const n = 400;
    const h = (max - min) / n;
    let sum = safeAt(f, min) + safeAt(f, max);
    for (let i = 1; i < n; i += 1) {
      const y = safeAt(f, min + i * h);
      if (!Number.isFinite(y)) return push(t('analysisLab.definiteIntegral'), [{ text: t('analysisLab.integralUndefined') }]);
      sum += (i % 2 === 0 ? 2 : 4) * y;
    }
    const value = (h / 3) * sum;
    push(t('analysisLab.integralSimpson'), [{ tex: `\\int_{${prettyNumber(min)}}^{${prettyNumber(max)}} f(x)\\,dx \\approx ${prettyNumber(value)}`, note: numeric }]);
  };

  const runConcavity = () => {
    if (!f || !(max > min)) return;
    const step = (max - min) / 500;
    const second = (x) => (numericDerivative(f, x + step, step / 3) - numericDerivative(f, x - step, step / 3)) / (2 * step);
    const groups = [];
    let start = min;
    let direction = 0;
    for (let i = 1; i <= 500; i += 1) {
      const x = min + i * step;
      const value = safeAt(second, x);
      const next = !Number.isFinite(value) || Math.abs(value) < 1e-5 ? 0 : Math.sign(value);
      if (i === 1) direction = next;
      else if (next !== direction) {
        if (direction !== 0 && x - start > step * 2) groups.push({ a: start, b: x - step, direction });
        start = x;
        direction = next;
      }
    }
    if (direction !== 0 && max - start > step * 2) groups.push({ a: start, b: max, direction });
    const lines = groups.map((g) => ({ tex: `x \\in ${rangeText(g.a, g.b)}`, note: g.direction > 0 ? (t('analysisLab.concaveUp')) : (t('analysisLab.concaveDown')) }));
    push(t('analysisLab.concavity'), lines.length ? lines : [{ text: no }]);
  };

  const applyLimits = () => {
    const clean = {};
    for (const key of ['domainMin', 'domainMax', 'rangeMin', 'rangeMax']) clean[key] = limits[key] === '' ? '' : Number(limits[key]);
    if (clean.domainMin !== '' && clean.domainMax !== '' && clean.domainMin >= clean.domainMax) return;
    if (clean.rangeMin !== '' && clean.rangeMax !== '' && clean.rangeMin > clean.rangeMax) return;
    onLimits?.(selected.id, clean);
  };

  if (!usable.length) return <section className="analysis-panel"><h2 className="panel-title">{t('calculator.analysis.title')}</h2><p className="panel-empty">{t('analysisLab.addFunction')}</p></section>;

  return (
    <section className="analysis-panel analysis-pro">
      <h2 className="panel-title">{t('analysisLab.labTitle')}</h2>
      <label className="analysis-select"><span className="panel-subtitle">{t('analysisLab.primaryFunction')}</span>
        <select value={selected?.id ?? ''} onChange={(e) => setSelectedId(e.target.value)}>{usable.map((r) => <option key={r.id} value={r.id}>{r.source}</option>)}</select>
      </label>
      <div className="analysis-limit-card">
        <strong>{t('analysisLab.domainRangeRestrictions')}</strong>
        <div className="analysis-limit-grid">
          {[
            ['domainMin', t('analysisLab.domainMin')], ['domainMax', t('analysisLab.domainMax')],
            ['rangeMin', t('analysisLab.rangeMin')], ['rangeMax', t('analysisLab.rangeMax')],
          ].map(([key, label]) => <label key={key}>{label}<input type="number" value={limits[key]} onChange={(e) => setLimits((p) => ({ ...p, [key]: e.target.value }))} placeholder={t('analysisLab.unbounded')} /></label>)}
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={applyLimits}>{t('analysisLab.applyLimits')}</button>
        <small>{t('analysisLab.piecewiseSyntax')}</small>
      </div>
      <div className="analysis-x0"><span className="panel-subtitle">x₀</span><input type="number" step="any" value={x0} onChange={(e) => setX0(e.target.value)} /></div>
      <div className="analysis-actions">
        <button className="btn btn-ghost btn-sm" onClick={runDerivative}>{t('analysisLab.derivative')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runRoots}>{t('analysisLab.roots')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runMonotonicity}>{t('analysisLab.monotonicityButton')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runInverse}>{t('analysisLab.invertibilityButton')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runLimit}>{t('analysisLab.numericalLimit')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runContinuity}>{t('analysisLab.continuity')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runConcavity}>{t('analysisLab.concavityButton')}</button>
        <button className="btn btn-ghost btn-sm" onClick={runIntegral}>{t('analysisLab.definiteIntegral')}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { const pts = findExtrema(f, min, max); push(t('analysisLab.extrema'), pts.length ? pts.map((p) => ({ tex: `(${prettyNumber(p.x)}, ${prettyNumber(p.y)})`, note: p.type === 'max' ? (t('analysisLab.maximum')) : (t('analysisLab.minimum')) })) : [{ text: no }]); mark(pts.map((p) => ({ type: 'point', x: p.x, y: p.y }))); }}>{t('analysisLab.extremaButton')}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { const a = Number(x0); const y = safeAt(f, a); const m = numericDerivative(f, a); if (Number.isFinite(y) && Number.isFinite(m)) { push(t('analysisLab.tangentLine'), [{ tex: `y = ${prettyNumber(m)}(x-${prettyNumber(a)})+${prettyNumber(y)}`, note: numeric }]); mark([{ type: 'tangent', x0: a, y0: y, slope: m }]); } else push(t('analysisLab.tangentLine'), [{ text: no }]); }}>{t('analysisLab.tangent')}</button>
      </div>
      <div className="analysis-compare">
        <label className="analysis-select"><span className="panel-subtitle">{t('analysisLab.compareWithAnother')}</span>
          <select value={compareId} onChange={(e) => setCompareId(e.target.value)}><option value="">{t('analysisLab.chooseSecond')}</option>{usable.filter((r) => r.id !== selected?.id).map((r) => <option key={r.id} value={r.id}>{r.source}</option>)}</select>
        </label>
        <button type="button" className="btn btn-ghost btn-sm" onClick={runCompare}>{t('analysisLab.whichGreater')}</button>
      </div>
      <p className="analysis-help-line"><button type="button" className="analysis-inline-link" onClick={() => setHelpOpen(true)}>{t('analysisLab.whatIsInvertible')}</button></p>
      {helpOpen && <div className="analysis-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setHelpOpen(false); }}><section className="analysis-modal" role="dialog" aria-modal="true" aria-labelledby="inverse-help-title"><button type="button" className="analysis-modal-close" onClick={() => setHelpOpen(false)} aria-label={t('analysisLab.close')}>×</button><h3 id="inverse-help-title">{t('analysisLab.functionInvertibility')}</h3><p>{t('analysisLab.invertibilityExplanation')}</p><p className="analysis-modal-note">{t('analysisLab.numericalApproximationNote')}</p><button type="button" className="btn btn-primary btn-sm" onClick={() => setHelpOpen(false)}>{t('analysisLab.gotIt')}</button></section></div>}
      <div className="analysis-results">
        <div className="analysis-results-head"><span className="panel-subtitle">{t('analysisLab.analysisResults')}</span><button type="button" className="link-btn" onClick={() => { setResults([]); onMarkers([]); }}>{t('analysisLab.clear')}</button></div>
        {!results.length ? <p className="panel-empty">{t('analysisLab.emptyResults')}</p> : <ul className="analysis-list">{results.map((res, i) => <li key={i} className="analysis-item"><div className="analysis-item-title">{res.title}</div>{res.lines.map((line, j) => <div className="analysis-line" key={j}>{line.tex ? <KaTeXView tex={line.tex} /> : line.text}{line.note && <span className="analysis-note">{line.note}</span>}</div>)}</li>)}</ul>}
      </div>
    </section>
  );
}

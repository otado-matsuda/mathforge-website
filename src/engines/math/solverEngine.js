import { exactRoots } from './symbolicEngine.js';
import { findRoots, safeAt } from './numericalEngine.js';
import { parseExpression } from '../parser/expressionParser.js';
import { prettyNumber } from '../../utils/expressionUtils.js';

/**
 * Solve a single-variable equation in x.
 * Exact symbolic roots are preferred; a bounded numerical scan is a fallback.
 */
export function solveEquation(source, { min = -100, max = 100, samples = 1200 } = {}) {
  const text = String(source ?? '').trim();
  const equalAt = text.indexOf('=');
  if (!text || equalAt < 0 || equalAt !== text.lastIndexOf('=')) return { ok: false, error: 'format' };
  const left = text.slice(0, equalAt).trim();
  const right = text.slice(equalAt + 1).trim();
  if (!left || !right) return { ok: false, error: 'format' };

  const expression = `(${left})-(${right})`;
  const parsed = parseExpression(expression);
  if (parsed.error || parsed.kind !== 'explicit') return { ok: false, error: 'expression' };

  const exact = exactRoots(expression, 'x')
    .filter((item) => Number.isFinite(item.value))
    .sort((a, b) => a.value - b.value);
  const numeric = findRoots((x) => safeAt((value) => parsed.y(value, {}), x), min, max, samples);
  const roots = [];
  for (const item of exact) {
    if (!roots.some((known) => Math.abs(known.value - item.value) < 1e-7)) {
      roots.push({ exact: item.exact, value: item.value, approximate: false });
    }
  }
  for (const value of numeric) {
    if (!roots.some((known) => Math.abs(known.value - value) < 1e-5)) {
      roots.push({ exact: prettyNumber(value), value, approximate: true });
    }
  }
  roots.sort((a, b) => a.value - b.value);
  return { ok: true, roots, expression, interval: [min, max] };
}

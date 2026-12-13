/**
 * MathForge scientific-calculator engine.
 *
 * Uses mathjs for parsing and evaluation (never eval()).
 * Angle mode (DEG / RAD) is applied by overriding the trigonometric
 * functions in the evaluation scope.
 */
import { evaluate } from 'mathjs';
import { normalizeExpression } from '../../utils/expressionUtils.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** Build an evaluation scope honoring the angle mode. */
function buildScope(angleMode, ans) {
  const toRad = (x) => (angleMode === 'DEG' ? x * DEG2RAD : x);
  const fromRad = (x) => (angleMode === 'DEG' ? x * RAD2DEG : x);

  const nearZero = (value) => Math.abs(value) < 1e-12;

  return {
    // Trigonometry. Treat mathematical singularities as domain errors
    // instead of returning misleading, enormous floating-point values.
    sin: (x) => Math.sin(toRad(x)),
    cos: (x) => Math.cos(toRad(x)),
    tan: (x) => {
      const angle = toRad(x);
      const denominator = Math.cos(angle);
      return nearZero(denominator) ? Number.NaN : Math.sin(angle) / denominator;
    },
    cot: (x) => {
      const angle = toRad(x);
      const denominator = Math.sin(angle);
      return nearZero(denominator) ? Number.NaN : Math.cos(angle) / denominator;
    },
    sec: (x) => {
      const denominator = Math.cos(toRad(x));
      return nearZero(denominator) ? Number.NaN : 1 / denominator;
    },
    csc: (x) => {
      const denominator = Math.sin(toRad(x));
      return nearZero(denominator) ? Number.NaN : 1 / denominator;
    },
    // Inverse trigonometry (outputs converted to the active angle unit)
    asin: (x) => fromRad(Math.asin(x)),
    acos: (x) => fromRad(Math.acos(x)),
    atan: (x) => fromRad(Math.atan(x)),
    acot: (x) => fromRad(Math.atan2(1, x)),
    // Hyperbolic
    sinh: (x) => Math.sinh(x),
    cosh: (x) => Math.cosh(x),
    tanh: (x) => Math.tanh(x),
    // Logarithms
    log10: (x) => Math.log10(x),
    logb: (x, b) => Math.log(x) / Math.log(b),
    // Constants & misc
    phi: (1 + Math.sqrt(5)) / 2,
    ans: typeof ans === 'number' ? ans : 0,
  };
}

function classifyError(err) {
  const msg = String(err?.message ?? err ?? '').toLowerCase();
  if (msg.includes('division by zero') || msg.includes('divide by zero')) return 'division';
  if (msg.includes('undefined') || msg.includes('domain') || msg.includes('out of range')) return 'domain';
  return 'invalid';
}

/**
 * Evaluate a scientific-calculator expression string.
 * Returns { ok: true, value, formatted } or { ok: false, error }.
 */
export function evaluateScientific(rawSource, { angleMode = 'RAD', ans = 0 } = {}) {
  const raw = String(rawSource ?? '').trim();
  if (!raw) return { ok: false, error: 'invalid' };

  try {
    let source = normalizeExpression(raw);

    // Percent postfix: 12% → (12/100)
    source = source.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

    // Scientific-notation marker from the EE key: 2E3 → (2*10^(3))
    source = source.replace(
      /([0-9)](?:\.[0-9]+)?)E([+-]?\d+(?:\.[0-9]+)?)/g,
      '($1*10^($2))'
    );

    const result = evaluate(source, buildScope(angleMode, ans));

    // A finite number, or a mathjs complex/big fraction → try Number().
    if (result && typeof result === 'object' && typeof result.toNumber === 'function') {
      const value = result.toNumber();
      return finish(value);
    }
    if (typeof result === 'number') return finish(result);
    if (typeof result === 'boolean' || result === null || result === undefined) {
      return { ok: false, error: 'invalid' };
    }
    const value = Number(result);
    return finish(value);
  } catch (err) {
    return { ok: false, error: classifyError(err) };
  }
}

function finish(value) {
  if (Number.isNaN(value)) return { ok: false, error: 'domain' };
  if (!Number.isFinite(value)) return { ok: false, error: 'division' };
  return { ok: true, value, formatted: formatNumber(value) };
}

/** Format a result number for display (handles floats and extremes). */
export function formatNumber(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '−∞';
  if (Number.isInteger(value)) return String(value);

  const abs = Math.abs(value);
  if (abs >= 1e13 || abs < 1e-9) {
    return value
      .toExponential(9)
      .replace(/(\.\d*?)0+e/, '$1e')
      .replace(/\.e/, 'e');
  }

  // Round away float noise, then trim trailing zeros.
  let text = value.toPrecision(12);
  if (text.includes('e')) return text;
  text = text.replace(/0+$/, '').replace(/\.$/, '');
  return text;
}

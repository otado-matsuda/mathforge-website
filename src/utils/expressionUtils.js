/**
 * Expression normalization helpers.
 *
 * These utilities only normalize *glyphs and notation synonyms*
 * (unicode minus, π → pi, |x| → abs(x), …) before handing the text to a real
 * mathematical parser (mathjs). Evaluation NEVER happens via string
 * replacement — see engines/parser/expressionParser.js.
 */

const SUPERS = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
};

/**
 * Convert |…| pairs to abs(…): repeatedly replace the innermost pair
 * (two pipes with balanced, non-empty content and no pipes between them).
 * A single stray '|' is left untouched so the parser reports a syntax error.
 */
function barsToAbs(input) {
  let s = input;
  for (let guard = 0; guard < 32; guard += 1) {
    const pipes = [];
    let depth = 0;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      else if (ch === '|') pipes.push(i);
    }
    if (pipes.length < 2) break;

    let replaced = false;
    for (let k = 0; k + 1 < pipes.length; k += 1) {
      const a = pipes[k];
      const b = pipes[k + 1];
      const content = s.slice(a + 1, b);
      if (content.trim() === '' || content.includes('|')) continue;
      // Content must have balanced parentheses.
      let bal = 0;
      let balanced = true;
      for (const ch of content) {
        if (ch === '(') bal += 1;
        else if (ch === ')') bal -= 1;
        if (bal < 0) balanced = false;
      }
      if (!balanced || bal !== 0) continue;
      s = `${s.slice(0, a)}abs(${content})${s.slice(b + 1)}`;
      replaced = true;
      break;
    }
    if (!replaced) break;
  }
  return s;
}

/** Split a string at the first top-level '=' (returns null when absent). */
export function splitTopLevelEquals(input) {
  let depth = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
    else if (ch === '=' && depth === 0) {
      // Ignore '>=', '<=', '=='.
      const prev = input[i - 1];
      const next = input[i + 1];
      if (prev === '>' || prev === '<' || prev === '!' || prev === '=' || next === '=') continue;
      return [input.slice(0, i), input.slice(i + 1)];
    }
  }
  return null;
}

/** Split a string at top-level commas. */
export function splitTopLevelCommas(input) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of input) {
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim() !== '') parts.push(current);
  return parts.map((p) => p.trim());
}

/**
 * Strip one level of wrapping parentheses when they enclose the whole string.
 * "(a, b)" → "a, b" but "(a)(b)" is left untouched.
 */
export function unwrapParens(input) {
  let out = String(input ?? '').trim();
  for (let guard = 0; guard < 10; guard += 1) {
    if (!out.startsWith('(') || !out.endsWith(')')) break;
    let depth = 0;
    let matchedAt = -1;
    for (let i = 0; i < out.length; i += 1) {
      if (out[i] === '(') depth += 1;
      else if (out[i] === ')') {
        depth -= 1;
        if (depth === 0) {
          matchedAt = i;
          break;
        }
      }
    }
    if (matchedAt !== out.length - 1) break;
    out = out.slice(1, -1).trim();
  }
  return out;
}

/**
 * Normalize a user-typed expression into canonical ASCII math
 * that the mathjs parser understands.
 */
export function normalizeExpression(input) {
  if (typeof input !== 'string') return '';
  let s = input.trim();

  // Unicode glyphs and lookalikes.
  s = s
    .replace(/[\u2212\u2013\u2014]/g, '-') // − – —
    .replace(/[\u00D7\u00B7\u22C5]/g, '*') // × · ⋅
    .replace(/\u00F7/g, '/') // ÷
    .replace(/\u03C0|\u03A0/g, 'pi') // π Π
    .replace(/\u03B8|\u0398/g, 'theta') // θ Θ
    .replace(/\u03C6|\u03D5/g, 'phi') // φ ϕ
    .replace(/\u221E/g, 'Infinity'); // ∞

  // Superscripts → caret notation (² → ^2).
  let sup = '';
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (SUPERS[ch] !== undefined) {
      let exp = SUPERS[ch];
      while (i + 1 < s.length && SUPERS[s[i + 1]] !== undefined) {
        i += 1;
        exp += SUPERS[s[i + 1]];
      }
      sup += `^(${exp})`;
    } else {
      sup += ch;
    }
  }
  s = sup;

  // Function synonyms (names only).
  s = s
    .replace(/\bln\s*\(/gi, 'log(')
    .replace(/\blg\s*\(/gi, 'log10(')
    .replace(/\btg\s*\(/gi, 'tan(')
    .replace(/\bctg\s*\(/gi, 'cot(')
    .replace(/\barcsin\s*\(/gi, 'asin(')
    .replace(/\barccos\s*\(/gi, 'acos(')
    .replace(/\barctan\s*\(/gi, 'atan(');

  // √ → sqrt(…) and ∛ → cbrt(…)
  s = s
    .replace(/[\u221A\u221B]\s*\(/g, (m) => (m.includes('\u221B') ? 'cbrt(' : 'sqrt('))
    .replace(/[\u221A]\s*([0-9.]+|[a-zA-Z]+)/g, 'sqrt($1)')
    .replace(/[\u221B]\s*([0-9.]+|[a-zA-Z]+)/g, 'cbrt($1)');

  // |x| → abs(x)
  s = barsToAbs(s);

  return s;
}

/** Round a float for display: trims float noise (0.30000000000000004). */
export function prettyNumber(value, digits = 6) {
  if (value === null || value === undefined) return '—';
  if (typeof value !== 'number') return String(value);
  if (!Number.isFinite(value)) return Number.isNaN(value) ? '—' : value > 0 ? '∞' : '−∞';
  if (Number.isInteger(value)) return String(value);
  const fixed = value.toFixed(digits);
  // Trim trailing zeros but keep at least one decimal meaningful.
  return fixed.replace(/\.?0+$/, '');
}

/** Graph palette — consistent curve colors across themes. */
export const GRAPH_COLORS = [
  'var(--accent)',
  '#F28B82',
  '#81C995',
  '#FDD663',
  '#9AB5F5',
  '#D5A6E6',
  '#7DD3C7',
  '#F5A9B8',
  '#B8C2CC',
  '#FFAD7A',
  '#55B7E8', '#B6D957', '#E06CB4', '#8B7CF6', '#D18B55',
  '#43A6A0', '#C7A1F0', '#E16D5D', '#6E9F58', '#D5A642',
];

export function graphColorForIndex(index) {
  return GRAPH_COLORS[index % GRAPH_COLORS.length];
}

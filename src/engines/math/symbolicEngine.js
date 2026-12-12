/**
 * MathForge symbolic engine.
 *
 * Exact results where possible:
 *   - derivatives via mathjs `derivative` (symbolic),
 *   - exact roots via nerdamer `solveFor`,
 * falling back to the numeric engine elsewhere.
 * Every entry point is wrapped so failures degrade gracefully.
 */
import { derivative as mathjsDerivative, evaluate as mathjsEvaluate, parse } from 'mathjs';
import nerdamer from 'nerdamer/all.min.js';

/** Symbolic derivative of an expression source w.r.t. a variable. */
export function symbolicDerivative(source, variable = 'x') {
  try {
    const node = parse(source);
    const d = mathjsDerivative(node, variable);
    return { latex: d.toTex(), source: d.toString(), ok: true };
  } catch {
    return { latex: null, source: null, ok: false };
  }
}

/** Try to solve expr(var) = 0 exactly with nerdamer. */
export function exactRoots(source, variable = 'x') {
  try {
    const solutions = nerdamer(source).solveFor(variable);
    if (!Array.isArray(solutions)) return [];
    return solutions.map((s) => {
      let exact;
      try {
        exact = typeof s === 'string' ? s : s.text();
      } catch {
        exact = String(s);
      }
      let value = Number.NaN;
      try {
        // The exact text (e.g. "sqrt(2)") is standard math — mathjs
        // converts it to a float reliably.
        const v = mathjsEvaluate(exact);
        value = typeof v === 'number' ? v : Number(v);
      } catch {
        value = Number.NaN;
      }
      return { exact, value };
    });
  } catch {
    return [];
  }
}

/** Convert a plain mathjs expression source to LaTeX (for display). */
export function toLatex(source) {
  try {
    return parse(source).toTex({ parenthesis: 'keep' });
  } catch {
    return null;
  }
}

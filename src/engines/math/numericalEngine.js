/**
 * MathForge numerical engine.
 *
 * Robust numeric analysis used when exact symbolic results are unavailable:
 * root finding (scan + bisection + Newton polish), extrema via derivative
 * sign changes, intersections, numeric derivatives and domain estimation.
 * All routines are defensive: bad input yields empty results, never throws.
 */

const DEFAULT_SAMPLES = 400;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Evaluate f at x, returning NaN safely. */
export function safeAt(f, x) {
  try {
    const v = f(x);
    return isNum(v) ? v : Number.NaN;
  } catch {
    return Number.NaN;
  }
}

/** Central-difference derivative. */
export function numericDerivative(f, x, h) {
  const step = h ?? Math.max(1e-7, Math.abs(x) * 1e-7);
  const a = safeAt(f, x - step);
  const b = safeAt(f, x + step);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.NaN;
  return (b - a) / (2 * step);
}

/** Bisect a sign change on [a, b]; returns root or NaN. */
function bisect(f, a, b, iterations = 80) {
  let fa = safeAt(f, a);
  let fb = safeAt(f, b);
  if (Number.isNaN(fa) || Number.isNaN(fb)) return Number.NaN;
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (Math.sign(fa) === Math.sign(fb)) return Number.NaN;

  let lo = a;
  let hi = b;
  for (let i = 0; i < iterations; i += 1) {
    const mid = (lo + hi) / 2;
    const fm = safeAt(f, mid);
    if (Number.isNaN(fm)) return Number.NaN;
    if (fm === 0) return mid;
    if (Math.sign(fm) === Math.sign(fa)) {
      lo = mid;
      fa = fm;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

/** Newton polish for a nearly-correct root. */
function newton(f, x0, iterations = 12) {
  let x = x0;
  for (let i = 0; i < iterations; i += 1) {
    const fx = safeAt(f, x);
    const dfx = numericDerivative(f, x);
    if (Number.isNaN(fx) || Number.isNaN(dfx) || dfx === 0) break;
    const next = x - fx / dfx;
    if (!isNum(next)) break;
    if (Math.abs(next - x) < 1e-14) return next;
    x = next;
  }
  return x;
}

/** Minimize |f(x)| on a bounded interval with golden-section search. */
function minimizeAbsolute(f, a, b, iterations = 100) {
  const ratio = (Math.sqrt(5) - 1) / 2;
  let left = a;
  let right = b;
  let x1 = right - ratio * (right - left);
  let x2 = left + ratio * (right - left);
  let y1 = safeAt(f, x1);
  let y2 = safeAt(f, x2);
  let v1 = Number.isNaN(y1) ? Infinity : Math.abs(y1);
  let v2 = Number.isNaN(y2) ? Infinity : Math.abs(y2);

  for (let i = 0; i < iterations; i += 1) {
    if (v1 <= v2) {
      right = x2;
      x2 = x1;
      v2 = v1;
      x1 = right - ratio * (right - left);
      y1 = safeAt(f, x1);
      v1 = Number.isNaN(y1) ? Infinity : Math.abs(y1);
    } else {
      left = x1;
      x1 = x2;
      v1 = v2;
      x2 = left + ratio * (right - left);
      y2 = safeAt(f, x2);
      v2 = Number.isNaN(y2) ? Infinity : Math.abs(y2);
    }
  }
  const x = v1 <= v2 ? x1 : x2;
  return { x, residual: Math.min(v1, v2) };
}

/**
 * Find roots of f on [a, b] using sign-change bisection and local
 * minima of |f|. The latter also detects roots where the curve touches
 * the x-axis without changing sign (for example, an even-multiplicity root).
 */
export function findRoots(f, a, b, samples = DEFAULT_SAMPLES) {
  if (!(b > a) || !Number.isInteger(samples) || samples < 2) return [];
  const roots = [];
  const step = (b - a) / samples;
  const xs = [];
  const ys = [];

  for (let i = 0; i <= samples; i += 1) {
    const x = i === samples ? b : a + i * step;
    xs.push(x);
    ys.push(safeAt(f, x));
    if (isNum(ys[i]) && ys[i] === 0) roots.push(x);
    if (i > 0) {
      const prevY = ys[i - 1];
      const y = ys[i];
      if (isNum(prevY) && isNum(y) && prevY !== 0 && y !== 0 && Math.sign(prevY) !== Math.sign(y)) {
        const root = bisect(f, xs[i - 1], x);
        if (isNum(root)) roots.push(root);
      }
    }
  }

  // A repeated/even-multiplicity root is a local minimum of |f|, not
  // a sign change. Refine each sampled local minimum and accept it only
  // when the function residual is small relative to its local scale.
  for (let i = 1; i < samples; i += 1) {
    const before = ys[i - 1];
    const current = ys[i];
    const after = ys[i + 1];
    if (![before, current, after].every(isNum)) continue;
    const magnitude = Math.abs(current);
    if (magnitude > Math.abs(before) || magnitude > Math.abs(after)) continue;

    const candidate = minimizeAbsolute(f, xs[i - 1], xs[i + 1]);
    const scale = Math.max(Math.abs(before), magnitude, Math.abs(after));
    const residualTolerance = Math.max(Number.MIN_VALUE, scale * 1e-10);
    if (candidate.residual <= residualTolerance) roots.push(candidate.x);
  }

  // Polish and dedupe.
  const polished = roots.map((r) => {
    const n = newton(f, r);
    return isNum(n) && n >= a - step && n <= b + step ? n : r;
  });
  polished.sort((p, q) => p - q);

  const tolerance = Math.max(1e-9, (b - a) * 1e-9);
  const unique = [];
  for (const r of polished) {
    if (!isNum(r)) continue;
    if (r < a - step || r > b + step) continue;
    if (unique.length === 0 || Math.abs(r - unique[unique.length - 1]) > tolerance) {
      unique.push(r);
    }
  }
  return unique;
}

/**
 * Find local extrema of f on [a, b] via derivative sign changes.
 * Returns [{ x, y, type: 'max' | 'min' }].
 */
export function findExtrema(f, a, b, samples = DEFAULT_SAMPLES) {
  if (!(b > a)) return [];
  const out = [];
  const step = (b - a) / samples;
  const deriv = (x) => numericDerivative(f, x, step / 4);

  let prevX = a;
  let prevD = safeAt(deriv, a);
  for (let i = 1; i <= samples; i += 1) {
    const x = a + i * step;
    const d = safeAt(deriv, x);
    if (!Number.isNaN(prevD) && !Number.isNaN(d) && Math.sign(prevD) !== Math.sign(d)) {
      const r = bisect(deriv, prevX, x);
      if (!Number.isNaN(r)) {
        const y = safeAt(f, r);
        if (!Number.isNaN(y)) {
          const type = prevD > 0 ? 'max' : 'min';
          out.push({ x: r, y, type });
        }
      }
    }
    prevX = x;
    prevD = d;
  }

  // Dedupe nearby points.
  const tolerance = Math.max(1e-8, (b - a) * 1e-6);
  return out.filter(
    (p, i) => i === 0 || Math.abs(p.x - out[i - 1].x) > tolerance
  );
}

/** Intersections of two explicit functions on [a, b]. */
export function findIntersections(f, g, a, b, samples = DEFAULT_SAMPLES) {
  const diff = (x) => {
    const y1 = safeAt(f, x);
    const y2 = safeAt(g, x);
    return y1 - y2;
  };
  return findRoots(diff, a, b, samples).map((x) => ({ x, y: safeAt(f, x) }));
}

/**
 * Estimate the domain of f on [a, b]: returns intervals where f is defined,
 * using dense sampling (approximate by nature).
 */
export function estimateDomain(f, a, b, samples = DEFAULT_SAMPLES) {
  if (!(b > a)) return [];
  const step = (b - a) / samples;
  const segments = [];
  let segStart = null;

  for (let i = 0; i <= samples; i += 1) {
    const x = a + i * step;
    const y = safeAt(f, x);
    const defined = !Number.isNaN(y);
    if (defined && segStart === null) segStart = x;
    if (!defined && segStart !== null) {
      segments.push([segStart, x - step]);
      segStart = null;
    }
  }
  if (segStart !== null) segments.push([segStart, b]);
  return segments;
}

/** Estimate min/max range values over sampled points (approximate). */
export function estimateRange(f, a, b, samples = DEFAULT_SAMPLES) {
  let min = Infinity;
  let max = -Infinity;
  const step = (b - a) / samples;
  for (let i = 0; i <= samples; i += 1) {
    const y = safeAt(f, a + i * step);
    if (!Number.isNaN(y)) {
      if (y < min) min = y;
      if (y > max) max = y;
    }
  }
  if (min === Infinity) return null;
  return { min, max };
}

/**
 * Adaptive polyline sampling for parametric curves with discontinuity
 * detection: returns an array of polyline segments (arrays of [x, y]).
 */
export function sampleParametric(px, py, tMin, tMax, samples = 400, jumpFactor = 40) {
  const segments = [];
  if (!(tMax > tMin)) return segments;
  const step = (tMax - tMin) / samples;
  let current = [];
  let prev = null;

  for (let i = 0; i <= samples; i += 1) {
    const t = tMin + i * step;
    const x = px(t);
    const y = py(t);
    const ok = isNum(x) && isNum(y);

    if (ok) {
      if (prev) {
        const dx = x - prev[0];
        const dy = y - prev[1];
        // Break the polyline at likely discontinuities (asymptotes).
        const jump = Math.abs(dy) > jumpFactor * (1 + Math.abs(prev[1])) && Math.abs(dx) < 1;
        if (jump) {
          if (current.length > 1) segments.push(current);
          current = [];
        }
      }
      current.push([x, y]);
      prev = [x, y];
    } else {
      if (current.length > 1) segments.push(current);
      current = [];
      prev = null;
    }
  }
  if (current.length > 1) segments.push(current);
  return segments;
}

/**
 * Marching-squares implicit plotting: returns polyline segments where
 * f(x, y) = 0 inside the given viewport.
 */
export function implicitSegments(fxy, xMin, xMax, yMin, yMax, resolution = 56) {
  const segments = [];
  if (!(xMax > xMin) || !(yMax > yMin)) return segments;

  const dx = (xMax - xMin) / resolution;
  const dy = (yMax - yMin) / resolution;

  // Sample the grid.
  const grid = [];
  for (let j = 0; j <= resolution; j += 1) {
    const row = [];
    for (let i = 0; i <= resolution; i += 1) {
      const v = fxy(xMin + i * dx, yMin + j * dy);
      row.push(isNum(v) ? v : Number.NaN);
    }
    grid.push(row);
  }

  const lerp = (x1, y1, v1, x2, y2, v2) => {
    const t = v1 / (v1 - v2);
    return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
  };

  const pushSegment = (p1, p2) => {
    // Chain segments that share endpoints into longer polylines.
    const last = segments[segments.length - 1];
    if (last) {
      const tail = last[last.length - 1];
      if (Math.abs(tail[0] - p1[0]) < 1e-9 && Math.abs(tail[1] - p1[1]) < 1e-9) {
        last.push(p2);
        return;
      }
    }
    segments.push([p1, p2]);
  };

  for (let j = 0; j < resolution; j += 1) {
    for (let i = 0; i < resolution; i += 1) {
      const x0 = xMin + i * dx;
      const x1 = x0 + dx;
      const y0 = yMin + j * dy;
      const y1 = y0 + dy;

      const v00 = grid[j][i];
      const v10 = grid[j][i + 1];
      const v11 = grid[j + 1][i + 1];
      const v01 = grid[j + 1][i];

      const corners = [
        [x0, y0, v00],
        [x1, y0, v10],
        [x1, y1, v11],
        [x0, y1, v01],
      ];

      if (corners.some((c) => Number.isNaN(c[2]))) continue;

      // Crossing points on the cell edges.
      const crossings = [];
      for (let k = 0; k < 4; k += 1) {
        const [ax, ay, av] = corners[k];
        const [bx, by, bv] = corners[(k + 1) % 4];
        if ((av < 0 && bv >= 0) || (av >= 0 && bv < 0)) {
          crossings.push(lerp(ax, ay, av, bx, by, bv));
        }
      }

      if (crossings.length === 2) {
        pushSegment(crossings[0], crossings[1]);
      } else if (crossings.length === 4) {
        // Saddle cell: connect in order.
        pushSegment(crossings[0], crossings[1]);
        pushSegment(crossings[2], crossings[3]);
      }
    }
  }

  // Drop degenerate stubs.
  return segments.filter((seg) => seg.length >= 2);
}

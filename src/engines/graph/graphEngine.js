/**
 * MathForge graph engine — a thin, safe wrapper around JSXGraph.
 *
 * Responsibilities:
 *   - create / destroy boards with theme-aware colors,
 *   - render every expression kind (explicit, vertical, implicit,
 *     parametric, polar) as efficient JSXGraph elements,
 *   - basic geometry objects (points, segments, lines, circles),
 *   - export the board as SVG / PNG,
 *   - viewport tracking for implicit & parametric re-sampling.
 */
import JXG from 'jsxgraph';
import '../../styles/vendor/jsxgraph.css';
import {
  findRoots,
  implicitSegments,
  sampleParametric,
  safeAt,
} from '../math/numericalEngine.js';

/* ----------------------------- colors ----------------------------- */

/**
 * Resolve a CSS color (possibly `var(--x)`) to a concrete color string,
 * because SVG presentation attributes do not understand CSS variables.
 */
export function resolveCssColor(value, element = document.documentElement) {
  if (typeof value !== 'string') return '#888888';
  const match = value.match(/var\(\s*(--[\w-]+)\s*(?:,([^)]*))?\)/);
  if (!match) return value;
  const resolved = getComputedStyle(element).getPropertyValue(match[1]).trim();
  return resolved || (match[2] ? match[2].trim() : '#888888');
}

/** Graph color palette — concrete hues that read well on dark and light. */
export function graphPalette(element = document.documentElement) {
  const accent = resolveCssColor('var(--accent)', element);
  return [
    accent,
    '#E8746B',
    '#2FBE7F',
    '#E8B93E',
    '#7A9CF0',
    '#C48CE0',
    '#3DBFB2',
    '#E88FA8',
    '#9AA7B4',
    '#F0965B',
    '#55B7E8', '#B6D957', '#E06CB4', '#8B7CF6', '#D18B55',
    '#43A6A0', '#C7A1F0', '#E16D5D', '#6E9F58', '#D5A642',
  ];
}

/* ----------------------------- board ------------------------------ */

const DEFAULT_BBOX = [-10, 10, 10, -10];

/**
 * Create a themed JSXGraph board inside `container`.
 * Returns { board, colors }.
 */
export function createBoard(container, { colors, boundingbox = DEFAULT_BBOX } = {}) {
  const palette = colors ?? {
    axis: resolveCssColor('var(--axis-color)'),
    grid: resolveCssColor('var(--grid-color)'),
    text: resolveCssColor('var(--text-secondary)'),
    surface: resolveCssColor('var(--surface)'),
  };

  const board = JXG.JSXGraph.initBoard(container, {
    boundingbox: [...boundingbox],
    axis: true,
    keepAspectRatio: true,
    showCopyright: false,
    showNavigation: false,
    pan: { enabled: true, needTwoFingers: false, needShift: false },
    zoom: { enabled: true, needTwoFingers: false, wheel: true, factorX: 1.12, factorY: 1.12 },
    defaultAxes: {
      x: {
        strokeColor: palette.axis,
        strokeWidth: 1.4,
        highlightStrokeColor: palette.axis,
        name: 'x',
        withLabel: true,
        label: {
          strokeColor: palette.text,
          fontSize: 14,
          offset: [-12, -22],
        },
        ticks: {
          strokeColor: palette.axis,
          label: { strokeColor: palette.text, fontSize: 12 },
        },
      },
      y: {
        strokeColor: palette.axis,
        strokeWidth: 1.4,
        highlightStrokeColor: palette.axis,
        name: 'y',
        withLabel: true,
        label: {
          strokeColor: palette.text,
          fontSize: 14,
          offset: [16, 6],
        },
        ticks: {
          strokeColor: palette.axis,
          label: { strokeColor: palette.text, fontSize: 12 },
        },
      },
    },
  });

  board.create('grid', [], {
    major: {
      face: 'line',
      strokeColor: palette.grid,
      strokeOpacity: 0.16,
      strokeWidth: 0.9,
    },
    minor: {
      face: 'line',
      strokeColor: palette.grid,
      strokeOpacity: 0.07,
      strokeWidth: 0.6,
      minorElements: 1,
    },
  });

  board.__mathforge = { palette, viewHandlers: [], resampleLock: false };
  return { board, palette };
}

/** Current board viewport [xMin, xMax, yMin, yMax]. */
export function boardViewport(board) {
  const [x1, y1, x2, y2] = board.getBoundingBox();
  return { xMin: Math.min(x1, x2), xMax: Math.max(x1, x2), yMin: Math.min(y1, y2), yMax: Math.max(y1, y2) };
}

/** Register a (debounced) viewport-change callback for resampling. */
export function onViewportChange(board, callback, delay = 180) {
  let timer = null;
  const handler = () => {
    if (board.__mathforge?.resampleLock) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!board || board.isSuspendedUpdate) return;
      callback(boardViewport(board));
    }, delay);
  };
  board.on('boundingbox', handler);
  return () => {
    clearTimeout(timer);
    board.off('boundingbox', handler);
  };
}

/* ------------------------- expression curves ---------------------- */

function curveStyle(color, width, dash = 0) {
  return {
    strokeColor: color,
    strokeWidth: width,
    strokeOpacity: 0.95,
    highlightStrokeColor: color,
    highlightStrokeWidth: width + 1,
    highlightStrokeOpacity: 1,
    dash: dash,
    fixed: true,
    highlight: false,
  };
}

/** Remove previously created JSXGraph elements safely. */
export function removeElements(board, elements) {
  if (!board || !elements) return;
  for (const el of elements) {
    try {
      if (el && board.objects[el.id]) board.removeObject(el);
    } catch {
      /* element already gone */
    }
  }
}

/** Free a whole board (prevents JSXGraph memory leaks on unmount). */
export function freeBoard(board) {
  if (!board) return;
  try {
    JXG.JSXGraph.freeBoard(board);
  } catch {
    /* already freed */
  }
}

/**
 * Render one parsed expression onto the board.
 * Returns an array of JSXGraph elements (so the caller can remove them).
 */
export function renderExpression(board, expr, { color, width = 2.6, visible = true, params = {} } = {}) {
  const elements = [];
  if (!expr || expr.error) return elements;
  const style = curveStyle(color, width);

  if (!visible) return elements;

  try {
    if (expr.kind === 'explicit' || expr.kind === 'piecewise') {
      const { xMin, xMax, yMin, yMax } = boardViewport(board);
      const segs = [];
      let current = [];
      const samples = 480;
      const step = (xMax - xMin) / samples;
      const jump = Math.abs(yMax - yMin) * 8;
      for (let i = 0; i <= samples; i += 1) {
        const x = xMin + i * step;
        const y = expr.y(x, params);
        const ok = Number.isFinite(y);
        if (ok) {
          if (current.length > 0) {
            const prev = current[current.length - 1];
            if (Math.abs(y - prev[1]) > jump) {
              if (current.length > 1) segs.push(current);
              current = [];
            }
          }
          current.push([x, y]);
        } else {
          if (current.length > 1) segs.push(current);
          current = [];
        }
      }
      if (current.length > 1) segs.push(current);

      for (const seg of segs) {
        const xs = seg.map((p) => p[0]);
        const ys = seg.map((p) => p[1]);
        const el = board.create('curve', [xs, ys], style);
        elements.push(el);
      }
    } else if (expr.kind === 'vertical') {
      const { yMin, yMax } = boardViewport(board);
      const el = board.create(
        'line',
        [
          [expr.xValue, yMin - 1000],
          [expr.xValue, yMax + 1000],
        ],
        { ...style, straightFirst: false, straightLast: false, fixed: true }
      );
      elements.push(el);
    } else if (expr.kind === 'implicit') {
      const { xMin, xMax, yMin, yMax } = boardViewport(board);
      const segs = implicitSegments(
        (x, y) => expr.fxy(x, y, params),
        xMin,
        xMax,
        yMin,
        yMax
      );
      for (const seg of segs) {
        const el = board.create(
          'curve',
          [seg.map((p) => p[0]), seg.map((p) => p[1])],
          style
        );
        elements.push(el);
      }
    } else if (expr.kind === 'parametric' || expr.kind === 'polar') {
      const [tMin, tMax] = expr.tRange ?? [-10, 10];
      const segs = sampleParametric(
        (t) => expr.px(t, params),
        (t) => expr.py(t, params),
        tMin,
        tMax
      );
      for (const seg of segs) {
        const el = board.create(
          'curve',
          [seg.map((p) => p[0]), seg.map((p) => p[1])],
          style
        );
        elements.push(el);
      }
    }
  } catch {
    /* rendering failed — return what we have so far */
  }

  return elements;
}

/** Whether an expression kind needs viewport-based resampling. */
export function needsResampling(expr) {
  return !!expr && !expr.error && (expr.kind === 'implicit' || expr.kind === 'parametric' || expr.kind === 'polar' || expr.kind === 'explicit');
}

/* ----------------------------- geometry --------------------------- */

export function addPoint(board, x, y, { color, name = '' } = {}) {
  return board.create('point', [x, y], {
    name,
    size: 3.4,
    face: 'circle',
    fillColor: color ?? resolveCssColor('var(--accent)'),
    strokeColor: color ?? resolveCssColor('var(--accent)'),
    highlightFillColor: color ?? resolveCssColor('var(--accent)'),
    showInfobox: true,
    fixed: false,
    snapToGrid: false,
  });
}

export function addSegment(board, p1, p2, color) {
  return board.create('segment', [p1, p2], {
    strokeColor: color ?? resolveCssColor('var(--accent)'),
    strokeWidth: 2,
    fixed: true,
  });
}

export function addLine(board, p1, p2, color) {
  return board.create('line', [p1, p2], {
    strokeColor: color ?? resolveCssColor('var(--accent)'),
    strokeWidth: 2,
    straightFirst: true,
    straightLast: true,
    fixed: true,
  });
}

export function addCircle(board, center, through, color) {
  return board.create('circle', [center, through], {
    strokeColor: color ?? resolveCssColor('var(--accent)'),
    strokeWidth: 2,
    fixed: true,
    highlight: false,
  });
}

export function addPolygon(board, vertices, color) {
  const stroke = color ?? resolveCssColor('var(--accent)');
  const pts = vertices.map((v) => addPoint(board, v[0], v[1], {}));
  const polygon = board.create('polygon', pts, {
    fillColor: stroke,
    fillOpacity: 0.12,
    strokeColor: stroke,
    strokeWidth: 2,
    fixed: true,
    highlight: false,
    borders: { strokeColor: stroke, strokeWidth: 2, fixed: true },
    vertices: { fixed: true },
  });
  return [...pts, polygon];
}

export function addBoardText(board, anchor, text, color) {
  return board.create('text', [anchor[0], anchor[1], text], {
    strokeColor: color ?? resolveCssColor('var(--text-primary)'),
    fontSize: 13,
    fixed: true,
    anchorX: 'left',
    anchorY: 'bottom',
  });
}

/** Add an analysis marker point (non-draggable). */
export function addMarkerPoint(board, x, y, { color, name = '' } = {}) {
  return board.create('point', [x, y], {
    name,
    size: 2.8,
    face: 'circle',
    fillColor: color ?? '#E8746B',
    strokeColor: '#ffffff',
    strokeWidth: 1.4,
    fixed: true,
    showInfobox: true,
  });
}

/* ----------------------------- export ----------------------------- */

/** Serialize the board SVG (with embedded css) to a string. */
export function boardToSvgString(board, extraCss = '') {
  const svgRoot = board.renderer.svgRoot;
  const clone = svgRoot.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  // Background rectangle so exports look like the app surface.
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  const w = svgRoot.getAttribute('width') || svgRoot.clientWidth;
  const h = svgRoot.getAttribute('height') || svgRoot.clientHeight;
  bg.setAttribute('x', '0');
  bg.setAttribute('y', '0');
  bg.setAttribute('width', String(w));
  bg.setAttribute('height', String(h));
  bg.setAttribute('fill', resolveCssColor('var(--surface)'));
  clone.insertBefore(bg, clone.firstChild);

  if (extraCss) {
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = extraCss;
    clone.insertBefore(style, clone.firstChild);
  }

  return new XMLSerializer().serializeToString(clone);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportBoardSvg(board, extraCss, filename = 'mathforge-graph.svg') {
  const svgText = boardToSvgString(board, extraCss);
  downloadBlob(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }), filename);
}

export function exportBoardPng(board, extraCss, filename = 'mathforge-graph.png', scale = 2) {
  const svgText = boardToSvgString(board, extraCss);
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = resolveCssColor('var(--surface)');
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) downloadBlob(pngBlob, filename);
      }, 'image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}

/* ----------------------------- misc ------------------------------- */

/** Zoom the board by a factor around its center. */
export function zoomBoard(board, factor) {
  const { xMin, xMax, yMin, yMax } = boardViewport(board);
  const cx = (xMin + xMax) / 2;
  const cy = (yMin + yMax) / 2;
  const hw = ((xMax - xMin) / 2) * factor;
  const hh = ((yMax - yMin) / 2) * factor;
  board.setBoundingBox([cx - hw, cy + hh, cx + hw, cy - hh], true);
}

export function resetBoardView(board, bbox = DEFAULT_BBOX) {
  board.setBoundingBox([...bbox], true);
}

/** Recompute roots of an explicit expression over a range (re-export). */
export { findRoots, safeAt };

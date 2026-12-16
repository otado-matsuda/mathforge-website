import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addBoardText,
  addMarkerPoint,
  boardViewport,
  createBoard,
  freeBoard,
  onViewportChange,
  removeElements,
  renderExpression,
  resolveCssColor,
} from '../../engines/graph/graphEngine.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

/**
 * The interactive JSXGraph canvas.
 *
 * Owns the JSXGraph board lifecycle (create / re-theme / destroy) and draws
 * expression curves, analysis markers and geometry objects. All higher-level
 * state (expression list, analysis, geometry tools) lives in the page.
 */
export default function GraphCanvas({
  boardRef,
  containerRef,
  expressions,
  parsedById,
  colorFor,
  settings,
  themeId,
  markers = [],
  geometryMode = 'select',
  onBoardClick,
  onViewport,
  initialBBox,
  analysisLimits = {},
}) {
  const { t } = useLanguage();
  const exprElementsRef = useRef(new Map());
  const markerElementsRef = useRef([]);
  const selectedCurveElementsRef = useRef([]);
  const [selectedCoords,setSelectedCoords] = useState(null);
  const [coords, setCoords] = useState(null);
  const onBoardClickRef = useRef(onBoardClick);
  onBoardClickRef.current = onBoardClick;

  /* ---------- board lifecycle (recreated when the theme changes) ---------- */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    // Preserve the current viewport across theme re-creation.
    const previousBBox = boardRef.current ? [...boardRef.current.getBoundingBox()] : initialBBox;

    const { board } = createBoard(container, {
      boundingbox: previousBBox ?? undefined,
    });
    boardRef.current = board;

    const offViewport = onViewportChange(board, (vp) => {
      onViewport?.(vp);
    });

    // Forward geometry clicks, or snap a selection to the nearest plotted curve.
    const downHandler = (event) => {
      let userPoint;
      try {
        userPoint = board.getUsrCoordsOfEvent(event);
      } catch {
        return;
      }
      if (!userPoint || !Number.isFinite(userPoint[0]) || !Number.isFinite(userPoint[1])) return;

      const [x, y] = userPoint;
      if (geometryModeRef.current !== 'select') {
        onBoardClickRef.current?.(x, y);
        return;
      }

      const curves = [...exprElementsRef.current.values()]
        .flat()
        .filter((element) => element?.elType === 'curve');
      const candidates = [];
      let nearest = null;
      let nearestDistance = Infinity;

      for (const curve of curves) {
        try {
          const point = board.create('glider', [x, y], curve, {
            name: '',
            size: 4.2,
            face: 'o',
            fillColor: '#f4f6fb',
            strokeColor: '#6f8cff',
            strokeWidth: 2,
            showInfobox: true,
            withLabel: false,
            fixed: false,
            snapToGrid: false,
          });
          candidates.push(point);

          // Compare in screen pixels so the hit target stays consistent at every zoom.
          const dx = (point.X() - x) * board.unitX;
          const dy = (point.Y() - y) * board.unitY;
          const distance = dx * dx + dy * dy;
          if (Number.isFinite(distance) && distance < nearestDistance) {
            nearestDistance = distance;
            nearest = point;
          }
        } catch {
          // Some JSXGraph element types cannot host gliders.
        }
      }

      candidates.forEach((point) => {
        if (point !== nearest) board.removeObject(point);
      });

      // A click away from a curve clears the previous selection.
      removeElements(board, selectedCurveElementsRef.current);
      selectedCurveElementsRef.current = [];
      if (!nearest || nearestDistance > 42 * 42) {
        setSelectedCoords(null);
        board.update();
        return;
      }

      selectedCurveElementsRef.current = [nearest];
      const updateReadout = () => setSelectedCoords([nearest.X(), nearest.Y()]);
      const label = board.create('text', [
        () => nearest.X() + 0.18,
        () => nearest.Y() + 0.22,
        () => `(${Number(nearest.X().toFixed(3))}, ${Number(nearest.Y().toFixed(3))})`,
      ], {
        fontSize: 13,
        strokeColor: resolveCssColor('var(--text-primary)'),
        fixed: true,
        anchorX: 'left',
        anchorY: 'bottom',
      });
      selectedCurveElementsRef.current.push(label);
      updateReadout();
      nearest.on('drag', updateReadout);
      board.update();
    };
    board.on('down', downHandler);

    // Coordinate readout follows mouse, pen and touch pointers.
    const moveHandler = (e) => {
      let point = null;
      // Prefer JSXGraph's own event-to-user-coordinate conversion.
      try {
        const converted = board.getUsrCoordsOfEvent?.(e);
        if (converted && Number.isFinite(converted[0]) && Number.isFinite(converted[1])) {
          point = [converted[0], converted[1]];
        }
      } catch {
        // Fall back to the board's live screen transform below.
      }

      // Robust fallback: convert pointer pixels using JSXGraph's origin and
      // current unit scales. Unlike a bounding-box ratio, this accounts for
      // the actual plot area, axis gutters, zoom and pan.
      if (!point) {
        const rect = container.getBoundingClientRect();
        const origin = board.origin?.scrCoords;
        const unitX = board.unitX;
        const unitY = board.unitY;
        if (rect.width > 0 && rect.height > 0 && origin && unitX && unitY) {
          const screenX = e.clientX - rect.left;
          const screenY = e.clientY - rect.top;
          const x = (screenX - origin[1]) / unitX;
          const y = (origin[2] - screenY) / unitY;
          if (Number.isFinite(x) && Number.isFinite(y)) point = [x, y];
        }
      }
      if (point) setCoords(point);
    };
    const leaveHandler = () => setCoords(null);
    container.addEventListener('pointermove', moveHandler, true);
    container.addEventListener('pointerleave', leaveHandler);
    container.style.touchAction = 'none';
    const downCursor = () => { if (geometryModeRef.current === 'select') container.style.cursor = 'grabbing'; };
    const upCursor = () => { if (geometryModeRef.current === 'select') container.style.cursor = 'grab'; };
    container.addEventListener('pointerdown', downCursor);
    window.addEventListener('pointerup', upCursor);

    return () => {
      offViewport();
      container.removeEventListener('pointermove', moveHandler, true);
      container.removeEventListener('pointerleave', leaveHandler);
      container.removeEventListener('pointerdown', downCursor);
      window.removeEventListener('pointerup', upCursor);
      try {
        board.off('down', downHandler);
      } catch {
        /* ignore */
      }
      exprElementsRef.current.clear();
      markerElementsRef.current = [];
      selectedCurveElementsRef.current = [];
      setSelectedCoords(null);
      boardRef.current = null;
      // Full cleanup — prevents JSXGraph memory leaks.
      freeBoard(board);
    };
    // Recreate only on theme change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeId]);

  /* ---------- keep a live ref of geometryMode for the click handler ---------- */
  const geometryModeRef = useRef(geometryMode);
  geometryModeRef.current = geometryMode;

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    try {
      // Disable panning while a geometry tool is active.
      if (board.options?.pan) board.options.pan.enabled = geometryMode === 'select';
      if (containerRef.current) {
        containerRef.current.style.cursor = geometryMode === 'select' ? 'grab' : 'crosshair';
      }
    } catch {
      /* ignore */
    }
  }, [geometryMode]);

  /* ---------- expression curves ---------- */
  const drawExpressions = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;

    removeElements(board,selectedCurveElementsRef.current);selectedCurveElementsRef.current=[];setSelectedCoords(null);
    // Remove previous curves.
    for (const elements of exprElementsRef.current.values()) {
      removeElements(board, elements);
    }
    exprElementsRef.current.clear();

    const thickness = settings?.thickness ?? 2.6;

    expressions.forEach((row, index) => {
      if (!row.visible || !row.source?.trim()) return;
      const parsed = parsedById[row.id];
      if (!parsed || parsed.error) return;

      const rawColor = row.colorOverride ?? colorFor(row, index);
      const color = resolveCssColor(rawColor);

      // Merge parameter values (row values override defaults).
      const params = { ...(parsed.paramDefaults || {}) };
      for (const p of parsed.params || []) {
        const v = row.params?.[p];
        params[p] = Number.isFinite(v) ? v : params[p];
      }

      // Parameter range overrides for parametric / polar curves.
      let effective = { ...parsed };
      const restriction = analysisLimits[row.id];
      if (restriction && (parsed.kind === 'explicit' || parsed.kind === 'piecewise')) {
        const baseY = parsed.y;
        effective = { ...effective, y: (x, p) => {
          if (restriction.domainMin !== '' && Number.isFinite(Number(restriction.domainMin)) && x < Number(restriction.domainMin)) return Number.NaN;
          if (restriction.domainMax !== '' && Number.isFinite(Number(restriction.domainMax)) && x > Number(restriction.domainMax)) return Number.NaN;
          const y = baseY(x, p);
          if (!Number.isFinite(y)) return Number.NaN;
          if (restriction.rangeMin !== '' && Number.isFinite(Number(restriction.rangeMin)) && y < Number(restriction.rangeMin)) return Number.NaN;
          if (restriction.rangeMax !== '' && Number.isFinite(Number(restriction.rangeMax)) && y > Number(restriction.rangeMax)) return Number.NaN;
          return y;
        } };
      }
      if (row.tRange && parsed.tRange) {
        const [a, b] = row.tRange;
        if (Number.isFinite(a) && Number.isFinite(b) && b > a) {
          effective.tRange = [a, b];
        }
      }

      const elements = renderExpression(board, effective, {
        color,
        width: thickness,
        visible: true,
        params,
      });
      exprElementsRef.current.set(row.id, elements);
    });

    board.update();
  }, [expressions, parsedById, colorFor, settings?.thickness, boardRef, analysisLimits]);

  // Redraw sampled curves after panning or zooming so the whole function
  // remains visible throughout the new viewport.
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;
    let timer;
    const handleBounds = () => {
      clearTimeout(timer);
      timer = setTimeout(() => drawExpressions(), 110);
    };
    board.on('boundingbox', handleBounds);
    return () => {
      clearTimeout(timer);
      board.off('boundingbox', handleBounds);
    };
  }, [drawExpressions, themeId]);

  // Redraw when expressions change…
  useEffect(() => {
    drawExpressions();
  }, [drawExpressions]);

  // …and when the theme re-creates the board.
  useEffect(() => {
    drawExpressions();
  }, [themeId, drawExpressions]);

  /* ---------- analysis markers ---------- */
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    removeElements(board, markerElementsRef.current);
    markerElementsRef.current = [];

    for (const m of markers) {
      if (m.type === 'point') {
        const p = addMarkerPoint(board, m.x, m.y, { name: m.label ?? '' });
        markerElementsRef.current.push(p);
        if (m.label) {
          const txt = addBoardText(board, [m.x + 0.25, m.y + 0.25], m.label, resolveCssColor('var(--text-secondary)'));
          markerElementsRef.current.push(txt);
        }
      } else if (m.type === 'tangent') {
        const { xMin, xMax } = boardViewport(board);
        const y1 = m.y0 + m.slope * (xMin - m.x0);
        const y2 = m.y0 + m.slope * (xMax - m.x0);
        try {
          const line = board.create(
            'line',
            [
              [xMin, y1],
              [xMax, y2],
            ],
            {
              strokeColor: '#E8746B',
              strokeWidth: 2,
              dash: 2,
              straightFirst: false,
              straightLast: false,
              fixed: true,
              highlight: false,
            }
          );
          markerElementsRef.current.push(line);
        } catch {
          /* ignore */
        }
      }
    }
    board.update();
  }, [markers, themeId, boardRef]);

  /* ---------- settings: grid / axes / labels ---------- */
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    try {
      const grid = board.grids?.[0] ?? board.objectsList?.find((o) => o.elType === 'grid');
      if (grid) grid.setAttribute({ visible: settings.grid !== false });
      if (board.defaultAxes?.x) {
        board.defaultAxes.x.setAttribute({ visible: settings.axes !== false });
        if (board.defaultAxes.x.label) {
          board.defaultAxes.x.label.setAttribute({ visible: settings.axisLabels !== false });
        }
        board.defaultAxes.x.defaultTicks?.setAttribute({ visible: settings.axes !== false });
      }
      if (board.defaultAxes?.y) {
        board.defaultAxes.y.setAttribute({ visible: settings.axes !== false });
        if (board.defaultAxes.y.label) {
          board.defaultAxes.y.label.setAttribute({ visible: settings.axisLabels !== false });
        }
        board.defaultAxes.y.defaultTicks?.setAttribute({ visible: settings.axes !== false });
      }
      board.update();
    } catch {
      /* ignore */
    }
  }, [settings.grid, settings.axes, settings.axisLabels, themeId, boardRef]);

  return (
    <div
      ref={containerRef}
      className="graph-canvas"
      dir="ltr"
      role="application"
      aria-label={t('calculator.title')}
    >
      <div className="graph-coords math-ltr" dir="ltr">
        {coords ? `(${Number(coords[0].toFixed(3))}, ${Number(coords[1].toFixed(3))})` : ''}
      </div>
      {selectedCoords && <div className="graph-selected-coords math-ltr" dir="ltr" aria-live="polite">({Number(selectedCoords[0].toFixed(3))}, {Number(selectedCoords[1].toFixed(3))})</div>}
    </div>
  );
}

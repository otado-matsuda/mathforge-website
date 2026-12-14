import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ExpressionPanel from '../components/calculator/ExpressionPanel.jsx';
import GraphCanvas from '../components/calculator/GraphCanvas.jsx';
import GraphToolbar from '../components/calculator/GraphToolbar.jsx';
import GraphSettings from '../components/calculator/GraphSettings.jsx';
import AnalysisPanel from '../components/calculator/AnalysisPanel.jsx';
import GeometryPanel from '../components/calculator/GeometryPanel.jsx';
import { useExpressions, useExpressionHistory, useSavedViewport } from '../hooks/useExpressions.js';
import { parseExpression } from '../engines/parser/expressionParser.js';
import {
  addBoardText,
  addCircle,
  addPoint,
  addPolygon,
  addSegment,
  addLine,
  exportBoardPng,
  exportBoardSvg,
  removeElements,
  resetBoardView,
  zoomBoard,
} from '../engines/graph/graphEngine.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { loadSetting, saveSetting } from '../utils/storage.js';
import { prettyNumber } from '../utils/expressionUtils.js';
import jsxCss from '../styles/vendor/jsxgraph.css?raw';

const DEFAULT_SETTINGS = { grid: true, axes: true, axisLabels: true, thickness: 2.6 };
const DEFAULT_BBOX = [-10, 10, 10, -10];

/**
 * The complete Graphing Calculator page.
 */
export default function GraphingCalculatorPage({ workspaceMode = 'graphing' }) {
  const { t } = useLanguage();

  const { theme } = useTheme();

  const {
    expressions,
    addExpression,
    updateExpression,
    removeExpression,
    duplicateExpression,
    moveExpression,
    restored,
    restoredBBox,
    colorFor,
  } = useExpressions();
  const { history, pushHistory, clearHistory } = useExpressionHistory();
  const { saveViewport } = useSavedViewport();

  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...(loadSetting('graph-settings', {}) || {}),
  }));
  const [markers, setMarkers] = useState([]);
  const [analysisLimits, setAnalysisLimits] = useState({});
  const [geometryMode, setGeometryMode] = useState('select');
  const [geometryObjects, setGeometryObjects] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const boardRef = useRef(null);
  const stageRef = useRef(null);
  const canvasContainerRef = useRef(null);
  const pendingPointsRef = useRef([]);
  const geomElementsRef = useRef(new Map());
  const geomCounterRef = useRef({ point: 0, segment: 0, line: 0, circle: 0, measure: 0, polygon: 0 });

  const [viewport, setViewport] = useState({ xMin: -10, xMax: 10, yMin: -10, yMax: 10 });

  /* ---------- parsing (only when sources change) ---------- */
  const sourceKey = expressions.map((e) => e.source).join('\u0000');
  const parsedById = useMemo(() => {
    const map = {};
    for (const row of expressions) {
      map[row.id] = parseExpression(row.source);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey]);

  /* ---------- settings persistence ---------- */
  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSetting('graph-settings', next);
      return next;
    });
  }, []);

  /* ---------- viewport ---------- */
  const handleViewport = useCallback(
    (vp) => {
      setViewport(vp);
      saveViewport([vp.xMin, vp.yMax, vp.xMax, vp.yMin]);
    },
    [saveViewport]
  );

  /* ---------- expression commit (history) ---------- */
  const commitExpression = useCallback(
    (source) => {
      if (source?.trim()) pushHistory(source.trim());
    },
    [pushHistory]
  );

  const addBlank = useCallback(() => {
    commitExpression();
    addExpression('');
    // Focus the new row's input after it mounts.
    setTimeout(() => {
      const inputs = document.querySelectorAll('.expr-list [data-ready], .expr-list .mf-fallback');
      const last = inputs[inputs.length - 1];
      if (last) {
        const target = last.matches?.('input') ? last : last.querySelector?.('math-field');
        target?.focus?.();
      }
    }, 120);
  }, [addExpression, commitExpression]);

  /* ---------- geometry: close an open polygon ---------- */
  const finishPolygon = useCallback(() => {
    const board = boardRef.current;
    const pending = pendingPointsRef.current;
    if (!board || pending.length < 3) {
      pendingPointsRef.current = [];
      return;
    }
    geomCounterRef.current.polygon += 1;
    const label = `G${geomCounterRef.current.polygon}`;
    const els = addPolygon(board, pending.slice());
    const id = `geo-${Date.now()}`;
    geomElementsRef.current.set(id, els);
    setGeometryObjects((list) => [
      ...list,
      { id, type: 'polygon', label, vertices: pending.length },
    ]);
    pendingPointsRef.current = [];
    board.update();
  }, []);

  /* ---------- keyboard shortcuts ---------- */
  useEffect(() => {
    const onKey = (e) => {
      const active = document.activeElement;
      const rowEl = active?.closest?.('[data-row-id]');
      const rowId = rowEl?.getAttribute('data-row-id');

      if (e.altKey && e.key === 'Delete' && rowId) {
        e.preventDefault();
        removeExpression(rowId);
      } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && rowId) {
        e.preventDefault();
        moveExpression(rowId, e.key === 'ArrowUp' ? -1 : 1);
      } else if (e.key === 'Enter' && geometryMode === 'polygon') {
        const inField = active?.matches?.('input, textarea, math-field, [contenteditable="true"]');
        if (!inField && pendingPointsRef.current.length >= 3) {
          e.preventDefault();
          finishPolygon();
        }
      } else if (e.key === 'Escape') {
        setSettingsOpen(false);
        if (pendingPointsRef.current.length) pendingPointsRef.current = [];
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [removeExpression, moveExpression, geometryMode, finishPolygon]);

  /* ---------- toolbar actions ---------- */
  const onZoomIn = () => boardRef.current && zoomBoard(boardRef.current, 1 / 1.25);
  const onZoomOut = () => boardRef.current && zoomBoard(boardRef.current, 1.25);
  const onReset = () => boardRef.current && resetBoardView(boardRef.current, restoredBBox ?? DEFAULT_BBOX);

  const onExportPng = () => boardRef.current && exportBoardPng(boardRef.current, jsxCss);
  const onExportSvg = () => boardRef.current && exportBoardSvg(boardRef.current, jsxCss);


  /* ---------- geometry tools ---------- */
  const deleteGeometryObject = useCallback((id) => {
    const board = boardRef.current;
    const els = geomElementsRef.current.get(id);
    if (board && els) removeElements(board, els);
    geomElementsRef.current.delete(id);
    setGeometryObjects((list) => list.filter((o) => o.id !== id));
  }, []);

  const clearGeometry = useCallback(() => {
    const board = boardRef.current;
    for (const els of geomElementsRef.current.values()) {
      if (board) removeElements(board, els);
    }
    geomElementsRef.current.clear();
    pendingPointsRef.current = [];
    setGeometryObjects([]);
  }, []);

  const handleBoardClick = useCallback(
    (x, y) => {
      const board = boardRef.current;
      if (!board || geometryMode === 'select') return;

      const snap = (v) => Math.round(v * 100) / 100;

      if (geometryMode === 'point') {
        geomCounterRef.current.point += 1;
        const label = `P${geomCounterRef.current.point}`;
        const el = addPoint(board, snap(x), snap(y), { name: label });
        const id = `geo-${Date.now()}`;
        geomElementsRef.current.set(id, [el]);
        setGeometryObjects((list) => [...list, { id, type: 'point', label }]);
        return;
      }

      const pending = pendingPointsRef.current;

      // Polygon: accumulate vertices; clicking near the first one closes it.
      if (geometryMode === 'polygon') {
        const first = pending[0];
        if (first && pending.length >= 3 && Math.hypot(x - first[0], y - first[1]) < 0.6) {
          finishPolygon();
          return;
        }
        pending.push([snap(x), snap(y)]);
        return;
      }

      pending.push([snap(x), snap(y)]);
      if (pending.length < 2) return;

      const [a, b] = pending.splice(0, 2);
      const id = `geo-${Date.now()}`;
      const els = [];

      if (geometryMode === 'segment') {
        geomCounterRef.current.segment += 1;
        const label = `S${geomCounterRef.current.segment}`;
        const p1 = addPoint(board, a[0], a[1], {});
        const p2 = addPoint(board, b[0], b[1], {});
        const segment = addSegment(board, p1, p2);
        els.push(p1, p2, segment);
        geomElementsRef.current.set(id, els);
        setGeometryObjects((list) => [...list, { id, type: 'segment', label }]);
      } else if (geometryMode === 'line') {
        geomCounterRef.current.line += 1;
        const label = `L${geomCounterRef.current.line}`;
        const p1 = addPoint(board, a[0], a[1], {});
        const p2 = addPoint(board, b[0], b[1], {});
        els.push(p1, p2, addLine(board, p1, p2));
        geomElementsRef.current.set(id, els);
        setGeometryObjects((list) => [...list, { id, type: 'line', label }]);
      } else if (geometryMode === 'circle') {
        geomCounterRef.current.circle += 1;
        const label = `C${geomCounterRef.current.circle}`;
        const center = addPoint(board, a[0], a[1], {});
        const through = addPoint(board, b[0], b[1], {});
        els.push(center, through, addCircle(board, center, through));
        geomElementsRef.current.set(id, els);
        setGeometryObjects((list) => [...list, { id, type: 'circle', label }]);
      } else if (geometryMode === 'measure') {
        geomCounterRef.current.measure += 1;
        const label = `M${geomCounterRef.current.measure}`;
        const distance = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const slope = b[0] === a[0] ? Infinity : (b[1] - a[1]) / (b[0] - a[0]);
        const p1 = addPoint(board, a[0], a[1], {});
        const p2 = addPoint(board, b[0], b[1], {});
        const seg = addSegment(board, p1, p2);
        const text = addBoardText(
          board,
          [(a[0] + b[0]) / 2 + 0.2, (a[1] + b[1]) / 2 + 0.2],
          `d = ${prettyNumber(distance)}`
        );
        els.push(p1, p2, seg, text);
        geomElementsRef.current.set(id, els);
        setGeometryObjects((list) => [
          ...list,
          {
            id,
            type: 'measure',
            label,
            distance,
            slope,
            points: [a, b],
          },
        ]);
      }
      board.update();
    },
    [geometryMode]
  );

  /* ---------- layout ---------- */
  return (
    <div className="calculator-page">
      <main className="calculator-layout">
        <aside className="calculator-sidebar">
          {workspaceMode !== 'geometry' && <ExpressionPanel
            expressions={expressions}
            parsedById={parsedById}
            colorFor={colorFor}
            onAdd={addBlank}
            onCommit={commitExpression}
            onUpdate={updateExpression}
            onToggleVisible={(id) => {
              const row = expressions.find((r) => r.id === id);
              if (row) updateExpression(id, { visible: !row.visible });
            }}
            onDelete={removeExpression}
            onDuplicate={duplicateExpression}
            onMove={moveExpression}
            onParamChange={(id, name, value) => {
              const row = expressions.find((r) => r.id === id);
              if (row) updateExpression(id, { params: { ...row.params, [name]: value } });
            }}
            onTRangeChange={(id, key, value) => {
              const row = expressions.find((r) => r.id === id);
              if (!row) return;
              const range = row.tRange ?? parsedById[id]?.tRange ?? [-10, 10];
              if (key === 'tMin') {
                updateExpression(id, { tRange: [value, range[1]] });
              } else if (key === 'tMax') {
                updateExpression(id, { tRange: [range[0], value] });
              }
            }}
            onRestoreHistory={(src) => addExpression(src)}
            history={history}
            onClearHistory={clearHistory}
            restored={restored}
          />}

          {settingsOpen && (
            <GraphSettings
              settings={settings}
              onChange={updateSettings}
              onClose={() => setSettingsOpen(false)}
            />
          )}

          {workspaceMode === 'geometry' && <GeometryPanel
            mode={geometryMode}
            onModeChange={(m) => {
              pendingPointsRef.current = [];
              setGeometryMode(m);
            }}
            objects={geometryObjects}
            onClear={clearGeometry}
            onDeleteObject={deleteGeometryObject}
          />}

          {workspaceMode === 'analysis' && <AnalysisPanel
            rows={expressions}
            parsedById={parsedById}
            viewport={viewport}
            onMarkers={setMarkers}
            onLimits={(id, value) => setAnalysisLimits((prev) => ({ ...prev, [id]: value }))}
            analysisLimits={analysisLimits}
          />}
        </aside>

        <section className="calculator-graph">
          <header className="graph-head">
            <div>
              <h1 className="graph-title">{workspaceMode === 'analysis' ? t('calculator.analysis.title') : workspaceMode === 'geometry' ? t('calculator.geometry.title') : t('calculator.title')}</h1>
              <p className="graph-subtitle">{workspaceMode === 'analysis' ? t('calculator.analysis.pageSubtitle') : workspaceMode === 'geometry' ? t('calculator.geometry.pageSubtitle') : t('calculator.subtitle')}</p>
            </div>
          </header>

          <GraphToolbar
            onZoomIn={onZoomIn}
            onZoomOut={onZoomOut}
            onReset={onReset}
            onToggleGrid={() => updateSettings({ grid: !settings.grid })}
            onToggleAxes={() => updateSettings({ axes: !settings.axes })}
            onExportPng={onExportPng}
            onExportSvg={onExportSvg}
            settings={settings}
            settingsOpen={settingsOpen}
            onToggleSettings={() => setSettingsOpen((v) => !v)}
          />

          <div className="graph-stage" ref={stageRef}>
            <GraphCanvas
              boardRef={boardRef}
              containerRef={canvasContainerRef}
              expressions={workspaceMode === 'geometry' ? [] : expressions}
              parsedById={workspaceMode === 'geometry' ? {} : parsedById}
              colorFor={colorFor}
              settings={settings}
              themeId={theme}
              markers={markers}
              geometryMode={geometryMode}
              onBoardClick={handleBoardClick}
              onViewport={handleViewport}
              initialBBox={restoredBBox ?? DEFAULT_BBOX}
              analysisLimits={analysisLimits}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

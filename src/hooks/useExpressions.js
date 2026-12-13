/**
 * Graphing-calculator expression list state with local persistence.
 * The list of rows (source, color, visibility, parameter values, ranges)
 * is saved to localStorage and restored on the next visit.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadSetting, saveSetting } from '../utils/storage.js';
import { graphColorForIndex } from '../utils/expressionUtils.js';

const SESSION_KEY = 'graph-session';
const HISTORY_KEY = 'graph-history';
const HISTORY_LIMIT = 40;

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `expr-${Date.now().toString(36)}-${idCounter}`;
}

function nextColorIndex(rows) {
  const used = new Set(rows.map((row) => row.colorIndex));
  for (let index = 0; index < 20; index += 1) {
    if (!used.has(index)) return index;
  }
  return rows.length;
}

function makeRow(source = '', index = 0, extra = {}) {
  return {
    id: nextId(),
    source,
    visible: true,
    colorIndex: index,
    params: {},
    tRange: null,
    ...extra,
  };
}

function readSession() {
  const data = loadSetting(SESSION_KEY, null);
  if (!data || !Array.isArray(data.expressions)) return null;
  return {
    expressions: data.expressions
      .filter((e) => e && typeof e.source === 'string')
      .map((e, i) => makeRow(e.source, i, {
        id: nextId(),
        visible: e.visible !== false,
        colorIndex: Number.isInteger(e.colorIndex) ? e.colorIndex : i,
        params: e.params && typeof e.params === 'object' ? e.params : {},
        tRange: Array.isArray(e.tRange) && e.tRange.length === 2 ? e.tRange.map(Number) : null,
      })),
    bbox: Array.isArray(data.bbox) ? data.bbox.map(Number) : null,
  };
}

export function useExpressions() {
  const initial = useMemo(() => readSession(), []);
  const [expressions, setExpressions] = useState(() =>
    initial?.expressions?.length ? initial.expressions : [makeRow('', 0)]
  );
  const [restored, setRestored] = useState(() => !!(initial?.expressions?.length));
  const restoredBBox = initial?.bbox ?? null;

  // Persist the session whenever it changes (keeping any saved viewport).
  useEffect(() => {
    const data = loadSetting(SESSION_KEY, {});
    saveSetting(SESSION_KEY, {
      expressions: expressions.map(({ id, ...rest }) => rest),
      bbox: data?.bbox ?? null,
    });
  }, [expressions]);

  const addExpression = useCallback((source = '') => {
    setExpressions((list) => [...list, makeRow(source, nextColorIndex(list))]);
  }, []);

  const updateExpression = useCallback((id, patch) => {
    setExpressions((list) => list.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }, []);

  const removeExpression = useCallback((id) => {
    setExpressions((list) => (list.length <= 1 ? [makeRow('', 0)] : list.filter((row) => row.id !== id)));
  }, []);

  const duplicateExpression = useCallback((id) => {
    setExpressions((list) => {
      const idx = list.findIndex((row) => row.id === id);
      if (idx === -1) return list;
      const copy = makeRow(list[idx].source, nextColorIndex(list), {
        visible: list[idx].visible,
        params: { ...list[idx].params },
        tRange: list[idx].tRange ? [...list[idx].tRange] : null,
      });
      const next = [...list];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }, []);

  const moveExpression = useCallback((id, direction) => {
    setExpressions((list) => {
      const idx = list.findIndex((row) => row.id === id);
      const target = idx + direction;
      if (idx === -1 || target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }, []);

  return {
    expressions,
    setExpressions,
    addExpression,
    updateExpression,
    removeExpression,
    duplicateExpression,
    moveExpression,
    restored,
    clearRestoredFlag: () => setRestored(false),
    restoredBBox,
    colorFor: (row, index) => graphColorForIndex(row.colorIndex ?? index),
  };
}

/** Recent-expression history (graphing calculator). */
export function useExpressionHistory() {
  const [history, setHistory] = useState(() => loadSetting(HISTORY_KEY, []));

  const pushHistory = useCallback((source) => {
    if (!source || !source.trim()) return;
    setHistory((prev) => {
      const next = [source.trim(), ...prev.filter((s) => s !== source.trim())].slice(0, HISTORY_LIMIT);
      saveSetting(HISTORY_KEY, next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    saveSetting(HISTORY_KEY, []);
    setHistory([]);
  }, []);

  return { history, pushHistory, clearHistory };
}

/** Save the current graph viewport alongside the session. */
export function useSavedViewport() {
  const viewportRef = useRef(null);

  const saveViewport = useCallback((bbox) => {
    viewportRef.current = bbox;
    const data = loadSetting(SESSION_KEY, {});
    saveSetting(SESSION_KEY, { ...data, bbox });
  }, []);

  return { saveViewport };
}

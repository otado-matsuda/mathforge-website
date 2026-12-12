/**
 * Generic calculation-history hook backed by localStorage.
 * Used by the scientific calculator (and reusable elsewhere).
 */
import { useCallback, useState } from 'react';
import { loadSetting, saveSetting } from '../utils/storage.js';

const LIMIT = 60;

export default function useCalculatorHistory(storageKey) {
  const [history, setHistory] = useState(() => {
    const data = loadSetting(storageKey, []);
    return Array.isArray(data) ? data : [];
  });

  const push = useCallback(
    (entry) => {
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, LIMIT);
        saveSetting(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const clear = useCallback(() => {
    saveSetting(storageKey, []);
    setHistory([]);
  }, [storageKey]);

  return { history, push, clear };
}

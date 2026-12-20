import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SciDisplay from '../components/scientific/SciDisplay.jsx';
import SciKeypad from '../components/scientific/SciKeypad.jsx';
import SciHistory from '../components/scientific/SciHistory.jsx';
import { evaluateScientific } from '../engines/math/scientificEngine.js';
import { toLatex } from '../engines/math/symbolicEngine.js';
import useCalculatorHistory from '../hooks/useCalculatorHistory.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { loadSetting, saveSetting } from '../utils/storage.js';

/**
 * The complete Scientific Calculator page.
 */
export default function ScientificCalculatorPage() {
  const { t } = useLanguage();
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState(null); // { text, isError }
  const [angleMode, setAngleMode] = useState(() => loadSetting('sci-angle-mode', 'RAD'));
  const { history, push, clear } = useCalculatorHistory('sci-history');
  const inputRef = useRef(null);
  const ansRef = useRef(0);

  useEffect(() => {
    saveSetting('sci-angle-mode', angleMode);
  }, [angleMode]);

  /* ---------- live LaTeX preview ---------- */
  const previewTex = useMemo(() => {
    if (!expression.trim()) return null;
    return toLatex(expression);
  }, [expression]);

  /* ---------- editing helpers ---------- */
  const insertAtCaret = useCallback((text) => {
    const input = inputRef.current;
    if (!input) {
      setExpression((e) => e + text);
      return;
    }
    const start = input.selectionStart ?? expression.length;
    const end = input.selectionEnd ?? expression.length;

    // Automatically pair parentheses and keep the caret inside.
    if (text === ')' && expression[start] === ')' && start === end) {
      requestAnimationFrame(() => {
        input.setSelectionRange(start + 1, start + 1);
        input.focus();
      });
      return;
    }
    const insertion = text === '(' ? '()' : text.endsWith('(') ? `${text})` : text;
    const caretOffset = text === '(' ? 1 : text.endsWith('(') ? text.length : insertion.length;
    const next = expression.slice(0, start) + insertion + expression.slice(end);
    setExpression(next);
    requestAnimationFrame(() => {
      const pos = start + caretOffset;
      input.setSelectionRange(pos, pos);
      input.focus();
    });
  }, [expression]);

  const backspace = useCallback(() => {
    const input = inputRef.current;
    if (input && (input.selectionStart ?? 0) !== (input.selectionEnd ?? 0)) {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      setExpression(expression.slice(0, start) + expression.slice(end));
      requestAnimationFrame(() => input.setSelectionRange(start, start));
      return;
    }
    setExpression((e) => e.slice(0, -1));
  }, [expression]);

  const clearAll = useCallback(() => {
    setExpression('');
    setResult(null);
    inputRef.current?.focus();
  }, []);

  /* ---------- calculations ---------- */
  const calculate = useCallback(() => {
    if (!expression.trim()) return;
    const res = evaluateScientific(expression, { angleMode, ans: ansRef.current });
    if (res.ok) {
      ansRef.current = res.value;
      setResult({ text: res.formatted, isError: false });
      push({ expr: expression, result: res.formatted });
    } else {
      setResult({ text: t(`scientific.error.${res.error}`), isError: true });
    }
  }, [expression, angleMode, push, t]);

  // Recalculate valid expressions as the user types. Invalid/incomplete
  // intermediate input clears the preview instead of showing a stale result.
  useEffect(() => {
    if (!expression.trim()) {
      setResult(null);
      return;
    }
    const res = evaluateScientific(expression, { angleMode, ans: ansRef.current });
    if (res.ok) {
      // Live preview must not change ANS. ANS is updated only after an
      // explicit calculation in calculate(), so typing `ans + 1` uses the
      // last confirmed result rather than the preview being typed now.
      setResult({ text: res.formatted, isError: false });
    } else {
      setResult(null);
    }
  }, [expression, angleMode]);

  /* ---------- special actions ---------- */
  const runAction = useCallback(
    (action) => {
      switch (action) {
        case 'equals':
          calculate();
          break;
        case 'clear':
          clearAll();
          break;
        case 'backspace':
          backspace();
          break;
        case 'ans':
          insertAtCaret(String(ansRef.current ?? 0));
          break;
        case 'reciprocal':
          setExpression((e) => (e.trim() ? `1/(${e})` : '1/('));
          break;
        case 'sign': {
          const m = expression.match(/(\d*\.?\d+)$/);
          if (!m) {
            setExpression((e) => `${e}-`);
            break;
          }
          const numStart = expression.length - m[0].length;
          const before = expression[numStart - 1];
          const before2 = expression[numStart - 2];
          if (before === '-' && (numStart - 1 === 0 || '(+-*/^(,'.includes(before2 ?? '('))) {
            setExpression(expression.slice(0, numStart - 1) + m[0]);
          } else {
            setExpression(expression.slice(0, numStart) + '-' + m[0]);
          }
          break;
        }
        default:
          break;
      }
    },
    [calculate, clearAll, backspace, insertAtCaret, expression]
  );

  /* ---------- keyboard support ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const isOwnInput = target === inputRef.current;
      const inForeignField =
        !isOwnInput &&
        (target.matches?.('input, textarea, select, [contenteditable="true"]') ||
          target.tagName === 'MATH-FIELD');

      if (isOwnInput) {
        // Ordinary text editing happens natively; only confirm / clear here.
        if (e.key === '(') {
          e.preventDefault();
          insertAtCaret('(');
        } else if (e.key === ')') {
          e.preventDefault();
          insertAtCaret(')');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          calculate();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          clearAll();
        }
        return;
      }
      if (inForeignField) return;

      if (/^[0-9]$/.test(e.key) || ['+', '-', '*', '/', '(', ')', '.', '^', '%', '!'].includes(e.key)) {
        e.preventDefault();
        insertAtCaret(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calculate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        clearAll();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [calculate, clearAll, backspace, insertAtCaret]);

  const reuseHistory = useCallback((item) => {
    setExpression(item.expr);
    setResult({ text: item.result, isError: false });
    inputRef.current?.focus();
  }, []);

  return (
    <div className="sci-page">
      <main className="sci-main">
        <header className="sci-head">
          <h1 className="sci-title">{t('scientific.title')}</h1>
          <p className="sci-subtitle">{t('scientific.subtitle')}</p>
        </header>

        <div className="sci-body">
          <div className="sci-workspace">
            <SciDisplay
              expression={expression}
              onChange={setExpression}
              inputRef={inputRef}
              resultText={result?.text}
              resultIsError={result?.isError}
              previewTex={previewTex}
              angleMode={angleMode}
              onAngleModeChange={setAngleMode}
            />

            <SciKeypad onInsert={insertAtCaret} onAction={runAction} />

            <p className="sci-kbd-hint">{t('scientific.keyboardHint')}</p>
          </div>

          <SciHistory history={history} onReuse={reuseHistory} onClear={clear} />
        </div>
      </main>
    </div>
  );
}

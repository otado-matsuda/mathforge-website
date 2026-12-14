import { useEffect, useRef } from 'react';
import ExpressionRow from './ExpressionRow.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

/**
 * The expression panel: list of expression rows plus add / history controls.
 */
export default function ExpressionPanel({
  expressions,
  parsedById,
  colorFor,
  onAdd,
  onCommit,
  onUpdate,
  onToggleVisible,
  onDelete,
  onDuplicate,
  onMove,
  onParamChange,
  onTRangeChange,
  onRestoreHistory,
  history,
  onClearHistory,
  restored,
}) {
  const { t, lang } = useLanguage();
  const listRef = useRef(null);

  // Global shortcut: Escape removes focus from inputs.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        const active = document.activeElement;
        if (active && listRef.current?.contains(active)) active.blur();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <section className="expr-panel" aria-label={t('calculator.expressionPanel')}>
      <header className="expr-panel-head">
        <h2 className="panel-title">{t('calculator.expressionPanel')}</h2>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onAdd()}>
          + {t('calculator.addExpression')}
        </button>
      </header>

      {restored && (
        <div className="panel-note" role="status">
          {t('calculator.history.restored')}
        </div>
      )}

      <ul className="expr-list" ref={listRef}>
        {expressions.map((row, index) => (
          <ExpressionRow
            key={row.id}
            row={row}
            index={index}
            total={expressions.length}
            parsed={parsedById[row.id]}
            color={row.colorOverride ?? colorFor(row, index)}
            onChange={(source) => onUpdate(row.id, { source })}
            onToggleVisible={() => onToggleVisible(row.id)}
            onDelete={() => onDelete(row.id)}
            onDuplicate={() => onDuplicate(row.id)}
            onMove={(dir) => onMove(row.id, dir)}
            onColorChange={(c) => onUpdate(row.id, { colorOverride: c })}
            onParamChange={(name, value) => onParamChange(row.id, name, value)}
            onTRangeChange={(key, value) => onTRangeChange(row.id, key, value)}
            onCommit={onCommit}
          />
        ))}
      </ul>

      <details className="expr-hints trig-hints">
        <summary>{lang === 'fa' ? 'توابع مثلثاتی' : 'Trigonometric functions'}</summary>
        <p>{lang === 'fa' ? 'توابع مثلثاتی با ورودی رادیان محاسبه می‌شوند. برای درجه از (x*pi/180) استفاده کن.' : 'Trigonometric inputs use radians. Convert degrees with (x*pi/180).'}</p>
        <ul>
          <li><code>sin(x)</code> · <code>cos(x)</code> · <code>tan(x)</code></li>
          <li><code>asin(x)</code> · <code>acos(x)</code> · <code>atan(x)</code></li>
          <li><code>sec(x)</code> · <code>csc(x)</code> · <code>cot(x)</code></li>
        </ul>
        <p className="math-ltr" dir="ltr">{'Example: y = sin(x), y = 2*cos(3*x), y = tan(x)'}</p>
      </details>

      {expressions.every((r) => !r.source.trim()) && (
        <p className="panel-empty">{t('calculator.emptyPanel')}</p>
      )}

      {history?.length > 0 && (
        <div className="expr-history">
          <div className="expr-history-head">
            <span className="panel-subtitle">{t('calculator.history.recent')}</span>
            <button type="button" className="link-btn" onClick={onClearHistory}>
              {t('calculator.history.clear')}
            </button>
          </div>
          <ul className="expr-history-list">
            {history.slice(0, 8).map((src, i) => (
              <li key={`${src}-${i}`}>
                <button
                  type="button"
                  className="history-chip math-ltr"
                  dir="ltr"
                  onClick={() => onRestoreHistory(src)}
                >
                  {src}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="expr-hints">
        <summary>{t('calculator.hints.title')}</summary>
        <ul>
          <li><kbd>Enter</kbd> — {t('calculator.hints.enter')}</li>
          <li><kbd>Esc</kbd> — {t('calculator.hints.escape')}</li>
          <li><kbd>Ctrl</kbd>+<kbd>Del</kbd> — {t('calculator.hints.deleteRow')}</li>
          <li><kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> — {t('calculator.hints.navigate')}</li>
        </ul>
      </details>
    </section>
  );
}

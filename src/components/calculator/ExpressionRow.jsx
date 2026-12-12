import { useRef, useState } from 'react';
import MathFieldInput from './MathFieldInput.jsx';
import ParameterSlider from './ParameterSlider.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { prettyNumber } from '../../utils/expressionUtils.js';
import { graphPalette } from '../../engines/graph/graphEngine.js';

/**
 * One editable expression row: color, visibility, actions, math input,
 * auto-detected parameter sliders, and inline error display.
 */
export default function ExpressionRow({
  row,
  index,
  total,
  parsed,
  color,
  onChange,
  onToggleVisible,
  onDelete,
  onDuplicate,
  onMove,
  onColorChange,
  onParamChange,
  onTRangeChange,
  onCommit,
}) {
  const { t } = useLanguage();
  const [colorOpen, setColorOpen] = useState(false);
  const colorRef = useRef(null);

  const errorText = parsed?.error
    ? {
        empty: null,
        parse: t('calculator.errors.parse'),
        eval: t('calculator.errors.eval'),
      }[parsed.error.kind] ?? t('calculator.errors.unknown')
    : null;

  const kindLabel = parsed && !parsed.error ? t(`calculator.type.${parsed.kind}`) : null;

  return (
    <li className={`expr-row ${parsed?.error ? 'has-error' : ''}`} data-row-id={row.id}>
      <div className="expr-row-main">
        <button
          ref={colorRef}
          type="button"
          className="expr-color-btn"
          style={{ background: color }}
          aria-label={t('calculator.color')}
          title={t('calculator.color')}
          onClick={() => setColorOpen((v) => !v)}
        >
          <span className="expr-color-dot" />
        </button>

        {colorOpen && (
          <div className="color-popover" role="listbox" aria-label={t('calculator.color')}>
            {graphPalette().map((c, i) => (
              <button
                key={i}
                type="button"
                role="option"
                aria-selected={c === color}
                className="color-swatch"
                style={{ background: c }}
                onClick={() => {
                  onColorChange(c);
                  setColorOpen(false);
                }}
              />
            ))}
          </div>
        )}

        <div className="expr-input-wrap">
          <MathFieldInput
            value={row.source}
            onChange={(next) => onChange(next)}
            onEnter={() => onCommit?.(row.source)}
            placeholder={t('calculator.expressionPlaceholder')}
            ariaLabel={`${t('calculator.expressionLabel')} ${index + 1}`}
            id={`expr-input-${row.id}`}
          />
        </div>

        <div className="expr-row-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={row.visible ? t('calculator.hide') : t('calculator.show')}
            title={row.visible ? t('calculator.hide') : t('calculator.show')}
            onClick={onToggleVisible}
          >
            {row.visible ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 4l16 16M9.9 5.2A10 10 0 0 1 22 12a17 17 0 0 1-3.2 3.9M6.1 6.9A16 16 0 0 0 2 12s3.5 7 10 7c1.5 0 2.8-.3 4-.8" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={t('calculator.duplicate')}
            title={t('calculator.duplicate')}
            onClick={onDuplicate}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="9" y="9" width="12" height="12" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={t('calculator.moveUp')}
            title={t('calculator.moveUp')}
            onClick={() => onMove(-1)}
            disabled={index <= 0}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={t('calculator.moveDown')}
            title={t('calculator.moveDown')}
            onClick={() => onMove(1)}
            disabled={index >= total - 1}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 5v14M19 12l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            className="icon-btn danger"
            aria-label={t('calculator.delete')}
            title={t('calculator.delete')}
            onClick={onDelete}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="expr-row-meta">
        {kindLabel && <span className="badge">{kindLabel}</span>}
        {errorText && <span className="expr-error">{errorText}</span>}
      </div>

      {parsed && !parsed.error && parsed.params?.length > 0 && (
        <div className="expr-params">
          {parsed.params.map((p) => (
            <ParameterSlider
              key={p}
              name={p}
              value={row.params?.[p] ?? parsed.paramDefaults?.[p] ?? 1}
              onChange={(v) => onParamChange(p, v)}
            />
          ))}
        </div>
      )}

      {parsed && !parsed.error && (parsed.kind === 'parametric' || parsed.kind === 'polar') && (
        <div className="expr-range">
          <span className="expr-range-label">{t('calculator.range')}</span>
          <span className="expr-range-field">
            <label>
              {t('calculator.rangeFrom')}{' '}
              <input
                type="number"
                step="0.5"
                value={row.tRange?.[0] ?? parsed.tRange?.[0] ?? 0}
                onChange={(e) => onTRangeChange('tMin', parseFloat(e.target.value))}
              />
            </label>
            <label>
              {t('calculator.rangeTo')}{' '}
              <input
                type="number"
                step="0.5"
                value={row.tRange?.[1] ?? parsed.tRange?.[1] ?? 1}
                onChange={(e) => onTRangeChange('tMax', parseFloat(e.target.value))}
              />
            </label>
          </span>
        </div>
      )}
    </li>
  );
}

import { useLanguage } from '../../context/LanguageContext.jsx';
import { prettyNumber } from '../../utils/expressionUtils.js';

/**
 * A slider for one detected parameter. Updates the graph immediately.
 */
export default function ParameterSlider({ name, value, onChange, min = -10, max = 10, step = 0.1 }) {
  const { t } = useLanguage();

  return (
    <div className="param-slider">
      <div className="param-slider-head">
        <span className="param-name math-ltr" dir="ltr">{name}</span>
        <input
          type="number"
          className="param-number"
          value={Number.isFinite(value) ? value : ''}
          step={step}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (Number.isFinite(v)) onChange(v);
          }}
          aria-label={`${name} = ${prettyNumber(value)}`}
        />
        <button
          type="button"
          className="param-reset"
          title={t('calculator.resetParameter')}
          aria-label={`${t('calculator.resetParameter')} ${name}`}
          onClick={() => onChange(1)}
        >
          ↺
        </button>
      </div>
      <input
        type="range"
        className="param-range"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : 1}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={name}
      />
    </div>
  );
}

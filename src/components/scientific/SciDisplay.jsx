import KaTeXView from '../shared/KaTeXView.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

/**
 * Scientific calculator display: editable expression line,
 * live KaTeX preview of the parsed expression, and the result line.
 */
export default function SciDisplay({
  expression,
  onChange,
  inputRef,
  resultText,
  resultIsError,
  previewTex,
  angleMode,
  onAngleModeChange,
}) {
  const { t } = useLanguage();

  return (
    <div className="sci-display">
      <div className="sci-display-head">
        <span className="panel-subtitle">{t('scientific.expression')}</span>
        <div className="sci-angle" role="group" aria-label={t('scientific.angleMode')}>
          <button
            type="button"
            className={`sci-angle-btn ${angleMode === 'DEG' ? 'active' : ''}`}
            aria-pressed={angleMode === 'DEG'}
            onClick={() => onAngleModeChange('DEG')}
          >
            {t('scientific.deg')}
          </button>
          <button
            type="button"
            className={`sci-angle-btn ${angleMode === 'RAD' ? 'active' : ''}`}
            aria-pressed={angleMode === 'RAD'}
            onClick={() => onAngleModeChange('RAD')}
          >
            {t('scientific.rad')}
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="text"
        className="sci-input math-ltr"
        dir="ltr"
        spellCheck="false"
        autoComplete="off"
        value={expression}
        placeholder={t('scientific.placeholder')}
        aria-label={t('scientific.expression')}
        onChange={(e) => onChange(e.target.value)}
      />

      <div className="sci-preview math-ltr" dir="ltr" aria-hidden="true">
        {previewTex ? <KaTeXView tex={previewTex} /> : '\u00A0'}
      </div>

      <div className={`sci-result ${resultIsError ? 'error' : ''}`}>
        <span className="panel-subtitle">{t('scientific.result')}</span>
        <span className="sci-result-value math-ltr" dir="ltr">
          {resultText ?? '\u00A0'}
        </span>
      </div>
    </div>
  );
}

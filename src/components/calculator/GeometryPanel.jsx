import { useLanguage } from '../../context/LanguageContext.jsx';
import { prettyNumber } from '../../utils/expressionUtils.js';

const MODES = ['select', 'point', 'segment', 'line', 'circle', 'polygon', 'measure'];

/**
 * Geometry tools: choose a tool, click the graph to construct objects.
 * Objects (and measurements) are listed with delete controls.
 */
export default function GeometryPanel({ mode, onModeChange, objects, onClear, onDeleteObject }) {
  const { t } = useLanguage();

  return (
    <section className="geometry-panel" id="geometry">
      <h2 className="panel-title">{t('calculator.geometry.title')}</h2>

      <div className="geometry-modes" role="toolbar" aria-label={t('calculator.geometry.title')}>
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            className={`geo-btn ${mode === m ? 'active' : ''}`}
            aria-pressed={mode === m}
            onClick={() => onModeChange(m)}
          >
            {t(`calculator.geometry.${m}`)}
          </button>
        ))}
      </div>

      <p className="panel-note">
        {mode === 'polygon'
          ? t('calculator.geometry.hintPolygon')
          : mode === 'select' || mode === 'point'
            ? t('calculator.geometry.hintSelect')
            : t('calculator.geometry.hintTwoPoints')}
      </p>

      <div className="geometry-objects-head">
        <span className="panel-subtitle">{t('calculator.geometry.objects')}</span>
        {objects.length > 0 && (
          <button type="button" className="link-btn" onClick={onClear}>
            {t('calculator.analysis.clear')}
          </button>
        )}
      </div>

      {objects.length === 0 ? (
        <p className="panel-empty">{t('calculator.geometry.empty')}</p>
      ) : (
        <ul className="geometry-list">
          {objects.map((obj) => (
            <li key={obj.id} className="geometry-item">
              <span className="geometry-item-label">
                {obj.label}
                {obj.type === 'measure' && (
                  <span className="geometry-measure math-ltr" dir="ltr">
                    {t('calculator.geometry.distance')} = {prettyNumber(obj.distance)} ·{' '}
                    {t('calculator.geometry.slope')} = {prettyNumber(obj.slope)}
                  </span>
                )}
              </span>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={t('calculator.geometry.delete')}
                title={t('calculator.geometry.delete')}
                onClick={() => onDeleteObject(obj.id)}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 7h16M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

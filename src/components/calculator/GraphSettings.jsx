import { useLanguage } from '../../context/LanguageContext.jsx';

/** Graph settings panel (grid, axes, labels, line thickness). */
export default function GraphSettings({ settings, onChange, onClose }) {
  const { t } = useLanguage();

  return (
    <div className="graph-settings" role="dialog" aria-label={t('calculator.settings.title')}>
      <div className="graph-settings-head">
        <span className="panel-subtitle">{t('calculator.settings.title')}</span>
        <button type="button" className="icon-btn" aria-label={t('calculator.settings.close')} onClick={onClose}>
          ✕
        </button>
      </div>

      <label className="switch-row">
        <input
          type="checkbox"
          checked={settings.grid !== false}
          onChange={(e) => onChange({ grid: e.target.checked })}
        />
        <span>{t('calculator.settings.showGrid')}</span>
      </label>

      <label className="switch-row">
        <input
          type="checkbox"
          checked={settings.axes !== false}
          onChange={(e) => onChange({ axes: e.target.checked })}
        />
        <span>{t('calculator.settings.showAxes')}</span>
      </label>

      <label className="switch-row">
        <input
          type="checkbox"
          checked={settings.axisLabels !== false}
          onChange={(e) => onChange({ axisLabels: e.target.checked })}
        />
        <span>{t('calculator.settings.axisLabels')}</span>
      </label>

      <label className="thickness-row">
        <span>{t('calculator.settings.lineThickness')}</span>
        <input
          type="range"
          min="1.2"
          max="5"
          step="0.2"
          value={settings.thickness ?? 2.6}
          onChange={(e) => onChange({ thickness: parseFloat(e.target.value) })}
        />
      </label>
    </div>
  );
}

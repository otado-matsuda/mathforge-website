import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';

/**
 * Graph toolbar: zoom, reset, grid, axes, settings, export, fullscreen.
 */
export default function GraphToolbar({
  onZoomIn,
  onZoomOut,
  onReset,
  onToggleGrid,
  onToggleAxes,
  onExportPng,
  onExportSvg,
  onFullscreen,
  settings,
  settingsOpen,
  onToggleSettings,
  fullscreenActive,
}) {
  const { t } = useLanguage();
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="graph-toolbar" role="toolbar" aria-label={t('calculator.toolbar.settings')}>
      <button type="button" className="tool-btn" onClick={onZoomIn} title={t('calculator.toolbar.zoomIn')} aria-label={t('calculator.toolbar.zoomIn')}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M11 8v6M8 11h6" strokeLinecap="round" /></svg>
      </button>
      <button type="button" className="tool-btn" onClick={onZoomOut} title={t('calculator.toolbar.zoomOut')} aria-label={t('calculator.toolbar.zoomOut')}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M8 11h6" strokeLinecap="round" /></svg>
      </button>
      <button type="button" className="tool-btn" onClick={onReset} title={t('calculator.toolbar.resetView')} aria-label={t('calculator.toolbar.resetView')}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>

      <span className="tool-sep" />

      <button
        type="button"
        className={`tool-btn toggle ${settings.grid ? 'active' : ''}`}
        onClick={onToggleGrid}
        title={t('calculator.toolbar.grid')}
        aria-label={t('calculator.toolbar.grid')}
        aria-pressed={settings.grid}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18" /></svg>
      </button>
      <button
        type="button"
        className={`tool-btn toggle ${settings.axes ? 'active' : ''}`}
        onClick={onToggleAxes}
        title={t('calculator.toolbar.axes')}
        aria-label={t('calculator.toolbar.axes')}
        aria-pressed={settings.axes}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 4v16h16M8 16l3-4 3 2 4-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>

      <span className="tool-sep" />

      <div className="tool-menu">
        <button
          type="button"
          className={`tool-btn ${exportOpen ? 'active' : ''}`}
          onClick={() => setExportOpen((v) => !v)}
          title={t('calculator.toolbar.export')}
          aria-label={t('calculator.toolbar.export')}
          aria-expanded={exportOpen}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        {exportOpen && (
          <div className="tool-popover" role="menu">
            <button type="button" role="menuitem" onClick={() => { onExportPng(); setExportOpen(false); }}>
              {t('calculator.export.png')}
            </button>
            <button type="button" role="menuitem" onClick={() => { onExportSvg(); setExportOpen(false); }}>
              {t('calculator.export.svg')}
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        className={`tool-btn ${settingsOpen ? 'active' : ''}`}
        onClick={onToggleSettings}
        title={t('calculator.toolbar.settings')}
        aria-label={t('calculator.toolbar.settings')}
        aria-expanded={settingsOpen}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" strokeLinecap="round" /></svg>
      </button>

      <button
        type="button"
        className="tool-btn"
        onClick={onFullscreen}
        title={fullscreenActive ? t('calculator.toolbar.exitFullscreen') : t('calculator.toolbar.fullscreen')}
        aria-label={t('calculator.toolbar.fullscreen')}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  );
}

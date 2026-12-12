import { useLanguage } from '../../context/LanguageContext.jsx';

/** Calculation history with reuse and clear. */
export default function SciHistory({ history, onReuse, onClear }) {
  const { t } = useLanguage();

  return (
    <section className="sci-history">
      <div className="sci-history-head">
        <h2 className="panel-title">{t('scientific.history')}</h2>
        {history.length > 0 && (
          <button type="button" className="link-btn" onClick={onClear}>
            {t('scientific.clearHistory')}
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="panel-empty">{t('scientific.historyEmpty')}</p>
      ) : (
        <ul className="sci-history-list">
          {history.map((item, i) => (
            <li key={i}>
              <button
                type="button"
                className="sci-history-item"
                onClick={() => onReuse(item)}
                title={t('scientific.reuse')}
              >
                <span className="sci-history-expr math-ltr" dir="ltr">{item.expr}</span>
                <span className="sci-history-res math-ltr" dir="ltr">= {item.result}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

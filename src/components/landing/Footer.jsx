import { Link } from 'react-router-dom';
import Logo from '../shared/Logo.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

/** Global footer — brand, navigation and tools. */
export default function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo">
            <Logo size={42} />
            <span className="brand-name">{t('app.name')}</span>
          </div>
          <p className="footer-desc">{t('footer.description')}</p>
        </div>

        <nav className="footer-col" aria-label={t('footer.navigation')}>
          <h4 className="footer-heading">{t('footer.navigation')}</h4>
          <Link to="/" className="footer-link">{t('nav.home')}</Link>
          <Link to="/#tools" className="footer-link">{t('nav.tools')}</Link>
          <Link to="/#features" className="footer-link">{t('nav.features')}</Link>
          <Link to="/#about" className="footer-link">{t('nav.about')}</Link>
        </nav>

        <nav className="footer-col" aria-label={t('footer.toolsTitle')}>
          <h4 className="footer-heading">{t('footer.toolsTitle')}</h4>
          <Link to="/graphing-calculator" className="footer-link">
            {t('tools.cards.graphing.title')}
          </Link>
          <Link to="/scientific-calculator" className="footer-link">
            {t('tools.cards.scientific.title')}
          </Link>
          <span className="footer-link muted">{t('tools.cards.analysis.title')}</span>
          <span className="footer-link muted">{t('tools.cards.solver.title')}</span>
        </nav>
      </div>

      <div className="container footer-bottom">
        <span>
          © {year} {t('app.name')}. {t('footer.copyright')}
        </span>
        <span className="footer-made">{t('footer.madeWith')}</span>
      </div>
    </footer>
  );
}

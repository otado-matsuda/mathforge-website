import { Link, useNavigate } from 'react-router-dom';
import Logo from '../shared/Logo.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { scrollToSection } from '../../utils/scroll.js';

/** Global footer — brand, navigation and tools. */
export default function Footer() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  const sectionLink = (key, id) => (
    <Link
      to="/"
      className="footer-link"
      onClick={(e) => {
        e.preventDefault();
        scrollToSection(navigate, id);
      }}
    >
      {t(`nav.${key}`)}
    </Link>
  );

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
          {sectionLink('tools', 'tools')}
          {sectionLink('about', 'about')}
          <Link to="/articles" className="footer-link">{t('nav.articles')}</Link>
          <Link to="/learning-lab" className="footer-link">Learning Lab</Link>
        </nav>

        <nav className="footer-col" aria-label={t('footer.toolsTitle')}>
          <h4 className="footer-heading">{t('footer.toolsTitle')}</h4>
          <Link to="/graphing-calculator" className="footer-link">
            {t('tools.cards.graphing.title')}
          </Link>
          <Link to="/scientific-calculator" className="footer-link">
            {t('tools.cards.scientific.title')}
          </Link>
          <Link to="/analysis-calculator" className="footer-link">{t('tools.cards.analysis.title')}</Link>
          <Link to="/equation-solver" className="footer-link">{t('tools.cards.solver.title')}</Link>
          <Link to="/geometry-calculator" className="footer-link">{t('tools.cards.geometry.title')}</Link>
          <Link to="/matrix-calculator" className="footer-link">{t('tools.cards.matrices.title')}</Link>
        </nav>
      </div>

      <div className="container footer-bottom">
        <span>
          © {year} {t('app.name')}. {t('footer.copyright')}
          <span style={{ display: 'block', marginTop: 4, fontSize: '0.72rem' }}>
            Made by{' '}
            <a href="https://github.com/otado-matsuda" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>love</a>
            {' & '}
            <a href="https://melodia.hexora.ir" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>music</a>
          </span>
        </span>
        <span className="footer-made">{t('footer.madeWith')}</span>
      </div>
    </footer>
  );
}

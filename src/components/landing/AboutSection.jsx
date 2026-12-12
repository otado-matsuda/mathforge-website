import Logo from '../shared/Logo.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

/** Compact "about" band so the About navigation link has a real destination. */
export default function AboutSection() {
  const { t } = useLanguage();

  return (
    <section className="section about-section" id="about">
      <div className="container about-inner">
        <div className="about-brand">
          <Logo size={88} />
          <span className="about-brand-name">{t('app.name')}</span>
          <span className="about-brand-tag">{t('app.tagline')}</span>
        </div>

        <div className="about-copy">
          <span className="section-kicker">{t('about.kicker')}</span>
          <h2 className="section-title">{t('about.title')}</h2>
          <p className="about-text">{t('about.text1')}</p>
          <p className="about-text">{t('about.text2')}</p>

          <ul className="about-points">
            <li>{t('about.point1')}</li>
            <li>{t('about.point2')}</li>
            <li>{t('about.point3')}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

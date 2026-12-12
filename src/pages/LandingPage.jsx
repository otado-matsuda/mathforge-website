import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Hero from '../components/landing/Hero.jsx';
import ToolsSection from '../components/landing/ToolsSection.jsx';
import FeaturesSection from '../components/landing/FeaturesSection.jsx';
import AboutSection from '../components/landing/AboutSection.jsx';
import Footer from '../components/landing/Footer.jsx';

/**
 * The MathForge landing page.
 * There is intentionally NO graphing-calculator preview here:
 * the calculators live on their own dedicated pages.
 */
export default function LandingPage() {
  const location = useLocation();

  // Support "/#tools"-style section links coming from any page.
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      // Wait a frame so the section is laid out before scrolling.
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [location.hash]);

  return (
    <div className="landing">
      <main>
        <Hero />
        <ToolsSection />
        <FeaturesSection />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
}

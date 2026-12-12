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

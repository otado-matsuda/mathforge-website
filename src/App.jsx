import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import Header from './components/shared/Header.jsx';
import ErrorBoundary from './components/shared/ErrorBoundary.jsx';
import LandingPage from './pages/LandingPage.jsx';
import GraphingCalculatorPage from './pages/GraphingCalculatorPage.jsx';
import ScientificCalculatorPage from './pages/ScientificCalculatorPage.jsx';

import './styles/themes.css';
import './styles/global.css';
import './styles/landing.css';
import './styles/calculator.css';
import './styles/scientific.css';

/**
 * HashRouter keeps the build portable: every route works on any static
 * host or subdirectory without server rewrite rules.
 */
function ScrollManager() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <HashRouter>
          <ScrollManager />
          <Header />
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/graphing-calculator" element={<GraphingCalculatorPage />} />
              <Route path="/scientific-calculator" element={<ScientificCalculatorPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ErrorBoundary>
        </HashRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

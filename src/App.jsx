import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import Header from './components/shared/Header.jsx';
import LandingPage from './pages/LandingPage.jsx';
import GraphingCalculatorPage from './pages/GraphingCalculatorPage.jsx';
import ScientificCalculatorPage from './pages/ScientificCalculatorPage.jsx';

import './styles/themes.css';
import './styles/global.css';
import './styles/landing.css';
import './styles/calculator.css';
import './styles/scientific.css';

/** Reset scroll position on route change (except hash navigation). */
function ScrollManager() {
  const location = useLocation();
  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollManager />
          <Header />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/graphing-calculator" element={<GraphingCalculatorPage />} />
            <Route path="/scientific-calculator" element={<ScientificCalculatorPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

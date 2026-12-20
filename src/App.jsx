import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import Header from './components/shared/Header.jsx';
import ErrorBoundary from './components/shared/ErrorBoundary.jsx';
import LandingPage from './pages/LandingPage.jsx';
import GraphingCalculatorPage from './pages/GraphingCalculatorPage.jsx';
import ScientificCalculatorPage from './pages/ScientificCalculatorPage.jsx';
import MathAIPage from './pages/MathAIPage.jsx';
import SolverCalculatorPage from './pages/SolverCalculatorPage.jsx';
import MatrixCalculatorPage from './pages/MatrixCalculatorPage.jsx';
import GeometryCalculatorPage from './pages/GeometryCalculatorPage.jsx';
import ArticlesPage from './pages/ArticlesPage.jsx';
import LearningLabPage from './pages/LearningLabPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CalculatorMiniTab from './components/shared/CalculatorMiniTab.jsx';

import './styles/themes.css';
import './styles/global.css';
import './styles/landing.css';
import './styles/calculator.css';
import './styles/scientific.css';
import './styles/math-ai.css';
import './styles/advanced-tools.css';
import './styles/articles.css';
import './styles/learning-lab.css';
import './styles/admin.css';

/**
 * BrowserRouter provides clean, shareable paths. The basename is inferred
 * so the same build works under /app, /app2, or a root deployment.
 */
function ScrollManager() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return null;
}

export default function App() {
  const pathname = window.location.pathname;
  const basename = pathname.startsWith('/app2/') || pathname === '/app2' ? '/app2'
    : pathname.startsWith('/app/') || pathname === '/app' ? '/app' : '/';

  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter basename={basename}>
          <ScrollManager />
          <Header />
          <CalculatorMiniTab />
          <ErrorBoundary>
            <div className="route-transition" key={window.location.pathname}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/graphing-calculator" element={<GraphingCalculatorPage workspaceMode="graphing" />} />
              <Route path="/scientific-calculator" element={<ScientificCalculatorPage />} />
              <Route path="/equation-solver" element={<SolverCalculatorPage />} />
              <Route path="/matrix-calculator" element={<MatrixCalculatorPage />} />
              <Route path="/analysis-calculator" element={<GraphingCalculatorPage workspaceMode="analysis" />} />
              <Route path="/geometry-calculator" element={<GeometryCalculatorPage />} />
              <Route path="/math-ai" element={<MathAIPage />} />
              <Route path="/learning-lab" element={<LearningLabPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/login" element={<AuthPage key="login" initialMode="login" />} />
              <Route path="/signup" element={<AuthPage key="signup" initialMode="signup" />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/articles/:articleId" element={<ArticlesPage />} />
              <Route path="/articles" element={<ArticlesPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </div>
          </ErrorBoundary>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

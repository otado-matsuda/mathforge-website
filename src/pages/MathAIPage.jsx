import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

const SUGGESTIONS = [
  'Solve x² - 5x + 6 = 0 step by step',
  'Explain the chain rule with an example',
  'Find the derivative of sin(x²)',
  'How do I calculate the area under a curve?',
];
const STORAGE_KEY = 'mathforge-ai-chat-v1';

function getApiBase() {
  const path = window.location.pathname;
  if (path.startsWith('/app2/')) return '/app2';
  if (path.startsWith('/app/')) return '/app';
  return '';
}
function readMessages() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.text === 'string') : [];
  } catch {
    return [];
  }
}

export default function MathAIPage() {
  const { t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState(readMessages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('solver');
  const endRef = useRef(null);
  const hasHistory = messages.length > 0;
  const chatMode = hasHistory;

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60))); } catch { /* storage may be unavailable */ }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const submit = async (value = question) => {
    const prompt = value.trim();
    if (!prompt || loading) return;
    const userMessage = { role: 'user', text: prompt };
    const next = [...messages, userMessage];
    setMessages(next);
    setQuestion('');
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${getApiBase()}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          messages: next.slice(-20).map(({ role, text }) => ({ role, content: text })),
        }),
      });
      const responseText = await response.text();
      let data = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }
      if (!response.ok) {
        const serverMessage = typeof data.error === 'string' ? data.error : '';
        const responsePreview = responseText && !serverMessage
          ? responseText.slice(0, 500).replace(/\\s+/g, ' ')
          : '';
        throw new Error(
          serverMessage ||
          `Math AI server error (HTTP ${response.status}). ${responsePreview || 'The server returned no readable error details.'}`
        );
      }
      if (!responseText) throw new Error(`Math AI server returned an empty response (HTTP ${response.status}).`);
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('The AI returned an empty response.');
      setMessages((items) => [...items, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setError(err.message || 'Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setError('');
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  };

  return (
    <main className={`math-ai-page ${chatMode ? 'is-chat-mode' : 'is-welcome-mode'}`}>
      <div className="math-ai-shell">
        {!chatMode && (
          <>
            <div className="math-ai-topline">
              <Link to="/" className="math-ai-back">← MathForge</Link>
              <span className="math-ai-status"><i /> MATH AI WORKSPACE</span>
            </div>
            <section className="math-ai-intro">
              <div className="math-ai-orb" aria-hidden="true"><span>∑</span></div>
              <p className="math-ai-eyebrow">YOUR MATHEMATICS COPILOT</p>
              <h1>Ask AI About Math</h1>
              <p>Explore concepts, solve problems, and understand every step — from algebra to calculus.</p>
            </section>
          </>
        )}

        {chatMode && (
          <div className="math-ai-chatbar">
            <Link to="/" className="math-ai-back" aria-label="Back to MathForge">←</Link>
            <span className="math-ai-chat-title">MathForge AI</span>
            <button type="button" className="math-ai-clear" onClick={clearChat}>New chat</button>
          </div>
        )}

        <section className="math-ai-chat" aria-label="Math AI chat">
          {!chatMode && (
            <div className="math-ai-empty">
              <span className="math-ai-spark">✳</span>
              <h2>What would you like to understand?</h2>
              <p>Ask a math question or choose a starting point below.</p>
              <div className="math-ai-suggestions">
                {SUGGESTIONS.map((item) => (
                  <button type="button" key={item} onClick={() => submit(item)}>{item}<span>↗</span></button>
                ))}
              </div>
            </div>
          )}

          {chatMode && (
            <div className="math-ai-messages">
              {messages.map((message, index) => (
                <article className={`math-ai-message ${message.role}`} key={index}>
                  <span className="math-ai-avatar">{message.role === 'user' ? 'Y' : '∑'}</span>
                  <div><small>{message.role === 'user' ? 'YOU' : 'MATHFORGE AI'}</small><p>{message.text}</p></div>
                </article>
              ))}
              {loading && <article className="math-ai-message assistant"><span className="math-ai-avatar">∑</span><div><small>MATHFORGE AI</small><p className="math-ai-thinking">Thinking…</p></div></article>}
              <div ref={endRef} />
            </div>
          )}

          {error && <p className="math-ai-notice" role="alert">{error}</p>}

          {!chatMode && (
            <div className="math-ai-mode-switch" role="group" aria-label="AI mode">
              <button type="button" className={mode === 'solver' ? 'active' : ''} onClick={() => setMode('solver')}> <span>∑</span> Math Solver</button>
              <button type="button" className={mode === 'tutor' ? 'active' : ''} onClick={() => setMode('tutor')}> <span>✦</span> Math Tutor</button>
            </div>
          )}

          <form className="math-ai-composer" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(); } }}
              placeholder="Ask a math question..."
              rows={2}
              aria-label="Ask a math question"
              disabled={loading}
            />
            <div className="math-ai-composer-foot">
              <div className="math-ai-tools">
                <Link to="/graphing-calculator" title="Open graphing calculator" aria-label="Graphing calculator" className="math-ai-tool-link">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19V5M3 19h18M5 16l4-5 3 2 6-8 2 2" /></svg>
                </Link>
                <Link to="/scientific-calculator" title="Open calculator" aria-label="Scientific calculator" className="math-ai-tool-link">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 7h10M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>
                </Link>
                <span>Mathematics only · Shift + Enter for a new line</span>
              </div>
              <button type="submit" disabled={!question.trim() || loading} aria-label="Send question">{loading ? '…' : '↑'}</button>
            </div>
          </form>
          <p className="math-ai-disclaimer">AI can make mistakes. Verify important calculations.</p>
        </section>
      </div>
    </main>
  );
}

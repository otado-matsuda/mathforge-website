import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

const SUGGESTIONS = [
  'Solve x² - 5x + 6 = 0 step by step',
  'Explain the chain rule with an example',
  'Find the derivative of sin(x²)',
  'How do I calculate the area under a curve?',
];

export default function MathAIPage() {
  const { t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState('');

  const submit = (value = question) => {
    const prompt = value.trim();
    if (!prompt) return;
    setMessages((items) => [...items, { role: 'user', text: prompt }]);
    setQuestion('');
    setNotice('Math AI interface preview — connect the server-side AI provider to enable live answers.');
  };

  return (
    <main className="math-ai-page">
      <div className="math-ai-shell">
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

        <section className="math-ai-chat" aria-label="Math AI chat">
          {messages.length === 0 ? (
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
          ) : (
            <div className="math-ai-messages">
              {messages.map((message, index) => (
                <article className="math-ai-message" key={index}>
                  <span className="math-ai-avatar">{message.role === 'user' ? 'Y' : '∑'}</span>
                  <div><small>{message.role === 'user' ? 'YOU' : 'MATHFORGE AI'}</small><p>{message.text}</p></div>
                </article>
              ))}
            </div>
          )}

          {notice && <p className="math-ai-notice">{notice}</p>}

          <form className="math-ai-composer" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(); } }}
              placeholder="Ask a math question..."
              rows={2}
              aria-label="Ask a math question"
            />
            <div className="math-ai-composer-foot">
              <span>Mathematics only · Shift + Enter for a new line</span>
              <button type="submit" disabled={!question.trim()} aria-label="Send question">↑</button>
            </div>
          </form>
          <p className="math-ai-disclaimer">AI can make mistakes. Verify important calculations.</p>
        </section>

        <div className="math-ai-shortcuts">
          <Link to="/graphing-calculator">Open Graphing Calculator ↗</Link>
          <Link to="/scientific-calculator">Open Scientific Calculator ↗</Link>
        </div>
      </div>
    </main>
  );
}

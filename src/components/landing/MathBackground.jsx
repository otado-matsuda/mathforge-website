import { useMemo } from 'react';

const FORMULAS = [
  { text: 'e^{iπ} + 1 = 0', x: '8%', y: '16%', delay: '0s', size: '1.25rem' },
  { text: '∫₀¹ x² dx = ⅓', x: '78%', y: '12%', delay: '1.2s', size: '1.15rem' },
  { text: 'a² + b² = c²', x: '16%', y: '72%', delay: '2.1s', size: '1.35rem' },
  { text: '∑ 1/n² = π²/6', x: '82%', y: '64%', delay: '0.6s', size: '1.15rem' },
  { text: 'sin²θ + cos²θ = 1', x: '60%', y: '84%', delay: '2.8s', size: '1.1rem' },
  { text: '√2 ∉ ℚ', x: '38%', y: '10%', delay: '1.7s', size: '1.3rem' },
  { text: 'f′(x) = lim Δy/Δx', x: '68%', y: '38%', delay: '3.2s', size: '1.1rem' },
  { text: 'det(A) = ad − bc', x: '6%', y: '44%', delay: '2.4s', size: '1.15rem' },
];

/**
 * A subtle mathematical background for the hero:
 * a faint coordinate grid, a drifting sine wave and floating formulas.
 * Purely decorative and non-interactive.
 */
export default function MathBackground() {
  const gridId = useMemo(() => 'mathbg-grid', []);

  return (
    <div className="math-background" aria-hidden="true">
      <svg className="math-bg-svg" preserveAspectRatio="none" viewBox="0 0 1200 700">
        <defs>
          <pattern id={gridId} width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0v48" fill="none" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
          <radialGradient id="mathbg-fade" cx="50%" cy="42%" r="72%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="mathbg-mask">
            <rect width="1200" height="700" fill="url(#mathbg-fade)" />
          </mask>
        </defs>

        <rect width="1200" height="700" fill={`url(#${gridId})`} mask="url(#mathbg-mask)" />

        {/* Axes */}
        <line x1="0" y1="350" x2="1200" y2="350" stroke="currentColor" strokeWidth="1" opacity="0.35" />
        <line x1="600" y1="0" x2="600" y2="700" stroke="currentColor" strokeWidth="1" opacity="0.35" />

        {/* Drifting sine wave */}
        <path
          className="math-bg-wave"
          d="M-100 350 Q -25 210 50 350 T 200 350 T 350 350 T 500 350 T 650 350 T 800 350 T 950 350 T 1100 350 T 1250 350"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          opacity="0.35"
        />
        <path
          className="math-bg-wave math-bg-wave-2"
          d="M-100 350 Q -25 470 50 350 T 200 350 T 350 350 T 500 350 T 650 350 T 800 350 T 950 350 T 1100 350 T 1250 350"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.18"
        />
      </svg>

      {FORMULAS.map((f, i) => (
        <span
          key={i}
          className="math-bg-formula"
          style={{ insetInlineStart: f.x, top: f.y, animationDelay: f.delay, fontSize: f.size }}
        >
          {f.text}
        </span>
      ))}

      <div className="math-bg-glow" />
    </div>
  );
}

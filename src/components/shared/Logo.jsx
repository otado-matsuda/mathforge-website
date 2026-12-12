/**
 * MathForge official brand symbol.
 *
 * A stylized, monoline letter "M" enclosed by a thin orbital ring with
 * small star-like sparkles. The symbol is pure geometry — no text inside.
 * It uses `currentColor` so it adapts to every theme
 * (dark on light themes, light on dark themes).
 */
export default function Logo({ size = 36, className = '' }) {
  return (
    <svg
      className={`brand-logo ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="MathForge"
    >
      {/* Thin orbital line surrounding the letter */}
      <ellipse
        cx="32"
        cy="32"
        rx="28.5"
        ry="17"
        transform="rotate(-24 32 32)"
        stroke="currentColor"
        strokeWidth="1.6"
        opacity="0.55"
      />
      <ellipse
        cx="32"
        cy="32"
        rx="28.5"
        ry="17"
        transform="rotate(-24 32 32)"
        stroke="var(--accent)"
        strokeWidth="1.6"
        strokeDasharray="30 200"
        strokeDashoffset="-6"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Stylized letter M (monoline, pointed valley) */}
      <path
        d="M15.5 45.5V21.8c0-.8 1-1.2 1.6-.6l14.2 15.8c.4.4 1 .4 1.4 0l14.2-15.8c.6-.6 1.6-.2 1.6.6v23.7"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Star-like decorative elements */}
      <path
        d="M55.2 14.6c.25 1.55.6 2.25 2.1 2.5-1.5.25-1.85.95-2.1 2.5-.25-1.55-.6-2.25-2.1-2.5 1.5-.25 1.85-.95 2.1-2.5Z"
        fill="var(--accent)"
      />
      <path
        d="M8.6 39.4c.2 1.25.5 1.8 1.7 2-1.2.2-1.5.75-1.7 2-.2-1.25-.5-1.8-1.7-2 1.2-.2 1.5-.75 1.7-2Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M49.6 51.2c.18 1.1.42 1.58 1.5 1.76-1.08.18-1.32.66-1.5 1.76-.18-1.1-.42-1.58-1.5-1.76 1.08-.18 1.32-.66 1.5-1.76Z"
        fill="currentColor"
        opacity="0.7"
      />
    </svg>
  );
}

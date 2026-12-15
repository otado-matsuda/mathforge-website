import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * Renders a LaTeX string with KaTeX. Falls back to the raw string
 * when the LaTeX cannot be parsed — never crashes the UI.
 */
export default function KaTeXView({ tex, display = false, className = '' }) {
  const html = useMemo(() => {
    if (!tex) return '';
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex, display]);

  const Tag = display ? 'div' : 'span';
  return (
    <Tag
      className={`math-ltr katex-view ${className}`}
      dir="ltr"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

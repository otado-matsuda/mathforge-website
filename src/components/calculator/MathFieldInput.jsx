import { useEffect, useRef, useState } from 'react';

/**
 * MathLive-powered mathematical input.
 *
 * Loads MathLive lazily (so the landing page never pays for it) and falls
 * back to a plain text input if MathLive cannot load. The canonical value
 * exchanged with the parent is ASCII math (parseable by mathjs); MathLive
 * renders and edits it as proper mathematical notation.
 */
export default function MathFieldInput({
  value = '',
  onChange,
  onEnter,
  placeholder = '',
  ariaLabel = 'math input',
  id,
}) {
  const containerRef = useRef(null);
  const fieldRef = useRef(null);
  const convertRef = useRef(null);
  const lastEmitted = useRef(value);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  // Lazily load MathLive and create the <math-field> element.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await import('mathlive/static.css');
        const mathlive = await import('mathlive');
        const { MathfieldElement, convertAsciiMathToLatex } = mathlive;
        if (cancelled || !containerRef.current) return;
        convertRef.current = convertAsciiMathToLatex || null;

        // Keep MathLive from trying to fetch fonts at runtime —
        // mathlive/static.css already bundles them.
        if (MathfieldElement.fontsDirectory !== null) {
          try {
            MathfieldElement.fontsDirectory = null;
          } catch {
            /* ignore */
          }
        }

        const mf = document.createElement('math-field');
        if (typeof mf.setValue !== 'function' || typeof mf.getValue !== 'function') {
          throw new Error('math-field custom element is not functional');
        }
        mf.setAttribute('placeholder', placeholder);
        mf.setAttribute('aria-label', ariaLabel);
        if (id) mf.setAttribute('id', id);
        mf.classList.add('mf-input');
        try {
          mf.setValue(convertAsciiMathToLatex ? convertAsciiMathToLatex(value ?? '') : value ?? '');
        } catch {
          mf.setValue(value ?? '');
        }

        mf.addEventListener('input', () => {
          try {
            const ascii = mf.getValue('ascii-math');
            lastEmitted.current = ascii;
            onChange?.(ascii);
          } catch {
            /* keep the last good value */
          }
        });
        mf.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onEnter?.();
          }
        });

        containerRef.current.appendChild(mf);
        fieldRef.current = mf;
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      if (fieldRef.current) {
        try {
          fieldRef.current.remove();
        } catch {
          /* ignore */
        }
        fieldRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // External value changes (restore, duplicate, history).
  useEffect(() => {
    if (!ready || !fieldRef.current) return;
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    try {
      const latex = convertRef.current ? convertRef.current(value ?? '') : (value ?? '');
      fieldRef.current.setValue(latex);
    } catch {
      try {
        fieldRef.current.setValue(value ?? '');
      } catch {
        /* ignore */
      }
    }
  }, [value, ready]);

  // Keep the placeholder up to date (language switches).
  useEffect(() => {
    if (fieldRef.current) fieldRef.current.setAttribute('placeholder', placeholder);
  }, [placeholder]);

  if (failed) {
    return (
      <input
        type="text"
        className="mf-fallback"
        dir="ltr"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => {
          lastEmitted.current = e.target.value;
          onChange?.(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onEnter?.();
          }
        }}
      />
    );
  }

  return <div ref={containerRef} className="mf-container" dir="ltr" data-ready={ready} />;
}

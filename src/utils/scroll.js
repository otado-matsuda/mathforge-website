/**
 * Smooth-scroll to a landing-page section from anywhere in the app.
 * Works with BrowserRouter and keeps section navigation hash-free.
 */
export function scrollToSection(navigate, id) {
  const attempt = () => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    }
    return false;
  };

  if (!attempt()) {
    // Not on the landing page yet — navigate first, then scroll.
    navigate('/');
    let tries = 0;
    const timer = setInterval(() => {
      if (attempt() || ++tries > 25) clearInterval(timer);
    }, 80);
  }
}

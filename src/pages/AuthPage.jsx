import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

const API = '/api-php/index.php';

export default function AuthPage({ initialMode = 'login' }) {
  const { lang, dir } = useLanguage();
  const fa = lang.startsWith('fa');
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const copy = fa ? {
    login: 'ورود', signup: 'ثبت‌نام', name: 'نام نمایشی', email: 'نشانی ایمیل',
    password: 'رمز عبور (حداقل ۸ نویسه)', submitLogin: 'ورود به حساب',
    submitSignup: 'ساخت حساب', switchLogin: 'حساب داری؟ وارد شو',
    switchSignup: 'حساب نداری؟ ثبت‌نام کن', back: 'بازگشت به خانه',
    subtitle: 'برای ذخیره پیشرفت و استفاده از فضای یادگیری وارد حساب خود شو.',
    error: 'مشکلی رخ داد. دوباره تلاش کن.', remember: 'مرا به خاطر بسپار',
  } : {
    login: 'Log in', signup: 'Sign up', name: 'Display name', email: 'Email address',
    password: 'Password (at least 8 characters)', submitLogin: 'Log in to your account',
    submitSignup: 'Create account', switchLogin: 'Already have an account? Log in',
    switchSignup: 'New here? Create an account', back: 'Back to home',
    subtitle: 'Sign in to save your progress and use your personal learning space.',
    error: 'Something went wrong. Please try again.', remember: 'Remember me',
  };
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const action = mode === 'signup' ? 'register' : 'login';
      const response = await fetch(API + '?action=' + action + (fa ? '&lang=fa' : ''), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, remember_me: mode === 'login' && rememberMe }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || copy.error);

      // Confirm that the browser accepted the auth cookies before leaving this
      // page. A successful POST alone does not prove the next request is signed in.
      const verifyResponse = await fetch(API + '?action=auth-me', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Accept': 'application/json' },
      });
      const verified = await verifyResponse.json().catch(() => ({}));
      if (!verifyResponse.ok || !verified?.user) {
        throw new Error(fa
          ? 'ورود انجام شد، اما تأیید نشست حساب ممکن نشد. لطفاً دوباره تلاش کن.'
          : 'Your account was accepted, but the sign-in could not be confirmed. Please try again.');
      }

      window.dispatchEvent(new Event('mathforge:auth-changed'));
      const destination = location.state?.from || '/learning-lab';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || copy.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page" dir={dir}>
      <section className="auth-card">
        <Link className="auth-back-link" to="/">{copy.back}</Link>
        <span className="auth-eyebrow">MATHFORGE / ACCOUNT</span>
        <h1>{mode === 'signup' ? copy.signup : copy.login}</h1>
        <p className="auth-subtitle">{copy.subtitle}</p>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <form onSubmit={submit} className="auth-form">
          {mode === 'signup' && (
            <label>{copy.name}
              <input value={form.name} onChange={(event) => update('name', event.target.value)} autoComplete="name" required minLength={2} maxLength={70} />
            </label>
          )}
          <label>{copy.email}
            <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} autoComplete="email" required />
          </label>
          <label>{copy.password}
            <input type="password" value={form.password} onChange={(event) => update('password', event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} />
          </label>
          {mode === 'login' && (
            <label className="auth-remember">
              <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
              <span>{copy.remember}</span>
            </label>
          )}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? '…' : mode === 'signup' ? copy.submitSignup : copy.submitLogin}</button>
        </form>
        <button className="auth-switch" type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); }}>
          {mode === 'signup' ? copy.switchLogin : copy.switchSignup}
        </button>
      </section>
    </main>
  );
}

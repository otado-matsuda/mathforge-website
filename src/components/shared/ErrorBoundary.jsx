import { Component } from 'react';

/**
 * Top-level error boundary: a crashed component renders a readable
 * error card instead of leaving a blank page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Keep a console trail for debugging deployments.
    console.error('MathForge render error:', error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="boot-error-page" role="alert">
        <div className="boot-error-box">
          <h1>Something went wrong / خطایی رخ داد</h1>
          <p dir="rtl">
            نمایش این بخش با خطا متوقف شد. جزئیات در ادامه آمده است؛ صفحهٔ مرورگر را
            تازه‌سازی کنید یا به <a href="#/">صفحهٔ اصلی</a> بروید.
          </p>
          <p dir="ltr">
            This section failed to render. Try refreshing the page or returning to the{' '}
            <a href="#/">home page</a>.
          </p>
          <pre className="boot-error-detail">{String(error?.message || error)}</pre>
        </div>
      </div>
    );
  }
}

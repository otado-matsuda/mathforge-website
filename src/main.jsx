import React from 'react';
import ReactDOM from 'react-dom/client';
import 'vazirmatn/Vazirmatn-Variable-font-face.css';
import App from './App.jsx';

// React has mounted — disarm the boot watchdog in index.html.
if (window.__mfBootTimer) {
  clearTimeout(window.__mfBootTimer);
  window.__mfBootTimer = null;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

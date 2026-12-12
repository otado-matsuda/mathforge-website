import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// MathForge — Vite configuration.
// The dev and preview servers bind to 0.0.0.0 so live previews work in
// sandboxed / containerized environments.
export default defineConfig({
  // Relative asset URLs ("./assets/…") so the build works from any
  // host or subdirectory — including shared hosting temp domains.
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Keep heavy libraries in separate chunks for better caching.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('mathjs') || id.includes('decimal.js') || id.includes('complex.js') || id.includes('fraction.js') || id.includes('tiny-emitter') || id.includes('typed-function')) {
            return 'mathjs';
          }
          if (id.includes('jsxgraph')) return 'jsxgraph';
          if (id.includes('katex')) return 'katex';
          if (id.includes('nerdamer')) return 'nerdamer';
          if (id.includes('react') || id.includes('scheduler') || id.includes('router')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
});

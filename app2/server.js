#!/usr/bin/env node
/**
 * MathForge — standalone zero-dependency static server (Node.js + IIS).
 *
 * A second, independent app instance. Register it in the hosting panel
 * ("Create NodeJS Application"): application folder `/app2`,
 * startup file `server.js`, module `Node.JS + httpPlatform`.
 *
 *   - Dynamic port: process.env.PORT or process.env.HTTP_PLATFORM_PORT (IIS)
 *   - Serves the built site from ../dist, ./dist, or this folder
 *   - Tolerates mount-prefixed forwarding from IIS (/app2/..., /app/...):
 *     if a lookup misses, it retries without leading path segments
 *   - Correct MIME types, gzip, SPA fallback, path-traversal protection
 *   - No npm install required — Node.js standard library only
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = Number(process.env.HTTP_PLATFORM_PORT || process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Prefer the app's own deployed production files. This avoids depending
// on whether the hosting provider exposes the repository's parent folder.
const candidates = [
  __dirname,
  path.join(__dirname, 'dist'),
  path.join(__dirname, '..', 'dist'),
];
const ROOT = candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.webmanifest']);

function sendError(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(message);
}

/** Resolve a decoded URL pathname inside ROOT safely (no path traversal). */
function resolvePath(pathname) {
  const resolved = path.normalize(path.join(ROOT, pathname));
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) return null;
  return resolved;
}

function statOrNull(filePath) {
  try {
    return fs.statSync(filePath);
  } catch (err) {
    return null;
  }
}

function statFile(base) {
  let filePath = base;
  let stat = statOrNull(filePath);
  if (stat && stat.isDirectory()) {
    filePath = path.join(filePath, 'index.html');
    stat = statOrNull(filePath);
  }
  return stat ? filePath : null;
}

function cacheHeader(filePath) {
  if (path.basename(filePath) === 'index.html') return 'no-cache';
  if (filePath.startsWith(path.join(ROOT, 'assets') + path.sep)) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]);
  } catch (err) {
    sendError(res, 403, 'Forbidden');
    return;
  }
  if (pathname.includes('\0')) {
    sendError(res, 403, 'Forbidden');
    return;
  }

  // Keep relative Vite asset URLs under the selected IIS application path.
  const mountRoot = pathname.match(/^\/(app2|app)$/);
  if (mountRoot) {
    res.writeHead(308, { Location: mountRoot[0] + '/', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  const base = resolvePath(pathname);
  if (!base) {
    sendError(res, 403, 'Forbidden');
    return;
  }

  // Direct lookup, then retry without leading mount segments: IIS httpPlatform
  // can forward the full public path (/app2/..., /app/...) to the process.
  let filePath = statFile(base);
  if (!filePath) {
    let probe = pathname;
    for (let i = 0; i < 2; i += 1) {
      const next = probe.replace(/^\/+[^/]+/, '');
      if (next === probe) break;
      probe = next || '/';
      const alt = resolvePath(probe);
      if (!alt) break;
      const found = statFile(alt);
      if (found) {
        // Never answer a file request with the SPA shell.
        const wantsFile = path.extname(pathname) !== '' && !pathname.endsWith('/');
        if (wantsFile && path.basename(found) === 'index.html') break;
        filePath = found;
        break;
      }
    }
  }
  if (!filePath && !path.extname(pathname)) {
    // SPA fallback: extension-less routes serve the app shell.
    filePath = statFile(ROOT);
  }
  if (!filePath) {
    sendError(res, 404, 'Not found');
    return;
  }
  const stat = statOrNull(filePath);

  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'Cache-Control': cacheHeader(filePath),
    'X-Content-Type-Options': 'nosniff',
  };

  if (req.method === 'HEAD') {
    headers['Content-Length'] = stat.size;
    res.writeHead(200, headers);
    res.end();
    return;
  }

  const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const stream = fs.createReadStream(filePath);

  stream.on('error', () => {
    if (!res.headersSent) sendError(res, 500, 'Read error');
    else res.end();
  });

  if (acceptsGzip && COMPRESSIBLE.has(ext)) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(200, headers);
    const gz = zlib.createGzip({ level: 6 });
    gz.on('error', () => res.destroy());
    res.on('error', () => {});
    stream.pipe(gz).pipe(res);
  } else {
    headers['Content-Length'] = stat.size;
    res.writeHead(200, headers);
    res.on('error', () => {});
    stream.pipe(res);
  }
}

const server = http.createServer((req, res) => {
  try {
    handle(req, res);
  } catch (err) {
    if (!res.headersSent) sendError(res, 500, 'Internal error');
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`MathForge app2 server running at http://${HOST}:${PORT} (serving ${ROOT})`);
});

server.on('error', (err) => {
  console.error('MathForge app2 server error:', err.message);
  process.exit(1);
});

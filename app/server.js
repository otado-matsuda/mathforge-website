#!/usr/bin/env node
/**
 * MathForge — zero-dependency static server for shared hosting.
 *
 * Built for hosting panels that run a Node.js app with a dynamic port
 * (e.g. "Application & Runtime → Node.js App"): set the startup file to
 * `server.js` and it serves the built site.
 *
 *   - Reads the port from process.env.PORT or process.env.HTTP_PLATFORM_PORT
 *     (IIS httpPlatform), falling back to 3000
 *   - Locates the built site in ./dist, ../dist (app/ next to the build
 *     output), or the folder that contains this file (server.js placed
 *     inside the built files)
 *   - Correct MIME types, SPA fallback, gzip for text assets,
 *     path-traversal protection
 *   - No npm install required — Node.js standard library only
 *
 * Local test:  npm run build && npm start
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

// Hosting panels may mount this app under a subfolder (e.g. /app) and forward
// the full URL path; fall back to the path without that mount prefix.
const MOUNT_PREFIX = '/' + path.basename(__dirname);

function statFile(base) {
  let filePath = base;
  let stat = statOrNull(filePath);
  if (stat && stat.isDirectory()) {
    filePath = path.join(filePath, 'index.html');
    stat = statOrNull(filePath);
  }
  return stat ? filePath : null;
}

function statOrNull(filePath) {
  try {
    return fs.statSync(filePath);
  } catch (err) {
    return null;
  }
}

function cacheHeader(filePath) {
  if (path.basename(filePath) === 'index.html') return 'no-cache';
  if (filePath.startsWith(path.join(ROOT, 'assets') + path.sep)) {
    // Vite output is content-hashed → safe to cache forever.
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

  // Relative Vite asset URLs require a trailing slash on the mount URL.
  if (pathname === MOUNT_PREFIX) {
    res.writeHead(308, { Location: MOUNT_PREFIX + '/', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  const base = resolvePath(pathname);
  if (!base) {
    sendError(res, 403, 'Forbidden');
    return;
  }

  let filePath = statFile(base);
  if (!filePath && (pathname === MOUNT_PREFIX || pathname.startsWith(MOUNT_PREFIX + '/'))) {
    const alt = resolvePath(pathname.slice(MOUNT_PREFIX.length) || '/');
    if (alt) filePath = statFile(alt);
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
  console.log(`MathForge server running at http://${HOST}:${PORT} (serving ${ROOT})`);
});

server.on('error', (err) => {
  console.error('MathForge server error:', err.message);
  process.exit(1);
});

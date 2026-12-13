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


const chatRate = new Map();
const CHAT_MODEL = process.env.ORCAROUTER_MODEL || 'deepseek/deepseek-v4-flash-free';
const CHAT_SYSTEM = 'You are MathForge, a careful mathematics assistant for secondary-school students. Answer math questions clearly and step by step, use readable LaTeX where useful, explain the reason behind each step, and never invent a formula. If the question is not mathematical, politely redirect the user to mathematics. Keep explanations age-appropriate and supportive.';

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(payload));
}

async function handleChat(req, res) {
  const key = process.env.ORCAROUTER_API_KEY;
  if (!key) return sendJson(res, 503, { error: 'AI is not configured yet. The hosting environment needs ORCAROUTER_API_KEY.' });

  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (chatRate.get(ip) || []).filter((stamp) => now - stamp < 60_000);
  if (recent.length >= 12) return sendJson(res, 429, { error: 'Too many requests. Please wait a minute and try again.' });
  recent.push(now);
  chatRate.set(ip, recent);

  let raw = '';
  try {
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 64 * 1024) return sendJson(res, 413, { error: 'Message is too large.' });
    }
    const body = JSON.parse(raw || '{}');
    const mode = body.mode === 'tutor' ? 'tutor' : 'solver';
    const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
    const safeMessages = messages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
    if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== 'user') {
      return sendJson(res, 400, { error: 'Please send a valid question.' });
    }
    const modeInstruction = mode === 'tutor'
      ? 'Act as a patient tutor: teach the underlying concept, use small examples, and ask a short check-for-understanding question when appropriate.'
      : 'Act as a problem solver: identify the given information, show a clear step-by-step solution, and state the final answer.';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);
    let upstream;
    try {
      upstream = await fetch('https://api.orcarouter.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: CHAT_MODEL,
          messages: [{ role: 'system', content: CHAT_SYSTEM + ' ' + modeInstruction }, ...safeMessages],
          temperature: 0.25,
          max_tokens: 1800
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? 'The AI provider rejected the server key. Check ORCAROUTER_API_KEY in the hosting settings.'
        : 'The AI provider is temporarily unavailable. Please try again later.';
      return sendJson(res, 502, { error: message });
    }
    const content = result.choices?.[0]?.message?.content;
    const reply = typeof content === 'string'
      ? content
      : Array.isArray(content) ? content.map((part) => part.text || '').join('\\n').trim() : '';
    if (!reply) return sendJson(res, 502, { error: 'The AI provider returned an empty answer.' });
    return sendJson(res, 200, { reply, model: result.model || CHAT_MODEL });
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : 500;
    return sendJson(res, status, { error: status === 400 ? 'Invalid request.' : 'The AI request failed. Please try again.' });
  }
}

function handle(req, res) {
  const requestPath = (req.url || '/').split('?')[0];
  if (req.method === 'POST' && (requestPath === '/api/chat' || requestPath.endsWith('/api/chat'))) {
    handleChat(req, res);
    return;
  }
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

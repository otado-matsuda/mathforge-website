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
// Keep the old /app2 prefix working during hosting-panel migration, even
// though app2 is no longer built or stored in the repository.
const MOUNT_PREFIXES = [...new Set([MOUNT_PREFIX, '/app2'])];
const SOCIAL_BOTS = /facebookexternalhit|facebot|whatsapp|telegrambot|discordbot|twitterbot|linkedinbot|slackbot|skypeuripreview|viber|pinterest|redditbot|google-inspectiontool|googlebot|bingbot|yandexbot/i;
const SOCIAL_IMAGE = 'https://mathforge.hexora.ir/app/favicon-512x512.png';

const SOCIAL_PAGES = {
  '/': {
    title: 'MathForge — Mathematical Tools, Calculators & Learning',
    description: 'Explore MathForge: graph functions, solve equations, use scientific and geometry calculators, work with matrices, and learn mathematics in one workspace.'
  },
  '/graphing-calculator': {
    title: 'Online Graphing Calculator | MathForge',
    description: 'Plot mathematical functions, explore graphs, compare equations and investigate their behavior with the MathForge online graphing calculator.'
  },
  '/scientific-calculator': {
    title: 'Scientific Calculator Online | MathForge',
    description: 'Calculate with trigonometry, logarithms, powers, roots and scientific functions using the MathForge online scientific calculator.'
  },
  '/equation-solver': {
    title: 'Equation Solver | MathForge',
    description: 'Solve mathematical equations with MathForge. Work through algebraic problems and understand the steps behind the solution.'
  },
  '/matrix-calculator': {
    title: 'Matrix Calculator | MathForge',
    description: 'Perform matrix operations and explore linear algebra with the MathForge online matrix calculator.'
  },
  '/analysis-calculator': {
    title: 'Function Analysis Tools | MathForge',
    description: 'Explore function behavior, graphs and mathematical analysis with the MathForge analysis workspace.'
  },
  '/geometry-calculator': {
    title: 'Geometry Calculator | MathForge',
    description: 'Explore geometry, shapes, measurements and mathematical relationships with MathForge geometry tools.'
  },
  '/math-ai': {
    title: 'Math AI — Mathematics Assistant | MathForge',
    description: 'Get step-by-step help with mathematical questions using MathForge Math AI, your mathematics learning assistant.'
  },
  '/learning-lab': {
    title: 'Math Learning Lab | MathForge',
    description: 'Practice mathematics, explore learning activities and build problem-solving skills in the MathForge Learning Lab.'
  },
  '/articles': {
    title: 'Mathematics Articles & Guides | MathForge',
    description: 'Read mathematics articles, explanations and learning guides from MathForge.'
  }
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function socialPageForPath(pathname) {
  let route = pathname;
  const mount = MOUNT_PREFIXES.find((prefix) => route === prefix || route.startsWith(prefix + '/'));
  if (mount) route = route.slice(mount.length) || '/';
  if (route.length > 1) route = route.replace(/\/+$/, '');
  if (route.startsWith('/articles/')) {
    return {
      title: 'Mathematics Article | MathForge',
      description: 'Explore this mathematics article on MathForge, with explanations and resources for learning mathematics.'
    };
  }
  return SOCIAL_PAGES[route] || null;
}

function socialHtml(html, pathname) {
  const page = socialPageForPath(pathname);
  if (!page) return html;
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const canonical = 'https://mathforge.hexora.ir' + (pathname.startsWith('/app2') ? '/app2' : '/app') +
    (pathname.replace(/^\/app2?/, '').replace(/\/+$/, '') || '/') ;
  const setTag = (source, attribute, key, content) => {
    const tag = new RegExp('<meta\\s+' + attribute + '="' + key + '"[^>]*>', 'i');
    const replacement = '<meta ' + attribute + '="' + key + '" content="' + content + '" />';
    return tag.test(source) ? source.replace(tag, replacement) : source.replace('</head>', '    ' + replacement + '\n  </head>');
  };
  let output = html.replace(/<title>[^<]*<\/title>/i, '<title>' + title + '</title>');
  output = setTag(output, 'name', 'description', description);
  output = setTag(output, 'property', 'og:title', title);
  output = setTag(output, 'property', 'og:description', description);
  output = setTag(output, 'property', 'og:url', escapeHtml(canonical));
  output = setTag(output, 'name', 'twitter:title', title);
  output = setTag(output, 'name', 'twitter:description', description);
  output = output.replace(/<link\\s+rel="canonical"[^>]*>/i, '<link rel="canonical" href="' + escapeHtml(canonical) + '" />');
  output = output.replace(/\s*<meta\s+property="og:image(?::[^"]+)?"[^>]*>/gi, '');
  output = output.replace(/\s*<meta\s+name="twitter:image"[^>]*>/gi, '');
  const imageTags = [
    '<meta property="og:image" content="' + SOCIAL_IMAGE + '" />',
    '<meta property="og:image:secure_url" content="' + SOCIAL_IMAGE + '" />',
    '<meta property="og:image:type" content="image/png" />',
    '<meta property="og:image:width" content="512" />',
    '<meta property="og:image:height" content="512" />',
    '<meta property="og:image:alt" content="MathForge — mathematical tools and learning workspace" />',
    '<meta name="twitter:image" content="' + SOCIAL_IMAGE + '" />'
  ].join('\n    ');
  output = output.replace('</head>', '    ' + imageTags + '\n  </head>');
  return output;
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


const chatRate = new Map();
const CHAT_MODEL = process.env.ORCAROUTER_MODEL || 'deepseek/deepseek-v4-pro';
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

  // User avatars are stored beside /app, not inside the static app root.
  // Serve only the generated opaque filenames from this one public directory.
  let avatarPathname = pathname;
  const avatarMount = MOUNT_PREFIXES.find((prefix) =>
    avatarPathname === prefix + '/uploads/avatars' ||
    avatarPathname.startsWith(prefix + '/uploads/avatars/')
  );
  if (avatarMount) avatarPathname = avatarPathname.slice(avatarMount.length);
  const avatarMatch = avatarPathname.match(/^\/uploads\/avatars\/([a-f0-9]{36}\.(?:jpg|jpeg|png|webp|gif))$/i);
  if (avatarMatch) {
    const avatarFile = path.join(__dirname, '..', 'uploads', 'avatars', avatarMatch[1]);
    const avatarStat = statOrNull(avatarFile);
    if (!avatarStat || !avatarStat.isFile()) {
      sendError(res, 404, 'Avatar not found');
      return;
    }
    const ext = path.extname(avatarFile).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': avatarStat.size,
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(avatarFile).on('error', () => res.destroy()).pipe(res);
    return;
  }

  // Relative Vite asset URLs require a trailing slash on a mounted app URL.
  if (MOUNT_PREFIXES.includes(pathname)) {
    res.writeHead(308, { Location: pathname + '/', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  const base = resolvePath(pathname);
  if (!base) {
    sendError(res, 403, 'Forbidden');
    return;
  }

  let filePath = statFile(base);
  if (!filePath) {
    // IIS/httpPlatform may forward the public mount prefix to this process.
    // Retry only known application prefixes; do not strip arbitrary path parts.
    const mountPrefix = MOUNT_PREFIXES.find((prefix) =>
      pathname === prefix || pathname.startsWith(prefix + '/')
    );
    if (mountPrefix) {
      const unprefixedPath = pathname.slice(mountPrefix.length) || '/';
      const alt = resolvePath(unprefixedPath);
      if (alt) filePath = statFile(alt);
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
  const userAgent = req.headers['user-agent'] || '';
  if (path.basename(filePath) === 'index.html' && SOCIAL_BOTS.test(userAgent)) {
    try {
      const html = socialHtml(fs.readFileSync(filePath, 'utf8'), pathname);
      const body = Buffer.from(html, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Vary': 'User-Agent',
      });
      if (req.method === 'HEAD') res.end();
      else res.end(body);
      return;
    } catch (error) {
      // Fall through to the regular static response if metadata rendering fails.
    }
  }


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

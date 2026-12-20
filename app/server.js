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
const SOCIAL_ORIGIN = 'https://mathforge.hexora.ir/app';
const SOCIAL_ARTICLES = {
  euler: { title: 'Euler’s formula and the unity of mathematics', description: 'How one identity connects exponential functions, trigonometry and the geometry of the complex plane.', eyebrow: 'HISTORY OF MATHEMATICS', formula: 'e^(iπ) + 1 = 0', accent: '#9b8cff' },
  pythagoras: { title: 'The Pythagorean theorem', description: 'A geometric relationship between the sides of a right triangle.', eyebrow: 'GEOMETRY', formula: 'a² + b² = c²', accent: '#25c99a' },
  'al-khwarizmi': { title: 'The origins of algebra and algorithms', description: 'The scholar whose work helped shape algebra as a systematic discipline.', eyebrow: 'ALGEBRA & ALGORITHMS', formula: 'ax² + bx + c = 0', accent: '#f3a45c' },
  'al-biruni': { title: 'Al-Biruni: mathematics for measuring the world', description: 'Geometry and trigonometry applied to astronomy, geography and the measurement of Earth.', eyebrow: 'MATHEMATICS & SCIENCE', formula: 'sin²(θ/2) = (1 − cos θ)/2', accent: '#5eb6ed' },
  euclid: { title: 'Euclid’s Elements and the structure of proof', description: 'How definitions, axioms and propositions shaped mathematical reasoning.', eyebrow: 'MATHEMATICAL PROOF', formula: 'Axioms → Propositions', accent: '#9b8cff' },
  newton: { title: 'Newton, motion and the development of calculus', description: 'The mathematical language that transformed the study of motion and change.', eyebrow: 'CALCULUS & MECHANICS', formula: 'F = ma', accent: '#25c99a' },
  gauss: { title: 'Gauss and the reach of number theory', description: 'A mathematician whose work connected arithmetic, astronomy, geometry and statistics.', eyebrow: 'NUMBER THEORY', formula: '1 + 2 + … + n = n(n+1)/2', accent: '#f3a45c' },
  noether: { title: 'Emmy Noether: symmetry as a mathematical principle', description: 'The theorem connecting continuous symmetries and conservation laws.', eyebrow: 'MATHEMATICAL PHYSICS', formula: 'Symmetry → Conservation', accent: '#5eb6ed' },
  ramanujan: { title: 'Ramanujan and the beauty of infinite series', description: 'An extraordinary number theorist whose identities continue to influence mathematics.', eyebrow: 'INFINITE SERIES', formula: '1/π = …', accent: '#9b8cff' },
  fibonacci: { title: 'Fibonacci and the spread of Hindu-Arabic numerals', description: 'The Liber Abaci helped introduce practical calculation with Hindu-Arabic numerals.', eyebrow: 'NUMBER SEQUENCES', formula: 'Fₙ = Fₙ₋₁ + Fₙ₋₂', accent: '#25c99a' }
};

const SOCIAL_PAGES = {
  '/': {
    title: 'MathForge — Mathematical Tools, Calculators & Learning',
    description: 'Explore MathForge: graph functions, solve equations, use scientific and geometry calculators, work with matrices, and learn mathematics in one workspace.',
    eyebrow: 'YOUR MATHEMATICAL WORKSPACE', formula: '∑  ∫  f(x)  π  √', accent: '#9b8cff'
  },
  '/graphing-calculator': {
    title: 'Online Graphing Calculator | MathForge',
    description: 'Plot mathematical functions, explore graphs, compare equations and investigate their behavior with the MathForge online graphing calculator.',
    eyebrow: 'GRAPHING CALCULATOR', formula: 'y = f(x)', accent: '#25c99a'
  },
  '/scientific-calculator': {
    title: 'Scientific Calculator Online | MathForge',
    description: 'Calculate with trigonometry, logarithms, powers, roots and scientific functions using the MathForge online scientific calculator.',
    eyebrow: 'SCIENTIFIC CALCULATOR', formula: 'sin θ  ·  log(x)  ·  √x', accent: '#5eb6ed'
  },
  '/equation-solver': {
    title: 'Equation Solver | MathForge',
    description: 'Solve mathematical equations with MathForge. Work through algebraic problems and understand the steps behind the solution.',
    eyebrow: 'EQUATION SOLVER', formula: 'ax² + bx + c = 0', accent: '#f3a45c'
  },
  '/matrix-calculator': {
    title: 'Matrix Calculator | MathForge',
    description: 'Perform matrix operations and explore linear algebra with the MathForge online matrix calculator.',
    eyebrow: 'MATRIX CALCULATOR', formula: 'A · B = C', accent: '#9b8cff'
  },
  '/analysis-calculator': {
    title: 'Function Analysis Tools | MathForge',
    description: 'Explore function behavior, graphs and mathematical analysis with the MathForge analysis workspace.',
    eyebrow: 'FUNCTION ANALYSIS', formula: 'f′(x)  ·  lim  ·  ∫', accent: '#25c99a'
  },
  '/geometry-calculator': {
    title: 'Geometry Calculator | MathForge',
    description: 'Explore geometry, shapes, measurements and mathematical relationships with MathForge geometry tools.',
    eyebrow: 'GEOMETRY WORKSPACE', formula: '△  πr²  ·  a² + b²', accent: '#f3a45c'
  },
  '/math-ai': {
    title: 'Math AI — Mathematics Assistant | MathForge',
    description: 'Get step-by-step help with mathematical questions using MathForge Math AI, your mathematics learning assistant.',
    eyebrow: 'MATH AI ASSISTANT', formula: 'Question → Steps → Solution', accent: '#5eb6ed'
  },
  '/learning-lab': {
    title: 'Math Learning Lab | MathForge',
    description: 'Practice mathematics, explore learning activities and build problem-solving skills in the MathForge Learning Lab.',
    eyebrow: 'LEARNING LAB', formula: 'Learn · Practice · Improve', accent: '#25c99a'
  },
  '/articles': {
    title: 'Mathematics Articles & Guides | MathForge',
    description: 'Read mathematics articles, explanations and learning guides from MathForge.',
    eyebrow: 'MATHFORGE JOURNAL', formula: 'Ideas that shape mathematics', accent: '#9b8cff'
  }
};

function socialPageForPath(pathname) {
  let route = pathname;
  const mount = MOUNT_PREFIXES.find((prefix) => route === prefix || route.startsWith(prefix + '/'));
  if (mount) route = route.slice(mount.length) || '/';
  if (route.length > 1) route = route.replace(/\/+$/, '');
  if (route.startsWith('/articles/')) {
    const articleId = route.slice('/articles/'.length);
    const article = SOCIAL_ARTICLES[articleId];
    return article ? { ...article, description: article.description + ' Read the article on MathForge.' } : {
      title: 'Mathematics Article | MathForge',
      description: 'Explore this mathematics article on MathForge, with explanations and resources for learning mathematics.',
      eyebrow: 'MATHFORGE JOURNAL', formula: 'Mathematics · Ideas · Discovery', accent: '#9b8cff'
    };
  }
  return SOCIAL_PAGES[route] || null;
}

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  })[char]);
}

function socialPreviewPng(page) {
  const width = 1200, height = 630;
  const pixels = Buffer.alloc(width * height * 4);
  const accentHex = /^#[0-9a-f]{6}$/i.test(page.accent || '') ? page.accent : '#9b8cff';
  const accent = [1, 3, 5].map((n) => parseInt(accentHex.slice(n, n + 2), 16));
  const setPixel = (x, y, color, alpha = 255) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    pixels[i] = color[0]; pixels[i + 1] = color[1]; pixels[i + 2] = color[2]; pixels[i + 3] = alpha;
  };
  const rect = (x, y, w, h, color, alpha = 255) => {
    for (let py = Math.max(0, y); py < Math.min(height, y + h); py++)
      for (let px = Math.max(0, x); px < Math.min(width, x + w); px++) setPixel(px, py, color, alpha);
  };
  const circle = (cx, cy, radius, color, alpha = 255, fill = true) => {
    const r2 = radius * radius, inner = (radius - 2) * (radius - 2);
    for (let y = Math.max(0, cy - radius); y <= Math.min(height - 1, cy + radius); y++)
      for (let x = Math.max(0, cx - radius); x <= Math.min(width - 1, cx + radius); x++) {
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d <= r2 && (fill || d >= inner)) setPixel(x, y, color, alpha);
      }
  };
  const glyphs = {
    'A':'01110/10001/10001/11111/10001/10001/10001','B':'11110/10001/10001/11110/10001/10001/11110',
    'C':'01111/10000/10000/10000/10000/10000/01111','D':'11110/10001/10001/10001/10001/10001/11110',
    'E':'11111/10000/10000/11110/10000/10000/11111','F':'11111/10000/10000/11110/10000/10000/10000',
    'G':'01111/10000/10000/10111/10001/10001/01111','H':'10001/10001/10001/11111/10001/10001/10001',
    'I':'11111/00100/00100/00100/00100/00100/11111','J':'00111/00010/00010/00010/10010/10010/01100',
    'K':'10001/10010/10100/11000/10100/10010/10001','L':'10000/10000/10000/10000/10000/10000/11111',
    'M':'10001/11011/10101/10101/10001/10001/10001','N':'10001/11001/10101/10011/10001/10001/10001',
    'O':'01110/10001/10001/10001/10001/10001/01110','P':'11110/10001/10001/11110/10000/10000/10000',
    'Q':'01110/10001/10001/10001/10101/10010/01101','R':'11110/10001/10001/11110/10100/10010/10001',
    'S':'01111/10000/10000/01110/00001/00001/11110','T':'11111/00100/00100/00100/00100/00100/00100',
    'U':'10001/10001/10001/10001/10001/10001/01110','V':'10001/10001/10001/10001/10001/01010/00100',
    'W':'10001/10001/10001/10101/10101/10101/01010','X':'10001/10001/01010/00100/01010/10001/10001',
    'Y':'10001/10001/01010/00100/00100/00100/00100','Z':'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110','1':'00100/01100/00100/00100/00100/00100/01110',
    '2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110',
    '4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110',
    '6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000',
    '8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',
    '-':'00000/00000/00000/11111/00000/00000/00000','+':'00000/00100/00100/11111/00100/00100/00000',
    '=':'00000/11111/00000/11111/00000/00000/00000','/':'00001/00010/00010/00100/01000/01000/10000',
    '.':'00000/00000/00000/00000/00000/00110/00110',':':'00000/00110/00110/00000/00110/00110/00000',
    ' ':'00000/00000/00000/00000/00000/00000/00000'
  };
  const drawText = (value, x, y, scale, color, maxChars) => {
    const text = String(value || '').normalize('NFKD').replace(/[^A-Za-z0-9 +\/=.:_-]/g, ' ').toUpperCase().slice(0, maxChars);
    for (let ci = 0; ci < text.length; ci++) {
      const rows = (glyphs[text[ci]] || glyphs[' ']).split('/');
      rows.forEach((row, ry) => {
        for (let rx = 0; rx < 5; rx++) if (row[rx] === '1') rect(x + ci * 6 * scale + rx * scale, y + ry * scale, scale, scale, color);
      });
    }
  };
  for (let y = 0; y < height; y++) {
    const t = y / height;
    for (let x = 0; x < width; x++) {
      const glow = Math.max(0, 1 - Math.hypot((x - 990) / 520, (y - 130) / 390));
      setPixel(x, y, [
        Math.round(8 + t * 9 + accent[0] / 255 * glow * 22),
        Math.round(11 + t * 10 + accent[1] / 255 * glow * 22),
        Math.round(17 + t * 14 + accent[2] / 255 * glow * 22)
      ]);
    }
  }
  for (let x = 50; x < width; x += 42) rect(x, 0, 1, height, [255, 255, 255], 12);
  for (let y = 42; y < height; y += 42) rect(0, y, width, 1, [255, 255, 255], 12);
  rect(64, 62, 1072, 506, [13, 18, 26], 245);
  rect(64, 62, 1072, 2, [255, 255, 255], 35);
  rect(96, 104, 7, 42, accent);
  drawText(page.eyebrow || 'MATHFORGE', 126, 116, 3, accent, 34);
  drawText(page.title || 'MATHFORGE', 96, 215, 5, [243, 245, 248], 34);
  rect(96, 300, 850, 2, [255, 255, 255], 24);
  drawText(page.formula || 'MATH TOOLS', 100, 352, 5, [220, 226, 236], 30);
  rect(96, 425, 1008, 92, [255, 255, 255], 12);
  rect(96, 425, 5, 92, accent);
  drawText('MATHFORGE', 132, 455, 5, [235, 239, 246], 20);
  circle(1060, 125, 29, accent, 255, false);
  // A clean geometric M mark in the top-right corner.
  for (let n = 0; n < 18; n++) {
    rect(1047 + n, 113 + n, 3, 3, [240, 242, 247]);
    rect(1064 + n, 131 - n, 3, 3, [240, 242, 247]);
  }
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buffer) => {
    let c = 0xffffffff;
    for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const name = Buffer.from(type);
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0); name.copy(out, 4); data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const scanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const offset = y * (1 + width * 4);
    scanlines[offset] = 0;
    pixels.copy(scanlines, offset + 1, y * width * 4, (y + 1) * width * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 6; header[10] = 0; header[11] = 0; header[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(scanlines)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}
function socialHtml(html, pathname) {
  const page = socialPageForPath(pathname);
  if (!page) return html;
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const publicPath = pathname.startsWith('/app2') ? '/app2' : '/app';
  const routePart = pathname.replace(/^\/app2?/, '').replace(/\/+$/, '') || '/';
  const canonical = 'https://mathforge.hexora.ir' + publicPath + routePart;
  const imageUrl = 'https://mathforge.hexora.ir' + publicPath + '/social-preview' + routePart.replace(/[^a-zA-Z0-9/_-]/g, '') + '.png';
  const setTag = (source, attribute, key, content) => {
    const tag = new RegExp('<meta\\s+' + attribute + '="' + key + '"[^>]*>', 'i');
    const replacement = '<meta ' + attribute + '="' + key + '" content="' + content + '" />';
    return tag.test(source) ? source.replace(tag, replacement) : source.replace('</head>', '    ' + replacement + '\\n  </head>');
  };
  let output = html.replace(/<title>[^<]*<\/title>/i, '<title>' + title + '</title>');
  output = setTag(output, 'name', 'description', description);
  output = setTag(output, 'property', 'og:title', title);
  output = setTag(output, 'property', 'og:description', description);
  output = setTag(output, 'property', 'og:url', escapeHtml(canonical));
  output = setTag(output, 'name', 'twitter:title', title);
  output = setTag(output, 'name', 'twitter:description', description);
  output = output.replace(/<link\s+rel="canonical"[^>]*>/i, '<link rel="canonical" href="' + escapeHtml(canonical) + '" />');
  output = output.replace(/\s*<meta\s+property="og:image(?::[^"]+)?"[^>]*>/gi, '');
  output = output.replace(/\s*<meta\s+name="twitter:image"[^>]*>/gi, '');
  const imageTags = [
    '<meta property="og:image" content="' + imageUrl + '" />',
    '<meta property="og:image:secure_url" content="' + imageUrl + '" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="' + title + '" />',
    '<meta name="twitter:image" content="' + imageUrl + '" />'
  ].join('\n    ');
  output = output.replace('</head>', '    ' + imageTags + '\n  </head>');
  return output;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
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
  // Prune expired entries and cap memory use if requests arrive from many IPs.
  for (const [address, stamps] of chatRate) {
    const active = stamps.filter((stamp) => now - stamp < 60_000);
    if (active.length) chatRate.set(address, active);
    else chatRate.delete(address);
  }
  if (!chatRate.has(ip) && chatRate.size >= 5000) {
    const oldestAddress = chatRate.keys().next().value;
    if (oldestAddress !== undefined) chatRate.delete(oldestAddress);
  }
  const recent = chatRate.get(ip) || [];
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
    let result;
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
      // Keep the timeout active until the response body has been consumed.
      result = await upstream.json().catch(() => ({}));
    } finally {
      clearTimeout(timeout);
    }
    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? 'The AI provider rejected the server key. Check ORCAROUTER_API_KEY in the hosting settings.'
        : 'The AI provider is temporarily unavailable. Please try again later.';
      return sendJson(res, 502, { error: message });
    }
    const content = result.choices?.[0]?.message?.content;
    const reply = typeof content === 'string'
      ? content
      : Array.isArray(content) ? content.map((part) => part.text || '').join('\n').trim() : '';
    if (!reply) return sendJson(res, 502, { error: 'The AI provider returned an empty answer.' });
    return sendJson(res, 200, { reply, model: result.model || CHAT_MODEL });
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : error?.name === 'AbortError' ? 504 : 500;
    const message = status === 400
      ? 'Invalid request.'
      : status === 504
        ? 'The AI provider took too long to respond. Please try again.'
        : 'The AI request failed. Please try again.';
    return sendJson(res, status, { error: message });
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

  if (pathname.includes('/social-preview')) {
    const mount = MOUNT_PREFIXES.find((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'));
    const routePath = mount ? pathname.slice(mount.length) || '/' : pathname;
    const match = routePath.match(/^\/social-preview(\/.*)\.png$/);
    if (match) {
      const previewRoute = match[1] || '/';
      const page = socialPageForPath(previewRoute);
      if (!page) { sendError(res, 404, 'Preview not found'); return; }
      const body = socialPreviewPng(page);
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': body.length,
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff'
      });
      if (req.method === 'HEAD') res.end();
      else res.end(body);
      return;
    }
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

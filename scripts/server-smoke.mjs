/**
 * Production HTTP smoke tests for app/server.js.
 * Run after the Vite build has been copied into app/.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { request as httpRequest } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';

const reservation = createServer();
await new Promise((resolve, reject) => {
  reservation.once('error', reject);
  reservation.listen(0, '127.0.0.1', resolve);
});
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));

const child = spawn(process.execPath, ['app/server.js'], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    HTTP_PLATFORM_PORT: '',
    ORCAROUTER_API_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let logs = '';
child.stdout.on('data', (chunk) => { logs += chunk; });
child.stderr.on('data', (chunk) => { logs += chunk; });

const base = `http://127.0.0.1:${port}`;
const failures = [];
let passed = 0;
const check = (name, condition, detail = '') => {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(name + (detail ? `: ${detail}` : ''));
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
};

async function waitForServer() {
  for (let i = 0; i < 50; i += 1) {
    if (child.exitCode !== null) throw new Error(`Server exited early. ${logs}`);
    try {
      const response = await fetch(base, { signal: AbortSignal.timeout(500) });
      if (response.status) return;
    } catch {}
    await delay(100);
  }
  throw new Error(`Server did not start. ${logs}`);
}

try {
  await waitForServer();

  console.log('— production HTTP server —');
  const root = await fetch(base + '/');
  const html = await root.text();
  check('root serves production HTML', root.status === 200 && /<html/i.test(html));
  check('root HTML is not cached', root.headers.get('cache-control') === 'no-cache');

  const app = await fetch(base + '/app/');
  check('/app/ mount serves the app shell', app.status === 200 && (await app.text()).includes('MathForge'));

  const oldMount = await fetch(base + '/app2/');
  check('legacy /app2/ mount remains compatible', oldMount.status === 200 && (await oldMount.text()).includes('MathForge'));

  const spa = await fetch(base + '/app/tools/graphing-calculator');
  check('mounted SPA route falls back to index.html', spa.status === 200 && (await spa.text()).includes('MathForge'));

  const profile = await fetch(base + '/app/profile');
  check('/app/profile refresh serves the app shell', profile.status === 200 && (await profile.text()).includes('MathForge'));

  const learningLab = await fetch(base + '/app/learning-lab');
  check('/app/learning-lab refresh serves the app shell', learningLab.status === 200 && (await learningLab.text()).includes('MathForge'));

  const oldSpa = await fetch(base + '/app2/tools/graphing-calculator');
  check('legacy mounted SPA route falls back to index.html', oldSpa.status === 200 && (await oldSpa.text()).includes('MathForge'));

  const redirectApp = await fetch(base + '/app', { redirect: 'manual' });
  check('/app redirects to slash form', redirectApp.status === 308 && redirectApp.headers.get('location') === '/app/');

  const redirectOld = await fetch(base + '/app2', { redirect: 'manual' });
  check('/app2 redirects to slash form', redirectOld.status === 308 && redirectOld.headers.get('location') === '/app2/');

  const missing = await fetch(base + '/assets/mathforge-smoke-missing.js');
  check('missing root asset returns 404, not index.html', missing.status === 404);

  const missingMounted = await fetch(base + '/app/assets/mathforge-smoke-missing.js');
  check('missing /app asset returns 404', missingMounted.status === 404);

  const missingLegacy = await fetch(base + '/app2/assets/mathforge-smoke-missing.js');
  check('missing /app2 asset returns 404', missingLegacy.status === 404);

  const scriptMatch = html.match(/(?:src)=["']([^"']+\.js)["']/);
  check('production HTML references a built JavaScript bundle', Boolean(scriptMatch));
  if (scriptMatch) {
    const scriptPath = new URL(scriptMatch[1], base + '/').pathname;
    const script = await fetch(base + scriptPath);
    check('built JavaScript bundle is served with JavaScript MIME', script.status === 200 && /javascript/.test(script.headers.get('content-type') || ''));
  }

  const cssMatch = html.match(/href=["']([^"']+\.css)["']/);
  check('production HTML references a built CSS bundle', Boolean(cssMatch));
  if (cssMatch) {
    const cssPath = new URL(cssMatch[1], base + '/').pathname;
    const css = await fetch(base + cssPath);
    check('built CSS bundle is served with CSS MIME', css.status === 200 && /text\/css/.test(css.headers.get('content-type') || ''));
  }

  const head = await fetch(base + '/', { method: 'HEAD' });
  check('HEAD request returns headers without a body', head.status === 200 && Number(head.headers.get('content-length')) > 0 && (await head.text()) === '');

  const gzipHeaders = await new Promise((resolve, reject) => {
    const request = httpRequest(base + '/', { headers: { 'Accept-Encoding': 'gzip' } }, (response) => {
      response.resume();
      response.once('end', () => resolve(response.headers));
    });
    request.once('error', reject);
    request.end();
  });
  check('gzip compression is enabled for HTML', gzipHeaders['content-encoding'] === 'gzip');

  const method = await fetch(base + '/unknown', { method: 'POST' });
  check('unsupported HTTP methods return 405', method.status === 405 && method.headers.get('allow') === 'GET, HEAD');

  const chat = await fetch(base + '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: '2+2' }] }),
  });
  const chatBody = await chat.json();
  check('chat API reports missing provider key clearly', chat.status === 503 && /ORCAROUTER_API_KEY/.test(chatBody.error || ''));

  const mountedChat = await fetch(base + '/app/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: '2+2' }] }),
  });
  check('mounted chat API route reaches the API handler', mountedChat.status === 503);

  console.log(`\nProduction server smoke tests: ${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  child.kill('SIGTERM');
  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    delay(2000),
  ]);
}

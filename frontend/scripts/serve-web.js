/**
 * Taka Pathao — static web server with a same-origin API proxy.
 *
 * Serves the exported web app (dist/) and forwards every /api/* request to
 * the Giga Exchange backend. Because the app and the API share one origin,
 * there are NO CORS problems at all.
 *
 * Usage:
 *   node scripts/serve-web.js
 *
 * Env:
 *   PORT           – port to listen on (default 8081)
 *   BACKEND_URL    – backend base URL (overrides EXPO_PUBLIC_API_URL from .env)
 *
 * By default the proxy targets EXPO_PUBLIC_API_URL from the project .env — the
 * same URL that is baked into the app bundle — so `npm run web` automatically
 * talks to the backend you configured there. Fallback: http://127.0.0.1:8000.
 */
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = parseInt(process.env.PORT || '8081', 10);
const DIST = path.join(__dirname, '..', 'dist');

/** Minimal .env reader (no dependency on Expo/dotenv being loaded). */
function readEnvFile(name) {
  const file = path.join(__dirname, '..', name);
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let value = m[2];
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[m[1]] = value;
  }
  return out;
}

/**
 * Mirrors normalizeUrl() in src/config.ts:
 *  - adds http:// when the scheme is missing
 *  - adds :8000 to an http:// URL with no explicit port or path
 *  - leaves https:// URLs alone (Funnel / TLS on 443)
 */
function normalizeBackendUrl(raw) {
  let v = String(raw || '').trim().replace(/\/+$/, '');
  if (!v) return 'http://127.0.0.1:8000';
  if (!/^https?:\/\//i.test(v)) v = `http://${v}`;
  const isHttp = /^http:\/\//i.test(v);
  const hasPort = /^https?:\/\/[^/:]+:\d+/i.test(v);
  const hasPath = /^https?:\/\/[^/]+\/./i.test(v);
  if (isHttp && !hasPort && !hasPath) v = `${v}:8000`;
  return v;
}

const fileEnv = { ...readEnvFile('.env'), ...readEnvFile('.env.local') };
const BACKEND_URL =
  process.env.BACKEND_URL || fileEnv.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const BACKEND_SOURCE = process.env.BACKEND_URL
  ? 'BACKEND_URL'
  : fileEnv.EXPO_PUBLIC_API_URL
    ? '.env EXPO_PUBLIC_API_URL'
    : 'default';
const BACKEND = new URL(normalizeBackendUrl(BACKEND_URL));
const IS_HTTPS = BACKEND.protocol === 'https:';
const TRANSPORT = IS_HTTPS ? https : http;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function proxyApi(req, res) {
  const target = {
    protocol: BACKEND.protocol,
    hostname: BACKEND.hostname,
    port: BACKEND.port || (IS_HTTPS ? 443 : 80),
    method: req.method,
    path: req.url,
    headers: { ...req.headers, host: BACKEND.host },
  };
  if (IS_HTTPS) target.servername = BACKEND.hostname; // SNI for TLS / Funnel
  const preq = TRANSPORT.request(target, (pres) => {
    res.writeHead(pres.statusCode || 502, pres.headers);
    pres.pipe(res);
  });
  preq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'application/json' });
    }
    res.end(
      JSON.stringify({
        success: false,
        error: {
          code: 'BACKEND_UNREACHABLE',
          message: `Cannot reach the backend at ${BACKEND.origin}: ${err.message}`,
        },
      })
    );
  });
  req.pipe(preq);
}

function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://x').pathname);
  } catch {
    pathname = '/';
  }
  if (pathname === '/') pathname = '/index.html';

  let filePath = path.join(DIST, pathname);
  // Path-traversal guard
  if (!filePath.startsWith(DIST)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback
    filePath = path.join(DIST, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'content-type': type,
    'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = req.url || '';
  if (url.startsWith('/api/') || url === '/api' || url.startsWith('/docs') || url === '/openapi.json' || url.startsWith('/redoc')) {
    proxyApi(req, res);
    return;
  }
  serveStatic(req, res);
});

// Proxy WebSocket upgrades (Metro HMR) — only relevant in dev.
server.on('upgrade', (req, socket, head) => {
  const metroPort = parseInt(process.env.METRO_PORT || '8082', 10);
  const preq = http.request({
    hostname: '127.0.0.1',
    port: metroPort,
    path: req.url,
    headers: req.headers,
  });
  preq.on('upgrade', (pres, psocket, phead) => {
    const lines = [`HTTP/1.1 101 ${pres.statusMessage || 'Switching Protocols'}`];
    for (const [k, v] of Object.entries(pres.headers)) lines.push(`${k}: ${v}`);
    socket.write(lines.join('\r\n') + '\r\n\r\n');
    if (phead && phead.length) socket.write(phead);
    psocket.pipe(socket);
    socket.pipe(psocket);
  });
  preq.on('error', () => socket.destroy());
  if (head && head.length) preq.write(head);
  preq.end();
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(
    `Taka Pathao web: http://0.0.0.0:${PORT}  ->  static dist/ + /api -> ${BACKEND.origin} (from ${BACKEND_SOURCE})`
  );
});

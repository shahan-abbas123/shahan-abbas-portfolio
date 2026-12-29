'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_FILE = path.join(ROOT, 'data', 'portfolio.json');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');

function loadEnv() {
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}
loadEnv();

const PORT = Number(process.env.PORT || 3000);
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'shahanabbas';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-this-password';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map();

fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function readPortfolio() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writePortfolio(value) {
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tempFile, DATA_FILE);
}

function sendJson(res, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index > -1) cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return cookies;
}

function getSession(req) {
  const token = parseCookies(req).portfolio_session;
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return { token, session };
}

function requireAuth(req, res) {
  const current = getSession(req);
  if (!current) {
    sendJson(res, 401, { error: 'Please log in to continue.' });
    return false;
  }
  return true;
}

function readBody(req, limitBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(Object.assign(new Error('Request is too large.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req, limitBytes) {
  const raw = await readBody(req, limitBytes);
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON request.'), { statusCode: 400 });
  }
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function safeFilename(ext) {
  return `${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${ext}`;
}

async function handleApi(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/portfolio') {
    return sendJson(res, 200, readPortfolio());
  }

  if (req.method === 'GET' && pathname === '/api/session') {
    return sendJson(res, 200, { authenticated: Boolean(getSession(req)) });
  }

  if (req.method === 'POST' && pathname === '/api/login') {
    const body = await readJson(req, 16 * 1024);
    if (!safeEqual(body.username || '', ADMIN_USERNAME) || !safeEqual(body.password || '', ADMIN_PASSWORD)) {
      return sendJson(res, 401, { error: 'The username or password is incorrect.' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { createdAt: Date.now(), expiresAt: Date.now() + SESSION_TTL_MS });
    return sendJson(res, 200, { ok: true }, {
      'Set-Cookie': `portfolio_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_MS / 1000}`
    });
  }

  if (req.method === 'POST' && pathname === '/api/logout') {
    const current = getSession(req);
    if (current) sessions.delete(current.token);
    return sendJson(res, 200, { ok: true }, {
      'Set-Cookie': 'portfolio_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
    });
  }

  if (req.method === 'PUT' && pathname === '/api/portfolio') {
    if (!requireAuth(req, res)) return;
    const body = await readJson(req, 3 * 1024 * 1024);
    if (!body || typeof body !== 'object' || !body.profile || !Array.isArray(body.skills)) {
      return sendJson(res, 400, { error: 'The portfolio data is missing required fields.' });
    }
    writePortfolio(body);
    return sendJson(res, 200, { ok: true, message: 'Your portfolio has been saved.' });
  }

  if (req.method === 'POST' && pathname === '/api/upload') {
    if (!requireAuth(req, res)) return;
    const body = await readJson(req, 8 * 1024 * 1024);
    const dataUrl = String(body.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([a-z0-9+/=]+)$/i);
    if (!match) return sendJson(res, 400, { error: 'Please choose a JPG, PNG, WEBP, or GIF image.' });
    const mime = match[1].toLowerCase();
    const fileBuffer = Buffer.from(match[2], 'base64');
    if (!fileBuffer.length || fileBuffer.length > 5 * 1024 * 1024) {
      return sendJson(res, 413, { error: 'Images must be smaller than 5 MB.' });
    }
    const ext = mime === 'image/jpeg' || mime === 'image/jpg' ? 'jpg' : mime.split('/')[1];
    const filename = safeFilename(ext);
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), fileBuffer);
    return sendJson(res, 200, { ok: true, url: `/uploads/${filename}` });
  }

  return sendJson(res, 404, { error: 'API route not found.' });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, pathname) {
  let relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (!relative || relative.endsWith('/')) relative += 'index.html';
  const target = path.resolve(PUBLIC_DIR, relative);
  if (!target.startsWith(PUBLIC_DIR + path.sep) && target !== path.join(PUBLIC_DIR, 'index.html')) {
    res.writeHead(403); return res.end('Forbidden');
  }
  let filePath = target;
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    // Client-side routes (including /admin) are handled by the single-page app.
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url.pathname);
      return;
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res, url.pathname);
      return;
    }
    sendJson(res, 405, { error: 'Method not allowed.' });
  } catch (error) {
    if (!res.headersSent && !res.destroyed) {
      sendJson(res, error.statusCode || 500, { error: error.message || 'Something went wrong.' });
    }
  }
});

server.listen(PORT, () => {
  console.log(`\nShahan Abbas Portfolio is running at http://localhost:${PORT}`);
  console.log(`Admin dashboard: http://localhost:${PORT}/admin\n`);
});

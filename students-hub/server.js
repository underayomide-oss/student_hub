'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Store } = require('./lib/store');
const { hashPassword, verifyPassword } = require('./lib/passwords');
const { seedFor } = require('./lib/seed');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY = 100 * 1024;

const store = new Store(DATA_FILE);
const sessions = new Map(); // sessionId -> { userId, expires }
const loginAttempts = new Map(); // ip -> { count, resetAt }

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

// ---------- helpers ----------
function json(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(body));
}

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Request too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const sid = parseCookies(req).sid;
  const session = sid && sessions.get(sid);
  if (!session) return null;
  if (session.expires < Date.now()) {
    sessions.delete(sid);
    return null;
  }
  return store.findUserById(session.userId) || null;
}

function startSession(res, userId) {
  const sid = crypto.randomBytes(32).toString('hex');
  sessions.set(sid, { userId, expires: Date.now() + SESSION_TTL });
  return `sid=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL / 1000}`;
}

function publicUser(u) {
  const { passwordHash, ...rest } = u;
  return rest;
}

function tooManyAttempts(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 10;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (v) => String(v ?? '').trim();

// ---------- API handlers ----------
async function register(req, res) {
  const b = await readJson(req);
  const user = {
    fullName: clean(b.fullName),
    studentId: clean(b.studentId),
    email: clean(b.email).toLowerCase(),
    institution: clean(b.institution),
    department: clean(b.department),
    level: clean(b.level),
  };
  const password = String(b.password ?? '');

  const errors = {};
  if (user.fullName.length < 2) errors.fullName = 'Enter your full name.';
  if (user.studentId.length < 3) errors.studentId = 'Enter your student ID.';
  if (!EMAIL_RE.test(user.email)) errors.email = 'Enter a valid email address.';
  if (!user.institution) errors.institution = 'Enter your institution.';
  if (!user.department) errors.department = 'Enter your department.';
  if (!user.level) errors.level = 'Choose your level.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  if (Object.keys(errors).length) return json(res, 400, { error: 'Please fix the highlighted fields.', fields: errors });

  if (store.findUserByEmail(user.email)) return json(res, 409, { error: 'An account with this email already exists.', fields: { email: 'Already registered.' } });
  if (store.findUserByStudentId(user.studentId)) return json(res, 409, { error: 'This student ID is already registered.', fields: { studentId: 'Already registered.' } });

  user.id = crypto.randomUUID();
  user.passwordHash = hashPassword(password);
  user.createdAt = new Date().toISOString();
  store.addUser(user, seedFor());

  const cookie = startSession(res, user.id);
  json(res, 201, { user: publicUser(user) }, { 'Set-Cookie': cookie });
}

async function login(req, res) {
  if (tooManyAttempts(req.socket.remoteAddress)) return json(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' });
  const b = await readJson(req);
  const user = store.findUserByEmail(clean(b.email));
  const ok = user && verifyPassword(String(b.password ?? ''), user.passwordHash);
  if (!ok) return json(res, 401, { error: 'Email or password is incorrect.' });
  json(res, 200, { user: publicUser(user) }, { 'Set-Cookie': startSession(res, user.id) });
}

function logout(req, res) {
  const sid = parseCookies(req).sid;
  if (sid) sessions.delete(sid);
  json(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
}

function dashboard(req, res, user) {
  const rec = store.records(user.id);
  const now = Date.now();
  const week = now + 7 * 24 * 60 * 60 * 1000;
  const pending = rec.assignments.filter((a) => a.status === 'pending');
  const overdue = pending.filter((a) => new Date(a.due) < now);
  const upcoming = pending
    .filter((a) => new Date(a.due) >= now)
    .sort((a, b) => new Date(a.due) - new Date(b.due))
    .slice(0, 5);
  const avgProgress = rec.courses.length ? Math.round(rec.courses.reduce((s, c) => s + c.progress, 0) / rec.courses.length) : 0;
  json(res, 200, {
    user: publicUser(user),
    stats: {
      enrolledCourses: rec.courses.length,
      creditUnits: rec.courses.reduce((s, c) => s + c.units, 0),
      pendingAssignments: pending.length,
      overdueAssignments: overdue.length,
      dueThisWeek: pending.filter((a) => new Date(a.due) >= now && new Date(a.due) <= week).length,
      averageProgress: avgProgress,
    },
    upcoming: [...overdue, ...upcoming],
    courses: rec.courses,
    schedule: rec.schedule,
  });
}

async function handleApi(req, res, pathname) {
  const route = `${req.method} ${pathname}`;
  if (route === 'POST /api/register') return register(req, res);
  if (route === 'POST /api/login') return login(req, res);
  if (route === 'POST /api/logout') return logout(req, res);
  const user = currentUser(req);
  if (!user) return json(res, 401, { error: 'Please log in.' });
  if (route === 'GET /api/me') return json(res, 200, { user: publicUser(user) });
  if (route === 'GET /api/dashboard') return dashboard(req, res, user);
  return json(res, 404, { error: 'Not found.' });
}

// ---------- static files ----------
const PROTECTED = new Set(['/dashboard.html']);
const GUEST_ONLY = new Set(['/login.html', '/register.html']);

function serveStatic(req, res, pathname) {
  if (pathname === '/') pathname = '/index.html';
  const user = currentUser(req);
  if (PROTECTED.has(pathname) && !user) return redirect(res, '/login.html');
  if (GUEST_ONLY.has(pathname) && user) return redirect(res, '/dashboard.html');

  const file = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return json(res, 403, { error: 'Forbidden.' });
  fs.readFile(file, (err, data) => {
    if (err) return json(res, 404, { error: 'Not found.' });
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed.' });
    return serveStatic(req, res, pathname);
  } catch (err) {
    if (err.status) return json(res, err.status, { error: err.message });
    console.error(err);
    json(res, 500, { error: 'Something went wrong on our side.' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Students Hub running at http://localhost:${PORT}`));
}

module.exports = { server };

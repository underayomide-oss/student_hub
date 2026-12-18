'use strict';
// Run with: npm test   (uses only built-in Node modules)
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')), 'db.json');
const { server } = require('../server');

async function call(base, route, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(base + route, {
    method,
    redirect: 'manual',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: res.status, json, cookie: (res.headers.get('set-cookie') || '').split(';')[0], location: res.headers.get('location') };
}

const student = { fullName: 'Amara Okafor', studentId: 'SH/2024/10482', email: 'amara@example.com', institution: 'University of Lagos', department: 'Computer Science', level: '300', password: 'correct-horse-9' };

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  try {
    assert.equal((await call(base, '/api/dashboard')).status, 401, 'dashboard needs login');
    assert.equal((await call(base, '/dashboard.html')).location, '/login.html', 'page redirects guests');

    const bad = await call(base, '/api/register', { method: 'POST', body: { ...student, password: 'short', email: 'nope' } });
    assert.equal(bad.status, 400);
    assert.ok(bad.json.fields.password && bad.json.fields.email);

    const reg = await call(base, '/api/register', { method: 'POST', body: student });
    assert.equal(reg.status, 201);
    assert.ok(reg.cookie.startsWith('sid='));
    assert.equal(reg.json.user.passwordHash, undefined, 'hash never leaves the server');

    assert.equal((await call(base, '/api/register', { method: 'POST', body: student })).status, 409, 'duplicate email');

    const wrong = await call(base, '/api/login', { method: 'POST', body: { email: student.email, password: 'wrong-password' } });
    assert.equal(wrong.status, 401);

    const login = await call(base, '/api/login', { method: 'POST', body: { email: student.email, password: student.password } });
    assert.equal(login.status, 200);

    const dash = await call(base, '/api/dashboard', { cookie: login.cookie });
    assert.equal(dash.status, 200);
    assert.equal(dash.json.stats.enrolledCourses, 6);
    assert.equal(dash.json.stats.overdueAssignments, 1);

    assert.equal((await call(base, '/../server.js')).status !== 200, true, 'no path traversal');
    await call(base, '/api/logout', { method: 'POST', cookie: login.cookie });
    assert.equal((await call(base, '/api/dashboard', { cookie: login.cookie })).status, 401, 'logout ends session');
    console.log('All smoke tests passed.');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});

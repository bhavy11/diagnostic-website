// Automatic test for the production hardening (Step 17).
// Run from the server folder:  node scripts/test-step17.js
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const stamp = Date.now();
const email = `tmp_hard_${stamp}@test.local`;
const PASSWORD = 'TempPass12345';
const children = [];

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${detail}`); }
}

function start(port, extraEnv = {}) {
  const child = spawn(process.execPath, ['index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(port), ...extraEnv },
    stdio: 'ignore',
  });
  children.push(child);
  return child;
}

async function waitFor(port) {
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch(`http://localhost:${port}/health`)).ok) return; } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`server on ${port} did not start`);
}

const login = (port, password) =>
  fetch(`http://localhost:${port}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

async function main() {
  try {
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(`INSERT INTO users (name, email, password_hash) VALUES ('Tmp Hardening', $1, $2)`, [email, hash]);

    console.log('\nStartup checks');
    const noSecret = start(5073, { JWT_SECRET: '' });
    const exit = await Promise.race([
      new Promise((resolve) => noSecret.on('exit', (code) => resolve(code))),
      new Promise((resolve) => setTimeout(() => resolve('still running'), 6000)),
    ]);
    check('server refuses to start without JWT_SECRET (exit code 1)', exit === 1, `got ${exit}`);

    const shortSecret = start(5074, { NODE_ENV: 'production', JWT_SECRET: 'too-short' });
    const exit2 = await Promise.race([
      new Promise((resolve) => shortSecret.on('exit', (code) => resolve(code))),
      new Promise((resolve) => setTimeout(() => resolve('still running'), 6000)),
    ]);
    check('production refuses a short JWT_SECRET (exit code 1)', exit2 === 1, `got ${exit2}`);

    console.log('\nSecurity headers and development cookie');
    start(5070);
    await waitFor(5070);
    const health = await fetch('http://localhost:5070/health');
    check('X-Content-Type-Options: nosniff is set', health.headers.get('x-content-type-options') === 'nosniff');
    check('X-Powered-By (the Express hint) is hidden', health.headers.get('x-powered-by') === null);
    check('Strict-Transport-Security is set', !!health.headers.get('strict-transport-security'));

    let res = await login(5070, PASSWORD);
    const devCookie = res.headers.getSetCookie()[0] || '';
    check('login works (200)', res.status === 200, `got ${res.status}`);
    check('dev cookie is HttpOnly and SameSite=Lax', devCookie.includes('HttpOnly') && devCookie.includes('SameSite=Lax'), devCookie.split('=')[0]);
    check('dev cookie is not Secure (plain http locally)', !devCookie.includes('Secure'));

    console.log('\nLogin rate limit (only FAILED attempts count)');
    let allOk = true;
    for (let i = 0; i < 12; i++) allOk = allOk && (await login(5070, PASSWORD)).status === 200;
    check('12 successful logins in a row are never blocked', allOk);
    let wrongStatuses = [];
    for (let i = 0; i < 10; i++) wrongStatuses.push((await login(5070, 'wrong-password')).status);
    check('first 10 wrong passwords get a normal 401', wrongStatuses.every((s) => s === 401), wrongStatuses.join(','));
    res = await login(5070, 'wrong-password');
    const body = await res.json();
    check('the 11th wrong attempt is blocked (429) with a JSON message', res.status === 429 && /too many/.test(body.message), `got ${res.status}`);

    console.log('\nRegistration rate limit');
    const reg = () => fetch('http://localhost:5070/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}),
    });
    let regStatuses = [];
    for (let i = 0; i < 20; i++) regStatuses.push((await reg()).status);
    check('first 20 registration attempts are processed (400, missing fields)', regStatuses.every((s) => s === 400), regStatuses.join(','));
    res = await reg();
    check('the 21st is blocked (429)', res.status === 429, `got ${res.status}`);

    console.log('\nProduction cookie flags');
    start(5071, { NODE_ENV: 'production' });
    await waitFor(5071);
    res = await login(5071, PASSWORD);
    const prodCookie = res.headers.getSetCookie()[0] || '';
    check('production cookie is HttpOnly + Secure + SameSite=Lax', ['HttpOnly', 'Secure', 'SameSite=Lax'].every((f) => prodCookie.includes(f)), prodCookie);

    start(5072, { NODE_ENV: 'production', COOKIE_SAMESITE: 'none' });
    await waitFor(5072);
    res = await login(5072, PASSWORD);
    const crossCookie = res.headers.getSetCookie()[0] || '';
    check('COOKIE_SAMESITE=none switches to SameSite=None (still Secure)', crossCookie.includes('SameSite=None') && crossCookie.includes('Secure'), crossCookie);

    console.log('\nStrict database TLS');
    const time = await db.query('SELECT NOW() AS t');
    check('database works with verify-full certificate checking', !!time.rows[0].t);
  } finally {
    await db.query('DELETE FROM users WHERE email = $1', [email]);
    children.forEach((c) => c.kill());
    console.log('\nCleanup done: temporary user removed, test servers stopped.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  children.forEach((c) => c.kill());
  process.exit(1);
});

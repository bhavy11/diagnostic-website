// Automatic test for the /tests API (Step 10).
// Run from the server folder:  node scripts/test-step10.js
// It starts its own server on port 5055, creates temporary users, runs checks, then cleans up.
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const PORT = 5055;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const adminEmail = `tmp_admin_${stamp}@test.local`;
const userEmail = `tmp_user_${stamp}@test.local`;
const testName = `TEMP TEST ${stamp}`;

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${detail}`); }
}

// Small helper: send a request, return { status, body }
async function send(method, url, body, cookie) {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch (e) { /* no body */ }
  return { status: res.status, body: json, res };
}

async function login(email) {
  const r = await send('POST', '/auth/login', { email, password: PASSWORD });
  const setCookie = r.res.headers.getSetCookie()[0] || '';
  return setCookie.split(';')[0]; // "token=eyJ..." is what the browser would send back
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`${BASE}/health`); if (r.ok) return; } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('test server did not start');
}

async function main() {
  // Make sure the table exists (Step 9 migration)
  const t = await db.query("SELECT to_regclass('public.tests') AS t");
  if (!t.rows[0].t) {
    console.log('The "tests" table does not exist. Run:  node db/migrate.js   then try again.');
    process.exit(2);
  }

  // Start a separate server on port 5055
  const server = spawn(process.execPath, ['index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });

  try {
    await waitForServer();

    // Temporary accounts (inserted directly, so we never need your real passwords)
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES
       ('Tmp Admin', $1, $3, 'admin'), ('Tmp User', $2, $3, 'user')`,
      [adminEmail, userEmail, hash]
    );
    const adminCookie = await login(adminEmail);
    const userCookie = await login(userEmail);
    check('setup: both temporary accounts can log in', adminCookie.startsWith('token=') && userCookie.startsWith('token='));

    console.log('\nPublic access');
    let r = await send('GET', '/tests');
    check('GET /tests works without login (200)', r.status === 200 && Array.isArray(r.body.tests), `got ${r.status}`);

    console.log('\nWho is allowed to add tests');
    const payload = { name: testName, description: 'temporary', price: 350, preparation: 'none' };
    r = await send('POST', '/tests', payload);
    check('POST /tests with no login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('POST', '/tests', payload, userCookie);
    check('POST /tests as a normal user is refused (403)', r.status === 403, `got ${r.status}`);
    r = await send('POST', '/tests', payload, adminCookie);
    check('POST /tests as admin creates it (201)', r.status === 201 && r.body.test && r.body.test.id, `got ${r.status}`);
    const id = r.body && r.body.test && r.body.test.id;

    console.log('\nValidation');
    r = await send('POST', '/tests', payload, adminCookie);
    check('duplicate name is refused (409)', r.status === 409, `got ${r.status}`);
    r = await send('POST', '/tests', { name: `${testName} bad`, price: -5 }, adminCookie);
    check('negative price is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('GET', '/tests/abc');
    check('non-numeric id is refused (400)', r.status === 400, `got ${r.status}`);

    console.log('\nReading');
    r = await send('GET', '/tests');
    check('new test appears in the public list', r.body.tests.some((x) => x.id === id));
    r = await send('GET', `/tests/${id}`);
    check('GET /tests/:id returns it (200)', r.status === 200 && r.body.test.name === testName, `got ${r.status}`);

    console.log('\nEditing');
    r = await send('PUT', `/tests/${id}`, { price: 400 }, userCookie);
    check('PUT as a normal user is refused (403)', r.status === 403, `got ${r.status}`);
    r = await send('PUT', `/tests/${id}`, { price: 400 }, adminCookie);
    check('PUT price changes the price to 400', r.status === 200 && Number(r.body.test.price) === 400, `got ${r.status}`);
    check('PUT price leaves the name unchanged (COALESCE)', r.body.test.name === testName);

    console.log('\nHiding (soft delete)');
    r = await send('DELETE', `/tests/${id}`, null, adminCookie);
    check('DELETE as admin works (200)', r.status === 200, `got ${r.status}`);
    r = await send('GET', `/tests/${id}`);
    check('hidden test returns 404 publicly', r.status === 404, `got ${r.status}`);
    const row = await db.query('SELECT is_active FROM tests WHERE id = $1', [id]);
    check('row still exists in the database with is_active = false', row.rows.length === 1 && row.rows[0].is_active === false);
  } finally {
    // Clean up everything we created, no matter what happened
    await db.query('DELETE FROM tests WHERE name LIKE $1', [`TEMP TEST ${stamp}%`]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [[adminEmail, userEmail]]);
    server.kill();
    console.log('\nCleanup done: temporary users and test rows removed.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

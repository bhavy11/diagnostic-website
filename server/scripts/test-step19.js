// Automatic test for test categories (Step 19).
// Run from the server folder:  node scripts/test-step19.js
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const PORT = 5076;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const adminEmail = `tmp_admin19_${stamp}@test.local`;
const testName = `TEMP19 test ${stamp}`;

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${detail}`); }
}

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

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch(`${BASE}/health`)).ok) return; } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('test server did not start');
}

async function main() {
  const col = await db.query("SELECT to_regclass('public.tests') AS t, (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'tests' AND column_name = 'category') AS c");
  if (!col.rows[0].t || Number(col.rows[0].c) === 0) {
    console.log('The "category" column is missing. Run:  node db/migrate.js   then try again.');
    process.exit(2);
  }

  const server = spawn(process.execPath, ['index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });

  try {
    await waitForServer();
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(`INSERT INTO users (name, email, password_hash, role) VALUES ('Tmp Admin', $1, $2, 'admin')`, [adminEmail, hash]);
    const login = await send('POST', '/auth/login', { email: adminEmail, password: PASSWORD });
    const admin = (login.res.headers.getSetCookie()[0] || '').split(';')[0];
    check('setup: temporary admin can log in', admin.startsWith('token='));

    console.log('\nCreating with a category');
    let r = await send('POST', '/tests', { name: testName, price: 100, category: '  Heart  ' }, admin);
    check('admin creates a test with a category (201)', r.status === 201, `got ${r.status}`);
    const id = r.body && r.body.test && r.body.test.id;
    check('the category is saved trimmed', r.body.test.category === 'Heart', `got "${r.body.test.category}"`);
    r = await send('POST', '/tests', { name: `${testName} long`, price: 100, category: 'x'.repeat(61) }, admin);
    check('a category over 60 characters is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/tests', { name: `${testName} nocat`, price: 100 }, admin);
    check('a test without a category still works (category is null)', r.status === 201 && r.body.test.category === null, `got ${r.status}`);

    console.log('\nReading (public)');
    r = await send('GET', '/tests');
    const listed = r.body.tests.find((t) => t.id === id);
    check('the public list includes the category', listed && listed.category === 'Heart');
    r = await send('GET', `/tests/${id}`);
    check('the single-test route includes the category', r.status === 200 && r.body.test.category === 'Heart', `got ${r.status}`);

    console.log('\nEditing');
    r = await send('PUT', `/tests/${id}`, { price: 150 }, admin);
    check('changing only the price keeps the category', r.status === 200 && r.body.test.category === 'Heart' && Number(r.body.test.price) === 150);
    r = await send('PUT', `/tests/${id}`, { category: 'Diabetes' }, admin);
    check('changing only the category keeps the price', r.status === 200 && r.body.test.category === 'Diabetes' && Number(r.body.test.price) === 150);
    r = await send('PUT', `/tests/${id}`, { category: 'y'.repeat(61) }, admin);
    check('an over-long category on edit is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('PUT', `/tests/${id}`, { category: 'Heart' });
    check('editing without login is refused (401)', r.status === 401, `got ${r.status}`);
  } finally {
    await db.query('DELETE FROM tests WHERE name LIKE $1', [`TEMP19 test ${stamp}%`]);
    await db.query('DELETE FROM users WHERE email = $1', [adminEmail]);
    server.kill();
    console.log('\nCleanup done: temporary user and tests removed.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

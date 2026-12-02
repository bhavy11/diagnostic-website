// Automatic test for: "Replace with the standard catalogue", hidden tests and "Show again" (Step 21).
// Run from the server folder:  node scripts/test-step21.js
// Part B briefly hides tests in your local database. It records which tests were visible first and
// puts every test back exactly as it was, even if a check fails.
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { standardTests, replaceWithStandardTests } = require('../db/standard-tests');
const fs = require('fs');

const PORT = 5079;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const adminEmail = `tmp_admin21_${stamp}@test.local`;
const patientEmail = `tmp_pat21_${stamp}@test.local`;
const tempTest = `TEMP21 old test ${stamp}`;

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
const login = async (email) => {
  const r = await send('POST', '/auth/login', { email, password: PASSWORD });
  return (r.res.headers.getSetCookie()[0] || '').split(';')[0];
};
async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/health`)).ok) return; } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('test server did not start');
}

async function main() {
  const total = standardTests.length;

  // ------------------------------------------------ Part A: the logic, in a throw-away copy that is rolled back
  console.log('\nReplace logic (in a throw-away copy, rolled back)');
  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  const a = {};
  try {
    await db.transaction(async (client) => {
      const q = (sql, params) => client.query(sql, params);
      await q('CREATE SCHEMA test_step21');
      await q('SET LOCAL search_path TO test_step21');
      await q(schemaSql);
      await q("INSERT INTO tests (name, price) VALUES ('My old test A', 10), ('My old test B', 20)");
      await q("INSERT INTO tests (name, price, is_active) VALUES ('Lipid Profile', 777, FALSE)"); // a standard test someone hid earlier

      a.first = await replaceWithStandardTests(q);
      a.activeCount = Number((await q('SELECT COUNT(*) AS n FROM tests WHERE is_active = TRUE')).rows[0].n);
      a.oldRows = (await q("SELECT name, price, is_active FROM tests WHERE name LIKE 'My old test %' ORDER BY name")).rows;
      a.lipid = (await q("SELECT price, is_active, category FROM tests WHERE name = 'Lipid Profile'")).rows[0];
      a.second = await replaceWithStandardTests(q);
      throw new Error('ROLLBACK_ON_PURPOSE');
    });
  } catch (err) {
    if (err.message !== 'ROLLBACK_ON_PURPOSE') throw err;
  }
  check('replace hides the 2 tests that are not in the standard list', a.first.hidden === 2, JSON.stringify(a.first));
  check('...but does not erase them (rows and prices are kept)', a.oldRows.length === 2 && a.oldRows.every((r) => r.is_active === false) && Number(a.oldRows[0].price) === 10);
  check('a standard test that had been hidden is shown again', a.first.shownAgain === 1 && a.lipid.is_active === true);
  check('...and keeps its own price (777)', Number(a.lipid.price) === 777);
  check('every missing standard test is added', a.first.added === total - 1, JSON.stringify(a.first));
  check('afterwards exactly the standard catalogue is visible', a.activeCount === total, `${a.activeCount} vs ${total}`);
  check('running replace again changes nothing', a.second.hidden === 0 && a.second.shownAgain === 0 && a.second.added === 0, JSON.stringify(a.second));

  // ------------------------------------------------ Part B: through the real server and admin routes
  console.log('\nThrough the real server');
  const before = await db.query('SELECT id, is_active FROM tests');
  const wasActive = before.rows.filter((r) => r.is_active).map((r) => r.id);
  const server = spawn(process.execPath, ['index.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  try {
    await waitForServer();
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(`INSERT INTO users (name, email, password_hash, role) VALUES ('Tmp Admin', $1, $3, 'admin'), ('Tmp Patient', $2, $3, 'user')`, [adminEmail, patientEmail, hash]);
    const admin = await login(adminEmail);
    const patient = await login(patientEmail);
    const temp = await db.query("INSERT INTO tests (name, price) VALUES ($1, 55) RETURNING id", [tempTest]);
    const tempId = temp.rows[0].id;

    let r = await send('GET', '/admin/tests');
    check('GET /admin/tests without login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('GET', '/admin/tests', null, patient);
    check('GET /admin/tests as a patient is refused (403)', r.status === 403, `got ${r.status}`);
    r = await send('POST', '/admin/tests/standard-catalogue', { replace: true }, patient);
    check('replace as a patient is refused (403)', r.status === 403, `got ${r.status}`);
    r = await send('POST', '/admin/tests/standard-catalogue', { replace: true });
    check('replace without login is refused (401)', r.status === 401, `got ${r.status}`);

    r = await send('GET', '/admin/tests', null, admin);
    const mine = r.body.tests.find((t) => t.id === tempId);
    check('admin list includes a new test and says it is visible', r.status === 200 && mine && mine.is_active === true);

    r = await send('POST', '/admin/tests/standard-catalogue', { replace: true }, admin);
    check('admin replace succeeds (200)', r.status === 200, `got ${r.status} ${JSON.stringify(r.body)}`);
    check('the reply reports that it hid at least our extra test', r.body.hidden >= 1, JSON.stringify(r.body));

    r = await send('GET', '/tests');
    check('the PUBLIC list is now exactly the standard catalogue', r.body.tests.length === total, `${r.body.tests.length} vs ${total}`);
    check('our extra test is gone from the public list', !r.body.tests.some((t) => t.id === tempId));

    r = await send('GET', '/admin/tests', null, admin);
    const hiddenOne = r.body.tests.find((t) => t.id === tempId);
    check('but it still exists for the admin, marked hidden (not erased)', hiddenOne && hiddenOne.is_active === false && Number(hiddenOne.price) === 55);

    r = await send('PUT', `/tests/${tempId}`, { is_active: true }, admin);
    check('"Show again" works (PUT is_active true)', r.status === 200 && r.body.test.is_active === true, `got ${r.status}`);
    r = await send('GET', '/tests');
    check('and it is visible to patients again', r.body.tests.some((t) => t.id === tempId));

    r = await send('POST', '/admin/tests/standard-catalogue', {}, admin);
    check('plain "Add" (no replace) hides nothing', r.status === 200 && r.body.added === 0 && r.body.hidden === undefined, JSON.stringify(r.body));
  } finally {
    // Put every test back exactly as it was before this script ran
    await db.query('UPDATE tests SET is_active = (id = ANY($1::int[]))', [wasActive]);
    await db.query('DELETE FROM tests WHERE name = $1', [tempTest]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [[adminEmail, patientEmail]]);
    server.kill();
    const after = await db.query('SELECT id FROM tests WHERE is_active = TRUE');
    const restored = after.rows.map((x) => x.id).sort((x, y) => x - y).join(',') === [...wasActive].sort((x, y) => x - y).join(',');
    check('your local tests are back exactly as they were (same visible set)', restored);
    console.log('\nCleanup done: temporary users and test removed; test visibility restored.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

// Automatic test for: self-updating database structure + the standard test catalogue (Step 20).
// Run from the server folder:  node scripts/test-step20.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');
const ensureSchema = require('../db/ensure-schema');
const { standardTests, importStandardTests } = require('../db/standard-tests');

const PORT = 5078;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const adminEmail = `tmp_admin20_${stamp}@test.local`;
const patientEmail = `tmp_pat20_${stamp}@test.local`;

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
  // ---------------------------------------------------------------- the catalogue itself
  console.log('\nThe standard catalogue (data quality)');
  const names = standardTests.map((t) => t[0]);
  check('has at least 85 tests', standardTests.length >= 85, `${standardTests.length}`);
  check('every name is unique (ignoring capital letters)', new Set(names.map((n) => n.toLowerCase())).size === names.length);
  check('every name fits the database (1 to 150 characters)', names.every((n) => n.length >= 1 && n.length <= 150));
  check('every test has a description and a preparation note', standardTests.every((t) => t[1] && t[3]));
  check('every price is a positive number', standardTests.every((t) => Number.isFinite(t[2]) && t[2] > 0));
  check('every test has a category of 60 characters or fewer', standardTests.every((t) => t[4] && t[4].length <= 60));
  const categories = [...new Set(standardTests.map((t) => t[4]))];
  check('there are 12 categories', categories.length === 12, categories.join(', '));
  check('no category is nearly empty (each has at least 4 tests)', categories.every((c) => standardTests.filter((t) => t[4] === c).length >= 4));
  const originals = { 'Complete Blood Count (CBC)': 350, 'Blood Sugar (Fasting)': 120, 'Lipid Profile': 600, 'Thyroid Profile (T3, T4, TSH)': 550, 'Liver Function Test (LFT)': 700, 'Vitamin D (25-OH)': 900 };
  check('the six original sample tests keep their original prices', Object.entries(originals).every(([n, p]) => standardTests.find((t) => t[0] === n)?.[2] === p));
  const essentials = ['HbA1c (Glycated Hemoglobin)', 'Kidney Function Test (KFT)', 'Vitamin B12', 'Dengue NS1 Antigen', 'Full Body Checkup', 'TSH (Thyroid Stimulating Hormone)', 'Urine Routine & Microscopy', 'Blood Group & Rh Factor'];
  check('the everyday essentials are all included', essentials.every((n) => names.includes(n)));

  // ---------------------------------------------------------------- database behaviour, inside a transaction that is rolled back
  console.log('\nSelf-updating database structure and import (run in a throw-away copy, rolled back)');
  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  const oldSchemaSql = schemaSql.split('\n').filter((l) => !l.includes('ADD COLUMN IF NOT EXISTS category')).join('\n'); // how production looked

  const report = {};
  try {
    await db.transaction(async (client) => {
      const q = (sql, params) => client.query(sql, params);
      await q('CREATE SCHEMA test_step20');
      await q('SET LOCAL search_path TO test_step20');
      await q(oldSchemaSql);

      const hasCategory = async () =>
        Number((await q("SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = 'test_step20' AND table_name = 'tests' AND column_name = 'category'")).rows[0].n) === 1;

      report.beforeHas = await hasCategory();
      await q("INSERT INTO tests (name, price) VALUES ('Existing test', 99)");

      await ensureSchema((sql) => client.query(sql));
      report.afterHas = await hasCategory();
      report.rowKept = (await q("SELECT price FROM tests WHERE name = 'Existing test'")).rows[0]?.price;
      try { await ensureSchema((sql) => client.query(sql)); report.twice = true; } catch (e) { report.twice = e.message; }

      // A test with a standard name, a custom price and no category
      await q("INSERT INTO tests (name, price) VALUES ('Lipid Profile', 777)");
      report.first = await importStandardTests(q);
      const lipid = (await q("SELECT price, category FROM tests WHERE name = 'Lipid Profile'")).rows[0];
      report.lipid = lipid;
      report.second = await importStandardTests(q);
      report.rows = Number((await q('SELECT COUNT(*) AS n FROM tests')).rows[0].n);
      throw new Error('ROLLBACK_ON_PURPOSE');
    });
  } catch (err) {
    if (err.message !== 'ROLLBACK_ON_PURPOSE') throw err;
  }

  check('the old (production) structure really lacks the category column', report.beforeHas === false);
  check('ensureSchema adds the missing column', report.afterHas === true);
  check('ensureSchema keeps existing data', Number(report.rowKept) === 99, `${report.rowKept}`);
  check('ensureSchema can run twice without error (safe at every start-up)', report.twice === true, String(report.twice));
  check('first import adds every missing test', report.first.added === standardTests.length - 1, JSON.stringify(report.first));
  check('a test you already had keeps its own price (777)', Number(report.lipid.price) === 777, JSON.stringify(report.lipid));
  check('...and gets a category because it had none', report.lipid.category === 'Heart', JSON.stringify(report.lipid));
  check('second import adds nothing (no duplicates)', report.second.added === 0 && report.second.alreadyThere === standardTests.length, JSON.stringify(report.second));
  check('the table holds exactly the catalogue plus the one extra test', report.rows === standardTests.length + 1, `${report.rows}`);
  const leftover = await db.query("SELECT COUNT(*) AS n FROM information_schema.schemata WHERE schema_name = 'test_step20'");
  check('the throw-away copy left nothing behind', Number(leftover.rows[0].n) === 0);

  // ---------------------------------------------------------------- through the real server and the real admin route
  console.log('\nThe admin button, through the real server');
  const server = spawn(process.execPath, ['index.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  try {
    await waitForServer();
    check('the server starts with the self-updating structure step in place', true);
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(`INSERT INTO users (name, email, password_hash, role) VALUES ('Tmp Admin', $1, $3, 'admin'), ('Tmp Patient', $2, $3, 'user')`, [adminEmail, patientEmail, hash]);
    const admin = await login(adminEmail);
    const patient = await login(patientEmail);

    let r = await send('POST', '/admin/tests/standard-catalogue');
    check('no login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('POST', '/admin/tests/standard-catalogue', null, patient);
    check('a patient is refused (403)', r.status === 403, `got ${r.status}`);

    r = await send('POST', '/admin/tests/standard-catalogue', null, admin);
    check('admin import succeeds (200)', r.status === 200, `got ${r.status}`);
    check('the reply adds up: added + already there = total', r.body.added + r.body.alreadyThere === r.body.total && r.body.total === standardTests.length, JSON.stringify(r.body));
    r = await send('POST', '/admin/tests/standard-catalogue', null, admin);
    check('running it again adds nothing', r.body.added === 0, JSON.stringify(r.body));

    r = await send('GET', '/tests');
    const listed = new Set(r.body.tests.map((t) => t.name));
    check('every standard test is now in the PUBLIC list', standardTests.every((t) => listed.has(t[0])), `${r.body.tests.length} listed`);
    const sample = r.body.tests.find((t) => t.name === 'HbA1c (Glycated Hemoglobin)');
    check('a sample test shows category and preparation', sample && sample.category === 'Diabetes' && /fasting/i.test(sample.preparation), JSON.stringify(sample));
  } finally {
    await db.query('DELETE FROM users WHERE email = ANY($1)', [[adminEmail, patientEmail]]);
    server.kill();
    console.log('\nCleanup done: temporary users removed. (The standard tests were added to your catalogue on purpose.)');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

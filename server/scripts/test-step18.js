// Automatic test for "admin creates collectors" (Step 18).
// Run from the server folder:  node scripts/test-step18.js
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const PORT = 5075;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const adminEmail = `tmp_admin18_${stamp}@test.local`;
const patientEmail = `tmp_pat18_${stamp}@test.local`;
const newEmail = `new_collector_${stamp}@test.local`;
const NEW_PASSWORD = 'Brand-New-Pass-77';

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

async function login(email, password = PASSWORD) {
  const r = await send('POST', '/auth/login', { email, password });
  return { status: r.status, cookie: (r.res.headers.getSetCookie()[0] || '').split(';')[0] };
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch(`${BASE}/health`)).ok) return; } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('test server did not start');
}

async function main() {
  const server = spawn(process.execPath, ['index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });

  try {
    await waitForServer();
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ('Tmp Admin', $1, $3, 'admin'), ('Tmp Patient', $2, $3, 'user')`,
      [adminEmail, patientEmail, hash]
    );
    const admin = (await login(adminEmail)).cookie;
    const patient = (await login(patientEmail)).cookie;
    check('setup: temporary admin and patient can log in', admin.startsWith('token=') && patient.startsWith('token='));

    const payload = { name: 'New Collector', email: newEmail, phone: '9000012345', password: NEW_PASSWORD };

    console.log('\nWho may create collectors');
    let r = await send('POST', '/admin/collectors', payload);
    check('no login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('POST', '/admin/collectors', payload, patient);
    check('a patient is refused (403)', r.status === 403, `got ${r.status}`);

    console.log('\nValidation');
    r = await send('POST', '/admin/collectors', { ...payload, name: '   ' }, admin);
    check('blank name is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/admin/collectors', { ...payload, email: 'not-an-email' }, admin);
    check('invalid email is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/admin/collectors', { ...payload, password: 'short123' }, admin);
    check('password under 10 characters is refused (400)', r.status === 400, `got ${r.status}`);
    const none = await db.query('SELECT COUNT(*) FROM users WHERE email = $1', [newEmail]);
    check('none of the refused requests created an account', Number(none.rows[0].count) === 0);

    console.log('\nCreating a collector');
    r = await send('POST', '/admin/collectors', { ...payload, role: 'admin' }, admin); // tries to sneak in role: admin
    check('admin creates a collector (201)', r.status === 201, `got ${r.status} ${JSON.stringify(r.body)}`);
    check('role is collector even though the request asked for admin', r.body.collector && r.body.collector.role === 'collector');
    check('the reply never contains a password or hash', !JSON.stringify(r.body).toLowerCase().includes('password'));
    r = await send('POST', '/admin/collectors', payload, admin);
    check('the same email again is refused (409)', r.status === 409, `got ${r.status}`);
    r = await send('POST', '/admin/collectors', { ...payload, email: newEmail.toUpperCase() }, admin);
    check('the same email in capital letters is also refused (409)', r.status === 409, `got ${r.status}`);

    console.log('\nThe new collector can really work');
    const loggedIn = await login(newEmail, NEW_PASSWORD);
    check('new collector logs in with the chosen password', loggedIn.status === 200 && loggedIn.cookie.startsWith('token='), `got ${loggedIn.status}`);
    r = await send('GET', '/collector/bookings', null, loggedIn.cookie);
    check('and can open the collector pickups (200)', r.status === 200, `got ${r.status}`);
    r = await send('GET', '/admin/bookings', null, loggedIn.cookie);
    check('but cannot open the admin bookings (403)', r.status === 403, `got ${r.status}`);
    const stored = await db.query('SELECT password_hash FROM users WHERE email = $1', [newEmail]);
    check('the password is stored hashed, not readable', stored.rows[0].password_hash.startsWith('$2') && !stored.rows[0].password_hash.includes(NEW_PASSWORD));

    console.log('\nThe list');
    r = await send('GET', '/admin/collectors', null, admin);
    const listed = r.body.collectors.find((c) => c.email === newEmail);
    check('the new collector appears in the admin list with their email', !!listed && listed.name === 'New Collector');
    check('admins and patients are not in the collector list', r.body.collectors.every((c) => c.email !== adminEmail && c.email !== patientEmail));
  } finally {
    await db.query('DELETE FROM users WHERE email = ANY($1)', [[adminEmail, patientEmail, newEmail]]);
    server.kill();
    console.log('\nCleanup done: temporary users removed.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

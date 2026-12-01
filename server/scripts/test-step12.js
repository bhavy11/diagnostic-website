// Automatic test for the admin + collector workflow (Step 12).
// Run from the server folder:  node scripts/test-step12.js
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const PORT = 5057;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const emails = {
  admin: `tmp_admin12_${stamp}@test.local`,
  col1: `tmp_col1_${stamp}@test.local`,
  col2: `tmp_col2_${stamp}@test.local`,
  patient: `tmp_pat12_${stamp}@test.local`,
};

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

async function login(email) {
  const r = await send('POST', '/auth/login', { email, password: PASSWORD });
  return (r.res.headers.getSetCookie()[0] || '').split(';')[0];
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`${BASE}/health`); if (r.ok) return; } catch (e) { /* not up yet */ }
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

    // Temporary people: an admin, two collectors, one patient
    const hash = await bcrypt.hash(PASSWORD, 10);
    const users = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, role) VALUES
        ('Tmp Admin', $1, NULL, $5, 'admin'),
        ('Tmp Collector 1', $2, '9000000001', $5, 'collector'),
        ('Tmp Collector 2', $3, '9000000002', $5, 'collector'),
        ('Tmp Patient', $4, '9111111111', $5, 'user')
       RETURNING id, email`,
      [emails.admin, emails.col1, emails.col2, emails.patient, hash]
    );
    const idOf = (email) => users.rows.find((u) => u.email === email).id;
    const patientId = idOf(emails.patient);
    const col1Id = idOf(emails.col1);

    // A temporary test, address (with a map pin) and a PLACED booking, inserted directly
    const test = await db.query(`INSERT INTO tests (name, price, preparation) VALUES ('TEMP12 test ${stamp}', 100, 'fast 8h') RETURNING id`);
    const addr = await db.query(
      `INSERT INTO addresses (user_id, line1, city, pincode, lat, lng) VALUES ($1, '5 Lake Road', 'Pune', '411002', 18.5204, 73.8567) RETURNING id`,
      [patientId]
    );
    const bk = await db.query(
      `INSERT INTO bookings (user_id, address_id, slot_start, total_amount) VALUES ($1, $2, NOW() + INTERVAL '1 day', 100) RETURNING id`,
      [patientId, addr.rows[0].id]
    );
    const bookingId = bk.rows[0].id;
    await db.query('INSERT INTO booking_items (booking_id, test_id, price) VALUES ($1, $2, 100)', [bookingId, test.rows[0].id]);

    const admin = await login(emails.admin);
    const col1 = await login(emails.col1);
    const col2 = await login(emails.col2);
    const patient = await login(emails.patient);
    check('setup: all four temporary people can log in', [admin, col1, col2, patient].every((c) => c.startsWith('token=')));

    console.log('\nWho may see the admin booking list');
    let r = await send('GET', '/admin/bookings');
    check('no login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('GET', '/admin/bookings', null, patient);
    check('patient is refused (403)', r.status === 403, `got ${r.status}`);
    r = await send('GET', '/admin/bookings', null, col1);
    check('collector is refused (403)', r.status === 403, `got ${r.status}`);
    r = await send('GET', '/admin/bookings?status=NOPE', null, admin);
    check('unknown status filter is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('GET', '/admin/bookings?status=PLACED', null, admin);
    const row = r.body.bookings.find((b) => b.id === bookingId);
    check('admin sees the PLACED booking with patient name and phone', r.status === 200 && row && row.patient_phone === '9111111111');
    r = await send('GET', '/admin/collectors', null, admin);
    check('admin sees both temporary collectors in the list', r.body.collectors.filter((c) => [col1Id, idOf(emails.col2)].includes(c.id)).length === 2);

    console.log('\nAssigning a collector');
    r = await send('PATCH', `/admin/bookings/${bookingId}/assign`, { collector_id: col1Id }, patient);
    check('patient cannot assign (403)', r.status === 403, `got ${r.status}`);
    r = await send('PATCH', `/admin/bookings/${bookingId}/assign`, { collector_id: patientId }, admin);
    check('assigning a non-collector is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('PATCH', '/admin/bookings/99999999/assign', { collector_id: col1Id }, admin);
    check('unknown booking is refused (404)', r.status === 404, `got ${r.status}`);
    r = await send('PATCH', `/admin/bookings/${bookingId}/assign`, { collector_id: col1Id }, admin);
    check('admin assigns collector 1 (COLLECTOR_ASSIGNED)', r.status === 200 && r.body.booking.status === 'COLLECTOR_ASSIGNED', `got ${r.status}`);

    console.log('\nCollector sees only their own work');
    r = await send('GET', '/collector/bookings', null, patient);
    check('patient cannot use collector routes (403)', r.status === 403, `got ${r.status}`);
    r = await send('GET', '/collector/bookings', null, admin);
    check('admin cannot use collector routes (403)', r.status === 403, `got ${r.status}`);
    r = await send('GET', '/collector/bookings', null, col1);
    const mine = r.body.bookings.find((b) => b.id === bookingId);
    check('collector 1 sees the assigned booking', !!mine);
    check('it includes patient phone and address', mine && mine.patient_phone === '9111111111' && mine.line1 === '5 Lake Road');
    check('it includes a Google Maps link built from the pin', mine && mine.maps_url.includes('destination=18.5204,73.8567'));
    check('it includes the test preparation note', mine && mine.items[0].preparation === 'fast 8h');
    r = await send('GET', '/collector/bookings', null, col2);
    check("collector 2 does NOT see collector 1's booking", r.body.bookings.every((b) => b.id !== bookingId));

    console.log('\nStatus changes follow the allowed order');
    r = await send('PATCH', `/collector/bookings/${bookingId}/status`, { status: 'ON_THE_WAY' }, col2);
    check("collector 2 cannot touch collector 1's booking (404)", r.status === 404, `got ${r.status}`);
    r = await send('PATCH', `/collector/bookings/${bookingId}/status`, { status: 'SAMPLE_COLLECTED' }, col1);
    check('cannot skip straight to SAMPLE_COLLECTED (409)', r.status === 409, `got ${r.status}`);
    r = await send('PATCH', `/collector/bookings/${bookingId}/status`, { status: 'REPORT_READY' }, col1);
    check('collector cannot set REPORT_READY (400)', r.status === 400, `got ${r.status}`);
    r = await send('PATCH', `/collector/bookings/${bookingId}/status`, { status: 'ON_THE_WAY' }, col1);
    check('ON_THE_WAY works', r.status === 200 && r.body.booking.status === 'ON_THE_WAY', `got ${r.status}`);
    r = await send('PATCH', `/collector/bookings/${bookingId}/status`, { status: 'ON_THE_WAY' }, col1);
    check('repeating the same step is refused (409)', r.status === 409, `got ${r.status}`);
    r = await send('PATCH', `/collector/bookings/${bookingId}/status`, { status: 'SAMPLE_COLLECTED' }, col1);
    check('SAMPLE_COLLECTED works', r.status === 200 && r.body.booking.status === 'SAMPLE_COLLECTED', `got ${r.status}`);

    console.log('\nAfter collection');
    r = await send('PATCH', `/bookings/${bookingId}/cancel`, null, patient);
    check('patient can no longer cancel (409)', r.status === 409, `got ${r.status}`);
    r = await send('PATCH', `/admin/bookings/${bookingId}/assign`, { collector_id: idOf(emails.col2) }, admin);
    check('admin cannot reassign a collected booking (409)', r.status === 409, `got ${r.status}`);
    r = await send('PATCH', `/admin/bookings/${bookingId}/received`, null, col1);
    check('collector cannot mark received (403)', r.status === 403, `got ${r.status}`);
    r = await send('PATCH', `/admin/bookings/${bookingId}/received`, null, admin);
    check('admin marks received (IN_LAB)', r.status === 200 && r.body.booking.status === 'IN_LAB', `got ${r.status}`);
    r = await send('PATCH', `/admin/bookings/${bookingId}/received`, null, admin);
    check('marking received twice is refused (409)', r.status === 409, `got ${r.status}`);
    r = await send('GET', '/collector/bookings', null, col1);
    check('collector no longer sees it in the active list', r.body.bookings.every((b) => b.id !== bookingId));
    r = await send('GET', `/bookings/${bookingId}`, null, patient);
    check('patient can track the status: IN_LAB', r.status === 200 && r.body.booking.status === 'IN_LAB', `got ${r.status}`);
  } finally {
    await db.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email = ANY($1))', [Object.values(emails)]);
    await db.query('DELETE FROM tests WHERE name = $1', [`TEMP12 test ${stamp}`]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [Object.values(emails)]);
    server.kill();
    console.log('\nCleanup done: temporary users, addresses, tests and bookings removed.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

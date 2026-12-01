// Automatic test for addresses + bookings (Step 11).
// Run from the server folder:  node scripts/test-step11.js
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const PORT = 5056;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const emailA = `tmp_a_${stamp}@test.local`;
const emailB = `tmp_b_${stamp}@test.local`;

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

    // Temporary data: two users and three tests (100.50 + 200.25 = 300.75, plus one hidden test)
    const hash = await bcrypt.hash(PASSWORD, 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ('Tmp A', $1, $3, 'user'), ('Tmp B', $2, $3, 'user')`,
      [emailA, emailB, hash]
    );
    const t = await db.query(
      `INSERT INTO tests (name, price, is_active) VALUES
        ('TEMP11 one ${stamp}', 100.50, TRUE),
        ('TEMP11 two ${stamp}', 200.25, TRUE),
        ('TEMP11 hidden ${stamp}', 50, FALSE) RETURNING id, name`
    );
    const idOf = (word) => t.rows.find((x) => x.name.includes(word)).id;
    const [t1, t2, tHidden] = [idOf('one'), idOf('two'), idOf('hidden')];
    const cookieA = await login(emailA);
    const cookieB = await login(emailB);
    check('setup: both temporary users can log in', cookieA.startsWith('token=') && cookieB.startsWith('token='));

    const future = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

    console.log('\nLogin required');
    let r = await send('POST', '/bookings', { address_id: 1, slot_start: future, test_ids: [t1] });
    check('booking with no login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('GET', '/addresses');
    check('addresses with no login is refused (401)', r.status === 401, `got ${r.status}`);

    console.log('\nAddresses');
    r = await send('POST', '/addresses', { line1: '12 Park Street' }, cookieA);
    check('address missing city/pincode is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/addresses', { label: 'Home', line1: '12 Park Street', city: 'Pune', pincode: '411001', lat: 18.52, lng: 73.85 }, cookieA);
    check('user A saves an address (201)', r.status === 201, `got ${r.status}`);
    const addrA = r.body.address.id;
    const ownerA = await db.query('SELECT id FROM users WHERE email = $1', [emailA]);
    check('address owner is A (taken from the token, not the request)', r.body.address.user_id === ownerA.rows[0].id);
    r = await send('GET', '/addresses', null, cookieB);
    check("user B cannot see A's address", r.body.addresses.every((a) => a.id !== addrA));

    console.log('\nCreating a booking');
    r = await send('POST', '/bookings', { address_id: addrA, slot_start: future, test_ids: [t1] }, cookieB);
    check("B cannot book using A's address (404)", r.status === 404, `got ${r.status}`);
    r = await send('POST', '/bookings', { address_id: addrA, slot_start: new Date(Date.now() - 3600000).toISOString(), test_ids: [t1] }, cookieA);
    check('slot in the past is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/bookings', { address_id: addrA, slot_start: future, test_ids: [] }, cookieA);
    check('empty test list is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/bookings', { address_id: addrA, slot_start: future, test_ids: [t1, tHidden] }, cookieA);
    check('hidden test is refused (400)', r.status === 400, `got ${r.status}`);
    r = await send('POST', '/bookings', { address_id: addrA, slot_start: future, test_ids: [t1, 99999999] }, cookieA);
    check('unknown test id is refused (400)', r.status === 400, `got ${r.status}`);
    const before = await db.query('SELECT COUNT(*) FROM bookings WHERE user_id = (SELECT id FROM users WHERE email = $1)', [emailA]);
    check('failed attempts left no half-saved bookings (transaction)', Number(before.rows[0].count) === 0);

    // The browser tries to cheat by sending its own total and price
    r = await send('POST', '/bookings', { address_id: addrA, slot_start: future, test_ids: [t1, t2, t1], total_amount: 1, price: 1 }, cookieA);
    check('valid booking is created (201)', r.status === 201, `got ${r.status} ${JSON.stringify(r.body)}`);
    const booking = r.body && r.body.booking;
    check('status starts as PLACED', booking && booking.status === 'PLACED');
    check('server calculated the total itself: 300.75 (ignored the fake 1)', booking && Number(booking.total_amount) === 300.75, `got ${booking && booking.total_amount}`);
    check('duplicate test id in the request counted once (2 items)', booking && booking.items.length === 2);

    console.log('\nPrivacy between users');
    r = await send('GET', '/bookings', null, cookieA);
    check('A sees the booking in their list', r.body.bookings.some((b) => b.id === booking.id));
    r = await send('GET', '/bookings', null, cookieB);
    check("B's list does not contain it", r.body.bookings.every((b) => b.id !== booking.id));
    r = await send('GET', `/bookings/${booking.id}`, null, cookieB);
    check("B opening A's booking by id gets 404", r.status === 404, `got ${r.status}`);
    r = await send('PATCH', `/bookings/${booking.id}/cancel`, null, cookieB);
    check("B cannot cancel A's booking (404)", r.status === 404, `got ${r.status}`);

    console.log('\nCancelling');
    r = await send('PATCH', `/bookings/${booking.id}/cancel`, null, cookieA);
    check('A cancels own booking (CANCELLED)', r.status === 200 && r.body.booking.status === 'CANCELLED', `got ${r.status}`);
    r = await send('PATCH', `/bookings/${booking.id}/cancel`, null, cookieA);
    check('cancelling again is refused (409)', r.status === 409, `got ${r.status}`);

    await db.query("UPDATE bookings SET status = 'SAMPLE_COLLECTED' WHERE id = $1", [booking.id]);
    r = await send('PATCH', `/bookings/${booking.id}/cancel`, null, cookieA);
    check('a collected sample can no longer be cancelled (409)', r.status === 409, `got ${r.status}`);
  } finally {
    // Clean up in a safe order: bookings first (items go with them), then tests, then users
    await db.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email = ANY($1))', [[emailA, emailB]]);
    await db.query('DELETE FROM tests WHERE name LIKE $1', [`TEMP11 % ${stamp}`]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [[emailA, emailB]]); // addresses go with the user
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

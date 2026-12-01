// Automatic test for reports (Step 13).
// Run from the server folder:  node scripts/test-step13.js
require('dotenv').config();
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const db = require('../db');

const PORT = 5058;
const BASE = `http://localhost:${PORT}`;
const stamp = Date.now();
const PASSWORD = 'TempPass12345';
const emails = {
  admin: `tmp_admin13_${stamp}@test.local`,
  col: `tmp_col13_${stamp}@test.local`,
  p1: `tmp_p1_13_${stamp}@test.local`,
  p2: `tmp_p2_13_${stamp}@test.local`,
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

// Upload raw bytes with a chosen Content-Type
async function upload(url, bytes, cookie, contentType = 'application/pdf') {
  const res = await fetch(BASE + url, {
    method: 'POST',
    headers: { 'Content-Type': contentType, ...(cookie ? { Cookie: cookie } : {}) },
    body: bytes,
  });
  let json = null;
  try { json = await res.json(); } catch (e) { /* no body */ }
  return { status: res.status, body: json };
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
    // Tiny upload limit (2000 bytes) so the "too large" check is quick and reliable
    env: { ...process.env, PORT: String(PORT), REPORT_MAX_BYTES: '2000' },
    stdio: 'ignore',
  });

  try {
    await waitForServer();

    const hash = await bcrypt.hash(PASSWORD, 10);
    const users = await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES
        ('Tmp Admin', $1, $5, 'admin'), ('Tmp Collector', $2, $5, 'collector'),
        ('Tmp Patient 1', $3, $5, 'user'), ('Tmp Patient 2', $4, $5, 'user')
       RETURNING id, email`,
      [emails.admin, emails.col, emails.p1, emails.p2, hash]
    );
    const idOf = (e) => users.rows.find((u) => u.email === e).id;
    const addr = await db.query(
      `INSERT INTO addresses (user_id, line1, city, pincode) VALUES ($1, '1 Test Road', 'Pune', '411001') RETURNING id`,
      [idOf(emails.p1)]
    );
    // One booking for patient 1, currently only SAMPLE_COLLECTED (not yet at the lab)
    const bk = await db.query(
      `INSERT INTO bookings (user_id, address_id, collector_id, slot_start, status)
       VALUES ($1, $2, $3, NOW() + INTERVAL '1 day', 'SAMPLE_COLLECTED') RETURNING id`,
      [idOf(emails.p1), addr.rows[0].id, idOf(emails.col)]
    );
    const bookingId = bk.rows[0].id;

    const admin = await login(emails.admin);
    const col = await login(emails.col);
    const p1 = await login(emails.p1);
    const p2 = await login(emails.p2);
    check('setup: all four temporary people can log in', [admin, col, p1, p2].every((c) => c.startsWith('token=')));

    const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<<>>\n%%EOF\n');
    const url = `/admin/bookings/${bookingId}/report?filename=${encodeURIComponent('../../evil name.pdf')}&notes=CBC%20normal`;

    console.log('\nWho may upload');
    let r = await upload(url, pdf);
    check('no login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await upload(url, pdf, p1);
    check('patient is refused (403)', r.status === 403, `got ${r.status}`);
    r = await upload(url, pdf, col);
    check('collector is refused (403)', r.status === 403, `got ${r.status}`);

    console.log('\nUpload rules');
    r = await upload(url, pdf, admin);
    check('too early: sample not yet IN_LAB is refused (409)', r.status === 409, `got ${r.status}`);
    await db.query("UPDATE bookings SET status = 'IN_LAB' WHERE id = $1", [bookingId]);
    r = await upload(url, Buffer.from('this is plain text, not a pdf'), admin);
    check('plain text labelled as PDF is refused (400)', r.status === 400, `got ${r.status}`);
    r = await upload(url, Buffer.alloc(0), admin);
    check('empty body is refused (400)', r.status === 400, `got ${r.status}`);
    r = await upload(url, pdf, admin, 'text/plain');
    check('wrong Content-Type is refused (400)', r.status === 400, `got ${r.status}`);
    r = await upload(url, Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(3000)]), admin);
    check('oversized file is refused with clean JSON (413)', r.status === 413 && r.body && r.body.message === 'file is too large', `got ${r.status} ${JSON.stringify(r.body)}`);
    r = await upload('/admin/bookings/99999999/report', pdf, admin);
    check('unknown booking is refused (404)', r.status === 404, `got ${r.status}`);
    r = await upload('/admin/bookings/abc/report', pdf, admin);
    check('invalid booking id is refused (400)', r.status === 400, `got ${r.status}`);

    console.log('\nA valid upload');
    r = await upload(url, pdf, admin);
    check('admin uploads a real PDF (201)', r.status === 201, `got ${r.status} ${JSON.stringify(r.body)}`);
    const report = r.body && r.body.report;
    check('file name was cleaned (no slashes or spaces)', report && /^[A-Za-z0-9._-]+\.pdf$/.test(report.file_name), `got ${report && report.file_name}`);
    check('notes and size were saved', report && report.notes === 'CBC normal' && report.file_size === pdf.length);
    const bs = await db.query('SELECT status FROM bookings WHERE id = $1', [bookingId]);
    check('booking moved to REPORT_READY', bs.rows[0].status === 'REPORT_READY');

    console.log('\nPatient access and privacy');
    r = await send('GET', '/reports');
    check('listing without login is refused (401)', r.status === 401, `got ${r.status}`);
    r = await send('GET', '/reports', null, p1);
    check('patient 1 sees the report in their list', r.body.reports.some((x) => x.id === report.id));
    check('the list never contains file bytes', r.body.reports.every((x) => x.file_data === undefined));
    r = await send('GET', '/reports', null, p2);
    check("patient 2's list does not contain it", r.body.reports.every((x) => x.id !== report.id));
    r = await send('GET', `/bookings/${bookingId}`, null, p1);
    check('patient 1 sees booking status REPORT_READY', r.body.booking.status === 'REPORT_READY');

    console.log('\nDownloading');
    let res = await fetch(`${BASE}/reports/${report.id}/download`, { headers: { Cookie: p1 } });
    const bytes = Buffer.from(await res.arrayBuffer());
    check('patient 1 downloads it (200, application/pdf)', res.status === 200 && res.headers.get('content-type') === 'application/pdf', `got ${res.status}`);
    check('downloaded bytes are identical to what was uploaded', Buffer.compare(bytes, pdf) === 0);
    check('sent as an attachment', (res.headers.get('content-disposition') || '').startsWith('attachment'));
    check('nosniff header is set', res.headers.get('x-content-type-options') === 'nosniff');
    check('no-store cache header is set', (res.headers.get('cache-control') || '').includes('no-store'));
    res = await fetch(`${BASE}/reports/${report.id}/download`, { headers: { Cookie: p2 } });
    check("patient 2 cannot download patient 1's report (404)", res.status === 404, `got ${res.status}`);
    res = await fetch(`${BASE}/reports/${report.id}/download`, { headers: { Cookie: col } });
    check('collector cannot download it either (404)', res.status === 404, `got ${res.status}`);
    res = await fetch(`${BASE}/reports/${report.id}/download`);
    check('no login is refused (401)', res.status === 401, `got ${res.status}`);
    res = await fetch(`${BASE}/reports/${report.id}/download`, { headers: { Cookie: admin } });
    check('admin can download it (200)', res.status === 200, `got ${res.status}`);

    console.log('\nA second report for the same booking');
    r = await upload(`/admin/bookings/${bookingId}/report?filename=extra`, pdf, admin);
    check('a second PDF is accepted (201)', r.status === 201, `got ${r.status}`);
    r = await send('GET', '/reports', null, p1);
    check('patient 1 now has 2 reports', r.body.reports.length === 2, `got ${r.body.reports.length}`);
  } finally {
    await db.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email = ANY($1))', [Object.values(emails)]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [Object.values(emails)]);
    server.kill();
    console.log('\nCleanup done: temporary users, addresses, bookings and reports removed.');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test script error:', err.message);
  process.exit(1);
});

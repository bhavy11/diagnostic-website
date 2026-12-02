const express = require('express');
const bcrypt = require('bcryptjs');
const { importStandardTests, replaceWithStandardTests } = require('../../db/standard-tests');
const db = require('../../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Every route in this file needs: logged in AND role = admin
router.use(requireAuth, requireRole('admin'));

// GET /admin/users: list everyone (never includes password hashes)
router.get('/users', async (req, res) => {
  const result = await db.query(
    'SELECT id, name, email, phone, role, created_at FROM users ORDER BY id'
  );
  res.json({ users: result.rows });
});

const STATUSES = ['PLACED', 'COLLECTOR_ASSIGNED', 'ON_THE_WAY', 'SAMPLE_COLLECTED', 'IN_LAB', 'REPORT_READY', 'CANCELLED'];

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// GET /admin/collectors: who can I assign?
router.get('/collectors', async (req, res) => {
  const result = await db.query("SELECT id, name, email, phone FROM users WHERE role = 'collector' ORDER BY name");
  res.json({ collectors: result.rows });
});

// POST /admin/collectors  { name, email, password, phone? }
// Only collector accounts can be created here. Admin accounts are made from the terminal on purpose.
router.post('/collectors', async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !String(name).trim() || !email || !password) {
    return res.status(400).json({ message: 'name, email and password are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'please enter a valid email address' });
  }
  if (String(password).length < 10) {
    return res.status(400).json({ message: 'a collector password must be at least 10 characters' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'collector')
       RETURNING id, name, email, phone, role`,
      [String(name).trim().slice(0, 100), email.toLowerCase(), phone ? String(phone).slice(0, 20) : null, passwordHash]
    );
    res.status(201).json({ collector: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'an account with this email already exists' });
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// GET /admin/tests: EVERY test, including hidden ones (the public /tests list shows only active ones)
router.get('/tests', async (req, res) => {
  const result = await db.query(
    `SELECT id, name, description, price, preparation, category, is_active
     FROM tests ORDER BY name`
  );
  res.json({ tests: result.rows });
});

// POST /admin/tests/standard-catalogue            -> add the standard tests that are missing
// POST /admin/tests/standard-catalogue {replace:true} -> also HIDE every test that is not in the standard list
// Tests that already exist keep their price. Hidden tests can be shown again. Everything runs as one all-or-nothing unit.
router.post('/tests/standard-catalogue', async (req, res) => {
  try {
    const replace = !!req.body && req.body.replace === true;
    const result = await db.transaction((client) => {
      const query = (sql, params) => client.query(sql, params);
      return replace ? replaceWithStandardTests(query) : importStandardTests(query);
    });
    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// GET /admin/bookings  (optional ?status=PLACED)
router.get('/bookings', async (req, res) => {
  const status = req.query.status || null;
  if (status && !STATUSES.includes(status)) {
    return res.status(400).json({ message: 'unknown status' });
  }
  const result = await db.query(
    `SELECT b.id, b.status, b.slot_start, b.total_amount, b.created_at,
            u.name AS patient_name, u.phone AS patient_phone,
            a.line1, a.city, a.pincode,
            c.id AS collector_id, c.name AS collector_name,
            COALESCE(json_agg(json_build_object('test_id', t.id, 'name', t.name, 'price', bi.price))
                     FILTER (WHERE t.id IS NOT NULL), '[]') AS items
     FROM bookings b
     JOIN users u ON u.id = b.user_id
     JOIN addresses a ON a.id = b.address_id
     LEFT JOIN users c ON c.id = b.collector_id
     LEFT JOIN booking_items bi ON bi.booking_id = b.id
     LEFT JOIN tests t ON t.id = bi.test_id
     WHERE ($1::text IS NULL OR b.status = $1)
     GROUP BY b.id, u.id, a.id, c.id
     ORDER BY b.slot_start`,
    [status]
  );
  res.json({ bookings: result.rows });
});

// PATCH /admin/bookings/:id/assign  { collector_id }
router.patch('/bookings/:id/assign', async (req, res) => {
  const id = parseId(req.params.id);
  const collectorId = parseId(req.body.collector_id);
  if (!id || !collectorId) return res.status(400).json({ message: 'valid booking id and collector_id are required' });

  // One statement: only changes the row if the booking can still be assigned
  // AND the chosen person really is a collector.
  const result = await db.query(
    `UPDATE bookings SET collector_id = $1, status = 'COLLECTOR_ASSIGNED'
     WHERE id = $2 AND status IN ('PLACED', 'COLLECTOR_ASSIGNED')
       AND EXISTS (SELECT 1 FROM users WHERE id = $1 AND role = 'collector')
     RETURNING id, status, collector_id`,
    [collectorId, id]
  );
  if (result.rows.length > 0) return res.json({ booking: result.rows[0] });

  // Nothing changed: find out why, so the message is useful
  const booking = await db.query('SELECT status FROM bookings WHERE id = $1', [id]);
  if (booking.rows.length === 0) return res.status(404).json({ message: 'booking not found' });
  const collector = await db.query("SELECT 1 FROM users WHERE id = $1 AND role = 'collector'", [collectorId]);
  if (collector.rows.length === 0) return res.status(400).json({ message: 'that user is not a collector' });
  res.status(409).json({ message: `a ${booking.rows[0].status} booking cannot be assigned` });
});

// PATCH /admin/bookings/:id/received: the sample reached the lab
router.patch('/bookings/:id/received', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'invalid id' });

  const result = await db.query(
    `UPDATE bookings SET status = 'IN_LAB' WHERE id = $1 AND status = 'SAMPLE_COLLECTED' RETURNING id, status`,
    [id]
  );
  if (result.rows.length > 0) return res.json({ booking: result.rows[0] });

  const exists = await db.query('SELECT status FROM bookings WHERE id = $1', [id]);
  if (exists.rows.length === 0) return res.status(404).json({ message: 'booking not found' });
  res.status(409).json({ message: 'only a booking with SAMPLE_COLLECTED can be marked as received' });
});

// ---- Reports -------------------------------------------------------------
const REPORT_MAX_BYTES = Number(process.env.REPORT_MAX_BYTES) || 5 * 1024 * 1024; // 5 MB

// Keep only safe characters, and make sure the name ends with .pdf
function safePdfName(name) {
  const base = String(name || 'report').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80) || 'report';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

// POST /admin/bookings/:id/report?filename=cbc.pdf&notes=optional
// Body: the raw PDF bytes, with header  Content-Type: application/pdf
router.post(
  '/bookings/:id/report',
  express.raw({ type: 'application/pdf', limit: REPORT_MAX_BYTES }),
  async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'invalid id' });

    const file = req.body;
    if (!Buffer.isBuffer(file) || file.length === 0) {
      return res.status(400).json({ message: 'send the PDF as the request body with Content-Type: application/pdf' });
    }
    // A real PDF starts with the bytes "%PDF-". Do not trust the label alone.
    if (file.subarray(0, 5).toString('latin1') !== '%PDF-') {
      return res.status(400).json({ message: 'the file is not a valid PDF' });
    }

    const fileName = safePdfName(req.query.filename);
    const notes = req.query.notes ? String(req.query.notes).slice(0, 500) : null;

    try {
      const report = await db.transaction(async (client) => {
        // FOR UPDATE locks this booking row until we finish, so two uploads cannot race
        const booking = await client.query('SELECT status FROM bookings WHERE id = $1 FOR UPDATE', [id]);
        if (booking.rows.length === 0) throw { status: 404, message: 'booking not found' };
        const status = booking.rows[0].status;
        if (!['IN_LAB', 'REPORT_READY'].includes(status)) {
          throw { status: 409, message: `a report can be uploaded once the sample is IN_LAB (this booking is ${status})` };
        }

        const saved = await client.query(
          `INSERT INTO reports (booking_id, file_name, content_type, file_size, file_data, notes, uploaded_by)
           VALUES ($1, $2, 'application/pdf', $3, $4, $5, $6)
           RETURNING id, booking_id, file_name, file_size, notes, uploaded_at`,
          [id, fileName, file.length, file, notes, req.user.id]
        );
        await client.query("UPDATE bookings SET status = 'REPORT_READY' WHERE id = $1", [id]);
        return saved.rows[0];
      });
      res.status(201).json({ report });
    } catch (err) {
      if (err.status) return res.status(err.status).json({ message: err.message });
      console.error(err.message);
      res.status(500).json({ message: 'something went wrong' });
    }
  }
);

module.exports = router;

const express = require('express');
const db = require('../../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth); // every booking route needs a logged-in user

// A booking with its address and its tests, as one JSON object per booking.
// Always filtered by the owner, so nobody can read someone else's booking.
const BOOKING_SELECT = `
  SELECT b.id, b.status, b.slot_start, b.total_amount, b.created_at,
         a.line1, a.city, a.pincode,
         COALESCE(
           json_agg(json_build_object('test_id', t.id, 'name', t.name, 'price', bi.price))
           FILTER (WHERE t.id IS NOT NULL), '[]') AS items
  FROM bookings b
  JOIN addresses a ON a.id = b.address_id
  LEFT JOIN booking_items bi ON bi.booking_id = b.id
  LEFT JOIN tests t ON t.id = bi.test_id
  WHERE b.user_id = $1`;

// POST /bookings  { address_id, slot_start, test_ids: [1, 2] }
router.post('/', async (req, res) => {
  const { address_id, slot_start, test_ids } = req.body;

  // 1. Validate what the browser sent
  const addressId = Number(address_id);
  const slot = new Date(slot_start);
  const ids = Array.isArray(test_ids) ? [...new Set(test_ids.map(Number))] : [];
  if (!Number.isInteger(addressId) || addressId <= 0) {
    return res.status(400).json({ message: 'a valid address_id is required' });
  }
  if (Number.isNaN(slot.getTime()) || slot <= new Date()) {
    return res.status(400).json({ message: 'slot_start must be a valid time in the future' });
  }
  if (ids.length === 0 || ids.some((n) => !Number.isInteger(n) || n <= 0)) {
    return res.status(400).json({ message: 'test_ids must be a non-empty list of test ids' });
  }

  try {
    const bookingId = await db.transaction(async (client) => {
      // 2. The address must belong to THIS user
      const addr = await client.query('SELECT id FROM addresses WHERE id = $1 AND user_id = $2', [addressId, req.user.id]);
      if (addr.rows.length === 0) throw { status: 404, message: 'address not found' };

      // 3. The tests must exist and be active. Prices come from OUR database, not the browser.
      const found = await client.query('SELECT id, price FROM tests WHERE id = ANY($1) AND is_active = TRUE', [ids]);
      if (found.rows.length !== ids.length) throw { status: 400, message: 'one or more tests are not available' };

      // 4. Total in paise (whole numbers), to avoid decimal rounding errors
      const totalPaise = found.rows.reduce((sum, t) => sum + Math.round(Number(t.price) * 100), 0);

      // 5. Save the booking, then its items. Both succeed or neither does.
      const booking = await client.query(
        `INSERT INTO bookings (user_id, address_id, slot_start, total_amount)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [req.user.id, addressId, slot.toISOString(), totalPaise / 100]
      );
      const id = booking.rows[0].id;
      await client.query(
        `INSERT INTO booking_items (booking_id, test_id, price)
         SELECT $1, id, price FROM tests WHERE id = ANY($2)`,
        [id, ids]
      );
      return id;
    });

    const result = await db.query(`${BOOKING_SELECT} AND b.id = $2 GROUP BY b.id, a.id`, [req.user.id, bookingId]);
    res.status(201).json({ booking: result.rows[0] });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// GET /bookings: my bookings, newest first
router.get('/', async (req, res) => {
  const result = await db.query(`${BOOKING_SELECT} GROUP BY b.id, a.id ORDER BY b.created_at DESC`, [req.user.id]);
  res.json({ bookings: result.rows });
});

// GET /bookings/:id: one of my bookings (someone else's looks like "not found")
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'invalid id' });

  const result = await db.query(`${BOOKING_SELECT} AND b.id = $2 GROUP BY b.id, a.id`, [req.user.id, id]);
  if (result.rows.length === 0) return res.status(404).json({ message: 'booking not found' });
  res.json({ booking: result.rows[0] });
});

// PATCH /bookings/:id/cancel: only while the sample has not been collected
router.patch('/:id/cancel', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'invalid id' });

  const result = await db.query(
    `UPDATE bookings SET status = 'CANCELLED'
     WHERE id = $1 AND user_id = $2 AND status IN ('PLACED', 'COLLECTOR_ASSIGNED')
     RETURNING id, status`,
    [id, req.user.id]
  );
  if (result.rows.length > 0) return res.json({ booking: result.rows[0] });

  // Nothing updated: either it is not mine / does not exist, or it is too late to cancel
  const exists = await db.query('SELECT 1 FROM bookings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  if (exists.rows.length === 0) return res.status(404).json({ message: 'booking not found' });
  res.status(409).json({ message: 'this booking can no longer be cancelled' });
});

module.exports = router;

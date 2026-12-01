const express = require('express');
const db = require('../../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('collector'));

// The ONLY moves a collector may make: new status -> the status it must come from
const ALLOWED_FROM = {
  ON_THE_WAY: 'COLLECTOR_ASSIGNED',
  SAMPLE_COLLECTED: 'ON_THE_WAY',
};

// Free Google Maps link: needs no API key. Uses the pin if there is one, else the address text.
function mapsUrl(row) {
  // lat/lng come back from Postgres as text like "18.520400", so convert to numbers first
  const destination = row.lat !== null && row.lng !== null
    ? `${Number(row.lat)},${Number(row.lng)}`
    : encodeURIComponent(`${row.line1}, ${row.city} ${row.pincode}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

// GET /collector/bookings: MY active pickups only
router.get('/bookings', async (req, res) => {
  const result = await db.query(
    `SELECT b.id, b.status, b.slot_start,
            u.name AS patient_name, u.phone AS patient_phone,
            a.line1, a.city, a.pincode, a.lat, a.lng,
            COALESCE(json_agg(json_build_object('name', t.name, 'preparation', t.preparation))
                     FILTER (WHERE t.id IS NOT NULL), '[]') AS items
     FROM bookings b
     JOIN users u ON u.id = b.user_id
     JOIN addresses a ON a.id = b.address_id
     LEFT JOIN booking_items bi ON bi.booking_id = b.id
     LEFT JOIN tests t ON t.id = bi.test_id
     WHERE b.collector_id = $1
       AND b.status IN ('COLLECTOR_ASSIGNED', 'ON_THE_WAY', 'SAMPLE_COLLECTED')
     GROUP BY b.id, u.id, a.id
     ORDER BY b.slot_start`,
    [req.user.id]
  );
  const bookings = result.rows.map((row) => ({ ...row, maps_url: mapsUrl(row) }));
  res.json({ bookings });
});

// PATCH /collector/bookings/:id/status  { status: 'ON_THE_WAY' | 'SAMPLE_COLLECTED' }
router.patch('/bookings/:id/status', async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'invalid id' });
  if (!ALLOWED_FROM[status]) {
    return res.status(400).json({ message: 'status must be ON_THE_WAY or SAMPLE_COLLECTED' });
  }

  // Matches only if it is MY booking AND it is currently in the step just before the new one
  const result = await db.query(
    `UPDATE bookings SET status = $1
     WHERE id = $2 AND collector_id = $3 AND status = $4
     RETURNING id, status`,
    [status, id, req.user.id, ALLOWED_FROM[status]]
  );
  if (result.rows.length > 0) return res.json({ booking: result.rows[0] });

  const mine = await db.query('SELECT status FROM bookings WHERE id = $1 AND collector_id = $2', [id, req.user.id]);
  if (mine.rows.length === 0) return res.status(404).json({ message: 'booking not found' });
  res.status(409).json({ message: `cannot move from ${mine.rows[0].status} to ${status}` });
});

module.exports = router;

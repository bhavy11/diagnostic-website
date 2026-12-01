const express = require('express');
const db = require('../../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /reports: MY reports (details only, never the file bytes)
router.get('/', async (req, res) => {
  const result = await db.query(
    `SELECT r.id, r.booking_id, r.file_name, r.file_size, r.notes, r.uploaded_at
     FROM reports r
     JOIN bookings b ON b.id = r.booking_id
     WHERE b.user_id = $1
     ORDER BY r.uploaded_at DESC`,
    [req.user.id]
  );
  res.json({ reports: result.rows });
});

// GET /reports/:id/download: the PDF itself. Owner or admin only.
router.get('/:id/download', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'invalid id' });

  const result = await db.query(
    `SELECT r.file_name, r.file_data, b.user_id
     FROM reports r JOIN bookings b ON b.id = r.booking_id
     WHERE r.id = $1`,
    [id]
  );
  const row = result.rows[0];

  // Someone else's report looks exactly like a missing one (404), so nothing leaks
  if (!row || !row.file_data || (row.user_id !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ message: 'report not found' });
  }

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${row.file_name || 'report.pdf'}"`,
    'X-Content-Type-Options': 'nosniff',          // browser must not guess another file type
    'Cache-Control': 'private, no-store',         // do not keep a copy in browser or proxy caches
  });
  res.send(row.file_data);
});

module.exports = router;

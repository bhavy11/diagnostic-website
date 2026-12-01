const express = require('express');
const db = require('../../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth); // every address route needs a logged-in user

// POST /addresses  { line1, city, pincode, label?, lat?, lng? }
router.post('/', async (req, res) => {
  const { label, line1, city, pincode, lat, lng } = req.body;
  if (!line1 || !city || !pincode) {
    return res.status(400).json({ message: 'line1, city and pincode are required' });
  }
  if ((lat !== undefined && Number.isNaN(Number(lat))) || (lng !== undefined && Number.isNaN(Number(lng)))) {
    return res.status(400).json({ message: 'lat and lng must be numbers' });
  }
  const result = await db.query(
    `INSERT INTO addresses (user_id, label, line1, city, pincode, lat, lng)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [req.user.id, label || null, line1, city, pincode, lat ?? null, lng ?? null] // user_id comes from the token, NOT the body
  );
  res.status(201).json({ address: result.rows[0] });
});

// GET /addresses: only MY addresses
router.get('/', async (req, res) => {
  const result = await db.query('SELECT * FROM addresses WHERE user_id = $1 ORDER BY id', [req.user.id]);
  res.json({ addresses: result.rows });
});

module.exports = router;

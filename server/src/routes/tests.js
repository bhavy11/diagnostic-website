const express = require('express');
const db = require('../../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const adminOnly = [requireAuth, requireRole('admin')];

// Turn the :id text into a whole number, or null if it is not one
function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// GET /tests: public list of active tests
router.get('/', async (req, res) => {
  const result = await db.query(
    'SELECT id, name, description, price, preparation, category FROM tests WHERE is_active = TRUE ORDER BY name'
  );
  res.json({ tests: result.rows });
});

// GET /tests/:id: one test (public)
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'invalid id' });

  const result = await db.query(
    'SELECT id, name, description, price, preparation, category FROM tests WHERE id = $1 AND is_active = TRUE',
    [id]
  );
  if (result.rows.length === 0) return res.status(404).json({ message: 'test not found' });
  res.json({ test: result.rows[0] });
});

// POST /tests: add a test (admin only)
router.post('/', adminOnly, async (req, res) => {
  const { name, description, price, preparation, category } = req.body;
  if (!name || price === undefined || Number.isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ message: 'name and a valid price are required' });
  }
  if (category !== undefined && String(category).trim().length > 60) {
    return res.status(400).json({ message: 'category must be 60 characters or fewer' });
  }
  try {
    const result = await db.query(
      `INSERT INTO tests (name, description, price, preparation, category)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, description || null, price, preparation || null, category ? String(category).trim() : null]
    );
    res.status(201).json({ test: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'a test with this name already exists' });
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// PUT /tests/:id: edit a test (admin only). Only the fields you send are changed.
router.put('/:id', adminOnly, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'invalid id' });

  const { name, description, price, preparation, is_active, category } = req.body;
  if (price !== undefined && (Number.isNaN(Number(price)) || Number(price) < 0)) {
    return res.status(400).json({ message: 'price must be a number, 0 or more' });
  }
  if (category !== undefined && String(category).trim().length > 60) {
    return res.status(400).json({ message: 'category must be 60 characters or fewer' });
  }
  try {
    const result = await db.query(
      `UPDATE tests SET
         name        = COALESCE($1, name),
         description = COALESCE($2, description),
         price       = COALESCE($3, price),
         preparation = COALESCE($4, preparation),
         is_active   = COALESCE($5, is_active),
         category    = COALESCE($6, category)
       WHERE id = $7 RETURNING *`,
      [name ?? null, description ?? null, price ?? null, preparation ?? null, is_active ?? null,
       category === undefined ? null : String(category).trim(), id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'test not found' });
    res.json({ test: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'a test with this name already exists' });
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// DELETE /tests/:id: hide a test (soft delete, admin only)
router.delete('/:id', adminOnly, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'invalid id' });

  const result = await db.query('UPDATE tests SET is_active = FALSE WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) return res.status(404).json({ message: 'test not found' });
  res.json({ message: 'test hidden' });
});

module.exports = router;

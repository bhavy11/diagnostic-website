const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Cookie settings. 'lax' is the safe default: the browser sends the cookie only for our own site.
// Set COOKIE_SAMESITE=none only if the frontend and backend must live on different sites.
const isProd = process.env.NODE_ENV === 'production';
const cookieOptions = {
  httpOnly: true,                       // JavaScript on the page cannot read it
  secure: isProd,                       // only sent over HTTPS in production
  sameSite: process.env.COOKIE_SAMESITE || 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,      // 7 days, in milliseconds
};

// POST /auth/register  { name, email, password, phone? }
router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body;

  // 1. Basic validation: never trust what the browser sends
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'password must be at least 8 characters' });
  }

  try {
    // 2. Scramble the password (10 = cost: how slow/strong the hashing is)
    const passwordHash = await bcrypt.hash(password, 10);

    // 3. Save the user. $1, $2... are placeholders: they stop SQL injection attacks.
    //    Role is NOT taken from the request: everyone who registers is a 'user'.
    const result = await db.query(
      `INSERT INTO users (name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, phone, role`,
      [name, email.toLowerCase(), phone || null, passwordHash]
    );

    // 4. Reply with the new user (never the hash)
    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      // 23505 = Postgres "unique violation": this email already exists
      return res.status(409).json({ message: 'email already registered' });
    }
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// POST /auth/login  { email, password }
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  try {
    // 1. Find the user by email
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    const user = result.rows[0];

    // 2. Compare the typed password with the stored hash.
    //    Same message for "no such email" and "wrong password" (don't reveal which).
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) {
      return res.status(401).json({ message: 'invalid email or password' });
    }

    // 3. Create the signed token and store it in an httpOnly cookie
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });
    res.cookie('token', token, cookieOptions);

    res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role } });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'something went wrong' });
  }
});

// POST /auth/logout: remove the cookie
router.post('/logout', (req, res) => {
  res.clearCookie('token', cookieOptions);
  res.json({ message: 'logged out' });
});

// GET /auth/me: who am I? (protected by the requireAuth gatekeeper)
router.get('/me', requireAuth, async (req, res) => {
  const result = await db.query('SELECT id, name, email, phone, role FROM users WHERE id = $1', [req.user.id]);
  if (result.rows.length === 0) {
    // The account was deleted but the browser still holds its cookie: end that session
    res.clearCookie('token', cookieOptions);
    return res.status(401).json({ message: 'account no longer exists' });
  }
  res.json({ user: result.rows[0] });
});

module.exports = router;

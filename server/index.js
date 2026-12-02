// 1. Load settings from the .env file into process.env
require('dotenv').config();

// 2. Import the libraries we installed
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// 3. Create the app (this object is our server)
// Refuse to start without the settings the app cannot work without
const missing = ['DATABASE_URL', 'JWT_SECRET', 'CLIENT_URL'].filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing required settings: ${missing.join(', ')}. Add them to .env (see .env.example).`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is too short for production. Use a random string of at least 32 characters.');
  process.exit(1);
}

const app = express();

// On Render the app sits behind one proxy. This lets rate limiting see the visitor's real address.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// Standard protective headers. "cross-origin" lets our separate frontend read API replies.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// 4. Middleware: code that runs on EVERY request before our routes
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true })); // let our frontend call us
app.use(express.json());   // understand JSON sent in request bodies
app.use(cookieParser());   // read cookies (the login token will live here)

// 5. A route: when someone visits GET /health, reply with a small JSON message
app.get('/health', (req, res) => {
  res.json({ status: 'All good' });
});

// Brute-force protection. Only FAILED logins count, so honest users are never locked out.
const tooMany = { message: 'too many attempts, please try again later' };
app.use('/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
  standardHeaders: 'draft-7', legacyHeaders: false, message: tooMany,
}));
app.use('/auth/register', rateLimit({
  windowMs: 60 * 60 * 1000, limit: 20,
  standardHeaders: 'draft-7', legacyHeaders: false, message: tooMany,
}));

// All routes in auth.js are available under /auth (e.g. POST /auth/register)
app.use('/auth', require('./src/routes/auth'));

// Test catalog: public GETs, admin-only changes
app.use('/tests', require('./src/routes/tests'));

// A logged-in user's own addresses and bookings
app.use('/addresses', require('./src/routes/addresses'));
app.use('/bookings', require('./src/routes/bookings'));

// Collector-only routes: my pickups and status updates
app.use('/collector', require('./src/routes/collector'));

// A patient's own reports (list + download)
app.use('/reports', require('./src/routes/reports'));

// Admin-only routes (e.g. GET /admin/users)
app.use('/admin', require('./src/routes/admin'));

// Database check: asks Postgres for the current time
const db = require('./db');
app.get('/health/db', async (req, res) => {
  try {
    const result = await db.query('SELECT NOW() AS time');
    res.json({ status: 'database connected', time: result.rows[0].time });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'database error', message: err.message });
  }
});

// Last safety net: any error that nothing else handled becomes clean JSON.
// (Without this, Express sends an HTML page that can expose internal details.)
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err.message);
  res.status(status).json({
    message: status >= 500 ? 'something went wrong' : err.type === 'entity.too.large' ? 'file is too large' : err.message,
  });
});

// 6. Start listening for requests on the chosen port
const PORT = process.env.PORT || 5000;

async function start() {
  // Bring the database structure up to date first (safe to repeat; set SKIP_AUTO_MIGRATE=true to turn off)
  if (process.env.SKIP_AUTO_MIGRATE !== 'true') {
    try {
      await require('./db/ensure-schema')();
      console.log('Database structure is up to date.');
      // A nearly empty catalogue (fewer than 10 tests ever created) gets the standard tests once.
      // Adds only; never hides or deletes, and later admin changes are not undone.
      const db = require('./db');
      const { rows } = await db.query('SELECT COUNT(*)::int AS n FROM tests');
      if (rows[0].n < 10) {
        const added = await require('./db/standard-tests').importStandardTests((s, p) => db.query(s, p));
        console.log('Catalogue was almost empty; standard tests added:', JSON.stringify(added));
      }
    } catch (err) {
      console.error('Could not prepare the database structure:', err.message);
      process.exit(1);
    }
  }
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();

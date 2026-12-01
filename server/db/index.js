// Loads .env here too, so this file works even if it is run on its own
require('dotenv').config();
const { Pool } = require('pg');

// A pool keeps a few database connections open and reuses them
// Neon requires TLS. "require" only encrypts; "verify-full" also checks the server's
// certificate, so nobody can pose as the database. We upgrade the setting automatically.
const connectionString = (process.env.DATABASE_URL || '').replace(
  /sslmode=(require|prefer|verify-ca)/,
  'sslmode=verify-full'
);

const pool = new Pool({ connectionString });

// query(sql, values) is the one function the rest of our code will use
// transaction(fn) runs several queries as ONE unit: all succeed, or none are saved
async function transaction(fn) {
  const client = await pool.connect();      // one dedicated connection for the whole unit
  try {
    await client.query('BEGIN');
    const result = await fn(client);        // fn uses client.query(...)
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');         // undo everything if anything failed
    throw err;
  } finally {
    client.release();                       // give the connection back to the pool
  }
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  transaction,
};

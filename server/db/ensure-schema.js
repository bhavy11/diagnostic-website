// Brings the database structure up to date. Safe to run at every start-up:
// schema.sql only uses "IF NOT EXISTS" / "ADD COLUMN IF NOT EXISTS", so existing data is never touched.
//
// Why at start-up? A new version of the code can need a new column. If the live database lacks it,
// the site breaks until someone runs the migration by hand. Doing it automatically removes that trap.
const fs = require('fs');
const path = require('path');
const db = require('./index');

// `query` can be replaced (the tests run this inside a transaction that is rolled back).
async function ensureSchema(query = (sql) => db.query(sql)) {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await query(sql);
}

module.exports = ensureSchema;

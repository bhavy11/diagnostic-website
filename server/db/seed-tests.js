// Adds the standard catalogue of common tests (about 90). Safe to run many times:
// existing tests are never changed, and a missing category is filled in.
//   node db/seed-tests.js
// (On the live site you can do the same with the "Add standard catalogue" button in Admin -> Tests.)
const db = require('./index');
const { importStandardTests } = require('./standard-tests');

importStandardTests((sql, params) => db.query(sql, params))
  .then(async (r) => {
    const count = await db.query('SELECT COUNT(*)::int AS n FROM tests WHERE is_active = TRUE');
    console.log(`Standard catalogue: ${r.added} added, ${r.alreadyThere} already there. Active tests now: ${count.rows[0].n}`);
    process.exit(0);
  })
  .catch((err) => { console.error(err.message); process.exit(1); });

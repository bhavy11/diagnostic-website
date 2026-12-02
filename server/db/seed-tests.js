// Adds a few sample tests. Safe to run many times:
// existing tests are kept, and a missing category is filled in (a category you set yourself is never overwritten).
const db = require('./index');

const tests = [
  ['Complete Blood Count (CBC)', 'Red cells, white cells and platelets', 350, 'No fasting needed', 'Blood Studies'],
  ['Blood Sugar (Fasting)', 'Glucose level after fasting', 120, 'Fast for 8-10 hours', 'Diabetes'],
  ['Lipid Profile', 'Cholesterol and triglycerides', 600, 'Fast for 10-12 hours', 'Heart'],
  ['Thyroid Profile (T3, T4, TSH)', 'Thyroid function', 550, 'No fasting needed', 'Thyroid'],
  ['Liver Function Test (LFT)', 'Liver enzymes and proteins', 700, 'Fast for 8 hours', 'Liver'],
  ['Vitamin D (25-OH)', 'Vitamin D level', 900, 'No fasting needed', 'Vitamins'],
];

async function seed() {
  for (const [name, description, price, preparation, category] of tests) {
    await db.query(
      `INSERT INTO tests (name, description, price, preparation, category)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (name) DO UPDATE SET category = COALESCE(tests.category, EXCLUDED.category)`,
      [name, description, price, preparation, category]
    );
  }
  const count = await db.query('SELECT COUNT(*) FROM tests WHERE is_active = TRUE');
  console.log(`Seed done. Active tests in the catalog: ${count.rows[0].count}`);
  process.exit(0);
}

seed().catch((err) => { console.error(err.message); process.exit(1); });

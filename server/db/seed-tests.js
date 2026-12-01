// Adds a few sample tests. Safe to run many times (existing names are skipped).
const db = require('./index');

const tests = [
  ['Complete Blood Count (CBC)', 'Red cells, white cells and platelets', 350, 'No fasting needed'],
  ['Blood Sugar (Fasting)', 'Glucose level after fasting', 120, 'Fast for 8-10 hours'],
  ['Lipid Profile', 'Cholesterol and triglycerides', 600, 'Fast for 10-12 hours'],
  ['Thyroid Profile (T3, T4, TSH)', 'Thyroid function', 550, 'No fasting needed'],
  ['Liver Function Test (LFT)', 'Liver enzymes and proteins', 700, 'Fast for 8 hours'],
  ['Vitamin D (25-OH)', 'Vitamin D level', 900, 'No fasting needed'],
];

async function seed() {
  for (const [name, description, price, preparation] of tests) {
    await db.query(
      `INSERT INTO tests (name, description, price, preparation)
       VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING`,
      [name, description, price, preparation]
    );
  }
  const count = await db.query('SELECT COUNT(*) FROM tests WHERE is_active = TRUE');
  console.log(`Seed done. Active tests in the catalog: ${count.rows[0].count}`);
  process.exit(0);
}

seed().catch((err) => { console.error(err.message); process.exit(1); });

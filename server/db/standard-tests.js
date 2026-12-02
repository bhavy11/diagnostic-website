// The standard catalogue of common diagnostic tests.
//
// IMPORTANT: the prices below are INDICATIVE placeholders so the store is usable out of the box.
// Your lab must set its own real prices (Admin -> Tests -> "New price"). The preparation notes are
// general guidance; confirm them with your lab's own instructions before going live.
//
// Each entry: [name, description, price in INR, preparation, category]

const standardTests = [
  // ---------------- Blood Studies ----------------
  ['Complete Blood Count (CBC)', 'Red cells, white cells and platelets', 350, 'No fasting needed', 'Blood Studies'],
  ['Hemoglobin (Hb)', 'Level of the oxygen-carrying protein in red blood cells', 120, 'No fasting needed', 'Blood Studies'],
  ['ESR (Erythrocyte Sedimentation Rate)', 'A general marker of inflammation in the body', 150, 'No fasting needed', 'Blood Studies'],
  ['Peripheral Blood Smear', 'Microscopic examination of blood cells', 250, 'No fasting needed', 'Blood Studies'],
  ['Blood Group & Rh Factor', 'ABO blood group and Rh type', 150, 'No fasting needed', 'Blood Studies'],
  ['Platelet Count', 'Number of platelets, which help blood to clot', 150, 'No fasting needed', 'Blood Studies'],
  ['Absolute Eosinophil Count (AEC)', 'Count of eosinophils, a type of white blood cell', 200, 'No fasting needed', 'Blood Studies'],
  ['Reticulocyte Count', 'Count of young red blood cells', 250, 'No fasting needed', 'Blood Studies'],
  ['PT / INR (Prothrombin Time)', 'How long the blood takes to clot', 350, 'No fasting needed', 'Blood Studies'],
  ['aPTT (Activated Partial Thromboplastin Time)', 'Another measure of blood clotting time', 400, 'No fasting needed', 'Blood Studies'],
  ['Iron Studies (Iron, TIBC, Transferrin Saturation)', 'Iron level and how much iron the blood can carry', 800, 'Fast for 8-10 hours; a morning sample is preferred', 'Blood Studies'],
  ['Ferritin', 'Stored iron in the body', 600, 'Fasting for 8-10 hours is preferred', 'Blood Studies'],

  // ---------------- Diabetes ----------------
  ['Blood Sugar (Fasting)', 'Glucose level after fasting', 120, 'Fast for 8-10 hours', 'Diabetes'],
  ['Blood Sugar (Post-Prandial)', 'Glucose level 2 hours after a meal', 120, 'Eat a normal meal; the sample is taken 2 hours later', 'Diabetes'],
  ['Blood Sugar (Random)', 'Glucose level at any time of day', 100, 'No fasting needed', 'Diabetes'],
  ['HbA1c (Glycated Hemoglobin)', 'Average blood sugar over about 3 months', 450, 'No fasting needed', 'Diabetes'],
  ['Glucose Tolerance Test (OGTT)', 'How the body handles a measured sugar drink', 450, 'Fast for 8-10 hours; the test takes about 2 hours', 'Diabetes'],
  ['Insulin (Fasting)', 'Insulin level after fasting', 600, 'Fast for 8-10 hours', 'Diabetes'],

  // ---------------- Heart ----------------
  ['Lipid Profile', 'Cholesterol and triglycerides', 600, 'Fast for 10-12 hours', 'Heart'],
  ['Total Cholesterol', 'Overall cholesterol level', 200, 'Fast for 10-12 hours', 'Heart'],
  ['HDL Cholesterol', 'The "good" cholesterol', 250, 'Fast for 10-12 hours', 'Heart'],
  ['LDL Cholesterol (Direct)', 'The "bad" cholesterol', 300, 'Fast for 10-12 hours', 'Heart'],
  ['Triglycerides', 'A type of fat in the blood', 300, 'Fast for 10-12 hours', 'Heart'],
  ['Apolipoprotein B (Apo B)', 'Number of cholesterol-carrying particles', 900, 'No fasting needed', 'Heart'],
  ['Lipoprotein (a)', 'A cholesterol particle largely set by genes', 1100, 'No fasting needed', 'Heart'],
  ['hs-CRP (High-Sensitivity C-Reactive Protein)', 'Low-level inflammation marker linked to heart health', 600, 'No fasting needed', 'Heart'],
  ['Homocysteine', 'An amino acid linked to heart and vascular health', 1100, 'Fast for 8-10 hours', 'Heart'],

  // ---------------- Thyroid ----------------
  ['Thyroid Profile (T3, T4, TSH)', 'Thyroid function', 550, 'No fasting needed', 'Thyroid'],
  ['TSH (Thyroid Stimulating Hormone)', 'First-line test of thyroid function', 350, 'No fasting needed', 'Thyroid'],
  ['Free T3', 'The active form of the thyroid hormone T3', 450, 'No fasting needed', 'Thyroid'],
  ['Free T4', 'The active form of the thyroid hormone T4', 450, 'No fasting needed', 'Thyroid'],
  ['Total T3', 'Total triiodothyronine in the blood', 400, 'No fasting needed', 'Thyroid'],
  ['Total T4', 'Total thyroxine in the blood', 400, 'No fasting needed', 'Thyroid'],
  ['Anti-TPO Antibodies', 'Antibodies seen in autoimmune thyroid conditions', 900, 'No fasting needed', 'Thyroid'],

  // ---------------- Liver ----------------
  ['Liver Function Test (LFT)', 'Liver enzymes and proteins', 700, 'Fast for 8 hours', 'Liver'],
  ['SGOT (AST)', 'An enzyme found in the liver and muscles', 200, 'No fasting needed', 'Liver'],
  ['SGPT (ALT)', 'An enzyme found mainly in the liver', 200, 'No fasting needed', 'Liver'],
  ['Bilirubin (Total & Direct)', 'A pigment processed by the liver', 250, 'No fasting needed', 'Liver'],
  ['Alkaline Phosphatase (ALP)', 'An enzyme found in the liver and bones', 200, 'No fasting needed', 'Liver'],
  ['GGT (Gamma-Glutamyl Transferase)', 'A liver and bile duct enzyme', 350, 'No fasting needed', 'Liver'],
  ['Total Protein & Albumin', 'The main proteins in blood, made by the liver', 250, 'No fasting needed', 'Liver'],

  // ---------------- Kidney ----------------
  ['Kidney Function Test (KFT)', 'Urea, creatinine, uric acid and electrolytes', 700, 'No fasting needed', 'Kidney'],
  ['Serum Creatinine', 'A waste product filtered by the kidneys', 200, 'No fasting needed', 'Kidney'],
  ['Blood Urea', 'A waste product of protein breakdown', 150, 'No fasting needed', 'Kidney'],
  ['Uric Acid', 'A waste product linked to gout and kidney health', 200, 'No fasting needed', 'Kidney'],
  ['Serum Electrolytes (Sodium, Potassium, Chloride)', 'Salts that balance the body\'s fluids', 450, 'No fasting needed', 'Kidney'],
  ['Calcium (Total)', 'Calcium level in the blood', 200, 'No fasting needed', 'Kidney'],
  ['Phosphorus', 'Phosphate level in the blood', 200, 'No fasting needed', 'Kidney'],
  ['Magnesium', 'Magnesium level in the blood', 300, 'No fasting needed', 'Kidney'],
  ['Urine Routine & Microscopy', 'Physical, chemical and microscopic examination of urine', 150, 'Fresh mid-stream urine sample, preferably the first of the morning', 'Kidney'],
  ['Urine Culture & Sensitivity', 'Detects bacteria in urine and the antibiotics that work against them', 600, 'Fresh mid-stream urine in a sterile container, ideally before starting antibiotics', 'Kidney'],
  ['Urine Microalbumin', 'Small amounts of albumin protein in urine, an early kidney marker', 400, 'Fresh urine sample', 'Kidney'],

  // ---------------- Vitamins ----------------
  ['Vitamin D (25-OH)', 'Vitamin D level', 900, 'No fasting needed', 'Vitamins'],
  ['Vitamin B12', 'Level of vitamin B12', 700, 'No fasting needed', 'Vitamins'],
  ['Folate (Vitamin B9)', 'Level of folate', 700, 'Fast for 8-10 hours', 'Vitamins'],
  ['Zinc', 'Level of the trace mineral zinc', 800, 'No fasting needed', 'Vitamins'],

  // ---------------- Infection & Fever ----------------
  ['Dengue NS1 Antigen', 'Early detection of dengue infection', 700, 'No fasting needed', 'Infection & Fever'],
  ['Dengue IgG & IgM', 'Antibodies against the dengue virus', 900, 'No fasting needed', 'Infection & Fever'],
  ['Malaria Antigen (Rapid)', 'Detects malaria parasites', 500, 'No fasting needed', 'Infection & Fever'],
  ['Typhoid (Widal Test)', 'Antibodies against typhoid bacteria', 250, 'No fasting needed', 'Infection & Fever'],
  ['Chikungunya IgM', 'Antibodies against the chikungunya virus', 1200, 'No fasting needed', 'Infection & Fever'],
  ['CRP (C-Reactive Protein)', 'A marker of infection and inflammation', 500, 'No fasting needed', 'Infection & Fever'],
  ['HIV I & II Antibodies', 'Screening for HIV infection', 500, 'No fasting needed', 'Infection & Fever'],
  ['HBsAg (Hepatitis B Surface Antigen)', 'Screening for hepatitis B infection', 450, 'No fasting needed', 'Infection & Fever'],
  ['Anti-HCV (Hepatitis C Antibodies)', 'Screening for hepatitis C infection', 700, 'No fasting needed', 'Infection & Fever'],
  ['VDRL / RPR', 'Screening for syphilis', 250, 'No fasting needed', 'Infection & Fever'],
  ['Stool Routine & Microscopy', 'Examination of stool for parasites and blood', 150, 'Fresh stool sample in a clean container', 'Infection & Fever'],

  // ---------------- Hormones & Fertility ----------------
  ['Prolactin', 'Level of the hormone prolactin', 500, 'No fasting needed', 'Hormones & Fertility'],
  ['FSH (Follicle Stimulating Hormone)', 'A reproductive hormone', 500, 'No fasting needed', 'Hormones & Fertility'],
  ['LH (Luteinizing Hormone)', 'A reproductive hormone linked to ovulation', 500, 'No fasting needed', 'Hormones & Fertility'],
  ['Testosterone (Total)', 'The main male sex hormone, also present in women', 700, 'A morning sample is preferred', 'Hormones & Fertility'],
  ['Estradiol (E2)', 'The main form of estrogen', 650, 'No fasting needed', 'Hormones & Fertility'],
  ['Progesterone', 'A hormone linked to ovulation and pregnancy', 650, 'No fasting needed', 'Hormones & Fertility'],
  ['AMH (Anti-Mullerian Hormone)', 'A marker of ovarian reserve', 1700, 'No fasting needed', 'Hormones & Fertility'],
  ['Beta-hCG (Quantitative)', 'Level of the pregnancy hormone hCG', 700, 'No fasting needed', 'Hormones & Fertility'],
  ['Cortisol (Morning)', 'The body\'s main stress hormone', 600, 'Sample taken between 8 and 10 AM', 'Hormones & Fertility'],
  ['Parathyroid Hormone (PTH)', 'The hormone that controls calcium balance', 1200, 'No fasting needed', 'Hormones & Fertility'],

  // ---------------- Cancer Screening ----------------
  ['PSA (Total Prostate-Specific Antigen)', 'A prostate marker; results need a doctor\'s interpretation', 700, 'No fasting needed', 'Cancer Screening'],
  ['CA-125', 'A marker used in ovarian conditions; needs a doctor\'s interpretation', 1100, 'No fasting needed', 'Cancer Screening'],
  ['CEA (Carcinoembryonic Antigen)', 'A marker used to monitor some cancers; needs a doctor\'s interpretation', 900, 'No fasting needed', 'Cancer Screening'],
  ['AFP (Alpha-Fetoprotein)', 'A marker used for liver and some other conditions; needs a doctor\'s interpretation', 800, 'No fasting needed', 'Cancer Screening'],
  ['CA 19-9', 'A marker used in pancreatic and digestive conditions; needs a doctor\'s interpretation', 1200, 'No fasting needed', 'Cancer Screening'],

  // ---------------- Autoimmune & Allergy ----------------
  ['ANA (Antinuclear Antibody)', 'Screening for autoimmune conditions', 900, 'No fasting needed', 'Autoimmune & Allergy'],
  ['Rheumatoid Factor (RF)', 'An antibody linked to rheumatoid arthritis', 450, 'No fasting needed', 'Autoimmune & Allergy'],
  ['Anti-CCP', 'An antibody linked to rheumatoid arthritis', 1500, 'No fasting needed', 'Autoimmune & Allergy'],
  ['Total IgE', 'A general marker of allergic tendency', 700, 'No fasting needed', 'Autoimmune & Allergy'],

  // ---------------- Health Packages ----------------
  ['Basic Health Checkup', 'Includes: CBC, fasting blood sugar, lipid profile, liver function test, kidney function test and urine routine', 1499, 'Fast for 10-12 hours', 'Health Packages'],
  ['Full Body Checkup', 'Includes: CBC, HbA1c, lipid profile, LFT, KFT, thyroid profile, vitamin D, vitamin B12 and urine routine', 2999, 'Fast for 10-12 hours', 'Health Packages'],
  ['Diabetes Care Package', 'Includes: fasting sugar, post-meal sugar, HbA1c, lipid profile, KFT and urine microalbumin', 1599, 'Fast for 10-12 hours; a post-meal sample is taken 2 hours after eating', 'Health Packages'],
  ['Heart Health Package', 'Includes: lipid profile, hs-CRP, HbA1c, homocysteine and KFT', 2299, 'Fast for 10-12 hours', 'Health Packages'],
  ["Women's Wellness Package", 'Includes: CBC, thyroid profile, vitamin D, vitamin B12, iron studies and calcium', 2499, 'Fast for 8-10 hours', 'Health Packages'],
  ['Senior Citizen Package', 'Includes: CBC, HbA1c, lipid profile, LFT, KFT, thyroid profile, vitamin D and calcium', 3499, 'Fast for 10-12 hours', 'Health Packages'],
];

// Adds every standard test that is missing. A test that already exists (same name) is NEVER changed,
// so prices you have edited are safe. If an existing test has no category yet, it gets one.
// `query` is any function like db.query(sql, params). Returns how many were added / categorised.
async function importStandardTests(query) {
  const column = (i) => standardTests.map((t) => t[i]);
  const result = await query(
    `WITH incoming AS (
       SELECT * FROM unnest($1::text[], $2::text[], $3::numeric[], $4::text[], $5::text[])
         AS t(name, description, price, preparation, category)
     ),
     added AS (
       INSERT INTO tests (name, description, price, preparation, category)
       SELECT name, description, price, preparation, category FROM incoming
       ON CONFLICT (name) DO NOTHING
       RETURNING id
     ),
     categorised AS (
       UPDATE tests SET category = i.category
       FROM incoming i
       WHERE tests.name = i.name AND tests.category IS NULL
       RETURNING tests.id
     )
     SELECT (SELECT COUNT(*) FROM added)::int AS added, (SELECT COUNT(*) FROM categorised)::int AS categorised`,
    [column(0), column(1), column(2), column(3), column(4)]
  );
  const { added, categorised } = result.rows[0];
  return { added, categorised, total: standardTests.length, alreadyThere: standardTests.length - added };
}

// Makes the standard catalogue THE catalogue:
//   - hides every test that is not in the standard list (hidden, not erased: old bookings keep them, and they can be shown again)
//   - shows again any standard test that had been hidden
//   - adds every standard test that is missing
// Prices of tests that already exist are never changed. Run it inside a transaction so it is all-or-nothing.
async function replaceWithStandardTests(query) {
  const names = standardTests.map((t) => t[0]);
  const hidden = await query(
    'UPDATE tests SET is_active = FALSE WHERE is_active = TRUE AND NOT (name = ANY($1::text[])) RETURNING id',
    [names]
  );
  const shown = await query(
    'UPDATE tests SET is_active = TRUE WHERE is_active = FALSE AND name = ANY($1::text[]) RETURNING id',
    [names]
  );
  const imported = await importStandardTests(query);
  return { ...imported, hidden: hidden.rowCount, shownAgain: shown.rowCount };
}

module.exports = { standardTests, importStandardTests, replaceWithStandardTests };

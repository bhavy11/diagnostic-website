// The order categories are shown in (most-used first). Any other category goes after these, A to Z.
export const CATEGORY_ORDER = [
  'Health Packages',
  'Diabetes',
  'Heart',
  'Thyroid',
  'Blood Studies',
  'Liver',
  'Kidney',
  'Vitamins',
  'Infection & Fever',
  'Hormones & Fertility',
  'Cancer Screening',
  'Autoimmune & Allergy',
]

function rank(name) {
  const i = CATEGORY_ORDER.indexOf(name)
  return i === -1 ? 999 : i
}

// Use with Array.sort: categories.sort(compareCategories)
export function compareCategories(a, b) {
  return rank(a) - rank(b) || a.localeCompare(b)
}

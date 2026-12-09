import fs from 'node:fs';

const ru = JSON.parse(fs.readFileSync('src/data/translations/ru.json', 'utf8'));
const kk = JSON.parse(fs.readFileSync('src/data/translations/kk.json', 'utf8'));
const catalog = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'));

const diff = (a, b, path = '') => {
  const out = [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const next = path ? `${path}.${key}` : key;
    if (!(key in a)) out.push(`missing in ru: ${next}`);
    else if (!(key in b)) out.push(`missing in kk: ${next}`);
    else if (
      a[key] &&
      b[key] &&
      typeof a[key] === 'object' &&
      typeof b[key] === 'object' &&
      !Array.isArray(a[key]) &&
      !Array.isArray(b[key])
    ) {
      out.push(...diff(a[key], b[key], next));
    }
  }
  return out;
};

const problems = diff(ru, kk);

const isRussianFallback = (product, field) =>
  product[field] && product[field].kk === product[field].ru;

const fallbackNames = catalog.products
  .filter((product) => isRussianFallback(product, 'name'))
  .map((product) => `${product.id}: ${product.name.ru}`);
const fallbackDescriptions = catalog.products
  .filter((product) => isRussianFallback(product, 'description'))
  .map((product) => String(product.id));
const fallbackUsage = catalog.products
  .filter((product) => isRussianFallback(product, 'usage'))
  .map((product) => String(product.id));

if (problems.length) {
  console.error('Translation key mismatch:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
}

if (fallbackDescriptions.length || fallbackUsage.length) {
  console.error('Untranslated product descriptions / usage:');
  if (fallbackDescriptions.length) console.error(`  descriptions: ${fallbackDescriptions.join(', ')}`);
  if (fallbackUsage.length) console.error(`  usage: ${fallbackUsage.join(', ')}`);
  process.exitCode = 1;
}

console.log(`RU/KK keys: OK`);
console.log(`Products: ${catalog.products.length}`);
console.log(`Kazakh descriptions: ${catalog.products.filter((p) => p.description).length - fallbackDescriptions.length}`);
console.log(`Kazakh usage: ${catalog.products.filter((p) => p.usage).length - fallbackUsage.length}`);
if (fallbackNames.length) {
  console.log('Names shared across languages (brand names):');
  for (const name of fallbackNames) console.log(`  - ${name}`);
}

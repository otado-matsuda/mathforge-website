import { existsSync } from 'node:fs';
import katex from 'katex';
import { resolve } from 'node:path';
import { translations, LANGUAGES } from '../src/i18n/translations.js';
import { articles, articleUi } from '../src/data/articles.js';
import { articleLocales } from '../src/data/article-locales.js';

const expected = ['en-US', 'en-GB', 'es-ES', 'de-DE', 'cs-CZ', 'ru-RU', 'tr-TR', 'fa-IR', 'en-AU', 'ar'];
const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

check(LANGUAGES.length === 10, 'exactly ten language options must be registered');
for (const code of expected) {
  check(LANGUAGES.some((language) => language.code === code), `language option missing: ${code}`);
}
const dictionaryFor = (code) => ({
  'en-US': translations.en,
  'en-GB': translations['en-GB'],
  'en-AU': translations['en-AU'],
  'fa-IR': translations.fa,
  'es-ES': translations.es,
  'de-DE': translations.de,
  'cs-CZ': translations.cs,
  'ru-RU': translations.ru,
  'tr-TR': translations.tr,
  ar: translations.ar,
}[code]);

function compareShape(reference, candidate, path = '') {
  if (typeof reference === 'string') {
    check(typeof candidate === 'string', `missing translation: ${path}`);
    return;
  }
  if (Array.isArray(reference)) {
    check(Array.isArray(candidate), `missing translation array: ${path}`);
    return;
  }
  if (!reference || typeof reference !== 'object') return;
  for (const [key, value] of Object.entries(reference)) {
    compareShape(value, candidate?.[key], path ? `${path}.${key}` : key);
  }
}

for (const code of expected) {
  compareShape(translations.en, dictionaryFor(code), code);
  check(typeof articleUi[code]?.title === 'string', `article interface translation missing: ${code}`);
  if (!['en-US', 'en-GB', 'en-AU'].includes(code)) {
    const localized = articleLocales[code];
    check(Boolean(localized), `localized article content missing: ${code}`);
    for (const article of articles) {
      check(Boolean(localized?.[article.id]?.title), `article title missing: ${code}/${article.id}`);
      check(Boolean(localized?.[article.id]?.summary), `article summary missing: ${code}/${article.id}`);
      check(Boolean(localized?.[article.id]?.body), `article body missing: ${code}/${article.id}`);
    }
  }
}

for (const article of articles) {
  check(Boolean(article.image), `article image path missing: ${article.id}`);
  try {
    katex.renderToString(article.formula, { displayMode: true, throwOnError: true, strict: 'error' });
  } catch (error) {
    check(false, `article formula is not valid LaTeX: ${article.id} — ${error.message}`);
  }
  const assetPath = resolve(process.cwd(), 'src', 'assets', 'articles', `${article.image}.svg`);
  check(existsSync(assetPath), `bundled article artwork missing: ${article.image}`);
}

if (failures.length) {
  console.error(`i18n integrity failed ( ${failures.length} issues )`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
console.log(`i18n integrity passed: ${expected.length} locales, ${articles.length} articles, ${articles.length} bundled artwork assets.`);

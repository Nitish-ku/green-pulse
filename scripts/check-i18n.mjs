// Compares translation key sets and checks placeholders and scripts. Run: npm run i18n:check
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'i18n');
const files = ['ui', 'kb', 'articles'];
const langs = ['hi', 'kn'];
const script = { hi: /[ऀ-ॿ]/, kn: /[ಀ-೿]/ };

async function loadDict(lang, file) {
  const src = readFileSync(join(root, lang, `${file}.ts`), 'utf8');
  const body = src
    .replace(/^\s*import[^\n]*\n/gm, '')
    .replace(/export\s+type[^\n]*\n/g, '')
    .replace(/export default \w+;?/, '')
    .replace(/const (\w+)\s*(:[^=]+)?=/, 'return ');
  return new Function(body)();
}

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[p] = v;
    else flatten(v, p, out);
  }
  return out;
}

let problems = 0;
for (const file of files) {
  const en = flatten(await loadDict('en', file));
  for (const lang of langs) {
    let tr;
    try {
      tr = flatten(await loadDict(lang, file));
    } catch (e) {
      console.error(`✗ ${lang}/${file}.ts could not be loaded: ${e.message}`);
      problems++;
      continue;
    }
    for (const key of Object.keys(en)) {
      if (!(key in tr)) { console.error(`✗ ${lang}/${file}: missing ${key}`); problems++; continue; }
      const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
      if (ph(en[key]) !== ph(tr[key])) { console.error(`✗ ${lang}/${file}: placeholder mismatch at ${key}`); problems++; }
      const enHasLetters = key !== 'lang.en' && /[A-Za-z]{4,}/.test(en[key]);
      if (enHasLetters && !script[lang].test(tr[key]) && !/^[A-Z0-9 .,()\-/+&%:]+$/.test(tr[key])) {
        console.error(`✗ ${lang}/${file}: looks untranslated at ${key}: "${tr[key].slice(0, 60)}"`);
        problems++;
      }
    }
    for (const key of Object.keys(tr)) if (!(key in en)) { console.error(`✗ ${lang}/${file}: extra key ${key}`); problems++; }
  }
}
console.log(problems ? `\n${problems} problem(s) found` : '✓ All translations complete');
process.exit(problems ? 1 : 0);

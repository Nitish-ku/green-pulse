// Verifies every literal t('a.b.c') key used in src exists in the English dictionaries.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (f) => {
  const s = readFileSync(join(root, f), 'utf8')
    .replace(/^\s*import[^\n]*\n/gm, '')
    .replace(/export\s+type[^\n]*\n/g, '')
    .replace(/export default \w+;?/, '')
    .replace(/const (\w+)\s*(:[^=]+)?=/, 'return ');
  return new Function(s)();
};
const d = { ...load('src/i18n/en/ui.ts'), ...load('src/i18n/en/kb.ts'), articles: load('src/i18n/en/articles.ts') };
const has = (k) => k.split('.').reduce((o, p) => (o && typeof o === 'object' ? o[p] : undefined), d) !== undefined;
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.tsx?$/.test(p) && !p.includes('i18n') ? [p] : [];
  });
const miss = new Set();
for (const f of walk(join(root, 'src'))) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) if (!has(m[1]) && !m[1].startsWith('states.')) miss.add(`${f}: ${m[1]}`);
  for (const m of s.matchAll(/'((?:errors|advisor\.validation|advisor\.missing|doctor)\.[a-zA-Z]+)'/g)) if (!has(m[1])) miss.add(`${f}: ${m[1]}`);
}
console.log([...miss].join('\n') || 'all literal keys ok');
process.exit(miss.size ? 1 : 0);

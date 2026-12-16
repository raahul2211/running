// Style check: no em dashes in anything a person reads. Exits 1 and lists every hit.
import { readFile, readdir } from 'node:fs/promises';
const files = ['index.html', 'README.md', 'CLAUDE.md', 'data/feed.json', 'css/app.css', ...(await readdir('js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)];
let bad = 0;
for (const f of files) {
  const t = await readFile(f, 'utf8').catch(() => null);
  if (t == null) continue;
  t.split('\n').forEach((line, i) => { if (line.includes('—')) { bad++; console.log(`${f}:${i + 1}: em dash: ${line.trim().slice(0, 100)}`); } });
}
if (bad) { console.log(`${bad} em dash${bad > 1 ? 'es' : ''}. Use a comma, colon, period or parentheses.`); process.exit(1); }
console.log('Style check passed.');

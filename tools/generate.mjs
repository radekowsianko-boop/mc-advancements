// Generator osiagniec "More Advancements" (Minecraft Java 26.3, data pack format 121.0).
// Uzycie: node tools/generate.mjs
// Dane: tools/cats/<kategoria>.mjs  (kazdy plik eksportuje { cat, order, title, desc, icon, bg, rows })
// Wiersz: [id, tytul, opis, ikona, rodzic|null, ramka('t'|'g'|'c'), spec, opcje?]
//   opcje: { xp, hidden }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { item } from './lib.mjs';
import { validate } from './validate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'data', 'mojpack', 'advancement');
const TARGET = 1200;
const FRAMES = { t: 'task', g: 'goal', c: 'challenge' };
const XP = { t: 5, g: 15, c: 50 };

const catDir = path.join(here, 'cats');
const files = fs.readdirSync(catDir).filter((f) => f.endsWith('.mjs')).sort();
const cats = [];
for (const f of files) cats.push((await import(pathToFileURL(path.join(catDir, f)).href)).default);
cats.sort((a, b) => a.order - b.order);

const ID_RE = /^[a-z0-9_]+$/;
const errors = [];
const err = (m) => errors.push(m);
const seen = new Map();
const entries = [];

for (const c of cats) {
  if (!ID_RE.test(c.cat)) err(`zla nazwa kategorii: ${c.cat}`);
  const local = new Set(['root']);
  for (const row of c.rows) {
    const [id, title, desc, icon, parent, fr, spec, opts = {}] = row;
    const where = `${c.cat}/${id}`;
    if (!ID_RE.test(id)) err(`ID nie pasuje do a-z0-9_: ${where}`);
    if (id === 'root') err(`ID "root" zarezerwowane: ${where}`);
    if (seen.has(id)) err(`duplikat ID "${id}": ${where} oraz ${seen.get(id)}`);
    seen.set(id, where);
    if (!FRAMES[fr]) err(`zla ramka "${fr}": ${where}`);
    if (!spec || !spec.crit) err(`brak specyfikacji triggera: ${where}`);
    local.add(id);
    entries.push({ cat: c.cat, id, title, desc, icon, parent, fr, spec, opts });
  }
  for (const e of entries.filter((x) => x.cat === c.cat)) {
    if (e.parent && !local.has(e.parent)) err(`nieznany rodzic "${e.parent}": ${e.cat}/${e.id}`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
const write = (rel, obj) => {
  const p = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
};

for (const c of cats) {
  write(`${c.cat}/root.json`, {
    display: {
      icon: { id: item(c.icon) },
      title: c.title,
      description: c.desc,
      background: `minecraft:block/${c.bg}`,
      frame: 'task',
      show_toast: false,
      announce_to_chat: false,
    },
    criteria: { start: { trigger: 'minecraft:tick' } },
    requirements: [['start']],
  });
}

for (const e of entries) {
  const names = Object.keys(e.spec.crit);
  const requirements = e.spec.mode === 'any' ? [names] : names.map((n) => [n]);
  const display = {
    icon: { id: item(e.icon) },
    title: e.title,
    description: e.desc,
    frame: FRAMES[e.fr],
    show_toast: true,
    announce_to_chat: true,
  };
  if (e.opts.hidden) display.hidden = true;
  write(`${e.cat}/${e.id}.json`, {
    parent: `mojpack:${e.cat}/${e.parent || 'root'}`,
    display,
    criteria: e.spec.crit,
    requirements,
    rewards: { experience: e.opts.xp ?? XP[e.fr] },
  });
}

// ADVANCEMENTS.md
const esc = (s) => s.replace(/\|/g, '/');
let md = '# Lista osiagniec\n\n';
md += `Plik generowany przez \`node tools/generate.mjs\`. Razem: **${entries.length}** osiagniec (cel ~${TARGET}).\n\n`;
md += '| Kategoria | Zakladka | Ilosc |\n|---|---|---|\n';
for (const c of cats) md += `| \`${c.cat}\` | ${c.title} | ${entries.filter((e) => e.cat === c.cat).length} |\n`;
md += '\n';
for (const c of cats) {
  const list = entries.filter((e) => e.cat === c.cat);
  md += `## ${c.title} (\`${c.cat}\`) - ${list.length}\n\n`;
  md += '| ID | Tytul | Typ | Opis |\n|---|---|---|---|\n';
  for (const e of list) {
    md += `| \`mojpack:${e.cat}/${e.id}\` | ${esc(e.title)}${e.opts.hidden ? ' (sekret)' : ''} | ${FRAMES[e.fr]} | ${esc(e.desc)} |\n`;
  }
  md += '\n';
}
fs.writeFileSync(path.join(root, 'ADVANCEMENTS.md'), md, 'utf8');

// podsumowanie
const count = (f) => entries.filter((e) => e.fr === f).length;
const n = entries.length;
console.log(`Wygenerowano ${n} osiagniec + ${cats.length} rootow.`);
for (const c of cats) console.log(`  ${c.cat.padEnd(14)} ${entries.filter((e) => e.cat === c.cat).length}`);
const pct = (k) => (n ? Math.round((count(k) * 100) / n) : 0);
console.log(`Ramki: task ${count('t')} (${pct('t')}%), goal ${count('g')} (${pct('g')}%), challenge ${count('c')} (${pct('c')}%), sekretne ${entries.filter((e) => e.opts.hidden).length}`);
console.log(`Do celu ~${TARGET}: brakuje ${TARGET - n}`);

const res = validate(root);
if (!res.ok) process.exit(1);

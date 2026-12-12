// Walidacja wygenerowanych plikow. Uzycie: node tools/validate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stable } from './util.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const REG = JSON.parse(fs.readFileSync(path.join(here, 'data', 'registries.json'), 'utf8'));
const VANILLA = JSON.parse(fs.readFileSync(path.join(here, 'data', 'vanilla-criteria.json'), 'utf8'));

const walk = (dir) => {
  const res = [];
  if (!fs.existsSync(dir)) return res;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...walk(p));
    else res.push(p);
  }
  return res;
};

// wszystkie dozwolone ID "minecraft:*" w kryteriach
const KNOWN = new Set();
for (const k of ['item', 'block', 'entity_type', 'mob_effect', 'potion', 'biome', 'structure', 'enchantment', 'damage_type', 'recipe', 'loot_table', 'trigger', 'entity_sub_predicate']) {
  for (const v of REG[k]) KNOWN.add(`minecraft:${v}`);
}
for (const [k, list] of Object.entries(REG.tags)) for (const v of list) KNOWN.add(`#minecraft:${v}`);
for (const v of ['overworld', 'the_nether', 'the_end', 'water', 'lava', 'flowing_water', 'flowing_lava']) KNOWN.add(`minecraft:${v}`);
for (const v of ['entity_properties', 'match_block', 'match_tool', 'location_check', 'all_of', 'any_of', 'inverted']) KNOWN.add(`minecraft:${v}`);
for (const v of REG.entity_sub_predicate) KNOWN.add(`minecraft:${v}`);
for (const v of ['attribute_modifiers', 'bundle_contents', 'container', 'damage', 'enchantments', 'firework_explosion', 'fireworks', 'jukebox_playable', 'potion_contents', 'stored_enchantments', 'trim', 'villager/variant', 'writable_book_content', 'written_book_content']) KNOWN.add(`minecraft:${v}`);

const vanillaIds = new Set(VANILLA.map((v) => v.id));
const vanillaBase = new Set(VANILLA.map((v) => v.id.split('/').pop()));
const vanillaSig = new Map();
for (const v of VANILLA) for (const s of v.criteria) vanillaSig.set(s, v.id);

const ID_RE = /^[a-z0-9_]+$/;
const ASCII = /^[\x20-\x7e]*$/;

const strings = (v, out = []) => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      out.push(k);
      strings(x, out);
    }
  }
  return out;
};

export function validate(root) {
  const advDir = path.join(root, 'data', 'mojpack', 'advancement');
  const errors = [];
  const warns = [];
  const err = (m) => errors.push(m);

  // pack.mcmeta
  try {
    const mc = JSON.parse(fs.readFileSync(path.join(root, 'pack.mcmeta'), 'utf8'));
    const p = mc.pack || {};
    if ('pack_format' in p || 'supported_formats' in p) err('pack.mcmeta: niedozwolone pack_format/supported_formats');
    if (JSON.stringify(p.min_format) !== '[121,0]' || JSON.stringify(p.max_format) !== '[121,0]') err('pack.mcmeta: min/max_format musza byc [121, 0]');
  } catch (e) {
    err(`pack.mcmeta: ${e.message}`);
  }

  const files = walk(advDir).filter((f) => f.endsWith('.json'));
  const adv = new Map();
  const baseSeen = new Map();
  for (const f of files) {
    const rel = path.relative(advDir, f).replace(/\\/g, '/');
    const id = rel.slice(0, -5);
    const raw = fs.readFileSync(f);
    if (raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) err(`BOM: ${rel}`);
    let j;
    try {
      j = JSON.parse(raw.toString('utf8'));
    } catch (e) {
      err(`JSON.parse: ${rel}: ${e.message}`);
      continue;
    }
    adv.set(id, j);
    const [cat, name] = id.split('/');
    if (!ID_RE.test(cat) || !ID_RE.test(name)) err(`zle ID: ${id}`);
    if (name !== 'root') {
      if (baseSeen.has(name)) err(`duplikat ID "${name}": ${id} i ${baseSeen.get(name)}`);
      baseSeen.set(name, id);
      if (vanillaBase.has(name)) err(`kolizja nazwy z vanilla: ${id}`);
    }
    if (vanillaIds.has(id)) err(`kolizja ID z vanilla: ${id}`);
  }

  const ownSig = new Map();
  for (const [id, j] of adv) {
    const [, name] = id.split('/');
    if (!j.display) err(`brak display: ${id}`);
    else {
      for (const k of ['title', 'description']) {
        if (typeof j.display[k] !== 'string' || !ASCII.test(j.display[k]) || !j.display[k].trim()) err(`${k} nie-ASCII/pusty: ${id}`);
      }
      if (!j.display.icon || !REG.item.includes(String(j.display.icon.id).replace(/^minecraft:/, ''))) err(`nieznana ikona: ${id}`);
      if (j.display.title && j.display.title.length > 40) warns.push(`dlugi tytul (${j.display.title.length}): ${id}`);
      if (j.display.description && j.display.description.length > 90) warns.push(`dlugi opis (${j.display.description.length}): ${id}`);
    }
    const crit = j.criteria || {};
    const names = Object.keys(crit);
    if (!names.length) err(`brak criteria: ${id}`);
    const reqNames = new Set((j.requirements || []).flat());
    for (const n of names) if (!reqNames.has(n)) err(`kryterium bez requirements: ${id}:${n}`);
    for (const n of reqNames) if (!(n in crit)) err(`requirements wskazuje na brak kryterium: ${id}:${n}`);
    for (const [n, c] of Object.entries(crit)) {
      if (!REG.trigger.includes(String(c.trigger).replace(/^minecraft:/, ''))) err(`nieznany trigger ${c.trigger}: ${id}`);
      for (const s of strings(c.conditions || {})) {
        if ((s.startsWith('minecraft:') || s.startsWith('#minecraft:')) && !KNOWN.has(s)) err(`nieznane ID "${s}": ${id}`);
      }
    }
    // parent
    if (name === 'root') {
      if (j.parent) err(`root ma parent: ${id}`);
      if (j.criteria?.start?.trigger !== 'minecraft:tick') err(`root bez triggera tick: ${id}`);
      if (j.display?.show_toast !== false || j.display?.announce_to_chat !== false) err(`root musi miec show_toast/announce false: ${id}`);
    } else {
      const m = /^mojpack:(.+)$/.exec(j.parent || '');
      if (!m || !adv.has(m[1])) err(`rodzic nie istnieje: ${id} -> ${j.parent}`);
      else if (m[1].split('/')[0] !== id.split('/')[0]) err(`rodzic z innej kategorii: ${id} -> ${j.parent}`);
      // cykl
      let cur = id;
      const trail = new Set();
      while (cur && cur !== null) {
        if (trail.has(cur)) {
          err(`cykl rodzicow: ${id}`);
          break;
        }
        trail.add(cur);
        const pp = adv.get(cur)?.parent;
        cur = pp ? pp.replace(/^mojpack:/, '') : null;
      }
    }
    if (name === 'root') continue;
    // kolizje trigger+cel z vanilla i miedzy soba
    const sigs = Object.values(crit).map((c) => stable({ trigger: c.trigger, conditions: c.conditions || {} }));
    for (const s of sigs) {
      if (vanillaSig.has(s)) err(`kryterium identyczne jak vanilla ${vanillaSig.get(s)}: ${id}`);
    }
    const full = stable({ r: j.requirements, c: sigs.slice().sort() });
    for (const s of sigs) {
      if (ownSig.has(s) && sigs.length === 1) err(`duplikat kryterium: ${id} i ${ownSig.get(s)}`);
      else if (ownSig.has(s)) warns.push(`kryterium wspolne: ${id} i ${ownSig.get(s)}`);
      if (!ownSig.has(s)) ownSig.set(s, id);
    }
  }

  // podsumowanie ramek
  const frames = { task: 0, goal: 0, challenge: 0 };
  let hidden = 0;
  let total = 0;
  for (const [id, j] of adv) {
    if (id.endsWith('/root')) continue;
    total++;
    frames[j.display?.frame || 'task']++;
    if (j.display?.hidden) hidden++;
  }
  console.log(`\n== WALIDACJA: plikow ${files.length}, osiagniec (bez rootow) ${total}, sekretnych ${hidden}`);
  console.log(`   ramki: ${JSON.stringify(frames)}`);
  if (warns.length) console.log(`   ostrzezen: ${warns.length}\n   ` + warns.slice(0, 30).join('\n   '));
  if (errors.length) console.log(`   BLEDY (${errors.length}):\n   ` + errors.slice(0, 80).join('\n   '));
  else console.log('   OK: JSON.parse, unikalne ID, brak kolizji z vanilla, rodzice poprawni, rejestry poprawne');
  return { ok: errors.length === 0, errors, warns, total };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = validate(path.resolve(here, '..'));
  process.exit(res.ok ? 0 : 1);
}

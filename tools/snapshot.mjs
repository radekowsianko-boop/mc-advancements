// Tworzy tools/data/registries.json i tools/data/vanilla-criteria.json
// z wyniku generatora danych gry:
//   java "-DbundlerMainClass=net.minecraft.data.Main" -jar server.jar --reports --server --output <dir>
// Uzycie: node tools/snapshot.mjs <dir>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stable } from './util.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
if (!out) throw new Error('podaj katalog wyjsciowy generatora danych');
const data = path.join(out, 'data', 'minecraft');

const walk = (dir, base = dir) => {
  if (!fs.existsSync(dir)) return [];
  const res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...walk(p, base));
    else res.push(path.relative(base, p).replace(/\\/g, '/'));
  }
  return res.sort();
};
const names = (sub) => walk(path.join(data, sub)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));

const reg = JSON.parse(fs.readFileSync(path.join(out, 'reports', 'registries.json'), 'utf8'));
const strip = (k) => Object.keys(reg[`minecraft:${k}`].entries).map((s) => s.replace(/^minecraft:/, '')).sort();

const tags = {};
for (const t of ['item', 'block', 'entity_type', 'damage_type', 'fluid', 'game_event', 'worldgen/biome', 'worldgen/structure', 'enchantment']) {
  tags[t] = names(`tags/${t}`);
}

const snapshot = {
  item: strip('item'),
  block: strip('block'),
  entity_type: strip('entity_type'),
  mob_effect: strip('mob_effect'),
  potion: strip('potion'),
  trigger: strip('trigger_type'),
  villager_profession: strip('villager_profession'),
  entity_sub_predicate: strip('entity_sub_predicate_type'),
  biome: names('worldgen/biome'),
  structure: names('worldgen/structure'),
  enchantment: names('enchantment'),
  damage_type: names('damage_type'),
  recipe: names('recipe'),
  loot_table: names('loot_table'),
  jukebox_song: names('jukebox_song'),
  banner_pattern: names('banner_pattern'),
  trim_pattern: names('trim_pattern'),
  trim_material: names('trim_material'),
  painting_variant: names('painting_variant'),
  tags,
};
const blocksReport = JSON.parse(fs.readFileSync(path.join(out, 'reports', 'blocks.json'), 'utf8'));
snapshot.block_props = {};
for (const [k, v] of Object.entries(blocksReport)) {
  if (v.properties) snapshot.block_props[k.replace(/^minecraft:/, '')] = v.properties;
}
fs.mkdirSync(path.join(here, 'data'), { recursive: true });
fs.writeFileSync(path.join(here, 'data', 'registries.json'), JSON.stringify(snapshot));

const advRoot = path.join(data, 'advancement');
const vanilla = [];
for (const f of walk(advRoot)) {
  if (!f.endsWith('.json') || f.startsWith('recipes/')) continue;
  const j = JSON.parse(fs.readFileSync(path.join(advRoot, f), 'utf8'));
  const crit = Object.values(j.criteria || {}).map((c) => stable({ trigger: c.trigger, conditions: c.conditions || {} }));
  vanilla.push({ id: f.slice(0, -5), parent: j.parent || null, criteria: crit });
}
fs.writeFileSync(path.join(here, 'data', 'vanilla-criteria.json'), JSON.stringify(vanilla));
console.log('rejestry:', Object.entries(snapshot).map(([k, v]) => `${k}=${Array.isArray(v) ? v.length : Object.keys(v).length}`).join(' '));
console.log('vanilla advancements:', vanilla.length);

// Budowniczowie triggerow i predykatow dla formatu 26.3 (data pack format 121.0).
// Kazdy builder zwraca "spec": { crit: { nazwa: { trigger, conditions } }, mode: 'all' | 'any' }.
// Wszystkie ID (itemy, bloki, moby, biomy, struktury...) sa sprawdzane z tools/data/registries.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const REG = JSON.parse(fs.readFileSync(path.join(here, 'data', 'registries.json'), 'utf8'));

const fail = (msg) => {
  throw new Error(msg);
};
const strip = (s) => String(s).replace(/^minecraft:/, '');
const need = (kind, id) => {
  const k = strip(id);
  if (!REG[kind].includes(k)) fail(`nieznany ${kind}: ${id}`);
  return `minecraft:${k}`;
};
const needTag = (kind, id) => {
  const k = strip(String(id).replace(/^#/, ''));
  if (!REG.tags[kind].includes(k)) fail(`nieznany tag ${kind}: ${id}`);
  return `#minecraft:${k}`;
};
const ref = (kind, tagKind, x) => {
  if (Array.isArray(x)) return x.map((y) => ref(kind, tagKind, y));
  return String(x).startsWith('#') ? needTag(tagKind, x) : need(kind, x);
};

export const item = (x) => ref('item', 'item', x);
export const block = (x) => ref('block', 'block', x);
const stateOf = (blocks, state) => {
  if (!state) return undefined;
  const out = {};
  for (const b of Array.isArray(blocks) ? blocks : [blocks]) {
    const props = REG.block_props[strip(b)];
    if (String(b).startsWith('#')) continue;
    if (!props) fail(`blok ${b} nie ma stanow`);
    for (const [k, v] of Object.entries(state)) {
      if (!props[k]) fail(`blok ${b} nie ma wlasciwosci ${k}`);
      if (typeof v === 'object') continue;
      if (!props[k].includes(String(v))) fail(`blok ${b}: wartosc ${k}=${v} niedozwolona`);
    }
  }
  for (const [k, v] of Object.entries(state)) out[k] = typeof v === 'object' ? v : String(v);
  return out;
};
export const ent = (x) => ref('entity_type', 'entity_type', x);
export const biome = (x) => (Array.isArray(x) ? x.map(biome) : String(x).startsWith('#') ? needTag('worldgen/biome', x) : need('biome', x));
export const struct = (x) => (Array.isArray(x) ? x.map(struct) : String(x).startsWith('#') ? needTag('worldgen/structure', x) : need('structure', x));
export const effId = (x) => need('mob_effect', x);
export const enchId = (x) => need('enchantment', x);
export const dimId = (x) => {
  const k = strip(x);
  if (!['overworld', 'the_nether', 'the_end'].includes(k)) fail(`nieznany wymiar: ${x}`);
  return `minecraft:${k}`;
};

const dmgTags = (tags) =>
  (Array.isArray(tags) ? tags : [tags]).map((t) => ({ expected: !String(t).startsWith('!'), id: needTag('damage_type', String(t).replace(/^!/, '')) }));

// ---------- item predicate ----------
// string | [string] | { i, ench:[id|{id,min}], count, dmg0, comp, pred }
export const IP = (x) => {
  if (typeof x === 'string' || Array.isArray(x)) return { items: item(x) };
  const o = {};
  if (x.i) o.items = item(x.i);
  if (x.count !== undefined) o.count = x.count;
  const predicates = {};
  if (x.ench) {
    predicates['minecraft:enchantments'] = x.ench.map((e) =>
      typeof e === 'string' ? { enchantments: enchId(e) } : { enchantments: enchId(e.id), levels: { min: e.min ?? 1, ...(e.max ? { max: e.max } : {}) } },
    );
  }
  if (x.pred) Object.assign(predicates, x.pred);
  if (Object.keys(predicates).length) o.predicates = predicates;
  if (x.comp) o.components = x.comp;
  return o;
};

// ---------- location predicate ----------
// { biome, dim, struct, y:{min,max}, light:{min,max}, block:'id'|{id,state}, fluid, sky }
export const LP = (x) => {
  const o = {};
  if (x.biome) o.biomes = biome(x.biome);
  if (x.dim) o.dimension = dimId(x.dim);
  if (x.struct) o.structures = struct(x.struct);
  if (x.y) o.position = { y: x.y };
  if (x.light) o.light = { light: x.light };
  if (x.block) {
    const b = typeof x.block === 'string' || Array.isArray(x.block) ? { id: x.block } : x.block;
    o.block = { blocks: block(b.id), ...(b.state ? { state: stateOf(b.id, b.state) } : {}) };
  }
  if (x.fluid) {
    const f = strip(x.fluid);
    if (!['water', 'lava', 'flowing_water', 'flowing_lava'].includes(f)) fail(`nieznany plyn: ${x.fluid}`);
    o.fluid = { fluids: `minecraft:${f}` };
  }
  if (x.sky !== undefined) o.can_see_sky = x.sky;
  return o;
};

// ---------- entity predicate (wnetrze "predicate") ----------
// { type, tag, baby, fire, sneak, sprint, swim, fly, glide, water, onGround,
//   effects:[id|{id,amp,dur}], equip:{mainhand,offhand,head,chest,legs,feet,body}:IP spec,
//   loc, dist, vehicle, passenger, stepping, fall, comp, target, raw }
export const ep = (x) => {
  if (typeof x === 'string') x = { type: x };
  const p = {};
  if (x.type) p['minecraft:entity_type'] = ent(x.type);
  const flags = {};
  if (x.baby !== undefined) flags.is_baby = x.baby;
  if (x.fire !== undefined) flags.is_on_fire = x.fire;
  if (x.sneak !== undefined) flags.is_sneaking = x.sneak;
  if (x.sprint !== undefined) flags.is_sprinting = x.sprint;
  if (x.swim !== undefined) flags.is_swimming = x.swim;
  if (x.fly !== undefined) flags.is_flying = x.fly;
  if (x.glide !== undefined) flags.is_fall_flying = x.glide;
  if (x.water !== undefined) flags.is_in_water = x.water;
  if (x.onGround !== undefined) flags.is_on_ground = x.onGround;
  if (Object.keys(flags).length) p['minecraft:flags'] = flags;
  if (x.effects) {
    p['minecraft:effects'] = Object.fromEntries(
      x.effects.map((e) => {
        const o = typeof e === 'string' ? { id: e } : e;
        const d = {};
        if (o.amp !== undefined) d.amplifier = { min: o.amp };
        if (o.dur !== undefined) d.duration = { min: o.dur };
        return [effId(o.id), d];
      }),
    );
  }
  if (x.equip) {
    p['minecraft:equipment'] = Object.fromEntries(Object.entries(x.equip).map(([slot, v]) => [slot, IP(v)]));
  }
  if (x.loc) p['minecraft:location'] = LP(x.loc);
  if (x.dist) p['minecraft:distance'] = x.dist;
  if (x.vehicle) p['minecraft:vehicle'] = ep(x.vehicle);
  if (x.passenger) p['minecraft:passenger'] = ep(x.passenger);
  if (x.stepping) p['minecraft:stepping_on'] = { block: { blocks: block(x.stepping) } };
  const mv = {};
  if (x.fall !== undefined) mv.fall_distance = { min: x.fall };
  if (x.speed) mv.speed = x.speed;
  if (x.hspeed) mv.horizontal_speed = x.hspeed;
  if (x.vspeed) mv.vertical_speed = x.vspeed;
  if (Object.keys(mv).length) p['minecraft:movement'] = mv;
  if (x.comp) p['minecraft:components'] = x.comp;
  const pl = { ...(x.player || {}) };
  if (x.lvl) pl.level = x.lvl;
  if (x.food) pl.food = x.food;
  if (x.mode) pl.gamemode = Array.isArray(x.mode) ? x.mode : [x.mode];
  if (x.look) pl.looking_at = ep(x.look);
  if (x.input) pl.input = x.input;
  if (Object.keys(pl).length) p['minecraft:type_specific/player'] = pl;
  if (x.raw) Object.assign(p, x.raw);
  return p;
};

export const E = (x) => ({ type: 'minecraft:entity_properties', entity: 'this', predicate: ep(x) });

// ---------- damage source predicate ----------
// { tags:[...], direct:ep, source:ep }
export const DS = (x) => {
  const o = {};
  if (x.tags) o.tags = dmgTags(x.tags);
  if (x.direct) o.direct_entity = ep(x.direct);
  if (x.source) o.source_entity = ep(x.source);
  return o;
};

// ---------- spec ----------
const one = (trigger, conditions = {}) => ({ crit: { c: { trigger: `minecraft:${trigger}`, conditions } }, mode: 'all' });

const withPlayer = (conditions, o = {}) => {
  if (o.p) conditions.player = E(o.p);
  return conditions;
};

const merge = (specs, mode) => {
  const crit = {};
  let i = 1;
  for (const s of specs) {
    for (const c of Object.values(s.crit)) crit[`c${i++}`] = c;
  }
  return { crit, mode };
};
export const any = (...specs) => merge(specs.flat(), 'any');
export const all = (...specs) => merge(specs.flat(), 'all');

const locCond = (blocks, o = {}) => {
  const base = { type: 'minecraft:match_block', blocks: block(blocks), ...(o.state ? { state: stateOf(blocks, o.state) } : {}) };
  if (!o.loc) return base;
  return { type: 'minecraft:all_of', terms: [base, { type: 'minecraft:location_check', predicate: LP(o.loc) }] };
};

// ---------- triggery ----------
export const tick = (p) => one('tick', p ? { player: E(p) } : {});
export const at = (p) => one('location', { player: E(p) });
export const inv = (items, o = {}) =>
  one('inventory_changed', withPlayer({ ...(items ? { items: (Array.isArray(items) ? items : [items]).map((i) => IP(i)) } : {}), ...(o.slots ? { slots: o.slots } : {}) }, o));
export const invAny = (items, o) => any(items.map((i) => inv(i, o)));
export const invAll = (items, o) => all(items.map((i) => inv(i, o)));
export const eat = (it, o) => one('consume_item', withPlayer({ item: IP(it) }, o));
export const eatAny = (items, o) => any(items.map((i) => eat(i, o)));
export const eatAll = (items, o) => all(items.map((i) => eat(i, o)));
export const place = (blocks, o = {}) => one('placed_block', withPlayer({ location: locCond(blocks, o) }, o));
export const placeAny = (list, o) => any(list.map((b) => place(b, o)));
export const placeAll = (list, o) => all(list.map((b) => place(b, o)));
export const useOn = (blocks, tool, o = {}) => {
  const terms = [
    { type: 'minecraft:location_check', predicate: LP({ block: o.state ? { id: blocks, state: o.state } : blocks, ...(o.loc || {}) }) },
  ];
  if (tool) terms.push({ type: 'minecraft:match_tool', predicate: IP(tool) });
  return one('item_used_on_block', withPlayer({ location: { type: 'minecraft:all_of', terms } }, o));
};
export const useBlock = (blocks, o = {}) => {
  const terms = [{ type: 'minecraft:location_check', predicate: LP({ block: o.state ? { id: blocks, state: o.state } : blocks, ...(o.loc || {}) }) }];
  if (o.tool) terms.push({ type: 'minecraft:match_tool', predicate: IP(o.tool) });
  return one('any_block_use', withPlayer({ location: { type: 'minecraft:all_of', terms } }, o));
};
export const useBlockAny = (list, o) => any(list.map((b) => useBlock(b, o)));
export const useOnAny = (list, tool, o) => any(list.map((b) => useOn(b, tool, o)));
export const kill = (e, o = {}) => {
  const c = { entity: E(e) };
  if (o.blow) c.killing_blow = DS(o.blow);
  return one('player_killed_entity', withPlayer(c, o));
};
export const killAny = (list, o) => any(list.map((e) => kill(e, o)));
export const killAll = (list, o) => all(list.map((e) => kill(e, o)));
export const hurt = (e, o = {}) => {
  const c = {};
  if (e) c.entity = E(e);
  const dmg = {};
  if (o.blow) dmg.type = DS(o.blow);
  if (o.dealt) dmg.dealt = o.dealt;
  if (o.taken) dmg.taken = o.taken;
  if (o.blocked !== undefined) dmg.blocked = o.blocked;
  if (Object.keys(dmg).length) c.damage = dmg;
  return one('player_hurt_entity', withPlayer(c, o));
};
export const hurtBy = (o = {}) => {
  const dmg = {};
  if (o.blow) dmg.type = DS(o.blow);
  if (o.dealt) dmg.dealt = o.dealt;
  if (o.taken) dmg.taken = o.taken;
  if (o.blocked !== undefined) dmg.blocked = o.blocked;
  return one('entity_hurt_player', withPlayer(Object.keys(dmg).length ? { damage: dmg } : {}, o));
};
export const killedBy = (e, o = {}) => {
  const c = {};
  if (e) c.entity = E(e);
  if (o.blow) c.killing_blow = DS(o.blow);
  return one('entity_killed_player', withPlayer(c, o));
};
export const effects = (map, o = {}) => {
  const eff = Object.fromEntries(
    Object.entries(map).map(([id, v]) => {
      const d = {};
      if (v && v.amp !== undefined) d.amplifier = { min: v.amp };
      if (v && v.dur !== undefined) d.duration = { min: v.dur };
      return [effId(id), d];
    }),
  );
  const c = { effects: eff };
  if (o.source) c.source = E(o.source);
  return one('effects_changed', withPlayer(c, o));
};
export const bred = (child, o = {}) => {
  const c = {};
  if (child) c.child = E(child);
  if (o.parent) c.parent = E(o.parent);
  if (o.partner) c.partner = E(o.partner);
  return one('bred_animals', withPlayer(c, o));
};
export const tame = (e, o) => one('tame_animal', withPlayer({ entity: E(e) }, o));
export const interact = (e, it, o) => {
  const c = { entity: E(e) };
  if (it) c.item = IP(it);
  return one('player_interacted_with_entity', withPlayer(c, o));
};
export const interactAny = (list, it, o) => any(list.map((e) => interact(e, it, o)));
export const fish = (it, o) => one('fishing_rod_hooked', withPlayer({ item: IP(it) }, o));
export const fishAny = (items, o) => any(items.map((i) => fish(i, o)));
export const fishEnt = (e, o) => one('fishing_rod_hooked', withPlayer({ entity: E(e) }, o));
export const bucket = (it, o) => one('filled_bucket', withPlayer({ item: IP(it) }, o));
export const enchant = (it, levels, o) => {
  const c = {};
  if (it) c.item = IP(it);
  if (levels) c.levels = levels;
  return one('enchanted_item', withPlayer(c, o));
};
export const brew = (potion, o) => one('brewed_potion', withPlayer({ potion: need('potion', potion) }, o));
export const enterBlock = (blocks, o = {}) => one('enter_block', withPlayer({ blocks: block(blocks), ...(o.state ? { state: stateOf(blocks, o.state) } : {}) }, o));
export const dim = (from, to, o) => one('changed_dimension', withPlayer({ ...(from ? { from: dimId(from) } : {}), ...(to ? { to: dimId(to) } : {}) }, o));
export const fall = (o = {}) => {
  const c = {};
  if (o.dist) c.distance = { y: o.dist };
  if (o.start) c.start_position = { position: { y: o.start } };
  return one('fall_from_height', withPlayer(c, o));
};
export const slept = (o) => one('slept_in_bed', withPlayer({}, o));
export const trade = (o = {}) => {
  const c = {};
  if (o.villager) c.villager = E(o.villager);
  if (o.item) c.item = IP(o.item);
  return one('villager_trade', withPlayer(c, o));
};
export const summoned = (e, o) => one('summoned_entity', withPlayer({ entity: E(e) }, o));
export const totem = (o) => one('used_totem', withPlayer({ item: IP('totem_of_undying') }, o));
export const crossbow = (it, o) => one('shot_crossbow', withPlayer({ item: IP(it) }, o));
export const crafted = (recipe, o = {}) => {
  const c = { recipes: need('recipe', recipe) };
  if (o.ingredients) c.ingredients = o.ingredients.map((i) => IP(i));
  return one('recipe_crafted', withPlayer(c, o));
};
export const craftedAny = (list, o) => any(list.map((x) => crafted(x, o)));
export const craftedAll = (list, o) => all(list.map((x) => crafted(x, o)));
export const crafterCrafted = (recipe, o) => one('crafter_recipe_crafted', withPlayer({ recipes: need('recipe', recipe) }, o));
export const durability = (it, o = {}) => {
  const c = { item: IP(it) };
  if (o.durability) c.durability = o.durability;
  if (o.delta) c.delta = o.delta;
  return one('item_durability_changed', withPlayer(c, o));
};
export const target = (signal, o = {}) => {
  const c = {};
  if (signal !== undefined && signal !== null) c.signal_strength = signal;
  if (o.projectile) c.projectile = E(o.projectile);
  return one('target_hit', withPlayer(c, o));
};
export const lightning = (o = {}) => {
  const c = {};
  if (o.bystander) c.bystander = E(o.bystander);
  if (o.lightning) c.lightning = E(o.lightning);
  return one('lightning_strike', withPlayer(c, o));
};
export const channeled = (victims, o) => one('channeled_lightning', withPlayer({ victims: victims.map((v) => E(v)) }, o));
export const beacon = (level, o) => one('construct_beacon', withPlayer({ level }, o));
export const cured = (o = {}) =>
  one('cured_zombie_villager', withPlayer({ ...(o.zombie ? { zombie: E(o.zombie) } : {}), ...(o.villager ? { villager: E(o.villager) } : {}) }, o));
export const shear = (e, it, o) => {
  const c = { entity: E(e) };
  if (it) c.item = IP(it);
  return one('player_sheared_equipment', withPlayer(c, o));
};
export const loot = (tables, o) =>
  (Array.isArray(tables)
    ? any(tables.map((t) => one('player_generates_container_loot', withPlayer({ loot_tables: need('loot_table', t) }, o))))
    : one('player_generates_container_loot', withPlayer({ loot_tables: need('loot_table', tables) }, o)));
export const riding = (p) => one('started_riding', { player: E(p) });
export const using = (it, o) => one('using_item', withPlayer({ item: IP(it) }, o));
export const levitate = (o = {}) => one('levitation', withPlayer({ ...(o.dist ? { distance: { y: o.dist } } : {}), ...(o.dur ? { duration: o.dur } : {}) }, o));
export const netherTravel = (o = {}) => one('nether_travel', withPlayer(o.dist ? { distance: { horizontal: o.dist } } : {}, o));
export const slide = (blocks, o) => one('slide_down_block', withPlayer({ blocks: block(blocks) }, o));
export const arrowKill = (o = {}) => {
  const c = {};
  if (o.weapon) c.fired_from_weapon = IP(o.weapon);
  if (o.unique) c.unique_entity_types = o.unique;
  if (o.victims) c.victims = o.victims.map((v) => E(v));
  return one('killed_by_arrow', withPlayer(c, o));
};
export const sculkKill = (e, o) => one('kill_mob_near_sculk_catalyst', withPlayer(e ? { entity: E(e) } : {}, o));
export const thrownPickedByEntity = (e, it, o) => one('thrown_item_picked_up_by_entity', withPlayer({ entity: E(e), ...(it ? { item: IP(it) } : {}) }, o));
export const thrownPickedByPlayer = (e, it, o) => one('thrown_item_picked_up_by_player', withPlayer({ ...(e ? { entity: E(e) } : {}), ...(it ? { item: IP(it) } : {}) }, o));
export const rideLava = (o = {}) => one('ride_entity_in_lava', withPlayer(o.dist ? { distance: { horizontal: o.dist } } : {}, o));
export const hero = (o) => one('hero_of_the_village', withPlayer({}, o));
export const spears = (n, o) => one('spear_mobs', withPlayer({ count: n }, o));
export const vibration = (o) => one('avoid_vibration', withPlayer({}, o));
export const fallBlast = (o = {}) => one('fall_after_explosion', withPlayer({ ...(o.dist ? { distance: { y: o.dist } } : {}), ...(o.cause ? { cause: E(o.cause) } : {}) }, o));
export const usedEye = (o) => one('used_ender_eye', withPlayer({}, o));
export const beeNest = (blocks, o = {}) => one('bee_nest_destroyed', withPlayer({ blocks: block(blocks), ...(o.item ? { item: IP(o.item) } : {}), ...(o.bees ? { num_bees_inside: o.bees } : {}) }, o));

// The island's rules: the map, what each power does, habitats, residents and saving.
// No drawing here: world.js draws whatever this says.

import { N, S, FADED, RESTORE, ZONES, UNLOCK_AT, POWERS, ITEMS, HABITATS, HAB_CAPACITY, CRAFT_START, CRAFT_ORDER,
  START_SPARKS, MAX_H, POWER_FOR_TYPE, REQUESTS } from "./data.js";

export const idx = (x, z) => z * N + x;
export const xz = i => [i % N, Math.floor(i / N)];
export const inb = (x, z) => x >= 0 && z >= 0 && x < N && z < N;

// ---------- the map (the same shape for every player) ----------
function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const C = (N - 1) / 2;
export const ZONE = new Uint8Array(N * N);       // zone index of every tile
export const LAND = new Uint8Array(N * N);       // 1 where the island is
export const SPAWN = idx(22, 35);

(function shape() {
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const dx = x - C, dz = z - C, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    const R = 18.2 + 2.0 * Math.sin(3 * a + 0.5) + 1.2 * Math.sin(5 * a + 2) + 0.7 * Math.sin(9 * a + 1);
    const i = idx(x, z);
    LAND[i] = r < R ? 1 : 0;
    ZONE[i] = r < 4.6 ? 4 : dz > Math.abs(dx) ? 0 : dx > Math.abs(dz) ? 1 : dx < -Math.abs(dz) ? 2 : 3;
  }
})();

export function newIsland() {
  const rnd = seeded(20261204);
  const surf = new Array(N * N).fill(S.SEA), h = new Array(N * N).fill(0), items = {};
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = idx(x, z); if (!LAND[i]) continue;
    const dx = x - C, dz = z - C, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    const R = 18.2 + 2.0 * Math.sin(3 * a + 0.5) + 1.2 * Math.sin(5 * a + 2) + 0.7 * Math.sin(9 * a + 1);
    const edge = R - r, zone = ZONE[i];
    const n1 = Math.sin(x * 0.55) * Math.cos(z * 0.47) + Math.sin((x + z) * 0.31);
    let ht = 1, s = S.FGRASS;
    if (zone === 0) ht = n1 > 1.1 ? 2 : 1;
    if (zone === 1) ht = 1;
    if (zone === 2) ht = n1 > 0.3 ? 2 : 1;
    if (zone === 3) { ht = Math.min(MAX_H, 2 + Math.floor(Math.max(0, -dz - 4) / 4) + (n1 > 0.8 ? 1 : 0)); if (ht >= 3) s = S.FROCK; }
    if (zone === 4) ht = 2;
    const beach = zone === 1 ? 3.6 : zone === 3 ? 0 : 1.4;
    if (edge < beach) { s = S.FSAND; ht = 1; }
    if (zone === 3 && edge < 1.2) { s = S.FROCK; ht = Math.max(ht, 2); }
    surf[i] = s; h[i] = ht;
  }
  // a few old pools on the shore and in the woods
  for (const [x, z] of [[33, 20], [34, 21], [33, 21], [34, 20], [35, 25], [10, 17], [11, 17]]) { const i = idx(x, z); if (LAND[i] && surf[i] !== S.FSAND) { surf[i] = S.WATER; } }
  // wilted plants and stumps that Bloom brings back to life
  for (let i = 0; i < N * N; i++) {
    if (!LAND[i] || surf[i] !== S.FGRASS) continue;
    const r = rnd();
    const z = ZONE[i];
    if (r < (z === 2 ? 0.07 : 0.025)) items[i] = { id: "stump" };
    else if (r < (z === 2 ? 0.1 : 0.06)) items[i] = { id: "wilt" };
  }
  for (let i = 0; i < N * N; i++) if (LAND[i] && surf[i] === S.FROCK && rnd() < 0.05) items[i] = { id: "boulder" };
  // the camp: a little green clearing
  const [sx, sz] = xz(SPAWN);
  for (let z = sz - 3; z <= sz + 3; z++) for (let x = sx - 3; x <= sx + 3; x++) {
    const i = idx(x, z); if (!LAND[i] || Math.hypot(x - sx, z - sz) > 3.3) continue;
    surf[i] = RESTORE[surf[i]] ?? surf[i]; h[i] = 1; delete items[i];
  }
  items[idx(sx - 2, sz - 1)] = { id: "tent" };
  items[idx(sx + 2, sz - 1)] = { id: "sparkwell" };
  items[idx(sx, sz - 3)] = { id: "sign", text: "Welcome to Wildhaven" };
  for (const d of [[-1, 1], [1, 2], [2, 1]]) items[idx(sx + d[0], sz + d[1])] = { id: "flowers", col: 0 };
  return {
    v: 1, sparks: START_SPARKS, known: ["bloom"], craftOpen: CRAFT_START,
    surf, h, items, habitats: [], residents: {}, zonesOpen: [true, false, false, false, false],
    discovered: {}, stats: { right: 0, asked: 0, streak: 0, best: 0, built: 0 }, clock: 0.32, player: SPAWN, intro: false,
  };
}

// ---------- saving ----------
const KEY = pid => "wordwilds:haven:" + pid;
export function load(pid) {
  try {
    const raw = localStorage.getItem(KEY(pid)); if (!raw) return null;
    const d = JSON.parse(raw);
    d.surf = d.surf.split("").map(Number); d.h = d.h.split("").map(Number);
    return d;
  } catch (e) { return null; }
}
export function store(pid, st) {
  try { localStorage.setItem(KEY(pid), JSON.stringify({ ...st, surf: st.surf.join(""), h: st.h.join("") })); } catch (e) {}
}

// ---------- questions about the map ----------
export const isLand = (st, i) => st.surf[i] !== S.SEA;
export const isFaded = (st, i) => FADED.has(st.surf[i]);
export const isOpen = (st, i) => !!st.zonesOpen[ZONE[i]];
export function topY(st, i) { return st.h[i] * 0.5; }

export function zoneProgress(st, z) {
  let all = 0, done = 0;
  for (let i = 0; i < N * N; i++) if (LAND[i] && ZONE[i] === z) { all++; if (!FADED.has(st.surf[i])) done++; }
  return all ? done / all : 1;
}
export function islandProgress(st) {
  let all = 0, done = 0;
  for (let i = 0; i < N * N; i++) if (LAND[i]) { all++; if (!FADED.has(st.surf[i])) done++; }
  return done / all;
}

export function walkable(st, i) {
  if (!isLand(st, i)) return false;
  const it = st.items[i];
  if (st.surf[i] === S.WATER) return !!(it && it.id === "bridge");
  if (it && (ITEMS[it.id] || EXTRA_ITEMS[it.id] || {}).solid) return false;
  return true;
}

/** Shortest walk from a to b (or to the nearest tile next to b, when b itself is blocked). */
export function findPath(st, a, b) {
  const goals = new Set();
  if (walkable(st, b)) goals.add(b);
  else { const [bx, bz] = xz(b); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = bx + dx, z = bz + dz; if (inb(x, z) && walkable(st, idx(x, z))) goals.add(idx(x, z)); } }
  if (!goals.size) return null;
  if (goals.has(a)) return [a];
  const prev = new Map([[a, -1]]), q = [a];
  while (q.length) {
    const c = q.shift(); const [cx, cz] = xz(c);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cx + dx, z = cz + dz; if (!inb(x, z)) continue;
      const n = idx(x, z); if (prev.has(n) || !walkable(st, n)) continue;
      if (Math.abs(st.h[n] - st.h[c]) > 1) continue;
      prev.set(n, c);
      if (goals.has(n)) { const path = [n]; let p = c; while (p !== -1) { path.unshift(p); p = prev.get(p); } return path; }
      q.push(n);
    }
  }
  return null;
}

// items that exist only on the island (not placeable from a menu)
export const EXTRA_ITEMS = {
  stump: { name: "Old stump", solid: true }, wilt: { name: "Wilted bush", solid: false },
  tent: { name: "Your tent", solid: true }, sparkwell: { name: "Spark Well", solid: true },
};
export const itemInfo = id => ITEMS[id] || EXTRA_ITEMS[id] || { name: id };

// ---------- powers ----------
/**
 * Uses a power (or places a crafted item) on tile i.
 * Returns { ok, msg, changed: [tiles], fx, cost } and changes the state only when ok.
 */
export function usePower(st, power, i, opt = {}) {
  const fail = msg => ({ ok: false, msg });
  if (!isLand(st, i)) return fail("That’s the sea!");
  if (!isOpen(st, i)) return fail(`${ZONES[ZONE[i]].name} is still covered in the Hush. Restore more of ${ZONES[ZONE[i] - 1]?.name || "the island"} first.`);
  if (power === "craft" ? !ITEMS[opt.item] : !POWERS[power]) return fail("Choose a power first.");
  const s = st.surf[i], it = st.items[i];
  const cost = power === "craft" ? ITEMS[opt.item].cost : POWERS[power].cost;
  if (st.sparks < cost) return fail(`You need ${cost} ✨ for that. Answer questions to earn more sparks!`);
  const changed = [i]; let fx = power, msg = "";
  const flat = () => !it;
  const grassy = s === S.GRASS || s === S.SAND || s === S.ROCK || s === S.PATH;

  switch (power) {
    case "bloom": {
      if (FADED.has(s) || (it && (it.id === "stump" || it.id === "wilt"))) {
        const [x0, z0] = xz(i); let n = 0;
        for (let z = z0 - 1; z <= z0 + 1; z++) for (let x = x0 - 1; x <= x0 + 1; x++) {
          if (!inb(x, z)) continue; const j = idx(x, z);
          if (!isOpen(st, j)) continue;
          if (FADED.has(st.surf[j])) { st.surf[j] = RESTORE[st.surf[j]]; n++; if (j !== i) changed.push(j); }
          const jt = st.items[j];
          if (jt && jt.id === "stump") { st.items[j] = { id: "tree", v: ZONE[j] }; n++; if (j !== i) changed.push(j); }
          if (jt && jt.id === "wilt") { st.items[j] = { id: "flowers", col: (x + z) % 5 }; n++; if (j !== i) changed.push(j); }
        }
        if (!n) return fail("Nothing to bloom here.");
        msg = "The colour comes back!";
      } else if (s === S.GRASS && flat()) {
        st.items[i] = { id: "flowers", col: Math.floor(Math.random() * 5) }; fx = "flowers";
      } else if (it && it.id === "flowers") {
        it.col = ((it.col || 0) + 1) % 5; fx = "flowers"; msg = "New colours!";
      } else return fail(it ? "Something is already growing here." : "Bloom works on grey ground, or on green grass for flowers.");
      break;
    }
    case "splash": {
      if (s === S.WATER) return fail("It’s already water!");
      if (!grassy || it) return fail("Splash needs an empty patch of ground.");
      st.surf[i] = S.WATER; break;
    }
    case "sprout": {
      if (s !== S.GRASS || it) return fail("Trees need an empty patch of green grass.");
      st.items[i] = { id: "tree", v: ZONE[i] }; break;
    }
    case "stone": {
      if (s === S.WATER) { if (it) return fail("There’s already a bridge here."); st.items[i] = { id: "bridge", r: opt.rot || 0 }; fx = "stone"; break; }
      if (it) return fail("Clear this spot first.");
      if (s === S.PATH) { st.items[i] = { id: "boulder" }; break; }
      if (!grassy) return fail("Stonework needs green ground.");
      st.surf[i] = S.PATH; break;
    }
    case "shape": {
      if (it) return fail("Move what’s here before you reshape the land.");
      if (s === S.WATER) return fail("You can’t reshape water.");
      const nh = st.h[i] + (opt.down ? -1 : 1);
      if (nh < 1) return fail("It can’t go any lower.");
      if (nh > 5) return fail("It can’t go any higher.");
      if (i === st.player) return fail("Step off first!");
      st.h[i] = nh; break;
    }
    case "glow": {
      if (!grassy || it) return fail("Lanterns need an empty patch of ground.");
      st.items[i] = { id: "lantern" }; break;
    }
    case "count": {
      if (!grassy || it) return fail("Crystals need an empty patch of ground.");
      st.items[i] = { id: "crystal", col: Math.floor(Math.random() * 4) }; break;
    }
    case "build": {
      if (!grassy || it) return fail("Huts need an empty patch of ground.");
      if (i === st.player) return fail("Step off first!");
      st.items[i] = { id: "hut", r: opt.rot || 0, col: Math.floor(Math.random() * 4) }; break;
    }
    case "craft": {
      if (!grassy || it) return fail("That needs an empty patch of ground.");
      if (ITEMS[opt.item].solid && i === st.player) return fail("Step off first!");
      st.items[i] = { id: opt.item, r: opt.rot || 0, col: Math.floor(Math.random() * 4) }; fx = "craft"; break;
    }
    default: return fail("Unknown power.");
  }
  st.sparks -= cost; st.stats.built++;
  return { ok: true, msg, changed, fx, cost };
}

/** Picks up an item for free. */
export function pickUp(st, i) {
  const it = st.items[i];
  if (!it) return { ok: false, msg: "Nothing to pick up here." };
  if (["tent", "sparkwell", "stump", "wilt"].includes(it.id)) return { ok: false, msg: `The ${itemInfo(it.id).name.toLowerCase()} stays where it is.` };
  if (Object.values(st.residents).some(r => r.hut === i)) return { ok: false, msg: "Someone lives in this hut!" };
  delete st.items[i];
  return { ok: true, changed: [i] };
}

// ---------- zones ----------
/** Opens any zone whose turn has come. Returns the newly opened zone indexes. */
export function checkZones(st) {
  const opened = [];
  for (let z = 1; z < ZONES.length; z++) {
    if (!st.zonesOpen[z] && st.zonesOpen[z - 1] && zoneProgress(st, z - 1) >= UNLOCK_AT) { st.zonesOpen[z] = true; opened.push(z); }
  }
  return opened;
}

// ---------- habitats ----------
function counts(st, cx, cz) {
  const c = { water: 0, path: 0, rock: 0, sand: 0, height: 0 };
  for (let z = cz - 2; z <= cz + 2; z++) for (let x = cx - 2; x <= cx + 2; x++) {
    if (!inb(x, z)) continue; const j = idx(x, z), s = st.surf[j];
    if (FADED.has(s) || s === S.SEA) continue;
    if (s === S.WATER) c.water++; if (s === S.PATH) c.path++; if (s === S.ROCK) c.rock++; if (s === S.SAND) c.sand++;
    c.height = Math.max(c.height, st.h[j]);
    const it = st.items[j]; if (it) c[it.id] = (c[it.id] || 0) + 1;
  }
  return c;
}
const meets = (c, need) => Object.entries(need).every(([k, v]) => (c[k] || 0) >= v);

/** Finds habitats that have just been made. Returns the new habitat records. */
export function scanHabitats(st) {
  const found = [];
  for (const hab of HABITATS) {
    for (let cz = 2; cz < N - 2; cz++) for (let cx = 2; cx < N - 2; cx++) {
      const i = idx(cx, cz);
      if (!LAND[i] || !isOpen(st, i) || FADED.has(st.surf[i])) continue;
      if (hab.zone && ZONES[ZONE[i]].id !== hab.zone) continue;
      if (hab.id === "heart" && islandProgress(st) < 0.5) continue;
      if (st.habitats.some(h => h.id === hab.id && Math.max(Math.abs(h.x - cx), Math.abs(h.z - cz)) < 5)) continue;
      if (found.some(h => Math.max(Math.abs(h.x - cx), Math.abs(h.z - cz)) < 3)) continue;
      if (!meets(counts(st, cx, cz), hab.need)) continue;
      const rec = { id: hab.id, x: cx, z: cz, res: [], sight: null, broken: false };
      st.habitats.push(rec); found.push(rec);
      st.discovered[hab.id] = true;
    }
  }
  // a habitat that has been taken apart stops attracting visitors (its residents stay)
  for (const h of st.habitats) {
    const hab = HABITATS.find(x => x.id === h.id);
    h.broken = !meets(counts(st, h.x, h.z), hab.need);
    if (h.broken) h.sight = null;
  }
  return found;
}

const MATHS = ["mfacts", "mplace", "mfrac", "mmeasure", "mshape", "mpattern"];
/** Chooses the creature that visits a habitat: one of its types, not already living here. */
export function chooseVisitor(st, hab, species) {
  const types = new Set(HABITATS.find(h => h.id === hab.id).types.flatMap(t => t === "maths" ? MATHS : [t]));
  const living = new Set(Object.keys(st.residents));
  let pool = species.filter(s => types.has(s.type) && !living.has(s.id) && (s.type === "legend" ? true : s.stage === 1) && s.rarity <= (types.has("legend") ? 4 : 3));
  if (!pool.length) pool = species.filter(s => types.has(s.type) && !living.has(s.id));
  if (!pool.length) return null;
  const w = s => ({ 1: 6, 2: 3, 3: 1, 4: 1, 5: 1 }[s.rarity] || 1);
  let r = Math.random() * pool.reduce((a, s) => a + w(s), 0);
  for (const s of pool) { if ((r -= w(s)) < 0) return s.id; }
  return pool[0].id;
}

/** Gives every habitat that has room and no visitor a new visitor. Returns habitats that got one. */
export function spawnVisitors(st, species) {
  const out = [];
  for (const h of st.habitats) {
    if (h.broken || h.sight || h.res.length >= HAB_CAPACITY) continue;
    const id = chooseVisitor(st, h, species); if (!id) continue;
    h.sight = { sp: id, shiny: Math.random() < 1 / 40 }; out.push(h);
  }
  return out;
}

/** A creature moves in. Returns what it taught: { power, craft }. */
export function moveIn(st, sp, home) {
  st.residents[sp.id] = { hab: home.hab ?? null, hut: home.hut ?? null, shiny: !!home.shiny, joined: Date.now(), req: null, hearts: 0 };
  const taught = {};
  const p = POWER_FOR_TYPE[sp.type];
  if (p && !st.known.includes(p)) { st.known.push(p); taught.power = p; }
  if (st.craftOpen < CRAFT_ORDER.length) { taught.craft = CRAFT_ORDER[st.craftOpen]; st.craftOpen++; }
  return taught;
}

export function residentHome(st, id) {
  const r = st.residents[id]; if (!r) return null;
  if (r.hut != null && st.items[r.hut]) return r.hut;
  const h = st.habitats[r.hab]; if (h) return idx(h.x, h.z);
  return SPAWN;
}

/** Huts with at least two pieces of furniture nearby, and nobody living in them. */
export function readyHuts(st) {
  const taken = new Set(Object.values(st.residents).map(r => r.hut).filter(v => v != null));
  const out = [];
  for (const [k, it] of Object.entries(st.items)) {
    const i = +k; if (it.id !== "hut" || taken.has(i)) continue;
    const [x0, z0] = xz(i); let f = 0;
    for (let z = z0 - 2; z <= z0 + 2; z++) for (let x = x0 - 2; x <= x0 + 2; x++) { if (!inb(x, z)) continue; const jt = st.items[idx(x, z)]; if (jt && ITEMS[jt.id] && ITEMS[jt.id].furniture) f++; }
    out.push({ i, furniture: f, ready: f >= 2 });
  }
  return out;
}

// ---------- requests ----------
export function maybeRequest(st) {
  const ids = Object.keys(st.residents).filter(id => !st.residents[id].req);
  if (!ids.length || Object.values(st.residents).some(r => r.req)) return null;
  const id = ids[Math.floor(Math.random() * ids.length)];
  const options = REQUESTS.filter(r => !ITEMS[r.item].craft || CRAFT_ORDER.indexOf(r.item) < st.craftOpen)
    .filter(r => r.item !== "lantern" || st.known.includes("glow")).filter(r => r.item !== "tree" || st.known.includes("sprout"));
  if (!options.length) return null;
  const req = options[Math.floor(Math.random() * options.length)];
  st.residents[id].req = { item: req.item, text: req.text };
  return id;
}
/** Requests that are now met. Returns resident ids. */
export function checkRequests(st) {
  const done = [];
  for (const [id, r] of Object.entries(st.residents)) {
    if (!r.req) continue;
    const home = residentHome(st, id); if (home == null) continue;
    const [x0, z0] = xz(home); let ok = false;
    for (let z = z0 - 3; z <= z0 + 3 && !ok; z++) for (let x = x0 - 3; x <= x0 + 3; x++) { if (!inb(x, z)) continue; const it = st.items[idx(x, z)]; if (it && it.id === r.req.item) { ok = true; break; } }
    if (ok) { r.req = null; r.hearts = (r.hearts || 0) + 1; done.push(id); }
  }
  return done;
}

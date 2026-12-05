// The island's rules: the map, what each power does, habitats, residents, chapters,
// Lost Pages and saving. No drawing here: world.js draws whatever this says.

import { N, SCALE as K, S, GROUND, SOIL, ZONES, Z, COST_MULT, POWERS, LEGEND_POWERS, ITEMS, OBSTACLES, HABITATS, HAB_CAPACITY, CRAFT_START, CRAFT_ORDER,
  START_SPARKS, CACHE_SPARKS, MAX_H, POWER_FOR_TYPE, REQUESTS, GUARDIANS, CHAPTER_GOALS, MATH_TYPES, SPARKS_PER_PAGE } from "./data.js";

export const idx = (x, z) => z * N + x;
export const xz = i => [i % N, Math.floor(i / N)];
export const inb = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cheb = (a, b) => { const [ax, az] = xz(a), [bx, bz] = xz(b); return Math.max(Math.abs(ax - bx), Math.abs(az - bz)); };

// ---------- the map (the same shape for every player) ----------
function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const C = (N - 1) / 2;
const TAU = Math.PI * 2, SECT = TAU / 7;
const radius = a => K * (22 + 1.6 * Math.sin(3 * a + 0.5) + 1.0 * Math.sin(5 * a + 2) + 0.6 * Math.sin(9 * a + 1));
/** The middle of a ring biome (zones 0–6), at distance r from the island's centre. */
// gentle rolling hills: how many extra levels each biome's hills reach
const HILLS = [2, 1, 3, 0, 0, 0, 1, 0, 0];
const fbm = (x, z) => { let v = 0, a = 1, f = 0.05; for (let o = 0; o < 3; o++) { v += a * Math.sin(x * f + o * 1.7 + Math.sin(z * f * 0.8 + o)) * Math.cos(z * f * 1.1 - o * 2.3 + Math.sin(x * f * 0.6)); a *= 0.5; f *= 2.1; } return v; };
export function zoneCentre(z, r = 13 * K) { const a = Math.PI / 2 + z * SECT; return idx(Math.round(C + Math.cos(a) * r), Math.round(C + Math.sin(a) * r)); }
const SKY_R = 29.4 * K, SKY_A = [Math.PI * 1.5 - 0.43, Math.PI * 1.5, Math.PI * 1.5 + 0.43], SKY_BLOB = 3.5 * K;

export const ZONE = new Uint8Array(N * N);       // zone index of every tile
export const LAND = new Uint8Array(N * N);       // 1 where there is land (the island or a sky isle)
export const SPAWN = idx(Math.round(C + 0.5), Math.round(C + 15.5 * K));
export const LINKS = new Map();                  // the wind stair: ground tile <-> sky tile

(function shape() {
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const dx = x - C, dz = z - C, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), i = idx(x, z);
    if (r < radius(a)) {
      LAND[i] = 1;
      if (r < 5.6 * K) { ZONE[i] = Z.heart; continue; }
      const wob = 0.16 * Math.sin(r * 0.42 + a * 3) + 0.08 * Math.sin(r * 1.1);
      ZONE[i] = Math.floor((((a + wob - Math.PI / 2 + SECT / 2) % TAU) + TAU) % TAU / SECT) % 7;
    }
  }
  // the Skyreach Isles: three blobs joined by cloud strips, kept clear of the island below
  const nearLand = i => { const [x, z] = xz(i); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, zz = z + dz; if (inb(xx, zz) && LAND[idx(xx, zz)] && ZONE[idx(xx, zz)] !== Z.sky) return true; } return false; };
  const sky = [];
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = idx(x, z); if (LAND[i]) continue;
    const dx = x - C, dz = z - C, r = Math.hypot(dx, dz), a = (Math.atan2(dz, dx) + TAU) % TAU;
    const blob = SKY_A.some(b => Math.hypot(dx - Math.cos(b) * SKY_R, dz - Math.sin(b) * SKY_R) < SKY_BLOB + 0.4 * Math.sin(a * 23));
    const strip = Math.abs(r - SKY_R) < 0.7 && a > SKY_A[0] && a < SKY_A[2];
    if ((blob || strip) && !nearLand(i)) sky.push(i);
  }
  for (const i of sky) { LAND[i] = 1; ZONE[i] = Z.sky; }
})();

export const isSky = i => ZONE[i] === Z.sky;
const polarTile = (r, a) => idx(Math.round(C + Math.cos(a) * r), Math.round(C + Math.sin(a) * r));
export const UPDRAFT = polarTile(17.5 * K, Math.PI * 1.5);
export const UPDRAFT_TOP = polarTile(SKY_R - 1, Math.PI * 1.5);
LINKS.set(UPDRAFT, UPDRAFT_TOP); LINKS.set(UPDRAFT_TOP, UPDRAFT);

/** Where each guardian’s shrine stands. */
export const SHRINES = GUARDIANS.map(g => {
  if (g.zone === Z.heart) return idx(Math.round(C), Math.round(C));
  if (g.zone === Z.sky) return polarTile(SKY_R, SKY_A[0]);
  if (g.zone === Z.crater) { const a = Math.PI / 2 + Z.crater * SECT; return polarTile(10 * K, a); }
  if (g.zone === Z.peaks) return zoneCentre(Z.peaks, 13 * K);
  return zoneCentre(g.zone, 12 * K);
});

export function newIsland() {
  const rnd = seeded(20261204);
  const surf = new Array(N * N).fill(S.SEA), h = new Array(N * N).fill(0), fade = new Array(N * N).fill(0), items = {};
  const [crx, crz] = xz(zoneCentre(Z.crater)), [pkx, pkz] = xz(zoneCentre(Z.peaks));
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = idx(x, z); if (!LAND[i]) continue;
    const dx = x - C, dz = z - C, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), edge = radius(a) - r, zone = ZONE[i];
    const n1 = Math.sin(x * 0.55) * Math.cos(z * 0.47) + Math.sin((x + z) * 0.31);
    const n2 = Math.sin(x * 0.23 + 1.7) * Math.cos(z * 0.29 - 0.4) + 0.35 * Math.sin(x * 0.9 + z * 0.7);
    let ht = 1, s = S.GRASS;
    switch (zone) {
      case Z.meadow: ht = n1 > 1.0 ? 2 : 1; break;
      case Z.beach: ht = 1; s = edge < 5.5 ? S.SAND : S.GRASS; if (edge > 1.6 && edge < 5 && n2 > 0.82) s = S.WATER; break;
      case Z.woods: ht = 1 + (n1 > 0.2 ? 1 : 0) + (n1 > 1.3 ? 1 : 0); break;
      case Z.swamp: ht = 1; s = n1 > -0.4 ? S.MUD : S.GRASS; if (n2 > 0.7 && edge > 1.5) s = S.WATER; break;
      case Z.peaks: { const d = Math.hypot(x - pkx, z - pkz); ht = Math.max(2, Math.min(6, 2 + Math.round(4.2 * (1 - d / (11 * K))))); s = ht >= 3 ? S.SNOW : S.ROCK; if (n2 > 0.95 && ht <= 3) s = S.ICE; break; }
      case Z.crater: {
        const d = Math.hypot(x - crx, z - crz);
        if (d < 2.3) { ht = 5; s = S.LAVA; }
        else if (d < 3.6) { ht = 6; s = S.BASALT; }
        else { ht = Math.max(1, Math.min(5, 2 + Math.round(4 * (1 - (d - 3.6) / (7 * K))))); s = n1 > 1.0 ? S.GRASS : S.BASALT; }
        // three lava rivers run down the slopes
        const ang = Math.atan2(z - crz, x - crx);
        if (d >= 3.6 && d < 8.5 * K && [0.4, 2.5, 4.4].some(b => Math.abs(Math.atan2(Math.sin(ang - b), Math.cos(ang - b))) * d < 0.55)) s = S.LAVA;
        break;
      }
      case Z.dunes: ht = 1 + Math.round((Math.sin(x * 0.42 + z * 0.18) + 1) * 0.9); s = S.DUNE; if (n2 > 0.95) s = S.WATER; break;
      case Z.sky: ht = 1; s = S.CLOUD; break;
      case Z.heart: ht = 2; break;
    }
    if (HILLS[zone]) ht = Math.min(MAX_H - 2, ht + Math.max(0, Math.round(fbm(x, z) * HILLS[zone])));
    if (zone !== Z.sky && zone !== Z.heart && edge < 1.4) {
      s = zone === Z.swamp ? S.MUD : zone === Z.peaks ? S.ROCK : zone === Z.crater ? S.BASALT : zone === Z.dunes ? S.DUNE : S.SAND; ht = 1;
    }
    surf[i] = s; h[i] = ht; fade[i] = 1;
  }
  // smooth away cliffs, so every part of the island can be walked to (water and lava aside)
  for (let pass = 0; pass < 60; pass++) {
    let changed = false;
    for (let i = 0; i < N * N; i++) {
      if (!LAND[i]) continue; const [x, z] = xz(i);
      for (const [dx, dz] of D4) {
        const xx = x + dx, zz = z + dz; if (!inb(xx, zz)) continue; const j = idx(xx, zz);
        if (!LAND[j] || isSky(i) !== isSky(j)) continue;
        if (h[i] - h[j] > 1) { h[i] = h[j] + 1; changed = true; }
      }
    }
    if (!changed) break;
  }
  // rivers: from high ground in the middle of the island, winding out to the sea
  const [spx, spz] = xz(SPAWN), nearSpecial = (x, z, r) => [SPAWN, UPDRAFT, ...SHRINES].some(t => { const [tx, tz] = xz(t); return Math.max(Math.abs(tx - x), Math.abs(tz - z)) <= r; });
  const rivers = [];   // each river's water tiles, in order from source to sea (for raft rides)
  for (const [zn, off] of [[Z.peaks, -0.3], [Z.peaks, 0.35], [Z.woods, -0.25], [Z.woods, 0.3], [Z.meadow, -0.38], [Z.swamp, 0.1], [Z.beach, 0.2]]) {
    let a = Math.PI / 2 + zn * SECT + off * SECT, r = 6.5 * K; const run = []; rivers.push(run);
    for (let k = 0; k < 400; k++) {
      r += 0.45; a += (rnd() - 0.5) * 0.05 + 0.025 * Math.sin(r * 0.35 + zn);
      const x = Math.round(C + Math.cos(a) * r), z = Math.round(C + Math.sin(a) * r); if (!inb(x, z)) break;
      const i = idx(x, z); if (!LAND[i] || radius(Math.atan2(z - C, x - C)) - r < 0.6) break;
      if ([Z.heart, Z.sky, Z.crater, Z.dunes].includes(ZONE[i]) || nearSpecial(x, z, 4) || Math.hypot(x - spx, z - spz) < 7) continue;
      for (const j of r > 12 * K ? [i, idx(x + 1, z)] : [i]) if (LAND[j] && !isSky(j)) surf[j] = S.WATER;
      if (LAND[i] && !isSky(i) && run[run.length - 1] !== i) run.push(i);
    }
  }
  const clear = (i, r) => { const [x0, z0] = xz(i); for (let z = z0 - r; z <= z0 + r; z++) for (let x = x0 - r; x <= x0 + r; x++) if (inb(x, z)) delete items[idx(x, z)]; };
  const flatten = (i, r, s) => { const [x0, z0] = xz(i); for (let z = z0 - r; z <= z0 + r; z++) for (let x = x0 - r; x <= x0 + r; x++) { const j = idx(x, z); if (!inb(x, z) || !LAND[j] || ZONE[j] !== ZONE[i]) continue; h[j] = h[i]; if (s != null) surf[j] = s; } };

  // things the Hush left behind: stumps and wilted bushes (Bloom brings them back), boulders on rocky ground
  for (let i = 0; i < N * N; i++) {
    if (!LAND[i]) continue; const zn = ZONE[i], s = surf[i], r = rnd();
    const J = (1.3 / K) ** 2;   // fewer per tile on the bigger map, so there are about as many as before
    if (SOIL.has(s) && zn !== Z.sky) {
      if (r < (zn === Z.woods ? 0.07 : zn === Z.dunes ? 0.035 : 0.025) * J) items[i] = { id: "stump" };
      else if (r < (zn === Z.woods ? 0.1 : 0.065) * J) items[i] = { id: "wilt" };
    }
    if ((s === S.ROCK || s === S.SNOW || s === S.BASALT) && rnd() < 0.05 * J) items[i] = { id: "boulder" };
    if (s === S.DUNE && rnd() < 0.02 * J) items[i] = { id: "boulder" };
  }
  // the camp: a little woken clearing, with Keeper Wren’s lighthouse
  const [sx, sz] = xz(SPAWN);
  for (let z = sz - 4; z <= sz + 4; z++) for (let x = sx - 4; x <= sx + 4; x++) {
    const i = idx(x, z); if (!LAND[i] || Math.hypot(x - sx, z - sz) > 3.4) continue;
    fade[i] = 0; h[i] = 1; surf[i] = S.GRASS; delete items[i];
  }
  items[idx(sx - 2, sz - 1)] = { id: "tent" };
  items[idx(sx + 2, sz - 1)] = { id: "sparkwell" };
  items[idx(sx, sz - 3)] = { id: "sign", text: "Welcome to Wildhaven" };
  items[idx(sx - 3, sz + 1)] = { id: "lighthouse" };
  items[idx(sx - 2, sz + 2)] = { id: "wren" };
  for (const d of [[-1, 1], [1, 2], [2, 1]]) items[idx(sx + d[0], sz + d[1])] = { id: "flowers", col: 0 };
  addChest(items);

  // the guardians’ shrines
  SHRINES.forEach((t, g) => {
    if (g === Z.heart) { flatten(t, 2, S.GRASS); clear(t, 2); items[t] = { id: "lexicon", g }; return; }
    flatten(t, 1, S.PATH); clear(t, 1); items[t] = { id: "shrine", g };
  });
  // the wind stair to the sky
  flatten(UPDRAFT, 1); clear(UPDRAFT, 1); items[UPDRAFT] = { id: "updraft", on: false };
  clear(UPDRAFT_TOP, 1); items[UPDRAFT_TOP] = { id: "updraft", top: true };

  // ---------- getting about: paths, landmarks, Story Stones, bounce mushrooms, spark caches ----------
  const keep = new Uint8Array(N * N);   // tiles the Lost Page puzzles must stay clear of
  const mark = (i, r) => { const [x0, z0] = xz(i); for (let z = z0 - r; z <= z0 + r; z++) for (let x = x0 - r; x <= x0 + r; x++) if (inb(x, z)) keep[idx(x, z)] = 1; };
  [SPAWN, UPDRAFT, UPDRAFT_TOP, ...SHRINES].forEach(t => mark(t, 3));
  const free = (i, r = 1) => { const [x0, z0] = xz(i); for (let z = z0 - r; z <= z0 + r; z++) for (let x = x0 - r; x <= x0 + r; x++) { const j = idx(x, z); if (!inb(x, z) || !LAND[j] || ZONE[j] !== ZONE[i] || items[j] || surf[j] === S.WATER || surf[j] === S.LAVA || keep[j]) return false; } return true; };
  // paths: the cheapest way from camp to every shrine, and round the ring from shrine to shrine
  const route = (a, b) => {
    const cost = new Float64Array(N * N).fill(Infinity), prev = new Int32Array(N * N).fill(-1), heap = [[0, a]]; cost[a] = 0;
    while (heap.length) {
      let m = 0; for (let k = 1; k < heap.length; k++) if (heap[k][0] < heap[m][0]) m = k;   // small maps: a plain scan is quick enough
      const [d, c] = heap[m]; heap[m] = heap[heap.length - 1]; heap.pop();
      if (c === b) break; if (d > cost[c]) continue;
      const [cx, cz] = xz(c);
      for (const [dx, dz] of D4) {
        const x = cx + dx, z = cz + dz; if (!inb(x, z)) continue; const n = idx(x, z);
        if (!LAND[n] || isSky(n) !== isSky(c) || surf[n] === S.LAVA || Math.abs(h[n] - h[c]) > 1) continue;
        const nd = d + (surf[n] === S.WATER ? 7 : surf[n] === S.PATH ? 0.4 : 1) + Math.abs(h[n] - h[c]) * 0.6 + hashT(n) * 0.8;
        if (nd < cost[n]) { cost[n] = nd; prev[n] = c; heap.push([nd, n]); }
      }
    }
    const out = []; for (let c = b; c !== -1; c = prev[c]) out.push(c); return out[out.length - 1] === a ? out : [];
  };
  const hashT = i => { let q = (i * 374761393) >>> 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const ground = SHRINES.map((t, g) => g === Z.sky ? UPDRAFT : t);
  const trails = [...ground.map(t => [SPAWN, t]), ...[0, 1, 2, 3, 4, 5, 6].map(k => [ground[k], ground[(k + 1) % 7]])];
  for (const [a, b] of trails) for (const i of route(a, b)) {
    if (items[i] && !OBSTACLES[items[i].id] && !["stump", "wilt", "boulder"].includes(items[i].id)) continue;
    delete items[i]; keep[i] = 1;
    if (surf[i] === S.WATER) items[i] = { id: "steps" }; else if (fade[i] || ZONE[i] !== Z.meadow || Math.hypot(...xz(i).map((v, k) => v - [spx, spz][k])) > 3.4) surf[i] = S.PATH;
  }
  for (let i = 0; i < N * N; i++) if (keep[i] && surf[i] === S.PATH) mark(i, 1);
  // a landmark in each biome, with a spark cache tucked behind it
  const LANDMARK = ["oak", "arch", "toadstool", "tower", "spire", "bones", "pyramid", "arch"];
  const near = (z, a, r) => { const c = []; for (let i = 0; i < N * N; i++) { if (!LAND[i] || ZONE[i] !== z) continue; const [x, y] = xz(i), d = Math.hypot(x - C - Math.cos(a) * r, y - C - Math.sin(a) * r); c.push([d, i]); } return c.sort((p, q) => p[0] - q[0]).map(p => p[1]); };
  let cache = 0;
  const addCache = i => { items[i] = { id: "cache", k: cache++ }; mark(i, 1); };
  LANDMARK.forEach((kind, z) => {
    const a = Math.PI / 2 + z * SECT + 0.3 * SECT, spot = z === Z.sky ? near(z, SKY_A[2], SKY_R) : near(z, a, 15 * K);
    const t = spot.find(i => free(i, 1)); if (t == null) return;
    const [x0, z0] = xz(t);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = idx(x0 + dx, z0 + dz); h[j] = h[t]; items[j] = dx || dz ? { id: "lmpart", at: t } : { id: "landmark", kind }; }
    mark(t, 2);
    const back = [[0, -2], [2, 0], [0, 2], [-2, 0]].map(([dx, dz]) => idx(x0 + dx, z0 + dz)).sort((p, q) => Math.hypot(...xz(q).map(v => v - C)) - Math.hypot(...xz(p).map(v => v - C)));
    const c = back.find(j => LAND[j] && ZONE[j] === z && !items[j] && surf[j] !== S.WATER && surf[j] !== S.LAVA); if (c != null) addCache(c);
  });
  // Story Stones: one at camp and one by every shrine; touch one, then travel between the ones you've found
  const stone = (from, key) => { for (let r = 2; r <= 6; r++) { const [x0, z0] = xz(from); for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const j = idx(x0 + dx, z0 + dz); if (inb(x0 + dx, z0 + dz) && LAND[j] && ZONE[j] === ZONE[from] && !items[j] && surf[j] !== S.WATER && surf[j] !== S.LAVA) { items[j] = { id: "storystone", key }; return; } } } };
  stone(idx(spx + 3, spz - 2), "camp");
  SHRINES.forEach((t, g) => stone(t, g));
  // bounce mushrooms: pairs that fling you across rivers and up hills (and sometimes to a hidden cache)
  for (let z = 0; z < 7; z++) for (let n = 0; n < 3; n++) {
    let best = null;
    for (let k = 0; k < 400; k++) {
      const a = Math.PI / 2 + z * SECT + (rnd() - 0.5) * SECT * 0.9, r = (7 + rnd() * 14) * K;
      const A = idx(Math.round(C + Math.cos(a) * r), Math.round(C + Math.sin(a) * r)); if (!LAND[A] || ZONE[A] !== z || !free(A, 1)) continue;
      const b = a + (rnd() - 0.5) * 0.5, rb = r + (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 5);
      const Bt = idx(Math.round(C + Math.cos(b) * rb), Math.round(C + Math.sin(b) * rb)); if (!LAND[Bt] || ZONE[Bt] !== z || !free(Bt, 1)) continue;
      const [ax, az] = xz(A), [bx, bz] = xz(Bt), steps = Math.max(Math.abs(ax - bx), Math.abs(az - bz)); if (steps < 6) continue;
      let wet = 0; for (let s = 1; s < steps; s++) { const j = idx(Math.round(ax + (bx - ax) * s / steps), Math.round(az + (bz - az) * s / steps)); if (surf[j] === S.WATER || surf[j] === S.LAVA) wet++; }
      const score = wet * 2 + Math.abs(h[A] - h[Bt]) + rnd();
      if (!best || score > best[0]) best = [score, A, Bt];
    }
    if (!best) continue;
    const [, A, Bt] = best; items[A] = { id: "bouncer", to: Bt }; items[Bt] = { id: "bouncer", to: A }; mark(A, 2); mark(Bt, 2);
    if (n === 0) { const [bx, bz] = xz(Bt); const c = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dz]) => idx(bx + dx, bz + dz)).find(j => LAND[j] && ZONE[j] === z && !items[j] && surf[j] !== S.WATER && surf[j] !== S.LAVA); if (c != null) addCache(c); }
  }

  // the Lost Pages: three in each biome, each behind a puzzle that the last guardian’s power solves
  const taken = [...SHRINES, UPDRAFT, UPDRAFT_TOP, SPAWN];
  for (let zn = 0; zn < 8; zn++) {
    const chosen = [];
    for (const [rmin, rmax, gap, strict] of [[7 * K, 19.5 * K, 5, true], [6 * K, 20 * K, 4, false], [5 * K, 21 * K, 3, false]]) {
      const cands = [];
      for (let i = 0; i < N * N; i++) {
        if (!LAND[i] || ZONE[i] !== zn) continue;
        const [x, z] = xz(i), r = Math.hypot(x - C, z - C);
        if (zn !== Z.sky && (r < rmin || r > rmax)) continue;
        let ok = true;
        for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, zz = z + dz, j = idx(xx, zz), inner = Math.abs(dx) <= 1 && Math.abs(dz) <= 1;
          if (!inb(xx, zz) || !LAND[j] || ZONE[j] === Z.heart || isSky(j) !== (zn === Z.sky)) { if (zn === Z.sky && !inner) continue; ok = false; break; }
          if (inner && ((strict && ZONE[j] !== zn) || surf[j] === S.WATER || surf[j] === S.LAVA)) { ok = false; break; }
        }
        if (zn === Z.crater && Math.hypot(x - crx, z - crz) < 4.6) ok = false;
        if (ok && zn !== Z.sky) { for (let dz = -3; dz <= 3 && ok; dz++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, z + dz) && keep[idx(x + dx, z + dz)]) { ok = false; break; } }
        if (ok) cands.push(i);
      }
      for (let k = cands.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [cands[k], cands[j]] = [cands[j], cands[k]]; }
      for (const i of cands) {
        if (chosen.length >= 3) break;
        if ([...taken, ...chosen].some(t => cheb(t, i) < (zn === Z.sky ? 3 : gap + 1))) continue;
        chosen.push(i);
      }
      if (chosen.length >= 3) break;
    }
    taken.push(...chosen);
    chosen.forEach((i, n) => { clear(i, 2); items[i] = { id: "page", z: zn, n }; });
    chosen.forEach((i, n) => {
      const [x0, z0] = xz(i);
      const ring0 = rr => { const out = []; for (let z = z0 - rr; z <= z0 + rr; z++) for (let x = x0 - rr; x <= x0 + rr; x++) if (Math.max(Math.abs(x - x0), Math.abs(z - z0)) === rr) out.push(idx(x, z)); return out; };
      const ring = rr => ring0(rr).filter(j => !(items[j] && items[j].id === "page"));
      switch (zn) {
        case Z.meadow: if (n > 0) ring(1).forEach(j => items[j] = { id: "bramble" }); break;
        case Z.beach: [...ring(1), ...ring(2)].forEach(j => { surf[j] = S.WATER; h[j] = h[i]; }); surf[i] = S.SAND; break;
        case Z.woods: ring(1).forEach(j => items[j] = { id: "thorns" }); break;
        case Z.swamp: [...ring(1), ...ring(2)].forEach(j => items[j] = { id: "fogbank" }); break;
        case Z.peaks: { const top = Math.min(MAX_H, Math.max(...ring(1).map(j => h[j])) + 2); h[i] = top; ring(1).forEach(j => { h[j] = Math.min(h[j], top - 2); if (surf[j] === S.ICE) surf[j] = S.SNOW; }); break; }
        case Z.crater: [...ring(1), ...ring(2)].forEach(j => { surf[j] = S.LAVA; h[j] = h[i]; }); surf[i] = S.BASALT; break;
        case Z.dunes: items[i].buried = true; ring(1).forEach(j => items[j] = { id: "dunepile" }); break;
        case Z.sky: ring(1).forEach(j => { if (LAND[j] && isSky(j)) items[j] = { id: "stormcloud" }; }); break;
      }
    });
  }
  // raft docks: one at the top of each long, unbroken stretch of river
  const raftRivers = [], RAFT_MIN = 14;
  for (const run of rivers) {
    let seg = [];
    const done = () => { if (seg.length >= RAFT_MIN) raftRivers.push(seg); seg = []; };
    for (const i of run) { if (surf[i] !== S.WATER) { done(); continue; } if (seg.length && cheb(seg[seg.length - 1], i) > 1) done(); seg.push(i); }
    done();
  }
  const docks = [];
  raftRivers.forEach((seg, k) => {
    const [x0, z0] = xz(seg[0]);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const j = idx(x0 + dx, z0 + dz);
      if (LAND[j] && !isSky(j) && !items[j] && surf[j] !== S.WATER && surf[j] !== S.LAVA && Math.abs(h[j] - h[seg[0]]) <= 1) { items[j] = { id: "dock", river: k }; docks.push(j); return; }
    }
  });
  return {
    v: 2, sparks: START_SPARKS, rivers: raftRivers, known: ["bloom"], craftOpen: CRAFT_START,
    surf, h, fade, items, habitats: [], residents: {}, awake: GUARDIANS.map(() => false), pages: {}, trials: {}, stones: {}, caches: {},
    discovered: {}, visitors: [], seen: {},
    stats: { right: 0, asked: 0, streak: 0, best: 0, built: 0, helped: 0 }, clock: 0.32, player: SPAWN, intro: false, ended: false,
  };
}

// ---------- saving ----------
const KEY = pid => "wordwilds:haven2:" + pid;
export function load(pid) {
  try {
    const raw = localStorage.getItem(KEY(pid)); if (!raw) return null;
    const st = unpack(JSON.parse(raw)); addChest(st.items);   // islands saved before the chest existed get one
    return addRivers(st.surf.length === N * N ? st : resize(st));
  } catch (e) { return null; }
}
/** Islands saved before raft rides get the rivers and their docks (the map is the same every time). */
function addRivers(st) {
  if (st.rivers) return st;
  const fresh = newIsland(); st.rivers = fresh.rivers;
  for (const [k, it] of Object.entries(fresh.items)) if (it.id === "dock" && !st.items[k]) st.items[k] = it;
  return st;
}
/** An island saved on the smaller map: a fresh bigger map that keeps the player's progress.
 *  Creatures move to camp (their habitats were on the old map); woken biomes stay woken. */
function resize(old) {
  const st = newIsland();
  for (const k of ["sparks", "known", "craftOpen", "awake", "pages", "trials", "discovered", "seen", "stats", "clock", "intro", "ended", "stones", "caches", "fish", "fun", "outfit", "rare"]) if (old[k] !== undefined) st[k] = old[k];
  for (const [id, r] of Object.entries(old.residents || {})) st.residents[id] = r.legend ? r : { ...r, hab: null, hut: null };
  for (const [k, it] of Object.entries(st.items)) if ((it.id === "page" && st.pages[pageKey(it.z, it.n)]) || (it.id === "cache" && st.caches[it.k])) delete st.items[k];
  for (let i = 0; i < N * N; i++) if (LAND[i] && st.awake[ZONE[i]]) st.fade[i] = 0;
  return st;
}
// The Friendship Chest south of camp: it opens only when two explorers stand on its two pads at once.
const [CX, CZ] = xz(SPAWN);
export const CHEST = idx(CX, CZ + 3), CHEST_PADS = [idx(CX - 1, CZ + 3), idx(CX + 1, CZ + 3)];
function addChest(items) { if (items[CHEST]) return; items[CHEST] = { id: "chest" }; for (const p of CHEST_PADS) items[p] = { id: "pad" }; }
export function store(pid, st) {
  try { localStorage.setItem(KEY(pid), JSON.stringify(pack(st))); } catch (e) {}
}
/** The island as plain text-friendly data (for saving and for sending to a visiting friend). */
export function pack(st) { return { ...st, surf: st.surf.map(v => v.toString(36)).join(""), h: st.h.join(""), fade: st.fade.join("") }; }
export function unpack(d) { return { ...d, surf: d.surf.split("").map(c => parseInt(c, 36)), h: d.h.split("").map(Number), fade: d.fade.split("").map(Number) }; }

// ---------- questions about the map ----------
export const isLand = (st, i) => st.surf[i] !== S.SEA;
export const isFaded = (st, i) => !!st.fade[i];
/** A zone is open once the guardian before it is awake. */
export function zoneOpen(st, z) { return z === 0 || !!st.awake[z - 1]; }
export const isOpen = (st, i) => zoneOpen(st, ZONE[i]);

export function zoneProgress(st, z) {
  let all = 0, done = 0;
  for (let i = 0; i < N * N; i++) if (LAND[i] && ZONE[i] === z) { all++; if (!st.fade[i]) done++; }
  return all ? done / all : 1;
}
export function islandProgress(st) {
  let all = 0, done = 0;
  for (let i = 0; i < N * N; i++) if (LAND[i]) { all++; if (!st.fade[i]) done++; }
  return done / all;
}

export const itemInfo = id => ITEMS[id] || OBSTACLES[id] || EXTRA_ITEMS[id] || { name: id };
// items that exist only on the island (not placeable from a menu)
export const EXTRA_ITEMS = {
  stump: { name: "Old stump", solid: true }, wilt: { name: "Wilted bush", solid: false },
  tent: { name: "Your tent", solid: true }, sparkwell: { name: "Spark Well", solid: true },
  lighthouse: { name: "Lighthouse Library", solid: true }, wren: { name: "Keeper Wren", solid: true },
  shrine: { name: "Guardian shrine", solid: true }, lexicon: { name: "The Great Lexicon", solid: true },
  updraft: { name: "Wind stair", solid: false }, page: { name: "Lost Page", solid: false },
  chest: { name: "Friendship Chest", solid: true }, pad: { name: "Friendship pad", solid: false },
  steps: { name: "Stepping stones", solid: false }, bouncer: { name: "Bounce mushroom", solid: false }, storystone: { name: "Story Stone", solid: true },
  landmark: { name: "Landmark", solid: true }, lmpart: { name: "Landmark", solid: true }, cache: { name: "Spark cache", solid: false },
  dock: { name: "Raft dock", solid: false },
};
const FIXED = new Set(["dock", "steps", "bouncer", "storystone", "landmark", "lmpart", "cache", "chest", "pad", "tent", "sparkwell", "stump", "wilt", "lighthouse", "wren", "shrine", "lexicon", "updraft", "page", ...Object.keys(OBSTACLES)]);

export function walkable(st, i) {
  if (!isLand(st, i) || !isOpen(st, i)) return false;
  const it = st.items[i];
  if (st.surf[i] === S.WATER || st.surf[i] === S.LAVA) return !!(it && (it.id === "bridge" || it.id === "steps"));
  if (it && itemInfo(it.id).solid) return false;
  return true;
}
function neighbours(st, c) {
  const [cx, cz] = xz(c), out = [];
  for (const [dx, dz] of D4) { const x = cx + dx, z = cz + dz; if (inb(x, z)) out.push(idx(x, z)); }
  const link = LINKS.get(c);
  if (link != null && st.items[UPDRAFT] && st.items[UPDRAFT].on) out.push(link);
  const it = st.items[c]; if (it && it.id === "bouncer" && isOpen(st, it.to)) out.push(it.to);   // boing!
  return out;
}
/** Is the step from c to n a jump (the wind stair or a bounce mushroom), not a walk? */
export const isJump = (st, c, n) => LINKS.get(c) === n || !!(st.items[c] && st.items[c].id === "bouncer" && st.items[c].to === n);

/** Shortest walk from a to b (or to the nearest tile next to b, when b itself is blocked). */
export function findPath(st, a, b) {
  const goals = new Set();
  if (walkable(st, b)) goals.add(b);
  else for (const n of neighbours(st, b)) if (walkable(st, n) && LINKS.get(b) !== n) goals.add(n);
  if (!goals.size) return null;
  if (goals.has(a)) return [a];
  const prev = new Map([[a, -1]]), q = [a];
  for (let k = 0; k < q.length; k++) {
    const c = q[k];
    for (const n of neighbours(st, c)) {
      if (prev.has(n) || !walkable(st, n)) continue;
      if (!isJump(st, c, n) && Math.abs(st.h[n] - st.h[c]) > 1) continue;
      prev.set(n, c);
      if (goals.has(n)) { const path = [n]; let p = c; while (p !== -1) { path.unshift(p); p = prev.get(p); } return path; }
      q.push(n);
    }
  }
  return null;
}

// ---------- powers ----------
export function powerCost(power, i, opt = {}) {
  if (LEGEND_POWERS[power]) return LEGEND_POWERS[power].cost;
  const base = power === "craft" ? (ITEMS[opt.item] || {}).cost || 0 : (POWERS[power] || {}).cost || 0;
  return base * COST_MULT[ZONE[i]];
}
function area(i, r, fn) { const [x0, z0] = xz(i); for (let z = z0 - r; z <= z0 + r; z++) for (let x = x0 - r; x <= x0 + r; x++) if (inb(x, z)) fn(idx(x, z), x, z); }

/**
 * Uses a power (or places a crafted item) on tile i.
 * opt: { item, rot, down, from } (from = the tile the player stands on, for bridges).
 * Returns { ok, msg, changed: [tiles], fx, cost, bonus } and changes the state only when ok.
 */
export function usePower(st, power, i, opt = {}) {
  const fail = msg => ({ ok: false, msg });
  if (!isLand(st, i)) return fail("That’s the sea!");
  if (!isOpen(st, i)) return fail(`${ZONES[ZONE[i]].name} is still asleep under the Hush. Wake the guardian of ${ZONES[Math.max(0, ZONE[i] - 1)].name} first.`);
  if (power === "craft" ? !ITEMS[opt.item] : !POWERS[power] && !LEGEND_POWERS[power]) return fail("Choose a power first.");
  const s = st.surf[i], it = st.items[i], faded = !!st.fade[i];
  const cost = powerCost(power, i, opt);
  if (st.sparks < cost) return fail(`You need ${cost} ✦ for that. Answer questions to earn more sparks!`);
  const changed = new Set([i]); let fx = power, msg = "", bonus = 0;
  const empty = !it, ground = GROUND.has(s) && !faded;
  const wake = (r, clears = []) => {
    let n = 0;
    area(i, r, j => {
      if (!isOpen(st, j) || !LAND[j]) return;
      if (st.fade[j]) { st.fade[j] = 0; n++; changed.add(j); }
      const jt = st.items[j]; if (!jt) return;
      if (jt.id === "stump") { st.items[j] = { id: "tree", v: ZONE[j] }; n++; changed.add(j); }
      else if (jt.id === "wilt") { st.items[j] = { id: "flowers", col: (j * 7) % 5 }; n++; changed.add(j); }
      else if (clears.includes(jt.id)) { delete st.items[j]; n++; changed.add(j); }
    });
    return n;
  };
  const clearObstacles = (r, ids) => { let n = 0; area(i, r, j => { const jt = st.items[j]; if (!jt || !isOpen(st, j)) return; if (ids.includes(jt.id)) { delete st.items[j]; n++; changed.add(j); } if (jt.id === "page" && jt.buried && ids.includes("dunepile")) { jt.buried = false; n++; changed.add(j); } }); return n; };
  const bridgeRun = (over, max, stone) => {
    if (!over.includes(s) || it) return fail(over.includes(S.LAVA) ? "Tap the lava or water you want to cross." : "Tap the water you want to cross.");
    const [px, pz] = xz(opt.from ?? st.player), [x0, z0] = xz(i);
    let dx = Math.sign(x0 - px), dz = Math.sign(z0 - pz);
    if (Math.abs(x0 - px) >= Math.abs(z0 - pz)) dz = 0; else dx = 0;
    if (!dx && !dz) dx = 1;
    let n = 0, x = x0, z = z0;
    while (n < max && inb(x, z)) {
      const j = idx(x, z); if (!over.includes(st.surf[j]) || st.items[j] || !isOpen(st, j)) break;
      st.items[j] = { id: "bridge", r: dx ? 1 : 0, stone, book: !stone }; changed.add(j); n++; x += dx; z += dz;
    }
    return n ? null : fail("Nothing to bridge here.");
  };

  switch (power) {
    case "bloom": {
      if (faded || [...Array(9)].some((_, k) => { const [x, z] = xz(i), j = idx(x + (k % 3) - 1, z + Math.floor(k / 3) - 1); const jt = st.items[j]; return st.fade[j] && isOpen(st, j) || jt && ["stump", "wilt", "bramble"].includes(jt.id); })) {
        if (!wake(1, ["bramble"])) return fail("Nothing to bloom here.");
        msg = "The colour comes back!";
      } else if (SOIL.has(s) && empty) { st.items[i] = { id: "flowers", col: Math.floor(Math.random() * 5) }; fx = "flowers"; }
      else if (it && it.id === "flowers") { it.col = ((it.col || 0) + 1) % 5; fx = "flowers"; msg = "New colours!"; }
      else return fail(it ? "Something is already growing here." : "Bloom works on grey ground, or on woken ground for flowers.");
      break;
    }
    case "splash": {
      if (faded) return fail("Wake this ground with Bloom first.");
      if (s === S.LAVA) { if (it) return fail("There’s a bridge here."); st.surf[i] = S.BASALT; fx = "steam"; msg = "Tssss! The lava cools into rock."; break; }
      if (s === S.WATER) return fail("It’s already water!");
      if (s === S.ICE) { st.surf[i] = S.WATER; msg = "The ice melts."; break; }
      if (!GROUND.has(s) || !empty) return fail("Splash needs an empty patch of ground.");
      st.surf[i] = s === S.SNOW || ZONE[i] === Z.peaks ? S.ICE : S.WATER; break;
    }
    case "sprout": {
      if (faded) return fail("Wake this ground with Bloom first.");
      if (!SOIL.has(s) || !empty) return fail("Trees need an empty patch of soil, sand or snow.");
      st.items[i] = { id: "tree", v: ZONE[i] }; break;
    }
    case "stone": {
      if (s === S.WATER) { if (it) return fail("There’s already a bridge here."); st.items[i] = { id: "bridge", r: opt.rot || 0 }; break; }
      if (s === S.LAVA) return fail("Too hot for Stonework! Cool it with Splash, or cross with Triangle Bridge.");
      if (faded) return fail("Wake this ground with Bloom first.");
      if (!empty) return fail("Clear this spot first.");
      if (s === S.PATH) { st.items[i] = { id: "boulder" }; break; }
      if (!GROUND.has(s)) return fail("Stonework needs solid ground.");
      st.surf[i] = S.PATH; break;
    }
    case "shape": {
      if (it) return fail("Move what’s here before you reshape the land.");
      if (s === S.WATER || s === S.LAVA) return fail("You can’t reshape that.");
      const nh = st.h[i] + (opt.down ? -1 : 1);
      if (nh < 1) return fail("It can’t go any lower.");
      if (nh > MAX_H) return fail("It can’t go any higher.");
      if (i === st.player) return fail("Step off first!");
      st.h[i] = nh; break;
    }
    case "glow": case "count": case "build": {
      if (!ground || !empty) return fail(faded ? "Wake this ground with Bloom first." : "That needs an empty patch of woken ground.");
      if (power === "build" && i === st.player) return fail("Step off first!");
      st.items[i] = power === "glow" ? { id: "lantern" } : power === "count" ? { id: "crystal", col: Math.floor(Math.random() * 4) } : { id: "hut", r: opt.rot || 0, col: Math.floor(Math.random() * 4) };
      break;
    }
    case "craft": {
      if (!ground || !empty) return fail(faded ? "Wake this ground with Bloom first." : "That needs an empty patch of woken ground.");
      if (ITEMS[opt.item].solid && i === st.player) return fail("Step off first!");
      st.items[i] = { id: opt.item, r: opt.rot || 0, col: Math.floor(Math.random() * 4) }; fx = "craft"; break;
    }
    // ----- legendary powers -----
    case "shelfbridge": { const f = bridgeRun([S.WATER], 6, false); if (f) return f; msg = "Books stack themselves into a bridge!"; break; }
    case "tribridge": { const f = bridgeRun([S.WATER, S.LAVA], 5, true); if (f) return f; msg = "Perfect triangles lock into a bridge."; break; }
    case "inktide": { if (!wake(1, ["thorns", "bramble"])) return fail("Ink Tide washes away thorns and grey ground. There’s none here."); msg = "A wave of ink washes the thorns away!"; break; }
    case "dawnsong": { if (!wake(2, ["fogbank", "bramble"])) return fail("Dawn Song lifts fog and wakes grey ground. There’s none here."); msg = "The fog melts away like morning mist."; break; }
    case "starstep": {
      if (it) return fail("Starstep needs an empty tile.");
      if (s === S.WATER || s === S.LAVA) return fail("You can’t step on that.");
      let top = 0; const [x0, z0] = xz(i);
      for (const [dx, dz] of D4) { const x = x0 + dx, z = z0 + dz; if (inb(x, z) && LAND[idx(x, z)] && !isSky(idx(x, z)) === !isSky(i)) top = Math.max(top, st.h[idx(x, z)]); }
      const nh = Math.min(MAX_H, top - 1);
      if (nh <= st.h[i]) return fail("This is already a good step. Try the tile beside a high ledge.");
      if (i === st.player) return fail("Step off first!");
      st.h[i] = nh; st.items[i] = { id: "moonstep" }; msg = "A glowing step rises up!"; break;
    }
    case "digengine": {
      if (!clearObstacles(1, ["dunepile"])) return fail("The Dig Engine digs sand mounds. There are none here.");
      if (Math.random() < 0.3) { bonus = 3; msg = "Clank! You dug up a spark gem! +3 ✦"; } else msg = "Whirr! The sand is cleared.";
      break;
    }
    case "sunburst": {
      const n = wake(3, ["bramble", "fogbank", "stormcloud"]);
      let up = 0; area(i, 3, j => { const jt = st.items[j]; if (jt && jt.id === "updraft" && !jt.top && !jt.on) { jt.on = true; up++; changed.add(j); } });
      if (!n && !up) return fail("Sunburst wakes grey ground, clears storms and starts the wind stair. There’s none of that here.");
      msg = up ? "The air warms and the wind stair starts to spin! ☀️" : "A blaze of sunshine!"; break;
    }
    case "wordfall": {
      const n = wake(2, ["bramble", "stormcloud", "fogbank"]); let g = 0;
      area(i, 2, j => { if (!isOpen(st, j) || st.fade[j] || st.items[j] || !SOIL.has(st.surf[j]) || j === st.player) return; const r = Math.random(); if (r < 0.28) { st.items[j] = { id: "flowers", col: Math.floor(Math.random() * 5) }; g++; changed.add(j); } else if (r < 0.36) { st.items[j] = { id: "tree", v: ZONE[j] }; g++; changed.add(j); } else if (r < 0.4) { st.items[j] = { id: "crystal", col: Math.floor(Math.random() * 4) }; g++; changed.add(j); } });
      if (!n && !g) return fail("Wordfall needs some room to grow. Try somewhere emptier.");
      msg = "Words rain down and turn into flowers!"; break;
    }
    case "rainbow": {
      if (!ground || !empty) return fail("Rainbow Road needs an empty patch of woken ground.");
      st.items[i] = { id: "rainbow", col: (st.stats.built || 0) % 7 }; break;
    }
    default: return fail("Unknown power.");
  }
  st.sparks += bonus - cost; st.stats.built++;
  return { ok: true, msg, changed: [...changed], fx, cost, bonus };
}

/** Picks up an item for free. */
export function pickUp(st, i) {
  const it = st.items[i];
  if (!it) return { ok: false, msg: "Nothing to pick up here." };
  if (FIXED.has(it.id) || (it.id === "sign" && it.text)) return { ok: false, msg: `The ${itemInfo(it.id).name.toLowerCase()} stays where it is.` };
  if (Object.values(st.residents).some(r => r.hut === i)) return { ok: false, msg: "Someone lives in this hut!" };
  delete st.items[i];
  return { ok: true, changed: [i] };
}

// ---------- Lost Pages ----------
export const pageKey = (z, n) => z + "-" + n;
export function pageVisible(st, i) { const it = st.items[i]; return !!(it && it.id === "page" && !st.fade[i] && !it.buried); }
export function pagesFound(st, z) { let n = 0; for (let k = 0; k < 3; k++) if (st.pages[pageKey(z, k)]) n++; return n; }
/** Takes the page at tile i. Returns { z, n } or null. */
/** A hidden spark cache: the sparks go to whoever's island it is. */
export function collectCache(st, i) {
  const it = st.items[i]; if (!it || it.id !== "cache") return 0;
  st.caches[it.k] = true; delete st.items[i]; st.sparks += CACHE_SPARKS; return CACHE_SPARKS;
}
export function collectPage(st, i) {
  const it = st.items[i]; if (!it || it.id !== "page") return null;
  st.pages[pageKey(it.z, it.n)] = true; delete st.items[i]; st.sparks += SPARKS_PER_PAGE;
  return { z: it.z, n: it.n };
}

// ---------- chapters and guardians ----------
/** The chapter you are on: the first guardian still asleep (9 when the story is done). */
export function chapter(st) { const k = st.awake.findIndex(a => !a); return k < 0 ? GUARDIANS.length : k; }
export function residentZone(st, id) { const t = residentHome(st, id); return t == null ? -1 : ZONE[t]; }
/** The goals of chapter z, each { id, label, have, need, done }. */
export function goals(st, z) {
  const g = [], add = (id, label, have, need) => g.push({ id, label, have, need, done: have >= need });
  const zn = ZONES[z].name;
  add("restore", `Wake ${Math.round(CHAPTER_GOALS.restore[z] * 100)}% of ${zn}`, Math.round(zoneProgress(st, z) * 100), Math.round(CHAPTER_GOALS.restore[z] * 100));
  if (CHAPTER_GOALS.habitats[z]) add("habitats", `Make ${CHAPTER_GOALS.habitats[z]} habitats here`, st.habitats.filter(h => ZONE[idx(h.x, h.z)] === z).length, CHAPTER_GOALS.habitats[z]);
  if (CHAPTER_GOALS.residents[z]) add("residents", `${CHAPTER_GOALS.residents[z]} creatures living here`, Object.keys(st.residents).filter(id => !st.residents[id].legend && residentZone(st, id) === z).length, CHAPTER_GOALS.residents[z]);
  if (z < 8) add("pages", "Find the 3 Lost Pages", pagesFound(st, z), CHAPTER_GOALS.pages);
  else add("guardians", "Wake all 8 guardians", st.awake.slice(0, 8).filter(Boolean).length, 8);
  return g;
}
export const chapterReady = (st, z) => zoneOpen(st, z) && !st.awake[z] && goals(st, z).every(g => g.done);
/** The guardian wakes: it moves in at its shrine and teaches its legendary power. */
export function wakeGuardian(st, z) {
  const g = GUARDIANS[z]; st.awake[z] = true;
  if (!st.known.includes(g.power)) st.known.push(g.power);
  st.residents[g.id] = { hab: null, hut: null, shrine: z, legend: true, shiny: false, joined: Date.now(), req: null, hearts: 3 };
  return g;
}

// ---------- habitats ----------
function counts(st, cx, cz) {
  const c = { height: 0 };
  for (let z = cz - 2; z <= cz + 2; z++) for (let x = cx - 2; x <= cx + 2; x++) {
    if (!inb(x, z)) continue; const j = idx(x, z), s = st.surf[j];
    if (st.fade[j] || s === S.SEA) continue;
    const nm = ["sea", "grass", "sand", "rock", "path", "water", "snow", "ice", "lava", "basalt", "mud", "cloud", "dune"][s];
    c[nm] = (c[nm] || 0) + 1;
    c.height = Math.max(c.height, st.h[j]);
    const it = st.items[j]; if (it) c[it.id] = (c[it.id] || 0) + 1;
  }
  return c;
}
const meets = (c, need) => Object.entries(need).every(([k, v]) => (c[k] || 0) >= v);

/** Finds habitats that have just been made near the changed tiles (or anywhere). Returns the new habitat records. */
export function scanHabitats(st, near = null) {
  const found = [];
  let x0 = 2, x1 = N - 3, z0 = 2, z1 = N - 3;
  if (near && near.length) {
    const ps = near.map(xz); x0 = Math.max(2, Math.min(...ps.map(p => p[0])) - 2); x1 = Math.min(N - 3, Math.max(...ps.map(p => p[0])) + 2);
    z0 = Math.max(2, Math.min(...ps.map(p => p[1])) - 2); z1 = Math.min(N - 3, Math.max(...ps.map(p => p[1])) + 2);
  }
  for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
    const i = idx(cx, cz);
    if (!LAND[i] || !isOpen(st, i) || st.fade[i]) continue;
    let c = null;
    for (const hab of HABITATS) {
      if (hab.zone && ZONES[ZONE[i]].id !== hab.zone) continue;
      if (st.habitats.some(h => h.id === hab.id && Math.max(Math.abs(h.x - cx), Math.abs(h.z - cz)) < 5)) continue;
      if (found.some(h => Math.max(Math.abs(h.x - cx), Math.abs(h.z - cz)) < 3)) continue;
      c = c || counts(st, cx, cz);
      if (!meets(c, hab.need)) continue;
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

/** Chooses the creature that visits a habitat: one of its types, not already living here. */
export function chooseVisitor(st, hab, species) {
  const types = new Set(HABITATS.find(h => h.id === hab.id).types.flatMap(t => t === "maths" ? MATH_TYPES : [t]));
  const living = new Set(Object.keys(st.residents));
  let pool = species.filter(s => types.has(s.type) && !living.has(s.id) && s.stage === 1 && s.rarity <= 3);
  if (!pool.length) pool = species.filter(s => types.has(s.type) && !living.has(s.id) && s.rarity <= 4);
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
  if (r.shrine != null) return SHRINES[r.shrine];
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
    let f = 0; area(i, 2, j => { const jt = st.items[j]; if (jt && ITEMS[jt.id] && ITEMS[jt.id].furniture) f++; });
    out.push({ i, furniture: f, ready: f >= 2 });
  }
  return out;
}

// ---------- requests ----------
export function maybeRequest(st) {
  const ids = Object.keys(st.residents).filter(id => !st.residents[id].req && !st.residents[id].legend);
  if (!ids.length || Object.values(st.residents).some(r => r.req)) return null;
  const id = ids[Math.floor(Math.random() * ids.length)];
  const options = REQUESTS.filter(r => !ITEMS[r.item].craft || CRAFT_ORDER.indexOf(r.item) < st.craftOpen)
    .filter(r => r.item !== "lantern" || st.known.includes("glow")).filter(r => r.item !== "tree" || st.known.includes("sprout"));
  if (!options.length) return null;
  const req = options[Math.floor(Math.random() * options.length)];
  st.residents[id].req = { item: req.item, text: req.text };
  return id;
}
/** A resident becomes its next stage: same home, hearts start again. Returns false if it can't. */
export function evolve(st, id, to) {
  const r = st.residents[id]; if (!r || !to || st.residents[to]) return false;
  st.residents[to] = { ...r, hearts: 0, req: null }; delete st.residents[id];
  for (const h of st.habitats) h.res = h.res.map(x => x === id ? to : x);
  return true;
}
/** Requests that are now met. Returns resident ids. */
export function checkRequests(st) {
  const done = [];
  for (const [id, r] of Object.entries(st.residents)) {
    if (!r.req) continue;
    const home = residentHome(st, id); if (home == null) continue;
    let ok = false; area(home, 3, j => { const it = st.items[j]; if (it && it.id === r.req.item) ok = true; });
    if (ok) { r.req = null; r.hearts = (r.hearts || 0) + 1; done.push(id); }
  }
  return done;
}

/** Every tile within reach of the camp, when every zone is open and every obstacle gone (for the tests). */
export function reachCheck(st) {
  const all = { ...st, awake: st.awake.map(() => true), items: Object.fromEntries(Object.entries(st.items).filter(([, v]) => !OBSTACLES[v.id] && v.id !== "page").map(([k, v]) => [k, v.id === "updraft" ? { ...v, on: true } : v])) };
  return { shrines: SHRINES.map(t => !!findPath(all, SPAWN, t)), all };
}

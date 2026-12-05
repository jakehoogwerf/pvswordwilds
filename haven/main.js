// Wildhaven: the game. Connects the main game (bridge.js), the island rules (island.js),
// the story (story.js), visiting friends (net.js) and the 3D world (world.js), and runs
// the paper UI around them.

import { connect } from "./bridge.js";
import { World, loadHero } from "./world.js";
import { POWERS, LEGEND_POWERS, ALL_POWERS, POWER_ORDER, POWER_FOR_TYPE, ITEMS, CRAFT_ORDER, HABITATS, HAB_BY_ID, HEARTS, SPARKS_PER_RIGHT, SPARKS_PER_PAGE,
  ZONES, Z, GUARDIANS, GUARDIAN_BY_ID, TRIAL_RETRY_COST, OBSTACLES, MATH_TYPES, REQUEST_REWARD, EVOLVE_HEARTS, VISIT, S,
  FISH_WORDS, FISH_SPARKS, GOLD_FISH_SPARKS, WORD_CLASSES, RAFT_SPARKS, SNACK_COST, SNIFF_RANGE, EVENTS, STAR_SPARKS, BABY_SPARKS, HATS, BAGS, RARE_ITEMS, RARE_PRICE, HELP } from "./data.js";
import { PROLOGUE, CHAPTERS, PAGES, TRIAL_LINES, ENDING, PAGE_HINTS, WREN_SVG, KEEPER } from "./story.js";
import * as I from "./island.js";
import { joinIsland, newCode, cleanCode, useLocal } from "./net.js";

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fill = s => s.replace(/\{name\}/g, profile ? profile.name : "explorer");

// st is the island on screen. me is your own save: your sparks, powers and stats.
// On your own island they are the same thing; when you visit a friend, st is their island.
let B, st, me, world, profile;
const ui = { tool: "walk", craftItem: null, shapeDown: false, rot: 0, pending: null, sound: localStorage.getItem("wordwilds:haven:sound") !== "off", ready: new Set(), host: null, visit: null, busy: false };
const visiting = () => !!ui.visit;
const params = new URLSearchParams(location.search);

// ---------- boot ----------
boot().catch(e => {
  console.error(e);
  $("#bootMsg").innerHTML = `<b>Wildhaven couldn’t start.</b><br>${esc(e.message || e)}<br><br><a class="btn" href="index.html">Back to Word Wilds</a>`;
});

async function boot() {
  B = await connect();
  profile = B.profile();
  if (!profile) {
    $("#bootMsg").innerHTML = `Wildhaven is an island for Word Wilds explorers.<br><b>Open Word Wilds, choose your player and pick your first buddy</b>, then come back here.<br><br><a class="btn" href="index.html">Go to Word Wilds</a>`;
    return;
  }
  me = I.load(profile.id) || I.newIsland();
  const buddy = profile.buddy && B.byId[profile.buddy];
  if (buddy) { const p = POWER_FOR_TYPE[buddy.type]; if (p && !me.known.includes(p)) me.known.push(p); }
  const code = cleanCode(params.get("visit"));
  if (code) { st = await visitBoot(code); if (!st) return; }
  else st = me;
  await loadHero();
  world = new World($("#scene"), st, {
    colour: profile.colour,
    svgFor: (id, shiny) => B.creatureSVG(id, shiny),
    onTap, onHover, onArrive, onFrame, onStep, onJump: () => sfx.boing(),
  });
  me.fish = me.fish || {}; me.fun = me.fun || { rafts: 0, stars: 0, done: {} }; me.outfit = me.outfit || {}; me.rare = me.rare || {};
  const comp = !visiting() && me.companion && st.residents[me.companion] ? me.companion : null; if (!comp) delete me.companion;
  if (comp || buddy) world.setBuddy(comp || buddy.id);
  for (const id of Object.keys(st.residents)) if (B.byId[id] && !st.residents[id].legend && id !== comp) world.addResident(id, I.residentHome(st, id), st.residents[id].shiny);
  dressUp();
  if (!visiting()) for (const [k, h] of st.habitats.entries()) if (h.sight) world.setSighting(k, I.idx(h.x, h.z), h.sight.sp);
  world.start();
  ["#where", "#quest", "#topright", "#tray", "#getSparks"].forEach(s => $(s).hidden = false);
  buildTray(); refreshHUD(); updateReady(true); updateMarkers();
  $("#btnJournal").onclick = () => journal();
  $("#btnVisit").onclick = () => visitPanel();
  $("#btnWardrobe").onclick = () => wardrobe();
  $("#btnBack").onclick = () => { persist(); if (ui.host) ui.host.net.leave(); if (visiting()) { ui.visit.net.leave(); location.href = "haven.html" + (useLocal() ? "?net=local" : ""); } else location.href = "index.html"; };
  $("#btnSound").onclick = () => { ui.sound = !ui.sound; localStorage.setItem("wordwilds:haven:sound", ui.sound ? "on" : "off"); $("#btnSound").textContent = ui.sound ? "🔊" : "🔇"; };
  $("#btnSound").textContent = ui.sound ? "🔊" : "🔇";
  $("#getSparks").onclick = () => sparkCard();
  $("#quest").onclick = () => wrenCard();
  document.addEventListener("keydown", onKey);
  setInterval(persist, 15000);
  if (!visiting()) setInterval(() => { if (ui.busy) return; const id = I.maybeRequest(st); if (id) { updateMarkers(); toast(`💬 ${B.byId[id].name} has a request!`); } }, 75000);
  window.addEventListener("pagehide", () => { persist(); if (ui.host) ui.host.net.leave(); if (ui.visit) ui.visit.net.leave(); });
  $("#boot").remove();
  if (visiting()) { visitBar(); toast(`🏝️ Welcome to ${ui.visit.hostName}’s island!`, true); }
  else if (!st.intro) intro();
  if (!visiting()) startEvent();
  window.__haven = { get st() { return st; }, get me() { return me; }, world, B, act: doAction, pick: setTool, I, ui, readPage: pageCard, trial: startTrial, afterChange };   // for the automated tests
}

function persist() { if (me && profile) I.store(profile.id, me); }

// ---------- sound: tiny chimes made on the fly ----------
let ac;
function tone(f, d = 0.12, type = "sine", v = 0.08, when = 0) {
  if (!ui.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
const sfx = {
  pop: () => { tone(660, 0.1, "triangle"); tone(990, 0.12, "sine", 0.05, 0.05); },
  boing: () => { tone(196, 0.14, "sine", 0.07); tone(392, 0.18, "triangle", 0.05, 0.07); tone(784, 0.2, "sine", 0.04, 0.15); },
  right: () => [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.18, "triangle", 0.07, k * 0.07)),
  wrong: () => { tone(330, 0.18, "sine", 0.06); tone(262, 0.25, "sine", 0.06, 0.12); },
  no: () => tone(200, 0.12, "square", 0.03),
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, k) => tone(f, 0.22, "triangle", 0.07, k * 0.1)),
  splash: () => { tone(880, 0.08, "sine", 0.05); tone(440, 0.2, "sine", 0.05, 0.04); },
  page: () => { tone(1318, 0.3, "sine", 0.05); tone(1760, 0.4, "sine", 0.04, 0.1); tone(2093, 0.5, "sine", 0.03, 0.22); },
  rumble: () => { tone(55, 1.2, "sawtooth", 0.05); tone(82, 1.0, "triangle", 0.06, 0.1); },
  rune: () => { tone(1568, 0.25, "triangle", 0.06); tone(2349, 0.35, "sine", 0.04, 0.06); },
  roar: () => { tone(110, 0.5, "sawtooth", 0.06); tone(98, 0.6, "square", 0.03, 0.05); },
  legend: () => { [262, 330, 392, 523, 659, 784, 1046].forEach((f, k) => { tone(f, 0.9, "triangle", 0.05, k * 0.12); tone(f / 2, 1.2, "sine", 0.04, k * 0.12); }); tone(1046, 1.6, "sine", 0.05, 0.9); tone(1318, 1.6, "sine", 0.04, 1.0); },
};

// ---------- HUD ----------
function refreshHUD() {
  $("#sparkN").textContent = me.sparks;
  const z = I.ZONE[world.player.userData.at] ?? 0;
  $("#zoneIcon").textContent = ZONES[z].icon; $("#zoneName").textContent = ZONES[z].name;
  const pct = Math.round(I.islandProgress(st) * 100);
  $("#meter").style.width = pct + "%"; $("#meter").parentElement.setAttribute("aria-valuenow", pct);
  $("#meterText").textContent = visiting() ? `${ui.visit.hostName}’s island · ${pct}% awake` : `Island ${pct}% awake · ${ZONES[z].name} ${Math.round(I.zoneProgress(st, z) * 100)}%`;
  renderQuest();
  buildTray();
}
function renderQuest() {
  const q = $("#quest");
  if (visiting()) { q.innerHTML = `<b>🏝️ Visiting</b><small>Help ${esc(ui.visit.hostName)} wake their island! Your sparks, your powers.</small>`; return; }
  const ch = I.chapter(st);
  if (ch >= GUARDIANS.length) { q.innerHTML = `<b>🌈 The island remembers</b><small>Every guardian is awake. Keep building!</small>`; return; }
  const gs = I.goals(st, ch), ready = I.chapterReady(st, ch);
  q.innerHTML = `<span class="chap">Chapter ${ch + 1} · ${ZONES[ch].icon}</span><b>${esc(CHAPTERS[ch].title)}</b>
    ${ready ? `<div class="goal done ready">✨ The guardian is stirring! Go to its shrine.</div>` : gs.map(g => `<div class="goal${g.done ? " done" : ""}"><i>${g.done ? "✔" : ""}</i>${esc(g.label)} <em>${g.id === "restore" ? `${Math.min(g.have, g.need)}%` : `${Math.min(g.have, g.need)}/${g.need}`}</em></div>`).join("")}`;
}
function bumpSparks() { const s = $("#sparks"); s.classList.remove("bump"); void s.offsetWidth; s.classList.add("bump"); $("#sparkN").textContent = me.sparks; }

function buildTray() {
  const tray = $("#tray"), here = world ? world.player.userData.at : I.SPAWN;
  const tools = [{ id: "walk", icon: "👣", name: "Walk", c: "#2B2140" }];
  for (const p of POWER_ORDER) tools.push({ id: p, icon: POWERS[p].icon, name: POWERS[p].name, cost: I.powerCost(p, here), c: POWERS[p].colour, locked: !me.known.includes(p) });
  const legends = Object.keys(LEGEND_POWERS).filter(p => me.known.includes(p));
  if (legends.length) { tools.push({ sep: true }); for (const p of legends) tools.push({ id: p, icon: LEGEND_POWERS[p].icon, name: LEGEND_POWERS[p].name, cost: LEGEND_POWERS[p].cost, c: LEGEND_POWERS[p].colour, legend: true }); }
  tools.push({ sep: true }, { id: "craft", icon: "🛠️", name: "Craft", c: "#B07A4A" });
  if (!visiting()) tools.push({ id: "pickup", icon: "✋", name: "Pick up", c: "#5A4E6E" });
  tray.innerHTML = tools.map((t, k) => t.sep ? `<span class="sep"></span>` :
    `<button class="tool${ui.tool === t.id ? " on" : ""}${t.locked ? " locked" : ""}${t.legend ? " legend" : ""}" data-tool="${t.id}" style="--c:${t.c};--r:${((k * 37) % 5 - 2) * 0.8}deg" aria-pressed="${ui.tool === t.id}" aria-label="${esc(t.name)}${t.locked ? " (not learnt yet)" : ""}">
      <span class="ic">${t.icon}</span><span class="nm">${esc(t.name)}</span>${t.cost && !t.locked ? `<span class="cost">${t.cost}✦</span>` : ""}</button>`).join("");
  tray.querySelectorAll(".tool").forEach(b => b.onclick = () => setTool(b.dataset.tool));
}

function setTool(id) {
  if (POWERS[id] && !me.known.includes(id)) {
    const t = POWERS[id].type, typeName = t === "maths" ? "maths" : B.topicName(t);
    sfx.no(); hint(`🔒 <b>${POWERS[id].name}</b> is taught by ${esc(typeName)} creatures. Build a habitat they like, or invite one from your Word Book to a cosy hut.`);
    return;
  }
  ui.tool = ui.tool === id && id !== "walk" ? "walk" : id;
  sfx.pop(); buildTray(); renderSubbar(); showToolHint();
}
function showToolHint() {
  const t = ui.tool, here = world.player.userData.at;
  if (t === "walk") hint(`<b>👣 Walk</b> · Tap the island to walk. Tap Keeper Wren, the ✦ Spark Well, pages, creatures and shrines to see what they do. Tap water to go fishing 🎣, or a dock to ride a raft 🛶.`);
  else if (t === "craft") hint(ui.craftItem ? `<b>${ITEMS[ui.craftItem].icon} ${ITEMS[ui.craftItem].name}</b> · ${I.powerCost("craft", here, { item: ui.craftItem })}✦ here · Tap an empty spot to place it.` : `<b>🛠️ Craft</b> · Choose something to make, then tap where it goes.`);
  else if (t === "pickup") hint(`<b>✋ Pick up</b> · Tap something you placed to put it away. It’s free, but you don’t get the sparks back.`);
  else { const P = ALL_POWERS[t]; hint(`<b>${P.icon} ${P.name}</b> · ${I.powerCost(t, here)}✦ here · ${P.does}`); }
}
function renderSubbar() {
  const sb = $("#subbar");
  if (ui.tool === "shape") {
    sb.hidden = false;
    sb.innerHTML = `<button class="chip${!ui.shapeDown ? " on" : ""}" data-v="up">⬆️ Raise</button><button class="chip${ui.shapeDown ? " on" : ""}" data-v="down">⬇️ Lower</button>`;
    sb.querySelectorAll(".chip").forEach(b => b.onclick = () => { ui.shapeDown = b.dataset.v === "down"; renderSubbar(); });
  } else if (ui.tool === "craft") {
    sb.hidden = false;
    sb.innerHTML = [...CRAFT_ORDER, ...RARE_ITEMS.filter(id => (me.rare || {})[id])].map((id, k) => { const open = k < me.craftOpen || ITEMS[id].rare, it = ITEMS[id];
      return `<button class="chip${ui.craftItem === id ? " on" : ""}" data-v="${id}" ${open ? "" : "disabled"} title="${open ? it.name : "Befriend more creatures to unlock"}">${open ? it.icon : "🔒"} ${open ? esc(it.name) : "???"}${open ? `<small>${it.cost}✦</small>` : ""}</button>`; }).join("")
      + `<button class="chip" data-rot="1" title="Turn">↻ Turn</button>`;
    sb.querySelectorAll(".chip").forEach(b => b.onclick = () => {
      if (b.dataset.rot) { ui.rot = (ui.rot + 1) % 4; toast(`Facing ${["south", "east", "north", "west"][ui.rot]}`); return; }
      ui.craftItem = b.dataset.v; renderSubbar(); showToolHint(); sfx.pop();
    });
  } else { sb.hidden = true; sb.innerHTML = ""; }
}
let hintTimer;
function hint(html) { const h = $("#hint"); h.innerHTML = html; clearTimeout(hintTimer); hintTimer = setTimeout(() => { h.innerHTML = ""; }, 7000); }
function toast(text, big = false) {
  const box = $("#toasts");
  if ([...box.children].some(c => c.textContent === text && !c.classList.contains("out"))) return;
  while (box.children.length >= 3) box.firstChild.remove();
  const t = document.createElement("div"); t.className = "toast paper" + (big ? " big" : ""); t.innerHTML = esc(text);
  $("#toasts").appendChild(t); setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, big ? 3200 : 2400);
}
function flash(col = "#fff") { const f = $("#flash"); f.style.background = col; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }

// ---------- tapping the island ----------
function near(a, b, r) { const [ax, az] = I.xz(a), [bx, bz] = I.xz(b); return Math.max(Math.abs(ax - bx), Math.abs(az - bz)) <= r; }

function onHover(tile) {
  if (tile == null || ui.tool === "walk") { world.showCursor(tile, null); return; }
  world.showCursor(tile, dryRun(tile).ok);
}
function dryRun(tile) {
  if (ui.tool === "pickup") return { ok: !!st.items[tile] };
  if (ui.tool === "craft" && !ui.craftItem) return { ok: false };
  const copy = { ...st, sparks: me.sparks, surf: st.surf.slice(), h: st.h.slice(), fade: st.fade.slice(), items: Object.fromEntries(Object.entries(st.items).map(([k, v]) => [k, { ...v }])), stats: { ...st.stats } };
  return I.usePower(copy, ui.tool, tile, toolOpts());
}
const toolOpts = () => ({ down: ui.shapeDown, item: ui.craftItem, rot: ui.rot, from: world.player.userData.at });

async function onTap(hit) {
  if (!$("#modal").hidden || ui.busy) return;
  if (hit.kind === "sighting") {
    if (visiting()) { toast(`Only ${ui.visit.hostName} can befriend creatures here.`); return; }
    const h = st.habitats[hit.key]; if (h) goThen(I.idx(h.x, h.z), () => befriend(hit.key)); return;
  }
  if (hit.kind === "resident") { residentCard(hit.id); return; }
  const tile = hit.tile, it = st.items[tile];
  if (funTap(tile)) return;
  if (ui.tool === "walk" || (it && ["wren", "shrine", "lexicon", "page", "sparkwell", "lighthouse", "chest", "storystone", "cache", "bouncer", "dock"].includes(it.id))) {
    if (it) {
      if (it.id === "chest") { hint(`🎁 <b>The Friendship Chest</b> opens when two explorers stand on its two pink pads at the same time. Visit a friend, or invite one with 👥!`); return; }
      if (it.id === "sparkwell") return goThen(tile, () => sparkCard());
      if (it.id === "storystone") return goThen(tile, () => { wakeStone(tile); travelCard(tile); });
      if (it.id === "bouncer") return goThen(tile, () => world.walk([tile, it.to]), true);
      if (it.id === "dock") return goThen(tile, () => raftRide(it.river), true);
      if (it.id === "cache") {
        if (visiting()) { toast(`That’s ${ui.visit.hostName}’s secret. Find the caches on your own island!`); return; }
        return goThen(tile, () => { const n = I.collectCache(st, tile); if (!n) return; world.syncItem(tile); world.burst(tile, "page", 26); sfx.page(); bumpSparks(); toast(`🏺 You found a hidden spark cache! +${n} ✦`, true); persist(); }, true);
      }
      if (it.id === "wren" || it.id === "lighthouse") return goThen(tile, () => wrenCard());
      if (it.id === "sign" && it.text) toast(`🪧 “${it.text}”`);
      if (it.id === "landmark" || it.id === "lmpart") { const L = it.id === "lmpart" ? st.items[it.at] : it; if (L) hint(LANDMARKS[L.kind] + " Some say a spark cache is hidden close by…"); }
      if (it.id === "tent") return goThen(tile, () => journal());
      if (it.id === "shrine" || it.id === "lexicon") return goThen(tile, () => shrineCard(it.g));
      if (it.id === "page" && I.pageVisible(st, tile)) {
        if (visiting()) { toast(`That’s one of ${ui.visit.hostName}’s Lost Pages. Leave it for them!`); return; }
        const path = I.findPath(st, world.player.userData.at, tile);
        if (!path || path[path.length - 1] !== tile) { hint(`📜 <b>A Lost Page!</b> ${esc(PAGE_HINTS[it.z])}`); sfx.no(); return; }
        return goThen(tile, () => pageCard(tile), true);
      }
      if (it.id === "updraft" && !it.top && !it.on) { hint(`🌬️ <b>The wind stair</b> is still. ${st.awake[Z.dunes] ? "Use Solarion’s ☀️ Sunburst on it to start it spinning." : "Something very bright could start it again…"}`); return; }
      if (it.id === "hut" && !visiting()) { const r = I.readyHuts(st).find(h => h.i === tile); if (r) return goThen(tile, () => hutCard(r)); const who = Object.entries(st.residents).find(([, v]) => v.hut === tile); if (who) return residentCard(who[0]); if (r === undefined) { const f = I.readyHuts(st).find(h => h.i === tile); if (f) toast(`This hut needs ${2 - f.furniture} more furniture nearby.`); } }
      if (OBSTACLES[it.id]) { hint(`<b>${esc(OBSTACLES[it.id].name)}</b> · ${esc(OBSTACLES[it.id].hint)}`); }
    }
    if (st.surf[tile] === S.WATER && !I.walkable(st, tile) && I.isOpen(st, tile)) { const bank = bankOf(tile); if (bank != null) return goThen(bank, () => fishCard(), true); }
    if (!I.isOpen(st, tile)) { const z = I.ZONE[tile]; hint(`☁️ <b>${esc(ZONES[z].name)}</b> is still asleep under the Hush. ${z === Z.heart ? "It wakes when all eight guardians are awake." : `Wake the guardian of ${esc(ZONES[z - 1].name)} to open it.`}`); }
    walkTo(tile); return;
  }
  if (ui.tool === "craft" && !ui.craftItem) { hint("<b>🛠️ Craft</b> · First choose what to make from the list above the tray."); sfx.no(); return; }
  if (near(world.player.userData.at, tile, 4) && !world.walking) { doAction(tile); return; }
  goThen(tile, () => doAction(tile));
}
function walkTo(tile) {
  const path = I.findPath(st, world.player.userData.at, tile);
  if (!path) { sfx.no(); world.showCursor(tile, false); setTimeout(() => world.showCursor(null), 500); return false; }
  world.walk(path); return true;
}
function goThen(tile, fn, onto = false) {
  if ((onto ? world.player.userData.at === tile : near(world.player.userData.at, tile, 1)) && !world.walking) { fn(); return; }
  ui.pending = fn;
  if (!walkTo(tile)) { ui.pending = null; fn(); }
}
function onArrive() {
  const net = ui.host ? ui.host.net : ui.visit ? ui.visit.net : null;
  if (net) net.send("pos", { tile: world.player.userData.at });   // the last step can fall between position updates
  chestCheck();
  refreshHUD(); const f = ui.pending; ui.pending = null; if (f) f(); }
let lastPos = 0;
const LANDMARKS = {
  oak: "🌳 <b>The Great Oak</b> · The oldest tree on Wildhaven. Its roots hold the island together.",
  arch: "🪨 <b>The Story Arch</b> · Sailors say every word that sails away passes under it.",
  toadstool: "🍄 <b>The Moon Toadstool</b> · It glows brighter when someone nearby reads aloud.",
  tower: "🏚️ <b>The Old Watchtower</b> · Keeper Wren’s great-grandmother kept her dictionaries here.",
  spire: "🧊 <b>The Frost Spire</b> · Ice that never melts, full of frozen snowflake numbers.",
  bones: "🦴 <b>The Dragon’s Rest</b> · An ancient word-dragon that fell asleep and never woke.",
  pyramid: "🔺 <b>The W Pyramid</b> · Nobody knows who built it, or why it’s shaped like a W from above.",
};
// ---------- Story Stones: touch one to wake it, then travel between the ones you've woken ----------
const stoneName = k => k === "camp" ? "⛺ Camp" : `${ZONES[k].icon} ${ZONES[k].name}`;
function wakeStone(j) {
  const s = st.items[j]; if (!s || s.id !== "storystone") return; st.stones = st.stones || {};
  if (st.stones[s.key]) return;
  st.stones[s.key] = true; world.syncItem(j); world.burst(j, "page", 22); sfx.rune();
  toast(`🪨 Story Stone woken: ${stoneName(s.key)}! Tap any Story Stone to travel between the ones you’ve found.`, true); persist();
}
function travelCard(from) {
  const list = Object.entries(st.items).filter(([k, v]) => v.id === "storystone" && st.stones[v.key] && I.isOpen(st, +k));
  if (list.length < 2) { hint(`🪨 <b>Story Stone</b> · Wake another one and you can travel between them. There’s one at camp and one by every guardian’s shrine.`); return; }
  const card = openModal(`<h2>🪨 Travel by Story Stone</h2><p class="tries">Where would you like to go?</p><div class="answers">${list.map(([k, v]) => `<button class="ans" data-t="${k}"${+k === from ? " disabled" : ""}><span>${esc(stoneName(v.key))}</span></button>`).join("")}</div>`);
  card.querySelectorAll(".ans").forEach(b => { b.onclick = () => { closeModal(); travelTo(+b.dataset.t); }; });
}
function travelTo(stone) {
  const [x, z] = I.xz(stone), land = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]].map(([dx, dz]) => I.idx(x + dx, z + dz)).find(j => I.walkable(st, j));
  if (land == null) return;
  world.burst(world.player.userData.at, "page", 20); world.placePlayer(land, true); st.player = land; world.burst(land, "page", 26); sfx.page(); onArrive();
}
function onStep(tile) {
  { const [x, z] = I.xz(tile); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = I.idx(x + dx, z + dz), s = st.items[j]; if (s && s.id === "storystone" && !(st.stones || {})[s.key]) wakeStone(j); } }
  const net = ui.host ? ui.host.net : ui.visit ? ui.visit.net : null;
  if (net && performance.now() - lastPos > VISIT.posEveryMs / 2) { lastPos = performance.now(); net.send("pos", { tile }); }
  funStep(tile);
  if (I.LINKS.has(tile) && !world.walking) toast(I.isSky(tile) ? "☁️ Whoosh! Welcome to the Skyreach Isles!" : "🌬️ Back down to the island!");
}

async function doAction(tile) {
  if (visiting()) return visitorAct(tile);
  if (ui.tool === "pickup") {
    const r = I.pickUp(st, tile); if (!r.ok) { toast(r.msg); sfx.no(); return; }
    world.syncItem(tile); world.burst(tile, "pickup", 10); sfx.pop(); afterChange([tile]); return;
  }
  const r = I.usePower(st, ui.tool, tile, toolOpts());
  if (!r.ok) {
    toast(r.msg); sfx.no();
    if (/sparks/.test(r.msg)) { const g = $("#getSparks"); g.classList.remove("nudge"); void g.offsetWidth; g.classList.add("nudge"); }
    return;
  }
  showChange(r, tile);
  bumpSparks();
  afterChange(r.changed);
}
function showChange(r, tile) {
  world.bounceTiles(r.changed); r.changed.forEach(i => world.syncItem(i));
  world.burst(tile, r.fx, r.changed.length > 3 ? 34 : 18);
  if (r.changed.length > 3) r.changed.slice(1, 40).forEach((i, k) => setTimeout(() => world.burst(i, r.fx === "bloom" ? "bloom" : r.fx, 4), k * 30));
  if (LEGEND_POWERS[r.fx]) { sfx.legend(); world.shake(250, 0.12); } else (r.fx === "splash" || r.fx === "steam" ? sfx.splash : sfx.pop)();
  if (r.msg) hint(r.msg);
}

async function afterChange(changed = []) {
  for (const h of I.scanHabitats(st, changed)) {
    const hab = HAB_BY_ID[h.id]; sfx.fanfare();
    toast(`${hab.icon} You made a ${hab.name}!`, true);
    setTimeout(() => toast("Something is rustling nearby… ✨"), 1400);
  }
  for (const h of I.spawnVisitors(st, B.species)) world.setSighting(st.habitats.indexOf(h), I.idx(h.x, h.z), h.sight.sp);
  st.habitats.forEach((h, k) => { if (!h.sight) world.clearSighting(k); });
  for (const id of I.checkRequests(st)) { st.sparks += REQUEST_REWARD; bumpSparks(); sfx.right(); toast(`💛 ${B.byId[id].name} loves it! +${REQUEST_REWARD} ✦`); maybeEvolve(id); }
  if (ui.host && changed.length) broadcastTiles(changed);
  updateReady(); refreshHUD(); updateMarkers(); persist();
}
/** Lights up shrines whose chapter goals are all done. */
function updateReady(quiet = false) {
  GUARDIANS.forEach((g, z) => {
    const r = !visiting() && I.chapterReady(st, z);
    world.setShrineReady(z, r);
    if (r && !ui.ready.has(z)) { ui.ready.add(z); if (!quiet) { sfx.rumble(); world.shake(600, 0.18); toast(`✨ ${B.byId[g.id]?.name || "The guardian"} is stirring…`, true); setTimeout(() => wrenSays(CHAPTERS[z].ready), 1500); } }
    if (!r) ui.ready.delete(z);
  });
}

/** A resident with enough hearts grows into its next stage, like in Word Wilds. */
function maybeEvolve(id) {
  const r = st.residents[id], to = B.byId[id] && B.byId[id].evo;
  if (!r || (r.hearts || 0) < EVOLVE_HEARTS || !B.byId[to] || !I.evolve(st, id, to)) return;
  const home = I.residentHome(st, to);
  world.removeResident(id); world.addResident(to, home, r.shiny).then(() => world.burst(home, "heart", 40));
  B.addToWordBook(to); sfx.legend();
  if (ui.host) ui.host.net.send("res", { id: to, old: id, tile: home, shiny: !!r.shiny });
  setTimeout(() => { if ($("#modal").hidden) openModal(`<div class="critter">${art(to)}<div>${typeChip(B.byId[to].type)}<h2>${esc(B.byId[id].name)} evolved into ${esc(B.byId[to].name)}!</h2><p>All your care paid off. 💛 ${esc(B.byId[to].desc)}</p><p>📖 It’s in your Word Book too.</p></div></div>`); }, 900);
}

// ---------- markers over the world ----------
let markerEls = [];
function mark(text, cls, label, onclick, where) {
  const el = document.createElement("button"); el.className = "mark " + cls; el.textContent = text; el.setAttribute("aria-label", label); el.onclick = onclick;
  $("#markers").appendChild(el); markerEls.push({ el, ...where });
}
function updateMarkers() {
  markerEls.forEach(m => m.el.remove()); markerEls = [];
  if (visiting()) return;
  for (const [id, r] of Object.entries(st.residents)) if (r.req) mark("💬 " + (ITEMS[r.req.item]?.icon || "❓"), "", `${B.byId[id].name} has a request`, () => residentCard(id), { resident: id });
  for (const h of I.readyHuts(st)) if (h.ready) mark("🏠 Invite!", "hut", "This hut is ready. Invite a creature.", () => goThen(h.i, () => hutCard(h)), { tile: h.i });
  if (ui.merchant != null) mark("🎪 Shop", "trial", "The travelling merchant", () => goThen(ui.merchant, merchantCard), { tile: ui.merchant, up: 2.4 });
  if (ui.baby && ui.baby.tile != null) mark("🍼 Lost!", "hut", "A lost baby creature", () => funTap(ui.baby.tile), { tile: ui.baby.tile, up: 1.6 });
  const ch = I.chapter(st);
  if (ch < GUARDIANS.length && !st.seen["ch" + ch]) { const w = Object.keys(st.items).find(k => st.items[k].id === "wren"); if (w) mark("❗", "wren", "Keeper Wren has something to tell you", () => goThen(+w, () => wrenCard()), { tile: +w, up: 1.7 }); }
  GUARDIANS.forEach((g, z) => { if (I.chapterReady(st, z)) mark("✨ Wake!", "trial", `The guardian ${g.id} is ready to wake`, () => goThen(I.SHRINES[z], () => shrineCard(z)), { tile: I.SHRINES[z], up: z === Z.heart ? 5 : 3.6 }); });
}
function onFrame() {
  for (const m of markerEls) {
    let p;
    if (m.resident) { const o = world.residentObjs.get(m.resident); if (!o) continue; p = o.position.clone(); p.y += 1.55; }
    else { p = world.worldOf(m.tile); p.y += m.up || 1.5; }
    const s = world.screenOf(p);
    if (!s) { m.el.style.display = "none"; continue; }
    m.el.style.display = ""; m.el.style.translate = `${s.x}px ${s.y}px`;   // translate, not transform: the bob animation owns transform
  }
}

// ---------- keyboard ----------
function onKey(e) {
  if (!$("#modal").hidden) {
    if (e.key === "Escape" && !$("#modal .card.trial")) closeModal();
    const n = "1234".indexOf(e.key); if (n >= 0) { const b = $("#modal").querySelectorAll(".ans:not([disabled])")[n]; if (b) b.click(); }
    if (e.key.length === 1) { const t = [...$("#modal").querySelectorAll(".ltr:not([disabled])")].find(b => b.textContent.toLowerCase() === e.key.toLowerCase()); if (t) t.click(); }
    if (e.key === "Backspace") { const u = $("#modal .undo:not([disabled])"); if (u) u.click(); }
    if (e.key === "Enter") { const b = $("#modal .btn.next"); if (b) b.click(); }
    return;
  }
  if (ui.busy) return;
  const dirs = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
  if (dirs[e.key] && !world.walking) {
    const [dx, dz] = dirs[e.key], cam = world.camera.position.clone().sub(world.controls.target), ang = Math.atan2(cam.x, cam.z);
    const rx = Math.round(dx * Math.cos(ang) + dz * Math.sin(ang)), rz = Math.round(-dx * Math.sin(ang) + dz * Math.cos(ang));
    const [x, z] = I.xz(world.player.userData.at), nx = x + rx, nz = z + rz;
    if (I.inb(nx, nz)) walkTo(I.idx(nx, nz));
    e.preventDefault(); return;
  }
  const tools = ["walk", ...POWER_ORDER, "craft"]; const n = "1234567890".indexOf(e.key);
  if (n >= 0 && tools[n]) setTool(tools[n]);
  if (e.key === "q" || e.key === " ") { sparkCard(); e.preventDefault(); }
  if (e.key === "j") journal();
}

// ---------- cards ----------
function openModal(html, onClose, cls = "") {
  const m = $("#modal"); m.className = cls ? "m-" + cls : "";
  m.innerHTML = `<div class="card paper ${cls}" role="dialog" aria-modal="true"><span class="tape butter"></span>${cls === "trial" ? "" : `<button class="x" aria-label="Close">✕</button>`}${html}</div>`;
  m.hidden = false; m.onclose = onClose;
  const x = m.querySelector(".x"); if (x) x.onclick = closeModal;
  m.onclick = e => { if (e.target === m && cls !== "trial") closeModal(); };
  const f = m.querySelector(".ans,.btn,.tile"); if (f) f.focus({ preventScroll: true });
  return m.querySelector(".card");
}
function closeModal() { const m = $("#modal"); if (m.hidden) return; m.hidden = true; m.innerHTML = ""; const f = m.onclose; m.onclose = null; if (f) f(); refreshHUD(); }

function typeChip(type) { const t = B.typeInfo[type] || { name: type, color: "#888" }; return `<span class="type" style="background:${t.color}">${esc(t.name)}</span>`; }
function art(id, sil = false) { return `<div class="art${sil ? " sil" : ""}">${B.creatureSVG(id)}</div>`; }
function fmtQ(t) {
  const lines = String(t).split("\n"); const first = esc(lines.shift());
  const rest = lines.map(l => `<span class="quote">${esc(l).replace(/_{3}/g, '<span class="blank"></span>')}</span>`).join("");
  return first.replace(/_{3}/g, '<span class="blank"></span>') + rest;
}
function speak(text) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/_{3}/g, "blank")); u.lang = "en-GB"; u.rate = 0.92; speechSynthesis.speak(u); } catch (e) {} }

/** Shows one question in the card body. Resolves true or false when answered. */
function askInto(box, q) {
  if (q.cat === "spelling" && /^[A-Za-z]{3,12}$/.test(q.a)) return tilesInto(box, q);
  return new Promise(resolve => {
    const opts = [q.a, ...(extraHelp() ? q.w.slice(0, 2) : q.w)].sort(() => Math.random() - 0.5);   // extra help: three choices, not four
    const topic = B.topicName(q.cat), col = (B.typeInfo[q.cat] || {}).color || "#3F6FD8";
    box.innerHTML = `<div class="qmeta"><span class="ribbon" style="--c:${col}">${esc(topic)} ${"★".repeat(q.stars || 0)}</span>
      <button class="speak" aria-label="Read the question aloud">🔊</button></div>
      ${q.review ? `<p class="tries">🔁 You missed this one before. Have another go!</p>` : ""}
      <div class="qtext">${fmtQ(q.q)}</div>
      <div class="answers${opts.some(o => o.length > 26) ? " one" : ""}">${opts.map((o, k) => `<button class="ans" data-k="${k}"><span class="k">${k + 1}</span><span>${esc(o)}</span></button>`).join("")}</div>
      <div class="fbbox"></div>`;
    box.querySelector(".speak").onclick = () => speak(q.q + ". " + opts.join(", "));
    if (readAloud()) setTimeout(() => speak(q.q + ". " + opts.join(", ")), 250);
    box.querySelectorAll(".ans").forEach(b => b.onclick = () => {
      const pick = opts[+b.dataset.k], ok = pick === q.a;
      box.querySelectorAll(".ans").forEach(x => { x.disabled = true; const v = opts[+x.dataset.k]; if (v === q.a) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
      resolve(marked(box, q, ok));
    });
    const first = box.querySelector(".ans"); if (first) first.focus({ preventScroll: true });
  });
}
/** Records an answer and shows the feedback under it. Returns ok. */
function marked(box, q, ok) {
  const up = B.record(q, ok);
  (ok ? sfx.right : sfx.wrong)();
  me.stats.asked++; if (ok) me.stats.right++; me.stats.recent = [...(me.stats.recent || []), ok ? 1 : 0].slice(-HELP.window);
  box.querySelector(".fbbox").innerHTML = ok
    ? `<div class="fb ok"><b>Yes! ✓</b> ${esc(q.why || "")}${up ? `<br>⭐ You levelled up in ${esc(B.topicName(up.cat))}!` : ""}</div>`
    : `<div class="fb no"><b>Not quite.</b> The answer is <b>${esc(q.a)}</b>. ${esc(q.why || "")}</div>`;
  return ok;
}
/** A spelling question as letter tiles: hear the word, then tap its letters in order. */
function tilesInto(box, q) {
  return new Promise(resolve => {
    let letters = [...q.a]; for (let t = 0; t < 6 && letters.join("") === q.a; t++) letters = shuffle([...q.a]);
    const built = [];
    box.innerHTML = `<div class="qmeta"><span class="ribbon" style="--c:${(B.typeInfo[q.cat] || {}).color || "#3F6FD8"}">${esc(B.topicName(q.cat))} ${"★".repeat(q.stars || 0)}</span>
      <button class="speak" aria-label="Hear the word">🔊</button></div>
      <div class="qtext">🔤 <b>Build the word.</b> Tap 🔊 to hear it, then tap the letters in order.</div>
      <div class="slots" aria-live="polite"></div><div class="letters">${letters.map((c, k) => `<button class="ltr" data-k="${k}">${esc(c)}</button>`).join("")}</div>
      <div class="row" style="margin-top:8px"><button class="btn ghost undo">⌫ Undo</button>${extraHelp() ? `<button class="btn ghost tip">💡 Next letter</button>` : ""}</div><div class="fbbox"></div>`;
    const draw = () => { box.querySelector(".slots").innerHTML = letters.map((_, k) => `<span class="slot">${built[k] != null ? esc(letters[built[k]]) : ""}</span>`).join(""); };
    box.querySelector(".speak").onclick = () => speak(q.a);
    box.querySelector(".undo").onclick = () => { const k = built.pop(); if (k != null) box.querySelector(`.ltr[data-k="${k}"]`).disabled = false; draw(); };
    const tip = box.querySelector(".tip");
    if (tip) tip.onclick = () => {   // take back any wrong letters, then show the next right one
      while (built.length && letters[built[built.length - 1]] !== q.a[built.length - 1]) box.querySelector(".undo").onclick();
      if (built.some((k, n) => letters[k] !== q.a[n])) return;
      const b = [...box.querySelectorAll(".ltr")].find(x => !x.disabled && letters[+x.dataset.k] === q.a[built.length]); if (b) { b.classList.add("glow"); b.click(); }
    };
    box.querySelectorAll(".ltr").forEach(b => b.onclick = () => {
      built.push(+b.dataset.k); b.disabled = true; draw();
      if (built.length < letters.length) return;
      box.querySelectorAll(".ltr,.undo").forEach(x => x.disabled = true);
      resolve(marked(box, q, built.map(k => letters[k]).join("") === q.a));
    });
    draw(); speak(q.a);
  });
}
const nextBtn = (box, label = "Next question ▸") => new Promise(r => { box.innerHTML = `<button class="btn next">${label}</button>`; const b = box.querySelector(".next"); b.focus({ preventScroll: true }); b.onclick = () => { box.innerHTML = ""; r(); }; });

// the Spark Well: answer questions for sparks
async function sparkCard() {
  const card = openModal(`<h2>✦ The Spark Well</h2><p class="tries">Every right answer gives you <b>${SPARKS_PER_RIGHT} sparks</b>. Get three in a row for a bonus!</p><div class="qbox"></div><div class="row" style="margin-top:14px"><span class="streak"></span></div>`);
  const box = card.querySelector(".qbox"), row = card.querySelector(".row");
  const one = async () => {
    const q = B.question({ maths: (me.awake[Z.swamp] || I.ZONE[world.player.userData.at] === Z.peaks) && Math.random() < 0.3 });
    row.innerHTML = `<span class="streak">${me.stats.streak >= 2 ? `🔥 ${me.stats.streak} in a row` : ""}</span>`;
    const ok = await askInto(box, q);
    if (ok) {
      me.stats.streak++; me.stats.best = Math.max(me.stats.best, me.stats.streak);
      const bonus = me.stats.streak % 3 === 0 ? 2 : 0, rb = ui.event === "rainbow" ? 2 : 1; me.sparks += (SPARKS_PER_RIGHT + bonus) * rb; bumpSparks();
      toast(`+${(SPARKS_PER_RIGHT + bonus) * rb} ✦${bonus ? " (streak bonus!)" : ""}${rb > 1 ? " 🌈 double!" : ""}`);
    } else me.stats.streak = 0;
    persist();
    row.innerHTML = `<button class="btn next">Another question ▸</button><button class="btn ghost done">Back to the island</button><span class="streak">${me.stats.streak >= 2 ? `🔥 ${me.stats.streak} in a row` : ""}</span>`;
    row.querySelector(".next").onclick = one; row.querySelector(".done").onclick = closeModal;
    row.querySelector(".next").focus({ preventScroll: true });
  };
  one();
}

// befriending a visitor
async function befriend(key) {
  const h = st.habitats[key]; if (!h || !h.sight) return;
  const sp = B.byId[h.sight.sp], hab = HAB_BY_ID[h.id];
  const [need0, tries0] = HEARTS[sp.rarity] || [2, 3], ex = extraHelp();
  const need = ex ? Math.max(1, need0 - 1) : need0, tries = ex ? tries0 + 1 : tries0;
  const card = openModal(`<div class="critter">${art(sp.id, true)}<div><span class="ribbon" style="--c:#2B2140">${hab.icon} ${esc(hab.name)}</span><h2>Who’s that?</h2>
    <p>A shy creature came to see your ${esc(hab.name.toLowerCase())}. Answer <b>${need}</b> questions right to make friends!</p></div></div>
    <div class="row"><button class="btn next">Let’s try! ▸</button></div>`);
  card.querySelector(".next").onclick = async () => {
    let got = 0, used = 0;
    card.innerHTML = `<span class="tape butter"></span><div class="critter">${art(sp.id, true)}<div><div class="hearts" aria-live="polite"></div><div class="tries"></div></div></div><div class="qbox"></div><div class="row" style="margin-top:14px"></div>`;
    const draw = () => { card.querySelector(".hearts").textContent = "💛".repeat(got) + "🤍".repeat(need - got); card.querySelector(".tries").textContent = `${tries - used} ${tries - used === 1 ? "try" : "tries"} left`; };
    draw();
    while (got < need && used < tries) {
      const cat = POWER_FOR_TYPE[sp.type] && !MATH_TYPES.includes(sp.type) ? sp.type : null;
      const q = B.question(cat ? { cat } : { maths: MATH_TYPES.includes(sp.type) });
      const ok = await askInto(card.querySelector(".qbox"), q);
      used++; if (ok) got++;
      draw();
      if (got < need && used < tries) await nextBtn(card.querySelector(".row"));
    }
    await sleep(700);
    if (got >= need) {
      const taught = I.moveIn(st, sp, { hab: key, shiny: h.sight.shiny });
      h.res.push(sp.id); h.sight = null; world.clearSighting(key);
      await world.addResident(sp.id, I.idx(h.x, h.z), st.residents[sp.id].shiny);
      world.burst(I.idx(h.x, h.z), "heart", 30); sfx.fanfare();
      const isNew = B.addToWordBook(sp.id);
      welcomeCard(sp, taught, isNew);
      for (const v of I.spawnVisitors(st, B.species)) world.setSighting(st.habitats.indexOf(v), I.idx(v.x, v.z), v.sight.sp);
      if (ui.host) ui.host.net.send("res", { id: sp.id, tile: I.idx(h.x, h.z), shiny: !!st.residents[sp.id].shiny });
      persist(); updateReady(); refreshHUD(); updateMarkers();
    } else {
      card.innerHTML = `<span class="tape butter"></span><div class="critter">${art(sp.id, true)}<div><h2>It got shy…</h2><p>It hid behind the ${esc(hab.name.toLowerCase())}. It’s still nearby: tap the sparkle to try again when you’re ready.</p></div></div><div class="row"><button class="btn next">OK</button></div>`;
      card.querySelector(".next").onclick = closeModal; persist();
    }
  };
}

function welcomeCard(sp, taught, isNew) {
  const p = taught.power ? POWERS[taught.power] : null, c = taught.craft ? ITEMS[taught.craft] : null;
  const card = openModal(`<div class="critter">${art(sp.id)}<div>${typeChip(sp.type)}<h2>${esc(sp.name)} moved in!</h2><p>${esc(sp.desc)}</p>
    ${isNew ? `<p>📖 <b>New in your Word Book!</b></p>` : ""}</div></div>
    ${p ? `<div class="fb ok">${p.icon} <b>${esc(sp.name)} taught you ${p.name}!</b> ${esc(p.does)}</div>` : ""}
    ${c ? `<div class="fb ok">🛠️ <b>New in the Workshop:</b> ${c.icon} ${esc(c.name)}</div>` : ""}
    <div class="row" style="margin-top:14px"><button class="btn next">Yay! ▸</button></div>`);
  card.querySelector(".next").onclick = () => { closeModal(); if (p) setTool(taught.power); };
}

function residentCard(id) {
  const sp = B.byId[id], r = st.residents[id]; if (!sp || !r) return;
  if (r.legend) { legendInfo(id); return; }
  const home = r.hut != null ? "a cosy hut" : st.habitats[r.hab] ? "the " + HAB_BY_ID[st.habitats[r.hab].id].name : "the camp";
  const card = openModal(`<div class="critter">${art(id)}<div>${typeChip(sp.type)}<h2>${esc(sp.name)}${r.shiny ? " ✨" : ""}</h2><p>Lives at ${esc(home)}. ${"💛".repeat(Math.min(5, 1 + (r.hearts || 0)))}</p>
    ${B.byId[sp.evo] ? `<p class="tries">✨ ${Math.min(r.hearts || 0, EVOLVE_HEARTS)}/${EVOLVE_HEARTS} requests until it evolves</p>` : ""}
    ${POWER_FOR_TYPE[sp.type] ? `<p class="tries">Knows ${POWERS[POWER_FOR_TYPE[sp.type]].icon} ${POWERS[POWER_FOR_TYPE[sp.type]].name}</p>` : ""}</div></div>
    ${r.req && !visiting() ? `<div class="fb no">💬 “${esc(r.req.text)}”<br><small>Put it within 3 tiles of ${esc(sp.name)}’s home. Reward: ${REQUEST_REWARD} ✦</small></div>` : `<p class="say">“${esc(pickLine(sp))}”</p>`}
    <div class="row care" style="margin-top:12px">${visiting() ? "" : `<button class="btn pat">🤚 Pat</button><button class="btn snack">🍓 Snack <small>${SNACK_COST}✦</small></button>
      <button class="btn along">${me.companion === id ? "🏡 Go home" : "⭐ Take along"}</button>`}<button class="btn ghost next">Bye for now</button></div>`);
  card.querySelector(".next").onclick = closeModal; sfx.pop();
  const say = t => { const p = card.querySelector(".say") || card.querySelector(".fb"); if (p) { p.className = "say"; p.textContent = t; } };
  if (visiting()) return;
  card.querySelector(".pat").onclick = () => { world.cheer(id, "💛"); tone(880, 0.1, "sine", 0.06); tone(1175, 0.14, "sine", 0.05, 0.08); say(["Hee hee! That tickles!", "Mmm, I love pats!", "You’re my favourite!", "Again! Again!"][Math.floor(Math.random() * 4)]); };
  card.querySelector(".snack").onclick = () => {
    if (me.sparks < SNACK_COST) { toast("You need a spark for a snack."); sfx.no(); return; }
    me.sparks -= SNACK_COST; bumpSparks(); r.snacks = (r.snacks || 0) + 1; world.cheer(id, "😋"); sfx.pop(); persist();
    say(["Yum! Strawberries are the best!", "Crunchy! Thank you!", "My tummy is so happy!", "That was delicious!"][r.snacks % 4]);
  };
  card.querySelector(".along").onclick = () => { closeModal(); setCompanion(me.companion === id ? null : id); };
}
const LINES = ["I love it here!", "Did you know words can grow, just like flowers?", "The island feels brighter every day.", "Thanks for finding me a home!", "Let’s make this the best island ever!", "I practised my words today. Did you?", "Have you read the Lost Pages? They’re full of secrets.", "Keeper Wren says the guardians are only sleeping."];
const pickLine = sp => LINES[(sp.id.length + new Date().getMinutes()) % LINES.length];

function hutCard(h) {
  const taken = new Set(Object.keys(st.residents));
  const p = B.profile(); const choices = (p ? p.dex : profile.dex).filter(id => B.byId[id] && !taken.has(id) && !["mega", "legend"].includes(B.byId[id].type));
  if (!h.ready) { toast(`This hut needs ${2 - h.furniture} more furniture nearby (bench, rug, pot plant…).`); return; }
  if (!choices.length) { openModal(`<h2>🏠 A cosy hut</h2><p>Everyone in your Word Book already lives here! Catch more creatures in Word Wilds, or make habitats to meet new ones.</p>`); return; }
  const card = openModal(`<h2>🏠 Invite a friend</h2><p>This hut is ready! Who from your Word Book would like to live here? Every creature teaches its power when it moves in.</p>
    <div class="grid">${choices.slice(0, 60).map(id => { const sp = B.byId[id], pw = POWER_FOR_TYPE[sp.type];
      return `<button class="tile" data-id="${id}">${B.creatureSVG(id)}<b>${esc(sp.name)}</b><small>${esc((B.typeInfo[sp.type] || {}).name || sp.type)}${pw && !me.known.includes(pw) ? ` · teaches ${POWERS[pw].icon} ${POWERS[pw].name}` : ""}</small></button>`; }).join("")}</div>`);
  card.querySelectorAll(".tile").forEach(b => b.onclick = async () => {
    const sp = B.byId[b.dataset.id];
    const taught = I.moveIn(st, sp, { hut: h.i });
    await world.addResident(sp.id, h.i, false); world.burst(h.i, "heart", 30); sfx.fanfare();
    if (ui.host) ui.host.net.send("res", { id: sp.id, tile: h.i, shiny: false });
    persist(); welcomeCard(sp, taught, false); updateReady(); refreshHUD(); updateMarkers();
  });
}

// ---------- Keeper Wren and the story ----------
function wrenSays(text) { if (!$("#modal").hidden) return; openModal(`<div class="critter wren"><div class="art">${WREN_SVG}</div><div><span class="ribbon" style="--c:#E09B00">${esc(KEEPER)}</span><p class="say">${esc(fill(text))}</p></div></div><div class="row"><button class="btn next">OK ▸</button></div>`).querySelector(".next").onclick = closeModal; }
function wrenCard() {
  if (visiting()) { wrenSays(`Welcome to ${ui.visit.hostName}’s island! You can help by waking grey ground and building. You spend your own sparks, and your friend gets the thanks.`); return; }
  const ch = I.chapter(st);
  if (ch >= GUARDIANS.length) { wrenSays(CHAPTERS[8].woke); return; }
  const C2 = CHAPTERS[ch], first = !st.seen["ch" + ch], ready = I.chapterReady(st, ch);
  st.seen["ch" + ch] = true; persist(); updateMarkers();
  const gs = I.goals(st, ch);
  const card = openModal(`<div class="critter wren"><div class="art">${WREN_SVG}</div><div><span class="ribbon" style="--c:#E09B00">Chapter ${ch + 1} · ${ZONES[ch].icon} ${esc(ZONES[ch].name)}</span>
      <h2>${esc(C2.title)}</h2><p class="say">${esc(fill(ready ? C2.ready : first || !ch ? C2.start : C2.start))}</p></div></div>
    <div class="goals">${gs.map(g => `<div class="goal${g.done ? " done" : ""}"><i>${g.done ? "✔" : ""}</i>${esc(g.label)} <em>${g.id === "restore" ? `${Math.min(g.have, g.need)}%` : `${Math.min(g.have, g.need)}/${g.need}`}</em></div>`).join("")}</div>
    <div class="fb ok tip" hidden>💡 ${esc(C2.tip)}</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost tipb">💡 A tip, please</button><button class="btn next">Let’s go ▸</button></div>`);
  card.querySelector(".tipb").onclick = () => { card.querySelector(".tip").hidden = false; card.querySelector(".tipb").remove(); };
  card.querySelector(".next").onclick = closeModal;
  sfx.pop();
}

/** Reading a Lost Page: a passage, then a question about it. */
function pageCard(tile) {
  const it = st.items[tile]; if (!it || it.id !== "page") return;
  const P = PAGES[it.z][it.n];
  const card = openModal(`<div class="parch"><span class="ribbon" style="--c:#B0263A">📜 Lost Page · ${esc(ZONES[it.z].name)} ${it.n + 1}/3</span>
    <h2>${esc(P.t)}</h2><button class="speak" aria-label="Read the page aloud">🔊</button><p class="story">${esc(P.text)}</p></div>
    <div class="qbox"><p class="qtext"><b>${esc(P.q[0])}</b></p><div class="answers one">${shuffle(P.q.slice(1)).map((o, k) => `<button class="ans" data-v="${esc(o)}"><span class="k">${k + 1}</span><span>${esc(o)}</span></button>`).join("")}</div><div class="fbbox"></div></div>`, null, "page");
  card.querySelector(".speak").onclick = () => speak(P.t + ". " + P.text + " " + P.q[0]);
  if (readAloud()) setTimeout(() => speak(P.t + ". " + P.text + " " + P.q[0]), 300);
  card.querySelectorAll(".ans").forEach(b => b.onclick = () => {
    if (b.dataset.v !== P.q[1]) {
      b.disabled = true; b.classList.add("wrong"); sfx.wrong();
      const clue = extraHelp() && clueSentence(P.text, P.q[1]);
      if (clue) { card.querySelector(".story").innerHTML = esc(P.text).replace(esc(clue), `<mark class="clue">${esc(clue)}</mark>`); speak(clue); }
      card.querySelector(".fbbox").innerHTML = `<div class="fb no"><b>Not quite.</b> ${clue ? "Look at the bright sentence: the answer is in there!" : "Read the page again: the answer is in there!"}</div>`; return;
    }
    b.classList.add("right"); card.querySelectorAll(".ans").forEach(x => x.disabled = true); sfx.page();
    const got = I.collectPage(st, tile); world.syncItem(tile); world.burst(tile, "page", 30); bumpSparks();
    const n = I.pagesFound(st, got.z);
    card.querySelector(".fbbox").innerHTML = `<div class="fb ok"><b>Page saved! ✓</b> +${SPARKS_PER_PAGE} ✦ · ${n}/3 pages from ${esc(ZONES[got.z].name)}. It’s in your journal now.</div><div class="row" style="margin-top:10px"><button class="btn next">Keep exploring ▸</button></div>`;
    card.querySelector(".next").onclick = closeModal; card.querySelector(".next").focus();
    afterChange([tile]);
  });
}
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

// ---------- guardians and their trials ----------
function shrineCard(z) {
  const g = GUARDIANS[z], sp = B.byId[g.id];
  if (visiting()) { toast(`${sp ? sp.name : "A guardian"}’s shrine. ${st.awake[z] ? "It’s awake!" : "Still sleeping."}`); return; }
  if (st.awake[z]) { legendInfo(g.id); return; }
  const ready = I.chapterReady(st, z), tries = st.trials[z] || 0;
  const gs = I.zoneOpen(st, z) ? I.goals(st, z) : [];
  const card = openModal(`<div class="critter">${art(g.id, !ready)}<div><span class="ribbon" style="--c:${g.colour}">Guardian · ${esc(ZONES[z].name)}</span><h2>${ready ? esc(sp.name) : "A sleeping guardian"}</h2>
    <p>${ready ? `<b>${esc(g.title)}</b> is stirring. Answer <b>${g.trial[1]}</b> of ${g.trial[0]} <b>${esc(trialTopic(g))}</b> questions right to wake it.` : "It’s fast asleep, holding a chapter of the Great Lexicon. Finish this chapter’s goals and it will start to stir."}</p></div></div>
    ${ready ? "" : `<div class="goals">${gs.map(x => `<div class="goal${x.done ? " done" : ""}"><i>${x.done ? "✔" : ""}</i>${esc(x.label)} <em>${x.id === "restore" ? `${Math.min(x.have, x.need)}%` : `${Math.min(x.have, x.need)}/${x.need}`}</em></div>`).join("")}</div>`}
    <div class="row" style="margin-top:12px">${ready ? `<button class="btn next legendbtn">⚡ Begin the trial${tries ? ` (${TRIAL_RETRY_COST} ✦)` : ""}</button>` : ""}<button class="btn ghost close2">Not yet</button></div>`);
  card.querySelector(".close2").onclick = closeModal;
  const b = card.querySelector(".legendbtn"); if (b) b.onclick = () => startTrial(z);
}

const trialTopic = g => g.maths ? "Maths" : g.cat ? B.topicName(g.cat) : "Every topic";
async function startTrial(z) {
  const g = GUARDIANS[z], sp = B.byId[g.id], tries = st.trials[z] || 0;
  const retry = extraHelp() ? Math.ceil(TRIAL_RETRY_COST / 2) : TRIAL_RETRY_COST;
  if (tries && me.sparks < retry) { closeModal(); toast(`Gather ${retry} ✦ at the Spark Well, then try again. Practice makes you stronger!`); return; }
  if (tries) { me.sparks -= retry; bumpSparks(); }
  st.trials[z] = tries + 1; persist();
  closeModal(); ui.busy = true; ui.tool = "walk"; buildTray(); renderSubbar();
  document.body.classList.add("cine");
  const ex = extraHelp(), need = ex ? Math.max(2, g.trial[1] - 1) : g.trial[1], allowed = g.trial[0] - g.trial[1] + (ex ? 1 : 0), total = need + allowed;
  sfx.rumble(); world.trialStart(z, need); world.shake(900, 0.2);
  await sleep(1800);
  let right = 0, wrong = 0;
  const card = openModal(`<div class="trialhead"><div class="art">${B.creatureSVG(g.id)}</div><div><span class="ribbon" style="--c:${g.colour}">⚡ Guardian Trial · ${esc(trialTopic(g))}</span><h2>${esc(sp.name)}</h2><p class="say">${esc(TRIAL_LINES[g.id][0])}</p></div></div>
    <div class="trialbar"><span class="runes"></span><span class="courage"></span></div><div class="qbox"></div><div class="row" style="margin-top:12px"></div>`, null, "trial");
  const draw = () => {
    card.querySelector(".runes").innerHTML = `<b>Runes</b> ` + Array.from({ length: need }, (_, k) => `<i class="${k < right ? "gone" : ""}">◆</i>`).join("");
    card.querySelector(".courage").innerHTML = `<b>Courage</b> ` + Array.from({ length: allowed }, (_, k) => k < allowed - wrong ? "💛" : "🖤").join("");
  };
  draw();
  await nextBtn(card.querySelector(".row"), "I’m ready ▸");
  card.classList.add("go");
  while (right < need && wrong <= allowed - 0 && right + wrong < total) {
    const q = B.question(g.maths ? { maths: true } : g.cat ? { cat: g.cat } : {});
    const ok = await askInto(card.querySelector(".qbox"), q);
    if (ok) { world.trialHit(right); right++; sfx.rune(); } else { wrong++; world.trialMiss(); sfx.roar(); }
    draw();
    if (right >= need || wrong > allowed) break;
    await nextBtn(card.querySelector(".row"));
  }
  await sleep(900);
  closeModal();
  if (right >= need) await trialWon(z);
  else {
    world.trialEnd(false); document.body.classList.remove("cine"); world.focusOn(null); ui.busy = false;
    openModal(`<div class="critter">${art(g.id, true)}<div><h2>${esc(sp.name)} fell back asleep…</h2><p>Don’t worry: guardians are patient. Practise at the ✦ Spark Well, then try the trial again (it costs ${TRIAL_RETRY_COST} ✦ next time).</p></div></div><div class="row"><button class="btn next">OK</button></div>`).querySelector(".next").onclick = closeModal;
  }
}

async function trialWon(z) {
  const g = GUARDIANS[z], sp = B.byId[g.id];
  flash("#fff"); sfx.legend(); world.trialEnd(true);
  I.wakeGuardian(st, z); if (st !== me) me.known = st.known;
  const isNew = B.addToWordBook(g.id);
  persist();
  await sleep(900);
  if (!g.final) { toast(`🌟 ${sp.name} is awake!`, true); await world.flyLap(z); }
  else { world.wave(-1, I.SHRINES[z]); await sleep(2500); }
  document.body.classList.remove("cine"); world.focusOn(null); ui.busy = false;
  const P = LEGEND_POWERS[g.power];
  const card = openModal(`<div class="legendcard"><div class="halo" style="--c:${g.aura}"></div><div class="art big">${B.creatureSVG(g.id)}</div>
    <span class="ribbon" style="--c:${g.colour}">✦ Legendary guardian ✦</span><h2>${esc(sp.name)} is awake!</h2><p class="say">${esc(TRIAL_LINES[g.id][1])}</p>
    <div class="fb ok">${P.icon} <b>New legendary power: ${esc(P.name)}</b> · ${esc(P.does)}</div>
    <div class="fb ok">📖 <b>Chapter ${z + 1} of the Great Lexicon is home.</b>${isNew ? ` ${esc(sp.name)} joined your Word Book!` : ""}</div></div>
    <div class="row" style="margin-top:12px"><button class="btn next">${g.final ? "What happens now? ▸" : "Onward! ▸"}</button></div>`, null, "legend");
  card.querySelector(".next").onclick = () => {
    closeModal();
    if (g.final) { ending(); return; }
    const nz = z + 1;
    world.openZone(nz); refreshHUD(); updateReady(); updateMarkers(); sfx.fanfare();
    toast(`${ZONES[nz].icon} ${ZONES[nz].name} is waking up!`, true);
    setTimeout(() => wrenSays(CHAPTERS[z].woke), 1600);
    setTool(g.power);
  };
}
function legendInfo(id) {
  const g = GUARDIAN_BY_ID[id], sp = B.byId[id], P = LEGEND_POWERS[g.power];
  openModal(`<div class="legendcard"><div class="halo" style="--c:${g.aura}"></div><div class="art big">${B.creatureSVG(id)}</div><span class="ribbon" style="--c:${g.colour}">✦ Guardian of ${esc(ZONES[g.zone].name)} ✦</span>
    <h2>${esc(sp.name)}</h2><p><b>${esc(g.title)}</b></p><p>${esc(sp.desc)}</p><div class="fb ok">${P.icon} Teaches <b>${esc(P.name)}</b>: ${esc(P.does)}</div></div>`, null, "legend");
}
function ending() {
  let k = 0;
  const show = () => {
    const E = ENDING[k];
    const card = openModal(`<div class="legendcard"><div class="halo" style="--c:#FFFFFF"></div><h2>${esc(fill(E.h))}</h2><p class="say">${esc(fill(E.p))}</p></div><div class="row" style="margin-top:14px"><button class="btn next">${k < ENDING.length - 1 ? "Next ▸" : "Keep playing ▸"}</button></div>`, null, "legend");
    card.querySelector(".next").onclick = () => { if (++k < ENDING.length) { $("#modal").onclose = null; show(); } else { st.ended = true; persist(); closeModal(); } };
  };
  show();
}

// ---------- the journal ----------
function journal(tab = "story") {
  const tabs = { story: "📜 Story", habitats: "🌼 Habitats", residents: "💛 Residents", powers: "✨ Powers", fish: "🎣 Fish Log", island: "🗺️ Island" };
  let body = "";
  if (tab === "story") {
    const found = Object.keys(st.pages || {}).length;
    body = `<p class="tries">The Great Lexicon · ${found} of 24 Lost Pages found · ${st.awake.filter(Boolean).length} of 9 guardians awake</p>` + CHAPTERS.map((C2, z) => {
      const open = I.zoneOpen(st, z);
      const pages = z < 8 ? PAGES[z].map((P, n) => st.pages[I.pageKey(z, n)] ? `<details class="pg"><summary>📜 ${esc(P.t)}</summary><p>${esc(P.text)}</p></details>` : `<div class="pg missing">📜 ???</div>`).join("") : "";
      return `<div class="chapter${open ? "" : " locked"}"><b>${st.awake[z] ? "🌟" : open ? ZONES[z].icon : "☁️"} Chapter ${z + 1}: ${open ? esc(C2.title) : "???"}</b>${open ? pages : ""}</div>`;
    }).join("");
  } else if (tab === "habitats") {
    body = `<p class="tries">Make these to bring creatures to the island. You’ve found ${Object.keys(st.discovered).length} of ${HABITATS.length}.</p><div class="grid">${HABITATS.map(h => {
      const found = st.discovered[h.id], need = Object.entries(h.need).map(([k, v]) => `${v} ${k === "height" ? "high ground (level)" : k}`).join(", ");
      const where = h.zone ? ZONES[Z[h.zone]].name : "anywhere";
      return `<div class="tile${found ? "" : " unknown"}"><span class="ti">${found ? h.icon : "❔"}</span><b>${found ? esc(h.name) : "???"}</b><small>${found ? `Needs: ${esc(need)}` : `Hint: ${esc(h.hint)}`}<br>📍 ${esc(where)}</small></div>`; }).join("")}</div>`;
  } else if (tab === "residents") {
    const ids = Object.keys(st.residents);
    body = ids.length ? `<div class="grid">${ids.map(id => `<button class="tile${st.residents[id].legend ? " legendtile" : ""}" data-res="${id}">${B.creatureSVG(id)}<b>${esc(B.byId[id].name)}</b><small>${st.residents[id].legend ? "✦ Guardian" : esc((B.typeInfo[B.byId[id].type] || {}).name || "")}</small></button>`).join("")}</div>`
      : `<p>No one lives here yet. Make a habitat (try 4 flowers together!) and a creature will come to visit.</p>`;
  } else if (tab === "powers") {
    body = `<div class="grid">${POWER_ORDER.map(p => { const P = POWERS[p], k = me.known.includes(p);
      return `<div class="tile${k ? "" : " unknown"}"><span class="ti">${k ? P.icon : "🔒"}</span><b>${P.name}</b><small>${k ? esc(P.does) : `Learn it from a ${esc(P.type === "maths" ? "maths" : B.topicName(P.type))} creature.`} (${P.cost}✦+)</small></div>`; }).join("")}
      ${Object.entries(LEGEND_POWERS).map(([p, P]) => { const k = me.known.includes(p); return `<div class="tile legendtile${k ? "" : " unknown"}"><span class="ti">${k ? P.icon : "✦"}</span><b>${k ? esc(P.name) : "Legendary power"}</b><small>${k ? esc(P.does) : `A guardian will teach you this.`} (${P.cost}✦)</small></div>`; }).join("")}</div>`;
  } else if (tab === "fish") {
    const words = Object.entries(me.fish || {}).sort((a, b) => b[1] - a[1]);
    body = `<p class="tries">Tap any river or pond to fish for letter-fish words. ${words.length} different words caught${(me.fun.gold || 0) ? ` · 🌙 ${me.fun.gold} golden` : ""}.</p>` +
      (words.length ? `<div class="fishlog">${words.map(([w, n]) => `<span class="fw">🐟 <b>${esc(w)}</b>${n > 1 ? ` ×${n}` : ""}</span>`).join("")}</div>` : `<p>No fish yet! Walk to any water and tap it.</p>`);
  } else {
    body = `<p>Right answers here: <b>${me.stats.right}</b> · Best streak: <b>${me.stats.best}</b> · Things made: <b>${me.stats.built}</b> · Helped friends: <b>${me.stats.helped || 0}</b></p><div class="grid">${ZONES.map((z, k) => `<div class="tile${I.zoneOpen(st, k) ? "" : " unknown"}"><span class="ti">${I.zoneOpen(st, k) ? z.icon : "☁️"}</span><b>${esc(z.name)}</b><small>${I.zoneOpen(st, k) ? `${Math.round(I.zoneProgress(st, k) * 100)}% awake` : `Opens when the guardian before it wakes`}</small></div>`).join("")}</div>
      <h3>🧭 Help level</h3><p class="tries">Wildhaven gives extra help (read aloud, three choices, easier trials, letter hints) when answers have been tricky lately, and less when they’re easy. Right now: <b>${{ extra: "extra help", normal: "standard", stretch: "a bit harder" }[helpLevel()]}</b>.</p>
      <div class="tabs helpmode">${[["auto", "🧭 Automatic"], ["extra", "💡 Always extra help"], ["normal", "Standard"]].map(([k, v]) => `<button class="${(me.helpMode || "auto") === k ? "on" : ""}" data-help="${k}">${v}</button>`).join("")}</div>
      <h3>🖊️ Visitors’ Book</h3>${(st.visitors || []).length ? `<ul class="vbook">${st.visitors.slice(-12).reverse().map(v => `<li><b>${esc(v.name)}</b>: “${esc(v.msg)}”</li>`).join("")}</ul>` : `<p class="tries">No visitors yet. Open your island with the 👥 button so friends can come!</p>`}`;
  }
  const card = openModal(`<h2>📖 Island Journal</h2><div class="tabs" role="tablist">${Object.entries(tabs).map(([k, v]) => `<button role="tab" class="${k === tab ? "on" : ""}" data-tab="${k}" aria-selected="${k === tab}">${v}</button>`).join("")}</div>${body}`);
  card.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => journal(b.dataset.tab));
  card.querySelectorAll("[data-res]").forEach(b => b.onclick = () => residentCard(b.dataset.res));
  card.querySelectorAll("[data-help]").forEach(b => b.onclick = () => { me.helpMode = b.dataset.help; persist(); journal("island"); });
}

function intro() {
  const buddy = profile.buddy && B.byId[profile.buddy];
  let k = 0;
  const show = () => {
    const P = PROLOGUE[k];
    const card = openModal(`<div class="critter wren"><div class="art">${k === 0 || !buddy ? WREN_SVG : B.creatureSVG(buddy.id)}</div><div><span class="ribbon" style="--c:#E09B00">${esc(KEEPER)}</span><h2>${esc(fill(P.h))}</h2><p class="say">${esc(fill(P.p))}</p>
      ${k === PROLOGUE.length - 1 && buddy ? `<p>${esc(buddy.name)} came along to help. 💛</p>` : ""}</div></div><div class="row" style="margin-top:14px"><button class="btn next">${k < PROLOGUE.length - 1 ? "Next ▸" : "Let’s go! ▸"}</button></div>`,
      () => { st.intro = true; persist(); });
    card.querySelector(".next").onclick = () => { if (++k < PROLOGUE.length) { $("#modal").onclose = null; show(); } else { closeModal(); setTool("bloom"); setTimeout(() => wrenCard(), 600); } };
  };
  show();
}

// ---------- visiting friends ----------
function netMe() { return { pid: profile.id, name: profile.name, colour: profile.colour }; }
function visitPanel() {
  if (visiting()) { visitBar(); toast(`You’re visiting ${ui.visit.hostName}. Tap 🏫 to go home.`); return; }
  const h = ui.host;
  const card = openModal(`<h2>👥 Island visits</h2>
    ${h ? `<p>Your island is open! Friends join with this code:</p><div class="bigcode">${esc(h.code)}</div><p class="tries">${h.peers.length ? `Here now: ${h.peers.map(p => esc(p.name)).join(", ")}` : "Nobody here yet."}</p>
        <div class="row"><button class="btn ghost closeisle">🔒 Close my island</button><button class="btn next">OK</button></div>`
      : `<p>Open your island so classmates can visit, walk around with you and help wake it up. Or visit a friend’s island with their code.</p>
        <div class="row"><button class="btn openisle">🏝️ Open my island</button></div>
        <h3>Visit a friend</h3><div class="row"><input class="codein" maxlength="${VISIT.codeLength}" placeholder="CODE" aria-label="Island code" autocomplete="off" spellcheck="false"><button class="btn ink go">Visit ▸</button></div><p class="tries netmsg"></p>`}`);
  const m = card.querySelector(".netmsg");
  if (h) { card.querySelector(".closeisle").onclick = () => { h.net.leave(); for (const p of h.peers) world.removeRemote(p.pid); ui.host = null; closeModal(); toast("Your island is closed to visitors."); $("#hostchip").hidden = true; }; card.querySelector(".next").onclick = closeModal; return; }
  card.querySelector(".openisle").onclick = async () => {
    const cfg = useLocal() ? null : B.onlineConfig();
    if (!cfg && !useLocal()) { m.textContent = "Online play isn’t set up yet. Ask your teacher to add the online settings in Word Wilds (Teacher settings, Online)."; return; }
    m.textContent = "Opening…";
    try { await hostIsland(cleanCode(params.get("code")) || newCode(), cfg); closeModal(); visitPanel(); }
    catch (e) { m.textContent = "Couldn’t open your island. Check the internet connection, then try again."; }
  };
  const go = () => { const c = cleanCode(card.querySelector(".codein").value); if (c.length !== VISIT.codeLength) { m.textContent = `Island codes have ${VISIT.codeLength} letters and numbers.`; return; } persist(); location.href = `haven.html?visit=${c}${useLocal() ? "&net=local" : ""}`; };
  card.querySelector(".go").onclick = go; card.querySelector(".codein").onkeydown = e => { if (e.key === "Enter") go(); };
}

async function hostIsland(code, cfg) {
  const h = { code, peers: [], net: null, at: new Map(), chestAt: 0 };
  h.net = await joinIsland(code, { ...netMe(), role: "host" }, {
    onPeers: list => {
      const gone = h.peers.filter(p => !list.some(q => q.pid === p.pid)), came = list.filter(p => !h.peers.some(q => q.pid === p.pid));
      h.peers = list; gone.forEach(p => { world.removeRemote(p.pid); h.at.delete(p.pid); toast(`👋 ${p.name} went home.`); }); came.forEach(p => toast(`🏝️ ${p.name} is visiting!`, true));
      hostChip();
    },
    onMsg: m => hostMsg(h, m),
  }, cfg);
  ui.host = h; hostChip(); visitBar();
}
function hostChip() { const c = $("#hostchip"); if (!ui.host) { c.hidden = true; return; } c.hidden = false; c.innerHTML = `🏝️ Open · <b>${esc(ui.host.code)}</b> · ${ui.host.peers.length} 👥`; c.onclick = visitPanel; }
function snapshot() { return { island: I.pack(st), host: netMe() }; }
function hostMsg(h, m) {
  switch (m.type) {
    case "hello": h.net.send("snap", { ...snapshot(), at: world.player.userData.at }, m.from); world.setRemote(m.from, { name: m.name, colour: m.colour, tile: I.SPAWN }); break;
    case "pos": world.setRemote(m.from, { name: m.name, colour: m.colour, tile: m.tile }); h.at.set(m.from, m.tile); chestCheck(); break;
    case "emote": world.setRemote(m.from, { name: m.name, colour: m.colour, emote: m.emote }); break;
    // shortcut: the host trusts that a visitor paid for their gift; fine for one class, check balances if this ever goes public
    case "gift": st.sparks += VISIT.gift; bumpSparks(); persist(); sfx.fanfare(); toast(`🎁 ${m.name} gave you ${VISIT.gift} ✦!`, true); break;
    case "sign": { st.visitors = st.visitors || []; const msg = SIGN_LINES.includes(m.msg) ? m.msg : SIGN_LINES[0]; st.visitors.push({ name: String(m.name).slice(0, 20), colour: m.colour, msg, when: Date.now() }); persist(); toast(`🖊️ ${m.name} signed your Visitors’ Book!`); break; }
    case "act": {
      // a visitor wants to use a power: check it with the normal rules, but they pay with their own sparks
      const keep = st.sparks; st.sparks = Math.max(0, +m.sparks || 0);
      const r = m.power === "pickup" ? { ok: false, msg: "Visitors can’t pick things up." } : I.usePower(st, m.power, m.tile, { ...(m.opts || {}), from: m.at });
      st.sparks = keep;
      if (!r.ok) { h.net.send("actno", { msg: r.msg, id: m.id }, m.from); return; }
      showChange(r, m.tile);
      h.net.send("actok", { id: m.id, cost: r.cost, bonus: r.bonus, msg: r.msg }, m.from);
      toast(`💛 ${m.name} used ${ALL_POWERS[m.power]?.name || "a power"} on your island!`);
      afterChange(r.changed);
      break;
    }
  }
}
function broadcastTiles(changed) {
  const tiles = [...new Set(changed)].map(i => [i, st.surf[i], st.h[i], st.fade[i], st.items[i] || null]);
  ui.host.net.send("apply", { tiles, awake: st.awake });
}

async function visitBoot(code) {
  $("#bootMsg").innerHTML = `<span class="spin">✦</span><br>Sailing to island <b>${esc(code)}</b>…`;
  const cfg = useLocal() ? null : B.onlineConfig();
  if (!cfg && !useLocal()) { $("#bootMsg").innerHTML = `Online play isn’t set up yet. Ask your teacher to add the online settings in Word Wilds.<br><br><a class="btn" href="haven.html">Back to my island</a>`; return null; }
  let snap = null, resolveSnap;
  const got = new Promise(r => { resolveSnap = r; });
  const v = { code, net: null, host: null, hostName: "your friend", pending: new Map(), n: 0 };
  ui.visit = v;
  try {
    v.net = await joinIsland(code, { ...netMe(), role: "visitor" }, {
      onPeers: list => { if (v.host && !list.some(p => p.pid === v.host) && world) { toast(`🏠 ${v.hostName} closed their island.`, true); setTimeout(() => { location.href = "haven.html" + (useLocal() ? "?net=local" : ""); }, 2500); } else if (world) list.filter(p => p.pid !== v.host).forEach(p => world.setRemote(p.pid, { name: p.name, colour: p.colour, tile: I.SPAWN })); },
      onMsg: m => { if (m.type === "snap" && !snap) { snap = m; resolveSnap(m); } else if (world) visitorMsg(v, m); },
    }, cfg);
  } catch (e) { $("#bootMsg").innerHTML = `Couldn’t connect. Check the internet connection, then try again.<br><br><a class="btn" href="haven.html">Back to my island</a>`; return null; }
  v.net.send("hello", {});
  const timer = setTimeout(() => resolveSnap(null), 12000);
  const hello = setInterval(() => v.net.send("hello", {}), 3000);
  const s = await got; clearTimeout(timer); clearInterval(hello);
  if (!s) { v.net.leave(); $("#bootMsg").innerHTML = `Nobody has island <b>${esc(code)}</b> open right now. Check the code with your friend.<br><br><a class="btn" href="haven.html${useLocal() ? "?net=local" : ""}">Back to my island</a>`; return null; }
  v.host = s.from; v.hostName = s.host.name;
  const island = I.unpack(s.island); island.player = I.SPAWN;
  setTimeout(() => { world.setRemote(v.host, { name: s.host.name, colour: s.host.colour, tile: s.at }); }, 50);
  return island;
}
function visitorMsg(v, m) {
  switch (m.type) {
    case "pos": world.setRemote(m.from, { name: m.name, colour: m.colour, tile: m.tile }); break;
    case "emote": world.setRemote(m.from, { name: m.name, colour: m.colour, emote: m.emote }); break;
    case "apply": {
      for (const [i, s, h, f, it] of m.tiles) { st.surf[i] = s; st.h[i] = h; st.fade[i] = f; if (it) st.items[i] = it; else delete st.items[i]; world.syncItem(i); }
      if (m.awake) { m.awake.forEach((a, z) => { if (a && !st.awake[z]) { st.awake[z] = true; if (z + 1 < 9) world.openZone(z + 1); } }); }
      world.bounceTiles(m.tiles.map(t => t[0])); refreshHUD(); break;
    }
    case "res": if (m.old) world.removeResident(m.old); world.addResident(m.id, m.tile, m.shiny); break;
    case "chest": openChest(); break;
    case "actok": { const p = v.pending.get(m.id); v.pending.delete(m.id); me.sparks += (m.bonus || 0) - m.cost; me.stats.helped = (me.stats.helped || 0) + 1; me.stats.built++; bumpSparks(); persist(); if (m.msg) hint(m.msg); sfx.pop(); if (p) world.burst(p, ui.tool, 14); break; }
    case "actno": { v.pending.delete(m.id); toast(m.msg); sfx.no(); break; }
  }
}
function visitorAct(tile) {
  const v = ui.visit; if (ui.tool === "pickup") return;
  const cost = I.powerCost(ui.tool, tile, toolOpts());
  if (me.sparks < cost) { toast(`You need ${cost} ✦ for that. Tap Get Sparks to earn more!`); sfx.no(); return; }
  if (!me.known.includes(ui.tool) && ui.tool !== "craft") return;
  const id = ++v.n; v.pending.set(id, tile);
  v.net.send("act", { id, power: ui.tool, tile, opts: { down: ui.shapeDown, item: ui.craftItem, rot: ui.rot }, at: world.player.userData.at, sparks: me.sparks }, v.host);
}
/** The host checks the Friendship Chest's pads: two different explorers, one on each. */
function chestCheck() {
  const h = ui.host; if (!h || Date.now() - h.chestAt < VISIT.chestEveryMs) return;
  const on = [world.player.userData.at, ...h.at.values()];
  if (!I.CHEST_PADS.every(p => on.includes(p))) return;
  h.chestAt = Date.now(); h.net.send("chest", {}); openChest();
}
function openChest() {
  const c = st.items[I.CHEST]; if (!c) return;
  c.open = true; world.syncItem(I.CHEST); world.burst(I.CHEST, "heart", 40); sfx.fanfare();
  setTimeout(() => { c.open = false; world.syncItem(I.CHEST); }, 6000);
  const card = openModal(`<h2>🎁 The Friendship Chest opened!</h2><p>You stood on the pads together. Answer one question for <b>${VISIT.chestReward} sparks</b>!</p><div class="qbox"></div>`);
  askInto(card.querySelector(".qbox"), B.question()).then(ok => { if (ok) { me.sparks += VISIT.chestReward; bumpSparks(); persist(); toast(`+${VISIT.chestReward} ✦ from the Friendship Chest!`); } });
}
const SIGN_LINES = ["Your island is amazing!", "I love your creatures!", "Thanks for having me!", "Your flowers are beautiful!", "Best island ever!", "See you at school!"];
function visitBar() {
  const bar = $("#visitbar"); bar.hidden = false;
  const net = () => ui.host ? ui.host.net : ui.visit ? ui.visit.net : null;
  bar.innerHTML = ["👋", "💛", "⭐", "😂"].map(e => `<button class="chip" data-e="${e}" aria-label="Send ${e}">${e}</button>`).join("") + (visiting() ? `<button class="chip" data-gift="1">🎁 Give ${VISIT.gift} ✦</button><button class="chip" data-sign="1">🖊️ Sign book</button>` : "");
  bar.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { const n = net(); if (!n) return; n.send("emote", { emote: b.dataset.e }); world.playerEmote(b.dataset.e); });
  const gift = bar.querySelector("[data-gift]");
  if (gift) gift.onclick = () => {
    if (me.sparks < VISIT.gift) { toast(`You need ${VISIT.gift} ✦ to give a gift.`); sfx.no(); return; }
    me.sparks -= VISIT.gift; bumpSparks(); persist(); ui.visit.net.send("gift", {}, ui.visit.host); toast(`🎁 You gave ${ui.visit.hostName} ${VISIT.gift} ✦!`);
  };
  const s = bar.querySelector("[data-sign]");
  if (s) s.onclick = () => {
    const card = openModal(`<h2>🖊️ Sign ${esc(ui.visit.hostName)}’s Visitors’ Book</h2><div class="grid">${SIGN_LINES.map(l => `<button class="tile" data-l="${esc(l)}"><b>“${esc(l)}”</b></button>`).join("")}</div>`);
    card.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { ui.visit.net.send("sign", { msg: b.dataset.l }, ui.visit.host); closeModal(); toast("🖊️ You signed the Visitors’ Book!"); s.remove(); });
  };
}

// =====================================================================
// The fun stuff: word fishing, raft rides, caring for creatures,
// daily surprises, dress-up and postcards
// =====================================================================
const NEAR8 = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
/** The land tile beside some water that you can walk to (or null). */
function bankOf(tile) {
  const [x, z] = I.xz(tile), from = world.player.userData.at;
  for (const [dx, dz] of NEAR8) { const j = I.idx(x + dx, z + dz); if (j === from) return j; }
  for (const [dx, dz] of NEAR8) { const j = I.idx(x + dx, z + dz); if (I.walkable(st, j) && st.surf[j] !== S.WATER) { const p = I.findPath(st, from, j); if (p && p[p.length - 1] === j) return j; } }
  return null;
}

// ---------- 🎣 word fishing: hear a word, catch its letters in order ----------
function fishWord() {
  for (let k = 0; k < 6; k++) { let q = null; try { q = B.question({ cat: "spelling" }); } catch (e) {} if (q && /^[a-z]{3,8}$/i.test(q.a)) return { word: q.a.toLowerCase(), q }; }
  return { word: FISH_WORDS[Math.floor(Math.random() * FISH_WORDS.length)], q: null };
}
function fishCard() {
  const gold = world.night > 0.6 && Math.random() < 0.5, { word, q } = fishWord();
  const lvl = helpLevel(), decoys = shuffle([..."abcdefghilmnoprstuw"].filter(c => !word.includes(c))).slice(0, lvl === "extra" ? 0 : lvl === "stretch" ? 4 : word.length > 5 ? 2 : 3);
  const fish = shuffle([...word, ...decoys]);
  let at = 0, misses = 0;
  const card = openModal(`<h2>🎣 Word Fishing</h2><p class="tries">Tap 🔊 to hear the word, then catch the letter-fish <b>in order</b>.${gold ? " 🌙 <b>A golden word!</b>" : ""}</p>
    <div class="slots fishslots">${[...word].map(c => `<span class="slot${lvl === "extra" ? " ghost" : ""}" data-g="${esc(c)}"></span>`).join("")}</div>
    <div class="pond${gold ? " gold" : ""}">${fish.map((c, n) => `<button class="lfish" data-c="${esc(c)}" style="--x:${8 + (n % 4) * 23}%;--y:${14 + Math.floor(n / 4) * 38 + (n % 2) * 10}%;--d:${2.4 + Math.random() * 2}s;--dl:-${(Math.random() * 3).toFixed(2)}s;--sw:${(n % 2 ? -1 : 1) * (18 + Math.random() * 26)}px">${esc(c)}</button>`).join("")}<i class="ripple"></i><i class="ripple r2"></i></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost hear">🔊 Hear it</button><button class="btn ghost next">Stop fishing</button></div>`, null, "fishing");
  const hear = () => speak(word);
  card.querySelector(".hear").onclick = hear; card.querySelector(".next").onclick = closeModal; setTimeout(hear, 300);
  card.querySelectorAll(".lfish").forEach(b => b.onclick = () => {
    if (at >= word.length || b.disabled) return;
    if (b.dataset.c !== word[at]) { misses++; b.classList.remove("flee"); void b.offsetWidth; b.classList.add("flee"); sfx.no(); if (misses === 2) hint(`🎣 Listen again: the word is <b>${esc(word)}</b>. Next letter: <b>${esc(word[at])}</b>`); return; }
    b.disabled = true; b.classList.add("caught"); card.querySelectorAll(".fishslots .slot")[at].textContent = word[at]; tone(523 + at * 80, 0.1, "triangle", 0.06); at++;
    if (at < word.length) return;
    const n = gold ? GOLD_FISH_SPARKS : FISH_SPARKS; me.sparks += n; me.fish[word] = (me.fish[word] || 0) + 1; if (gold) me.fun.gold = (me.fun.gold || 0) + 1;
    if (q) try { B.record(q, misses <= 1); } catch (e) {}
    bumpSparks(); sfx.splash(); sfx.right(); persist(); checkUnlocks();
    world.burst(world.player.userData.at, "splash", 24);
    card.querySelector(".row").innerHTML = `<span class="fb ok" style="flex:1">${gold ? "🌟 A golden" : "🐟 You caught"} <b>${esc(word)}</b>! +${n} ✦</span><button class="btn again">Cast again ▸</button><button class="btn ghost next">Done</button>`;
    card.querySelector(".again").onclick = () => { closeModal(); fishCard(); }; card.querySelector(".next").onclick = closeModal;
  });
}

// ---------- 🛶 raft rides: float to the sea and pop the right bubbles ----------
async function raftRide(k) {
  if (visiting()) { toast("Rafts are only for riding on your own island (for now)!"); return; }
  const river = (st.rivers || [])[k]; if (!river || ui.busy) return;
  ui.busy = true; setTool("walk"); sfx.splash(); toast("🛶 All aboard! Pop the bubbles with the right words.", true);
  const bar = document.createElement("div"); bar.id = "raftbar"; document.body.appendChild(bar);
  let popped = 0, round = null;
  const KINDS = Object.keys(WORD_CLASSES);
  const newRound = () => {
    const kind = KINDS[Math.floor(Math.random() * KINDS.length)], other = KINDS.filter(x => x !== kind);
    const words = shuffle([...shuffle(WORD_CLASSES[kind]).slice(0, 2).map(w => [w, true]), ...other.map(o => [WORD_CLASSES[o][Math.floor(Math.random() * WORD_CLASSES[o].length)], false])]);
    round = kind;
    bar.innerHTML = `<div class="raftask paper"><span class="tape butter"></span>🫧 Pop the <b>${kind.toUpperCase()}</b>!</div>` + words.map(([w, ok], n) => `<button class="bubble" data-ok="${ok ? 1 : 0}" style="--x:${12 + n * 21}%;--dl:${n * 0.35}s">${esc(w)}</button>`).join("");
    speak(`Pop the ${kind}`);
    bar.querySelectorAll(".bubble").forEach(b => b.onclick = () => {
      if (b.classList.contains("pop")) return;
      if (b.dataset.ok === "1") { b.classList.add("pop"); popped++; me.sparks += RAFT_SPARKS; bumpSparks(); tone(880, 0.08, "sine", 0.07); tone(1320, 0.1, "sine", 0.05, 0.05); }
      else { b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope"); sfx.no(); hint(`🫧 “${esc(b.textContent)}” isn’t one of the ${round}.`); }
    });
  };
  newRound();
  const end = await world.ride(river, n => { if (n % 7 === 0) newRound(); });
  bar.remove();
  // step ashore by the end of the river
  const [x, z] = I.xz(end); let land = null;
  for (let r = 1; r <= 3 && land == null; r++) for (let dz = -r; dz <= r && land == null; dz++) for (let dx = -r; dx <= r; dx++) { const j = I.idx(x + dx, z + dz); if (I.walkable(st, j) && st.surf[j] !== S.WATER && I.isOpen(st, j)) { land = j; break; } }
  world.placePlayer(land != null ? land : I.SPAWN, land == null); st.player = world.player.userData.at;
  me.fun.rafts = (me.fun.rafts || 0) + 1; ui.busy = false; persist();
  sfx.fanfare(); toast(`🌊 Splash down! You popped ${popped} word bubble${popped === 1 ? "" : "s"} (+${popped * RAFT_SPARKS} ✦)`, true); checkUnlocks(); refreshHUD();
}

// ---------- 🐾 creatures: a companion that comes along and sniffs out secrets ----------
function setCompanion(id) {
  const old = me.companion;
  if (old && st.residents[old]) world.addResident(old, I.residentHome(st, old), st.residents[old].shiny);
  if (id) { world.removeResident(id); me.companion = id; world.setBuddy(id); toast(`⭐ ${B.byId[id].name} is coming with you! It can sniff out hidden caches and Lost Pages.`, true); }
  else { delete me.companion; const b = profile.buddy && B.byId[profile.buddy]; world.setBuddy(b ? b.id : null); if (old) toast(`🏡 ${B.byId[old].name} went home for a nap.`); }
  persist();
}
let lastSniff = 0;
function sniff(tile) {
  if (!me.companion || visiting() || performance.now() - lastSniff < 1500) return;
  lastSniff = performance.now(); ui.sniffed = ui.sniffed || new Set();
  const [px, pz] = I.xz(tile); let best = null, bd = SNIFF_RANGE + 1;
  for (const [k, it] of Object.entries(st.items)) {
    if (it.id !== "cache" && !(it.id === "page" && I.pageVisible(st, +k))) continue;
    if (ui.sniffed.has(+k)) continue;
    const [x, z] = I.xz(+k), d = Math.max(Math.abs(x - px), Math.abs(z - pz)); if (d < bd) { bd = d; best = +k; }
  }
  if (best == null) return;
  ui.sniffed.add(best);
  const [bx, bz] = I.xz(best), dx = bx - px, dz = bz - pz;
  const dir = `${dz < -Math.abs(dx) / 2 ? "north" : dz > Math.abs(dx) / 2 ? "south" : ""}${Math.abs(dx) > Math.abs(dz) / 2 ? (dz && Math.abs(dz) > Math.abs(dx) / 2 ? "-" : "") + (dx > 0 ? "east" : "west") : ""}`;
  if (world.buddy) { world.emote(world.buddy, "❗"); world.buddy.userData.hop = performance.now(); }
  tone(740, 0.08, "square", 0.04); tone(988, 0.1, "square", 0.04, 0.1);
  hint(`🐾 <b>${esc(B.byId[me.companion].name)}</b> sniffs ${st.items[best].id === "cache" ? "a hidden spark cache" : "a Lost Page"} to the <b>${dir}</b>! (about ${bd} steps)`);
}

// ---------- 🌠 daily surprises: the same one for the whole class, from the date ----------
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function todaysEvent() {
  const p = params.get("event"); if (EVENTS[p]) return p;
  let h = 7; for (const c of dayKey()) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  const keys = Object.keys(EVENTS); return keys[((h ^ (h >>> 7)) >>> 0) % keys.length];
}
function openLand(near, rmin, rmax) {
  const [x0, z0] = I.xz(near);
  for (let t = 0; t < 300; t++) {
    const a = Math.random() * Math.PI * 2, r = rmin + Math.random() * (rmax - rmin), j = I.idx(Math.round(x0 + Math.cos(a) * r), Math.round(z0 + Math.sin(a) * r));
    if (j >= 0 && j < st.surf.length && I.walkable(st, j) && !st.items[j] && st.surf[j] !== S.WATER && I.isOpen(st, j) && !I.isSky(j) && !ui.stars.has(j)) { const p = I.findPath(st, world.player.userData.at, j); if (p && p[p.length - 1] === j) return j; }
  }
  return null;
}
async function startEvent() {
  ui.event = todaysEvent(); ui.stars = new Map(); const E = EVENTS[ui.event], done = me.fun.done[dayKey() + ui.event];
  const chip = $("#eventchip"); chip.hidden = false; chip.innerHTML = `${E.icon} <b>${esc(E.name)}</b>`; chip.onclick = () => hint(`${E.icon} <b>Today on Wildhaven: ${esc(E.name)}</b> · ${esc(E.text)}`);
  setTimeout(() => { if ($("#modal").hidden) toast(`${E.icon} Today on Wildhaven: ${E.name}! ${E.text}`, true); }, st.intro ? 2500 : 60000);
  if (ui.event === "rainbow") world.setRainbow(true);
  if (ui.event === "meteor") {
    world.meteors = true; let n = 0;
    setInterval(() => { if (world.night < 0.45 || ui.stars.size >= 3 || ui.busy) return; const j = openLand(world.player.userData.at, 3, 9); if (j == null) return; const key = "star" + n++; ui.stars.set(j, key); world.addFun(key, j, world.fallenStar()); tone(1400, 0.3, "sine", 0.03); }, 5000);
  }
  if (ui.event === "merchant") {
    const j = [[4, 2], [-4, 2], [4, 3], [-4, 3], [3, 4]].map(([dx, dz]) => I.idx(I.xz(I.SPAWN)[0] + dx, I.xz(I.SPAWN)[1] + dz)).find(t => I.walkable(st, t) && !st.items[t]);
    if (j != null) { const sp = B.species.filter(s => s.stage === 1 || !s.stage); ui.merchantId = sp[[...dayKey()].reduce((a, c) => a + c.charCodeAt(0), 0) % sp.length].id; ui.merchant = j; world.addFun("merchant", j, await world.merchantStall(ui.merchantId)); updateMarkers(); }
  }
  if (ui.event === "baby" && !done) {
    const j = openLand(I.SPAWN, 14, 26); if (j == null) return;
    const kids = B.species.filter(s => B.byId[s.evo] && (s.rarity || 1) <= 2); const sp = kids[Math.floor(Math.random() * kids.length)];
    ui.baby = { id: sp.id, tile: j }; world.addFun("baby", j, await world.makeCreature(sp.id, false, 0.6)); updateMarkers();
  }
}
/** Taps on surprise things. Returns true when the tap was used. */
function funTap(tile) {
  if (!ui.stars) return false;
  const near1 = t => near(t, tile, 1);
  for (const [j, key] of ui.stars) if (near1(j)) {
    goThen(j, () => { if (!ui.stars.has(j)) return; ui.stars.delete(j); world.removeFun(key); world.burst(j, "glow", 28); me.sparks += STAR_SPARKS; me.fun.stars = (me.fun.stars || 0) + 1; bumpSparks(); sfx.page(); toast(`🌠 A fallen star! +${STAR_SPARKS} ✦`); persist(); checkUnlocks(); }, true);
    return true;
  }
  if (ui.merchant != null && near1(ui.merchant)) { goThen(ui.merchant, merchantCard); return true; }
  if (ui.baby && ui.baby.tile != null && near1(ui.baby.tile)) {
    const b = ui.baby;
    goThen(b.tile, () => { world.removeFun("baby"); world.setBaby(b.id); b.tile = null; updateMarkers(); sfx.pop(); toast(`🍼 The baby ${B.byId[b.id].name} is following you! Walk it home to camp ⛺`, true); });
    return true;
  }
  return false;
}
function funStep(tile) {
  sniff(tile);
  const b = ui.baby;
  if (b && b.tile == null && near(tile, I.SPAWN, 3)) {
    ui.baby = null; world.setBaby(null); me.fun.done[dayKey() + "baby"] = true; me.sparks += BABY_SPARKS; bumpSparks();
    try { B.addToWordBook(b.id); } catch (e) {}
    sfx.fanfare(); flash("#FFF3C4"); world.burst(tile, "heart", 30);
    openModal(`<div class="critter">${art(b.id)}<div><h2>Home safe! 🍼</h2><p>The baby ${esc(B.byId[b.id].name)} found its family at camp. Thank you!</p><p class="tries">+${BABY_SPARKS} ✦ · ${esc(B.byId[b.id].name)} is now in your Word Book!</p></div></div><div class="row"><button class="btn next">Yay! ▸</button></div>`).querySelector(".next").onclick = closeModal;
    persist();
  }
}
function merchantCard() {
  const sp = B.byId[ui.merchantId];
  const card = openModal(`<div class="critter">${art(ui.merchantId)}<div><span class="ribbon" style="--c:#E8463A">🎪 Travelling Merchant</span><h2>${esc(sp.name)}’s Stall</h2><p class="say">“Rare plans from far-off islands! Buy one and you can craft it forever.”</p></div></div>
    <div class="grid shop">${RARE_ITEMS.map(id => { const it = ITEMS[id], own = me.rare[id]; return `<button class="tile${own ? " owned" : ""}" data-id="${id}" ${own ? "disabled" : ""}><span class="ti">${it.icon}</span><b>${esc(it.name)}</b><small>${own ? "✓ In your Workshop" : `${RARE_PRICE} ✦ for the plan`}</small></button>`; }).join("")}</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost next">Bye!</button></div>`);
  card.querySelector(".next").onclick = closeModal;
  card.querySelectorAll("[data-id]").forEach(b => b.onclick = () => {
    if (me.sparks < RARE_PRICE) { toast(`You need ${RARE_PRICE} ✦. Try the Spark Well!`); sfx.no(); return; }
    me.sparks -= RARE_PRICE; me.rare[b.dataset.id] = true; bumpSparks(); sfx.fanfare(); persist(); renderSubbar();
    toast(`${ITEMS[b.dataset.id].icon} You can now craft the ${ITEMS[b.dataset.id].name} in your 🛠️ Workshop!`, true); merchantCard();
  });
}

// ---------- 👒 dress-up, postcards and Keeper Wren's star rating ----------
function counts() {
  return { pages: Object.keys(me.pages || {}).length, fish: Object.values(me.fish || {}).reduce((a, b) => a + b, 0), rafts: me.fun.rafts || 0, stars: me.fun.stars || 0,
    guardians: me.awake.filter(Boolean).length, caches: Object.keys(me.caches || {}).length, residents: Object.keys(me.residents || {}).length };
}
const unlocked = (x, c = counts()) => !x.need || c[x.need[0]] >= x.need[1];
function checkUnlocks() {
  const c = counts(), got = me.fun.got = me.fun.got || {};
  for (const x of [...HATS, ...BAGS]) if (x.need && !got[x.id] && unlocked(x, c)) { got[x.id] = true; setTimeout(() => toast(`👒 New in your wardrobe: ${x.icon || "🎒"} ${x.name || x.id + " bag"}!`, true), 1600); }
}
function dressUp() { const bag = BAGS.find(b => b.id === me.outfit.bag); world.setOutfit({ hat: me.outfit.hat, bagCol: bag && bag.col }); }
function wrenRating() {
  const c = counts(), decor = Object.values(me.items).filter(it => ITEMS[it.id] && ITEMS[it.id].craft).length;
  const pts = c.guardians * 0.35 + Math.min(1.2, c.residents * 0.15) + Math.min(1, decor * 0.05) + Math.min(0.8, Object.keys(me.discovered || {}).length * 0.1) + Math.min(0.6, c.fish * 0.05);
  const stars = Math.max(1, Math.min(5, 1 + Math.floor(pts)));
  return { stars, says: ["", "A brave start! Every great island begins with one flower.", "It’s coming along nicely. The creatures are starting to talk about it!", "What a lovely island! I’d happily read a book here.", "A wonderful island! The guardians must be proud.", "The finest island on all of Wildhaven. Simply magical!"][stars] };
}
function wardrobe() {
  if (visiting()) { toast("Dress up on your own island, then come back to show off!"); return; }
  const c = counts(), R = wrenRating();
  const card = openModal(`<h2>👒 Wardrobe</h2>
    <h3>Hats</h3><div class="grid wardrobe">${HATS.map(h => { const ok = unlocked(h, c), on = (me.outfit.hat || "cap") === h.id; return `<button class="tile${on ? " on" : ""}${ok ? "" : " unknown"}" data-hat="${h.id}" ${ok ? "" : "disabled"}><span class="ti">${ok ? h.icon : "🔒"}</span><b>${esc(h.name)}</b>${ok ? "" : `<small>${esc(h.need[2])} (${Math.min(c[h.need[0]], h.need[1])}/${h.need[1]})</small>`}</button>`; }).join("")}</div>
    <h3>Backpack</h3><div class="swatches">${BAGS.map(b => { const ok = unlocked(b, c), on = (me.outfit.bag || "orange") === b.id; return `<button class="sw${on ? " on" : ""}" style="--c:${b.col}" data-bag="${b.id}" ${ok ? "" : "disabled"} title="${ok ? b.id : esc(b.need[2])}" aria-label="${ok ? b.id + " backpack" : "Locked: " + esc(b.need[2])}">${ok ? "" : "🔒"}</button>`; }).join("")}</div>
    <div class="wrenrate"><div class="art">${WREN_SVG}</div><div><span class="ribbon" style="--c:#E09B00">${esc(KEEPER)}’s star rating</span><div class="stars" aria-label="${R.stars} out of 5 stars">${"★".repeat(R.stars)}<i>${"★".repeat(5 - R.stars)}</i></div><p class="say">“${esc(R.says)}”</p></div></div>
    <div class="row" style="margin-top:12px"><button class="btn photo">📷 Take a postcard</button><button class="btn ghost next">Done</button></div>`, null, "wardrobecard");
  card.querySelector(".next").onclick = closeModal; card.querySelector(".photo").onclick = () => { closeModal(); photoMode(); };
  card.querySelectorAll("[data-hat]").forEach(b => b.onclick = () => { me.outfit.hat = b.dataset.hat; dressUp(); world.playerEmote("✨"); sfx.pop(); persist(); wardrobe(); });
  card.querySelectorAll("[data-bag]").forEach(b => b.onclick = () => { me.outfit.bag = b.dataset.bag; dressUp(); sfx.pop(); persist(); wardrobe(); });
}
function photoMode() {
  document.body.classList.add("photo");
  const bar = document.createElement("div"); bar.id = "photobar";
  bar.innerHTML = `<span>📷 Drag to turn the view, pinch or scroll to zoom.</span><button class="btn snap">📸 Snap!</button><button class="btn ghost cancel">✕</button>`;
  document.body.appendChild(bar);
  const done = () => { bar.remove(); document.body.classList.remove("photo"); };
  bar.querySelector(".cancel").onclick = done;
  bar.querySelector(".snap").onclick = () => {
    world.r.render(world.scene, world.camera); const shot = world.r.domElement.toDataURL("image/jpeg", 0.92);
    flash("#fff"); tone(1200, 0.05, "square", 0.05); tone(600, 0.08, "square", 0.04, 0.05); done();
    postcard(shot).then(url => {
      const card = openModal(`<h2>📮 Your postcard</h2><img class="postcard" src="${url}" alt="A postcard of ${esc(profile.name)}’s Wildhaven"><div class="row" style="margin-top:12px"><a class="btn" download="wildhaven-postcard.png" href="${url}">💾 Save it</a><button class="btn ghost again">📷 Another</button><button class="btn ghost next">Done</button></div>`, null, "wardrobecard");
      card.querySelector(".next").onclick = closeModal; card.querySelector(".again").onclick = () => { closeModal(); photoMode(); };
    });
  };
}
async function postcard(shot) {
  const img = new Image(); img.src = shot; await img.decode();
  const W = 1400, H = 960, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  try { await document.fonts.load("800 60px 'Baloo 2'"); } catch (e) {}
  g.fillStyle = "#FFF6E6"; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(140,100,60,.08)"; for (let y = 0; y < H; y += 9) for (let x = (y / 9) % 2 * 4; x < W; x += 9) g.fillRect(x, y, 1.6, 1.6);
  // airmail stripes
  for (let x = -40; x < W + 40; x += 56) { g.fillStyle = (x / 56) % 2 ? "#E8463A" : "#3F6FD8"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 28, 0); g.lineTo(x + 8, 22); g.lineTo(x - 20, 22); g.fill(); g.beginPath(); g.moveTo(x, H); g.lineTo(x + 28, H); g.lineTo(x + 8, H - 22); g.lineTo(x - 20, H - 22); g.fill(); }
  // the photo, slightly tilted, with a white border
  const pw = 1000, ph = Math.round(pw * img.height / img.width) > 640 ? 640 : Math.round(pw * img.height / img.width);
  g.save(); g.translate(70 + pw / 2, 80 + ph / 2); g.rotate(-0.025); g.shadowColor = "rgba(60,30,10,.35)"; g.shadowBlur = 24; g.shadowOffsetY = 10;
  g.fillStyle = "#fff"; g.fillRect(-pw / 2 - 18, -ph / 2 - 18, pw + 36, ph + 36); g.shadowColor = "transparent";
  const sr = img.width / img.height, dr = pw / ph; let sx = 0, sy = 0, sw = img.width, sh = img.height; if (sr > dr) { sw = img.height * dr; sx = (img.width - sw) / 2; } else { sh = img.width / dr; sy = (img.height - sh) / 2; }
  g.drawImage(img, sx, sy, sw, sh, -pw / 2, -ph / 2, pw, ph); g.restore();
  // the stamp
  g.save(); g.translate(1230, 170); g.rotate(0.08); g.fillStyle = "#fff"; g.fillRect(-95, -115, 190, 230); g.strokeStyle = "#E8463A"; g.setLineDash([10, 7]); g.lineWidth = 5; g.strokeRect(-82, -102, 164, 204); g.setLineDash([]);
  g.font = "110px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🏝️", 0, -10); g.fillStyle = "#2B2140"; g.font = "800 26px 'Baloo 2', sans-serif"; g.fillText("WILDHAVEN", 0, 78); g.restore();
  // greeting
  const R = wrenRating();
  g.fillStyle = "#2B2140"; g.textAlign = "left"; g.textBaseline = "alphabetic";
  const title = `Greetings from ${profile.name}’s Wildhaven!`; let fs = 66; do { g.font = `800 ${fs}px 'Baloo 2', sans-serif`; fs -= 2; } while (g.measureText(title).width > 1260 && fs > 30);
  g.fillText(title, 70, ph + 190);
  g.font = "700 30px 'Atkinson Hyperlegible', sans-serif"; g.fillStyle = "#5A4E6E";
  const c2 = counts(); g.fillText(`${c2.guardians} guardians awake · ${c2.residents} creature friends · ${Object.keys(me.fish).length} fish words · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, 74, ph + 240);
  g.textAlign = "center"; g.font = "700 22px 'Atkinson Hyperlegible', sans-serif"; g.fillStyle = "#5A4E6E"; g.fillText(`${KEEPER}’s rating`, 1235, 370);
  g.font = "800 44px sans-serif"; for (let k = 0; k < 5; k++) { g.fillStyle = k < R.stars ? "#FFC63A" : "#E3D3B8"; g.fillText("★", 1235 + (k - 2) * 42, 420); }
  g.font = "italic 700 22px 'Atkinson Hyperlegible', sans-serif"; g.fillStyle = "#2B2140";
  { const words = `“${R.says}”`.split(" "); let line = "", y = 470; for (const w of words) { if (g.measureText(line + w).width > 230) { g.fillText(line.trim(), 1235, y); line = ""; y += 28; } line += w + " "; } g.fillText(line.trim(), 1235, y); }
  g.textAlign = "left";
  return c.toDataURL("image/png");
}

// =====================================================================
// Adapting to each explorer: more help when answers have been tricky, a bit more stretch when easy
// =====================================================================
let skillCache = null, skillAt = 0;
function mainSkill() { if (!skillCache || performance.now() - skillAt > 60000) { try { skillCache = B.skill(); } catch (e) { skillCache = null; } skillAt = performance.now(); } return skillCache; }
/** "extra", "normal" or "stretch", from the explorer's recent answers (a teacher can fix it in the journal). */
function helpLevel() {
  if (me.helpMode === "extra" || me.helpMode === "normal") return me.helpMode;
  let h = me.stats.recent || [];
  if (h.length < HELP.minAnswers) { const s = mainSkill(); if (s && s.hist.length >= HELP.minAnswers) h = s.hist; }
  if (h.length < HELP.minAnswers) return "normal";
  const acc = h.reduce((a, b) => a + b, 0) / h.length;
  return acc < HELP.extraBelow ? "extra" : acc >= HELP.stretchFrom && h.length >= HELP.stretchMinAnswers ? "stretch" : "normal";
}
const extraHelp = () => helpLevel() === "extra";
const readAloud = () => extraHelp() || !!(mainSkill() || {}).autoRead;
/** The sentence of a Lost Page that holds the answer: the one sharing the most of the answer's words. */
const STOP = new Set(["the", "and", "was", "were", "with", "for", "that", "this", "they", "them", "she", "her", "his", "had", "has", "have", "one", "all", "but", "not", "are", "you", "its", "into", "from", "word", "words"]);
function clueSentence(text, answer) {
  const sens = text.match(/[^.!?]+[.!?]+["”’]?/g) || [text], lows = sens.map(x => x.toLowerCase());
  const words = (answer.toLowerCase().match(/[a-z']{3,}/g) || []).filter(w => !STOP.has(w));
  let best = null, bn = 0;   // rarer, longer words count for more
  sens.forEach((sen, k) => { const n = words.reduce((a, w) => a + (lows[k].includes(w) ? w.length / lows.filter(l => l.includes(w)).length : 0), 0); if (n > bn) { bn = n; best = sen.trim(); } });
  return best;
}

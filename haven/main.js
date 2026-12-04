// Wildhaven: the game. Connects the main game (bridge.js), the island rules (island.js)
// and the 3D world (world.js), and runs the paper UI around them.

import { connect } from "./bridge.js";
import { World } from "./world.js";
import { POWERS, POWER_ORDER, POWER_FOR_TYPE, ITEMS, CRAFT_ORDER, HABITATS, HAB_BY_ID, HEARTS, SPARKS_PER_RIGHT, ZONES, UNLOCK_AT, N } from "./data.js";
import * as I from "./island.js";

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

let B, st, world, profile;
const ui = { tool: "walk", craftItem: null, shapeDown: false, rot: 0, pending: null, sound: localStorage.getItem("wordwilds:haven:sound") !== "off" };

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
  st = I.load(profile.id) || I.newIsland();
  // your buddy’s type power comes with you
  const buddy = profile.buddy && B.byId[profile.buddy];
  if (buddy) { const p = POWER_FOR_TYPE[buddy.type]; if (p && !st.known.includes(p)) st.known.push(p); }
  world = new World($("#scene"), st, {
    colour: profile.colour,
    svgFor: (id, shiny) => B.creatureSVG(id, shiny),
    onTap, onHover, onArrive, onFrame,
  });
  if (buddy) await world.setBuddy(buddy.id);
  for (const id of Object.keys(st.residents)) if (B.byId[id]) await world.addResident(id, I.residentHome(st, id), st.residents[id].shiny);
  for (const [k, h] of st.habitats.entries()) if (h.sight) await world.setSighting(k, I.idx(h.x, h.z), h.sight.sp);
  world.start();
  ["#where", "#topright", "#tray", "#getSparks"].forEach(s => $(s).hidden = false);
  buildTray(); refreshHUD(); updateMarkers();
  $("#btnJournal").onclick = () => journal();
  $("#btnBack").onclick = () => { persist(); location.href = "index.html"; };
  $("#btnSound").onclick = () => { ui.sound = !ui.sound; localStorage.setItem("wordwilds:haven:sound", ui.sound ? "on" : "off"); $("#btnSound").textContent = ui.sound ? "🔊" : "🔇"; };
  $("#btnSound").textContent = ui.sound ? "🔊" : "🔇";
  $("#getSparks").onclick = () => sparkCard();
  document.addEventListener("keydown", onKey);
  setInterval(persist, 15000);
  setInterval(() => { const id = I.maybeRequest(st); if (id) { updateMarkers(); toast(`💬 ${B.byId[id].name} has a request!`); } }, 75000);
  window.addEventListener("pagehide", persist);
  $("#boot").remove();
  if (!st.intro) intro();
  window.__haven = { st, world, B, act: doAction, pick: setTool };   // for the automated tests
}

function persist() { if (st && profile) I.store(profile.id, st); }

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
  right: () => [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.18, "triangle", 0.07, k * 0.07)),
  wrong: () => { tone(330, 0.18, "sine", 0.06); tone(262, 0.25, "sine", 0.06, 0.12); },
  no: () => tone(200, 0.12, "square", 0.03),
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, k) => tone(f, 0.22, "triangle", 0.07, k * 0.1)),
  splash: () => { tone(880, 0.08, "sine", 0.05); tone(440, 0.2, "sine", 0.05, 0.04); },
};

// ---------- HUD ----------
function refreshHUD() {
  $("#sparkN").textContent = st.sparks;
  const z = I.ZONE[world.player.userData.at] ?? 0;
  $("#zoneIcon").textContent = ZONES[z].icon; $("#zoneName").textContent = ZONES[z].name;
  const pct = Math.round(I.islandProgress(st) * 100);
  $("#meter").style.width = pct + "%"; $("#meter").parentElement.setAttribute("aria-valuenow", pct);
  const zp = Math.round(I.zoneProgress(st, z) * 100);
  $("#meterText").textContent = `Island ${pct}% awake · ${ZONES[z].name} ${zp}%`;
  buildTray();
}
function bumpSparks() { const s = $("#sparks"); s.classList.remove("bump"); void s.offsetWidth; s.classList.add("bump"); $("#sparkN").textContent = st.sparks; }

function buildTray() {
  const tray = $("#tray");
  const tools = [{ id: "walk", icon: "👣", name: "Walk", c: "#2B2140" }];
  for (const p of POWER_ORDER) tools.push({ id: p, icon: POWERS[p].icon, name: POWERS[p].name, cost: POWERS[p].cost, c: POWERS[p].colour, locked: !st.known.includes(p) });
  tools.push({ sep: true }, { id: "craft", icon: "🛠️", name: "Craft", c: "#B07A4A" }, { id: "pickup", icon: "✋", name: "Pick up", c: "#5A4E6E" });
  tray.innerHTML = tools.map((t, k) => t.sep ? `<span class="sep"></span>` :
    `<button class="tool${ui.tool === t.id ? " on" : ""}${t.locked ? " locked" : ""}" data-tool="${t.id}" style="--c:${t.c};--r:${((k * 37) % 5 - 2) * 0.8}deg" aria-pressed="${ui.tool === t.id}" aria-label="${esc(t.name)}${t.locked ? " (not learnt yet)" : ""}">
      <span class="ic">${t.icon}</span><span class="nm">${esc(t.name)}</span>${t.cost && !t.locked ? `<span class="cost">${t.cost}✦</span>` : ""}</button>`).join("");
  tray.querySelectorAll(".tool").forEach(b => b.onclick = () => setTool(b.dataset.tool));
}

function setTool(id) {
  if (POWERS[id] && !st.known.includes(id)) {
    const t = POWERS[id].type, typeName = t === "maths" ? "maths" : B.topicName(t);
    sfx.no(); hint(`🔒 <b>${POWERS[id].name}</b> is taught by ${esc(typeName)} creatures. Build a habitat they like, or invite one from your Word Book to a cosy hut.`);
    return;
  }
  ui.tool = ui.tool === id && id !== "walk" ? "walk" : id;
  sfx.pop(); buildTray(); renderSubbar(); showToolHint();
}
function showToolHint() {
  const t = ui.tool;
  if (t === "walk") hint(`<b>👣 Walk</b> · Tap the island to walk. Tap the ✦ Spark Well, signs, creatures and huts to see what they do.`);
  else if (t === "craft") hint(ui.craftItem ? `<b>${ITEMS[ui.craftItem].icon} ${ITEMS[ui.craftItem].name}</b> · ${ITEMS[ui.craftItem].cost}✦ · Tap an empty spot to place it.` : `<b>🛠️ Craft</b> · Choose something to make, then tap where it goes.`);
  else if (t === "pickup") hint(`<b>✋ Pick up</b> · Tap something you placed to put it away. It’s free, but you don’t get the sparks back.`);
  else hint(`<b>${POWERS[t].icon} ${POWERS[t].name}</b> · ${POWERS[t].cost}✦ each · ${POWERS[t].does}`);
}
function renderSubbar() {
  const sb = $("#subbar");
  if (ui.tool === "shape") {
    sb.hidden = false;
    sb.innerHTML = `<button class="chip${!ui.shapeDown ? " on" : ""}" data-v="up">⬆️ Raise</button><button class="chip${ui.shapeDown ? " on" : ""}" data-v="down">⬇️ Lower</button>`;
    sb.querySelectorAll(".chip").forEach(b => b.onclick = () => { ui.shapeDown = b.dataset.v === "down"; renderSubbar(); });
  } else if (ui.tool === "craft") {
    sb.hidden = false;
    sb.innerHTML = CRAFT_ORDER.map((id, k) => { const open = k < st.craftOpen, it = ITEMS[id];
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

// ---------- tapping the island ----------
function near(a, b, r) { const [ax, az] = I.xz(a), [bx, bz] = I.xz(b); return Math.max(Math.abs(ax - bx), Math.abs(az - bz)) <= r; }

function onHover(tile) {
  if (tile == null || ui.tool === "walk") { world.showCursor(tile, null); return; }
  world.showCursor(tile, dryRun(tile).ok);
}
function dryRun(tile) {
  if (ui.tool === "pickup") return { ok: !!st.items[tile] };
  if (ui.tool === "craft" && !ui.craftItem) return { ok: false };
  const copy = { ...st, surf: st.surf.slice(), h: st.h.slice(), items: Object.fromEntries(Object.entries(st.items).map(([k, v]) => [k, { ...v }])), stats: { ...st.stats } };
  return I.usePower(copy, ui.tool, tile, toolOpts());
}
const toolOpts = () => ({ down: ui.shapeDown, item: ui.craftItem, rot: ui.rot });

async function onTap(hit) {
  if (!$("#modal").hidden) return;
  if (hit.kind === "sighting") { const h = st.habitats[hit.key]; if (h) goThen(I.idx(h.x, h.z), () => befriend(hit.key)); return; }
  if (hit.kind === "resident") { residentCard(hit.id); return; }
  const tile = hit.tile, it = st.items[tile];
  if (ui.tool === "walk") {
    if (it && it.id === "sparkwell") return goThen(tile, () => sparkCard());
    if (it && it.id === "sign" && it.text) { toast(`🪧 “${it.text}”`); }
    if (it && it.id === "tent") return goThen(tile, () => journal());
    if (it && it.id === "hut") { const r = I.readyHuts(st).find(h => h.i === tile); if (r) return goThen(tile, () => hutCard(r)); const who = Object.entries(st.residents).find(([, v]) => v.hut === tile); if (who) return residentCard(who[0]); }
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
function goThen(tile, fn) {
  if (near(world.player.userData.at, tile, 1) && !world.walking) { fn(); return; }
  ui.pending = fn;
  if (!walkTo(tile)) { ui.pending = null; fn(); }
}
function onArrive() { refreshHUD(); const f = ui.pending; ui.pending = null; if (f) f(); }

async function doAction(tile) {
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
  world.bounceTiles(r.changed); r.changed.forEach(i => world.syncItem(i));
  world.burst(tile, r.fx, r.changed.length > 3 ? 34 : 18);
  if (r.changed.length > 3) r.changed.slice(1).forEach((i, k) => setTimeout(() => world.burst(i, "bloom", 4), k * 30));
  (r.fx === "splash" ? sfx.splash : sfx.pop)();
  if (r.msg) hint(r.msg);
  bumpSparks();
  afterChange(r.changed);
}

async function afterChange() {
  for (const z of I.checkZones(st)) {
    world.openZone(z); sfx.fanfare();
    toast(`${ZONES[z].icon} ${ZONES[z].name} is waking up!`, true);
    setTimeout(() => hint(`<b>${ZONES[z].icon} ${ZONES[z].name}</b> · ${ZONES[z].hint}`), 1200);
  }
  for (const h of I.scanHabitats(st)) {
    const hab = HAB_BY_ID[h.id]; sfx.fanfare();
    toast(`${hab.icon} You made a ${hab.name}!`, true);
    setTimeout(() => toast("Something is rustling nearby… ✨"), 1400);
  }
  for (const h of I.spawnVisitors(st, B.species)) await world.setSighting(st.habitats.indexOf(h), I.idx(h.x, h.z), h.sight.sp);
  // habitats that were taken apart lose their visitor
  st.habitats.forEach((h, k) => { if (!h.sight) world.clearSighting(k); });
  for (const id of I.checkRequests(st)) { st.sparks += 4; bumpSparks(); sfx.right(); toast(`💛 ${B.byId[id].name} loves it! +4 ✦`); }
  refreshHUD(); updateMarkers(); persist();
}

// ---------- markers over the world (requests, ready huts) ----------
let markerEls = [];
function updateMarkers() {
  markerEls.forEach(m => m.el.remove()); markerEls = [];
  for (const [id, r] of Object.entries(st.residents)) {
    if (!r.req) continue;
    const el = document.createElement("button"); el.className = "mark"; el.textContent = "💬 " + (ITEMS[r.req.item]?.icon || "❓");
    el.setAttribute("aria-label", `${B.byId[id].name} has a request`); el.onclick = () => residentCard(id);
    $("#markers").appendChild(el); markerEls.push({ el, resident: id });
  }
  for (const h of I.readyHuts(st)) {
    if (!h.ready) continue;
    const el = document.createElement("button"); el.className = "mark hut"; el.textContent = "🏠 Invite!";
    el.setAttribute("aria-label", "This hut is ready. Invite a creature."); el.onclick = () => goThen(h.i, () => hutCard(h));
    $("#markers").appendChild(el); markerEls.push({ el, tile: h.i });
  }
}
function onFrame() {
  for (const m of markerEls) {
    let p;
    if (m.resident) { const o = world.residentObjs.get(m.resident); if (!o) continue; p = o.position.clone(); p.y += 1.55; }
    else { p = world.worldOf(m.tile); p.y += 1.5; }
    const s = world.screenOf(p);
    if (!s) { m.el.style.display = "none"; continue; }
    m.el.style.display = ""; m.el.style.left = s.x + "px"; m.el.style.top = s.y + "px";
  }
}

// ---------- keyboard ----------
function onKey(e) {
  if (!$("#modal").hidden) {
    if (e.key === "Escape") closeModal();
    const n = "1234".indexOf(e.key); if (n >= 0) { const b = $("#modal").querySelectorAll(".ans:not([disabled])")[n]; if (b) b.click(); }
    if (e.key === "Enter") { const b = $("#modal .btn.next"); if (b) b.click(); }
    return;
  }
  const dirs = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
  if (dirs[e.key] && !world.walking) {
    // move relative to the camera, so “up” is always away from you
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
function openModal(html, onClose) {
  const m = $("#modal"); m.innerHTML = `<div class="card paper" role="dialog" aria-modal="true"><span class="tape butter"></span><button class="x" aria-label="Close">✕</button>${html}</div>`;
  m.hidden = false; m.onclose = onClose;
  m.querySelector(".x").onclick = closeModal;
  m.onclick = e => { if (e.target === m) closeModal(); };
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
  return new Promise(resolve => {
    const opts = [q.a, ...q.w].sort(() => Math.random() - 0.5);
    const topic = B.topicName(q.cat), col = (B.typeInfo[q.cat] || {}).color || "#3F6FD8";
    box.innerHTML = `<div class="qmeta"><span class="ribbon" style="--c:${col}">${esc(topic)} ${"★".repeat(q.stars || 0)}</span>
      <button class="speak" aria-label="Read the question aloud">🔊</button></div>
      ${q.review ? `<p class="tries">🔁 You missed this one before. Have another go!</p>` : ""}
      <div class="qtext">${fmtQ(q.q)}</div>
      <div class="answers${opts.some(o => o.length > 26) ? " one" : ""}">${opts.map((o, k) => `<button class="ans" data-k="${k}"><span class="k">${k + 1}</span><span>${esc(o)}</span></button>`).join("")}</div>
      <div class="fbbox"></div>`;
    box.querySelector(".speak").onclick = () => speak(q.q + ". " + opts.join(", "));
    box.querySelectorAll(".ans").forEach(b => b.onclick = () => {
      const pick = opts[+b.dataset.k], ok = pick === q.a;
      box.querySelectorAll(".ans").forEach(x => { x.disabled = true; const v = opts[+x.dataset.k]; if (v === q.a) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
      const up = B.record(q, ok);
      (ok ? sfx.right : sfx.wrong)();
      box.querySelector(".fbbox").innerHTML = ok
        ? `<div class="fb ok"><b>Yes! ✓</b> ${esc(q.why || "")}${up ? `<br>⭐ You levelled up in ${esc(B.topicName(up.cat))}!` : ""}</div>`
        : `<div class="fb no"><b>Not quite.</b> The answer is <b>${esc(q.a)}</b>. ${esc(q.why || "")}</div>`;
      resolve(ok);
    });
    const first = box.querySelector(".ans"); if (first) first.focus({ preventScroll: true });
  });
}

// the Spark Well: answer questions for sparks
async function sparkCard() {
  const card = openModal(`<h2>✦ The Spark Well</h2><p class="tries">Every right answer gives you <b>${SPARKS_PER_RIGHT} sparks</b>. Get three in a row for a bonus!</p><div class="qbox"></div><div class="row" style="margin-top:14px"><span class="streak"></span></div>`);
  const box = card.querySelector(".qbox"), row = card.querySelector(".row");
  const one = async () => {
    const q = B.question({ maths: st.zonesOpen[3] && Math.random() < 0.3 });
    row.innerHTML = `<span class="streak">${st.stats.streak >= 2 ? `🔥 ${st.stats.streak} in a row` : ""}</span>`;
    const ok = await askInto(box, q);
    st.stats.asked++;
    if (ok) {
      st.stats.right++; st.stats.streak++; st.stats.best = Math.max(st.stats.best, st.stats.streak);
      const bonus = st.stats.streak % 3 === 0 ? 2 : 0; st.sparks += SPARKS_PER_RIGHT + bonus; bumpSparks();
      toast(`+${SPARKS_PER_RIGHT + bonus} ✦${bonus ? " (streak bonus!)" : ""}`);
    } else st.stats.streak = 0;
    persist();
    row.innerHTML = `<button class="btn next">Another question ▸</button><button class="btn ghost done">Back to the island</button><span class="streak">${st.stats.streak >= 2 ? `🔥 ${st.stats.streak} in a row` : ""}</span>`;
    row.querySelector(".next").onclick = one; row.querySelector(".done").onclick = closeModal;
    row.querySelector(".next").focus({ preventScroll: true });
  };
  one();
}

// befriending a visitor
async function befriend(key) {
  const h = st.habitats[key]; if (!h || !h.sight) return;
  const sp = B.byId[h.sight.sp], hab = HAB_BY_ID[h.id];
  const [need, tries] = HEARTS[sp.rarity] || [2, 3];
  const card = openModal(`<div class="critter">${art(sp.id, true)}<div><span class="ribbon" style="--c:#2B2140">${hab.icon} ${esc(hab.name)}</span><h2>Who’s that?</h2>
    <p>A shy creature came to see your ${esc(hab.name.toLowerCase())}. Answer <b>${need}</b> questions right to make friends!</p></div></div>
    <div class="row"><button class="btn next">Let’s try! ▸</button></div>`);
  card.querySelector(".next").onclick = async () => {
    let got = 0, used = 0;
    card.innerHTML = `<span class="tape butter"></span><div class="critter">${art(sp.id, true)}<div><div class="hearts" aria-live="polite"></div><div class="tries"></div></div></div><div class="qbox"></div><div class="row" style="margin-top:14px"></div>`;
    const draw = () => { card.querySelector(".hearts").textContent = "💛".repeat(got) + "🤍".repeat(need - got); card.querySelector(".tries").textContent = `${tries - used} ${tries - used === 1 ? "try" : "tries"} left`; };
    draw();
    while (got < need && used < tries) {
      const cat = POWER_FOR_TYPE[sp.type] && !["mfacts", "mplace", "mfrac", "mmeasure", "mshape", "mpattern"].includes(sp.type) ? sp.type : null;
      const q = B.question(cat ? { cat } : { maths: I.ZONE[I.idx(h.x, h.z)] === 3 || sp.type.startsWith("m") });
      const ok = await askInto(card.querySelector(".qbox"), q);
      used++; if (ok) got++; st.stats.asked++; if (ok) st.stats.right++;
      draw();
      if (got < need && used < tries) {
        await new Promise(r => { const row = card.querySelector(".row"); row.innerHTML = `<button class="btn next">Next question ▸</button>`; const b = row.querySelector(".next"); b.focus({ preventScroll: true }); b.onclick = () => { row.innerHTML = ""; r(); }; });
      }
    }
    await sleep(700);
    if (got >= need) {
      const taught = I.moveIn(st, sp, { hab: key, shiny: h.sight.shiny });
      h.res.push(sp.id); h.sight = null; world.clearSighting(key);
      await world.addResident(sp.id, I.idx(h.x, h.z), st.residents[sp.id].shiny);
      world.burst(I.idx(h.x, h.z), "heart", 30); sfx.fanfare();
      const isNew = B.addToWordBook(sp.id);
      welcomeCard(sp, taught, isNew);
      for (const v of I.spawnVisitors(st, B.species)) await world.setSighting(st.habitats.indexOf(v), I.idx(v.x, v.z), v.sight.sp);
      persist(); refreshHUD(); updateMarkers();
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
  card.querySelector(".next").onclick = () => { closeModal(); if (p) { setTool(taught.power); } };
}

function residentCard(id) {
  const sp = B.byId[id], r = st.residents[id]; if (!sp || !r) return;
  const home = r.hut != null ? "a cosy hut" : st.habitats[r.hab] ? "the " + HAB_BY_ID[st.habitats[r.hab].id].name : "the camp";
  const card = openModal(`<div class="critter">${art(id)}<div>${typeChip(sp.type)}<h2>${esc(sp.name)}${r.shiny ? " ✨" : ""}</h2><p>Lives at ${esc(home)}. ${"💛".repeat(Math.min(5, 1 + (r.hearts || 0)))}</p>
    ${POWER_FOR_TYPE[sp.type] ? `<p class="tries">Knows ${POWERS[POWER_FOR_TYPE[sp.type]].icon} ${POWERS[POWER_FOR_TYPE[sp.type]].name}</p>` : ""}</div></div>
    ${r.req ? `<div class="fb no">💬 “${esc(r.req.text)}”<br><small>Put it within 3 tiles of ${esc(sp.name)}’s home. Reward: 4 ✦</small></div>` : `<p>“${esc(pickLine(sp))}”</p>`}
    <div class="row" style="margin-top:12px"><button class="btn ghost next">Bye for now</button></div>`);
  card.querySelector(".next").onclick = closeModal; sfx.pop();
}
const LINES = ["I love it here!", "Did you know words can grow, just like flowers?", "The island feels brighter every day.", "Thanks for finding me a home!", "Let’s make this the best island ever!", "I practised my words today. Did you?"];
const pickLine = sp => LINES[(sp.id.length + new Date().getMinutes()) % LINES.length];

function hutCard(h) {
  const taken = new Set(Object.keys(st.residents));
  const p = B.profile(); const choices = (p ? p.dex : profile.dex).filter(id => B.byId[id] && !taken.has(id) && B.byId[id].type !== "mega");
  if (!h.ready) { toast(`This hut needs ${2 - h.furniture} more furniture nearby (bench, rug, pot plant…).`); return; }
  if (!choices.length) { openModal(`<h2>🏠 A cosy hut</h2><p>Everyone in your Word Book already lives here! Catch more creatures in Word Wilds, or make habitats to meet new ones.</p>`); return; }
  const card = openModal(`<h2>🏠 Invite a friend</h2><p>This hut is ready! Who from your Word Book would like to live here? Every creature teaches its power when it moves in.</p>
    <div class="grid">${choices.slice(0, 60).map(id => { const sp = B.byId[id], pw = POWER_FOR_TYPE[sp.type];
      return `<button class="tile" data-id="${id}">${B.creatureSVG(id)}<b>${esc(sp.name)}</b><small>${esc((B.typeInfo[sp.type] || {}).name || sp.type)}${pw && !st.known.includes(pw) ? ` · teaches ${POWERS[pw].icon} ${POWERS[pw].name}` : ""}</small></button>`; }).join("")}</div>`);
  card.querySelectorAll(".tile").forEach(b => b.onclick = async () => {
    const sp = B.byId[b.dataset.id];
    const taught = I.moveIn(st, sp, { hut: h.i });
    await world.addResident(sp.id, h.i, false); world.burst(h.i, "heart", 30); sfx.fanfare();
    persist(); welcomeCard(sp, taught, false); refreshHUD(); updateMarkers();
  });
}

function journal(tab = "habitats") {
  const tabs = { habitats: "🌼 Habitats", residents: "💛 Residents", powers: "✨ Powers", island: "🗺️ Island" };
  let body = "";
  if (tab === "habitats") {
    body = `<p class="tries">Make these to bring creatures to the island. You’ve found ${Object.keys(st.discovered).length} of ${HABITATS.length}.</p><div class="grid">${HABITATS.map(h => {
      const found = st.discovered[h.id], need = Object.entries(h.need).map(([k, v]) => `${v} ${k === "height" ? "high ground (level)" : k}`).join(", ");
      return `<div class="tile${found ? "" : " unknown"}"><span class="ti">${found ? h.icon : "❔"}</span><b>${found ? esc(h.name) : "???"}</b><small>${found ? `Needs: ${esc(need)}` : `Hint: ${esc(h.hint)}`}</small></div>`; }).join("")}</div>`;
  } else if (tab === "residents") {
    const ids = Object.keys(st.residents);
    body = ids.length ? `<div class="grid">${ids.map(id => `<button class="tile" data-res="${id}">${B.creatureSVG(id)}<b>${esc(B.byId[id].name)}</b><small>${esc((B.typeInfo[B.byId[id].type] || {}).name || "")}</small></button>`).join("")}</div>`
      : `<p>No one lives here yet. Make a habitat (try 4 flowers together!) and a creature will come to visit.</p>`;
  } else if (tab === "powers") {
    body = `<div class="grid">${POWER_ORDER.map(p => { const P = POWERS[p], k = st.known.includes(p);
      return `<div class="tile${k ? "" : " unknown"}"><span class="ti">${k ? P.icon : "🔒"}</span><b>${P.name}</b><small>${k ? esc(P.does) : `Learn it from a ${esc(P.type === "maths" ? "maths" : B.topicName(P.type))} creature.`} (${P.cost}✦)</small></div>`; }).join("")}</div>`;
  } else {
    body = `<p>Right answers here: <b>${st.stats.right}</b> · Best streak: <b>${st.stats.best}</b> · Things made: <b>${st.stats.built}</b></p><div class="grid">${ZONES.map((z, k) => `<div class="tile${st.zonesOpen[k] ? "" : " unknown"}"><span class="ti">${st.zonesOpen[k] ? z.icon : "☁️"}</span><b>${esc(z.name)}</b><small>${st.zonesOpen[k] ? `${Math.round(I.zoneProgress(st, k) * 100)}% awake` : `Opens when ${esc(ZONES[k - 1].name)} is ${Math.round(UNLOCK_AT * 100)}% awake`}</small></div>`).join("")}</div>`;
  }
  const card = openModal(`<h2>📖 Island Journal</h2><div class="tabs" role="tablist">${Object.entries(tabs).map(([k, v]) => `<button role="tab" class="${k === tab ? "on" : ""}" data-tab="${k}" aria-selected="${k === tab}">${v}</button>`).join("")}</div>${body}`);
  card.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => journal(b.dataset.tab));
  card.querySelectorAll("[data-res]").forEach(b => b.onclick = () => residentCard(b.dataset.res));
}

function intro() {
  const buddy = profile.buddy && B.byId[profile.buddy];
  const pages = [
    `<h2>Welcome to Wildhaven, ${esc(profile.name)}!</h2><p>This little island used to be full of colour, words and creatures. Then <b>the Hush</b> came, and everything went quiet and grey.</p>`,
    `<h2>Every right answer helps</h2><p>Answer questions at the <b>✦ Spark Well</b> to earn <b>Word Sparks</b>. Spend them on powers that bring the island back to life.</p><p>Start with <b>🌸 Bloom</b>: tap grey ground to make it green, and tap green grass to grow flowers.</p>`,
    `<h2>Make homes, meet friends</h2><p>The right mix of things makes a <b>habitat</b>. Try <b>4 flowers close together</b>! A creature will come to visit. Answer questions to make friends, and it will teach you a new power.</p>${buddy ? `<p>${esc(buddy.name)} came along to help. 💛</p>` : ""}`,
  ];
  let k = 0;
  const show = () => {
    const card = openModal(`${k === 0 && buddy ? `<div class="critter">${art(buddy.id)}<div>${pages[0]}</div></div>` : pages[k]}<div class="row" style="margin-top:14px"><button class="btn next">${k < pages.length - 1 ? "Next ▸" : "Let’s go! ▸"}</button></div>`,
      () => { st.intro = true; persist(); });
    card.querySelector(".next").onclick = () => { if (++k < pages.length) { $("#modal").onclose = null; show(); } else { closeModal(); setTool("bloom"); } };
  };
  show();
}

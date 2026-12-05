// The bridge to the main game.
//
// Wildhaven loads index.html in a hidden frame and borrows its own code: the
// creature list and drawings, the adaptive question bank, the teacher's topic
// settings and each player's Word Book. Nothing is copied, so whatever changes
// in index.html shows up here automatically.
//
// It needs a web server (GitHub Pages, or `npm run dev`): a page opened
// straight from disk cannot read another file's code.

const TOPIC_NAMES = { custom: "Teacher’s question" };
const MATH_TYPES = ["mfacts", "mplace", "mfrac", "mmeasure", "mshape", "mpattern"];

export async function connect() {
  const frame = document.createElement("iframe");
  frame.src = "index.html";
  frame.title = "Word Wilds (hidden helper)";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = "position:absolute;width:1px;height:1px;left:-9999px;border:0;opacity:0";
  document.body.appendChild(frame);
  await new Promise((ok, fail) => {
    frame.onload = ok;
    setTimeout(() => fail(new Error("Word Wilds took too long to load")), 30000);
  });
  const w = frame.contentWindow;
  let run;
  try {
    run = code => w.eval(code);
    run("typeof SPECIES_LIST");
  } catch (e) {
    throw new Error("Wildhaven must be opened from the game’s web address, not from a file on this computer.");
  }
  if (run("typeof SPECIES_LIST") !== "object") throw new Error("This copy of Word Wilds is missing its creature list.");
  // keep the hidden copy quiet
  try { run(`try { if (typeof setMusic === "function") setMusic(null); } catch (e) {}`); } catch (e) {}

  const species = run(`SPECIES_LIST.map(s => ({ id: s.id, name: s.name, type: s.type, arch: s.arch, stage: s.stage, rarity: s.rarity, evo: s.evo || null, desc: s.desc || "" }))`);
  const typeInfo = run(`JSON.parse(JSON.stringify(TYPE_INFO))`);
  Object.assign(TOPIC_NAMES, run(`JSON.parse(JSON.stringify(TOPIC_SHORT))`));
  const svgCache = new Map();

  const api = {
    species,
    byId: Object.fromEntries(species.map(s => [s.id, s])),
    typeInfo,
    topicName: cat => TOPIC_NAMES[cat] || "Question",

    /** The player who is signed in to Word Wilds on this device, or null. */
    profile() {
      return run(`(() => {
        const id = store.get("activeProfile", null); if (!id) return null;
        const p = profiles().find(x => x.id === id); const s = store.get("save:" + id, null);
        if (!p || !s) return null;
        return { id, name: p.name || s.name || "Explorer", colour: p.colour || s.colour || "blue",
          buddy: s.buddy || s.starter || null, dex: Object.keys(s.dex || s.team || {}), team: Object.keys(s.team || {}) };
      })()`);
    },

    /** How the player is doing in the main game: recent right (1) / wrong (0) answers, their topic levels, and the teacher's read-aloud setting. */
    skill() {
      return run(`(() => { try {
        const cats = Object.values(prog.cats || {}), seen = cats.filter(c => c.n > 0);
        return { hist: cats.flatMap(c => c.hist || []), lvl: seen.length ? seen.reduce((a, c) => a + c.lvl, 0) / seen.length : 1, autoRead: !!settings.autoRead };
      } catch (e) { return null; } })()`);
    },

    creatureSVG(id, shiny = false) {
      const k = id + (shiny ? "*" : "");
      if (!svgCache.has(k)) svgCache.set(k, run(`creatureSVG(SPECIES[${JSON.stringify(id)}], { shiny: ${shiny} })`));
      return svgCache.get(k);
    },

    /** The next question, chosen the way the main game chooses: adaptive, weak topics first, the teacher's topics only. */
    question(opts = {}) {
      return run(`(() => {
        const o = ${JSON.stringify(opts)};
        let q = null;
        if (o.maths && typeof mathQ === "function") { try { q = nextQ({ cat: pick(mathCats()) }); } catch (e) { q = null; } }
        if (!q) q = nextQ(o.cat ? { cat: o.cat } : {});
        const lvl = q.cat !== "custom" && typeof topicState === "function" ? starsFor(topicState(q.cat).lvl) : 0;
        return { id: q.id, cat: q.cat, q: q.q, a: q.a, w: (q.w || []).slice(0, 3), why: q.why || "", review: !!q.review, stars: lvl };
      })()`);
    },

    /** Records the answer in the player's own progress, so the teacher dashboard and the adaptive levels see it. */
    record(q, ok) {
      return run(`(() => {
        const q = ${JSON.stringify({ id: q.id, cat: q.cat, q: q.q, a: q.a, w: q.w })};
        const full = (typeof BYID !== "undefined" && BYID[q.id]) || q;
        const up = recordAnswer(full, ${ok ? "true" : "false"});
        return up ? { cat: up.cat, stars: up.stars } : null;
      })()`);
    },

    /** Adds a creature befriended in Wildhaven to the player's Word Book. */
    addToWordBook(id) {
      return run(`(() => {
        const id = ${JSON.stringify(id)};
        const pid = store.get("activeProfile", null); if (!pid || !SPECIES[id]) return false;
        const s = store.get("save:" + pid, null); if (!s) return false;
        s.dex = s.dex || {}; s.team = s.team || {}; s.seen = s.seen || {};
        const isNew = !s.dex[id];
        const ent = s.team[id] || (s.team[id] = { n: 0, xp: 0, shiny: false });
        ent.n = (ent.n || 0) + 1; if (ent.exp == null) ent.exp = expForLv(5);
        s.dex[id] = true; s.seen[id] = true; s.caught = (s.caught || 0) + 1;
        store.set("save:" + pid, s);
        if (typeof save !== "undefined" && save && store.get("activeProfile", null) === pid) save = s;
        return isNew;
      })()`);
    },

    /** The class's online settings (from online-config.js or the teacher settings), or null. */
    onlineConfig() {
      return run(`(() => { try { const c = netCfg(); return c ? { u: c.u, k: c.k } : null; } catch (e) { return null; } })()`);
    },

    mathTypes: MATH_TYPES,
  };
  return api;
}

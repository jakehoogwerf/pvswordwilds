// Visiting friends’ islands.
//
// The island’s owner (the host) opens it with a short code; friends join with the code.
// The host’s game is in charge: a visitor asks to use a power, the host checks it with the
// same rules as always and tells everyone what changed. Nothing is stored online: it uses
// Supabase Realtime “broadcast” and “presence”, like the main game’s rooms.
//
// With ?net=local in the address, it uses the browser’s BroadcastChannel instead, so two
// tabs on one computer can visit each other (used by the automated tests).

import { VISIT } from "./data.js";

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: VISIT.codeLength }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
export const cleanCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, VISIT.codeLength);
export const useLocal = () => new URLSearchParams(location.search).get("net") === "local";

let SB_LOAD = null;
function loadSupabase() {
  if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
  if (!SB_LOAD) SB_LOAD = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
    s.onload = () => window.supabase ? res(window.supabase) : rej(new Error("load"));
    s.onerror = () => { SB_LOAD = null; rej(new Error("load")); };
    document.head.appendChild(s);
  });
  return SB_LOAD;
}

/**
 * Joins the room for an island code.
 * me: { pid, name, colour, role } · onMsg(msg) gets every message meant for me · onPeers(list) when people come and go.
 * cfg: { u, k } Supabase settings (ignored in local mode).
 * Resolves to { send(type, data, to), peers(), leave() }.
 */
export async function joinIsland(code, me, { onMsg, onPeers }, cfg) {
  const room = "wildhaven-" + code;
  const wrap = (type, data, to) => ({ ...data, type, to: to || null, from: me.pid, name: me.name, colour: me.colour });
  const forMe = m => m && m.from !== me.pid && (!m.to || m.to === me.pid);
  if (useLocal() || !cfg) {
    if (!useLocal()) throw new Error("offline");
    // ----- one computer, several tabs -----
    const bc = new BroadcastChannel(room), seen = new Map();
    const peers = () => [...seen.values()].filter(p => Date.now() - p.t < 15000).map(p => p.info);
    const beat = () => bc.postMessage({ hb: { ...me, t: Date.now() } });
    bc.onmessage = e => {
      const d = e.data || {};
      if (d.hb) { const isNew = !seen.has(d.hb.pid) || Date.now() - seen.get(d.hb.pid).t > 15000; seen.set(d.hb.pid, { t: Date.now(), info: d.hb }); if (isNew && d.hb.pid !== me.pid) { beat(); onPeers(peers()); } return; }
      if (d.bye) { seen.delete(d.bye); onPeers(peers()); return; }
      if (forMe(d.m)) onMsg(d.m);
    };
    const hb = setInterval(() => { beat(); const before = seen.size; for (const [k, p] of seen) if (Date.now() - p.t > 15000) seen.delete(k); if (seen.size !== before) onPeers(peers()); }, 1500);
    beat();
    return {
      send(type, data = {}, to) { bc.postMessage({ m: wrap(type, data, to) }); },
      peers,
      leave() { clearInterval(hb); try { bc.postMessage({ bye: me.pid }); bc.close(); } catch (e) {} },
    };
  }
  // ----- online, through Supabase Realtime -----
  const lib = await loadSupabase();
  const sb = lib.createClient(cfg.u, cfg.k, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 20 } } });
  const ch = sb.channel(room, { config: { presence: { key: me.pid }, broadcast: { self: false } } });
  const peers = () => Object.values(ch.presenceState()).map(a => a && a[0]).filter(p => p && p.pid && p.pid !== me.pid);
  ch.on("presence", { event: "sync" }, () => onPeers(peers()));
  ch.on("broadcast", { event: "m" }, msg => { const m = msg.payload; if (forMe(m)) onMsg(m); });
  await new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error("timeout")), 12000);
    ch.subscribe(async s => {
      if (s === "SUBSCRIBED") { clearTimeout(timer); try { await ch.track({ ...me }); } catch (e) {} ok(); }
      else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") { clearTimeout(timer); fail(new Error("channel")); }
    });
  });
  return {
    send(type, data = {}, to) { try { ch.send({ type: "broadcast", event: "m", payload: wrap(type, data, to) }); } catch (e) {} },
    peers,
    leave() { try { ch.untrack(); } catch (e) {} try { sb.removeChannel(ch); } catch (e) {} },
  };
}

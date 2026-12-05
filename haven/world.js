// Draws Wildhaven: a toy diorama island on a wooden plinth, in three.js.
// It reads the island state (island.js) and draws it; it never changes the rules.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { N, SCALE as K, S, ZONES, Z, MAX_H, SKY_Y, PROFILE_COLOURS, GUARDIANS } from "./data.js";
import { idx, xz, ZONE, LAND, isOpen, zoneOpen, isSky, SHRINES, UPDRAFT, UPDRAFT_TOP, pageVisible } from "./island.js";

const L = 0.5;                                   // one land level
const W = i => { const [x, z] = xz(i); return [x - (N - 1) / 2, z - (N - 1) / 2]; };
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, k = 0) => { let h = (i * 374761393 + k * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const C = hex => new THREE.Color(hex);
const PLINTH_R = 35.5 * K;

const GREY = C("#B9B2C6");
const SURF_COL = {
  [S.SAND]: C("#F4D899"), [S.ROCK]: C("#B9AC9C"), [S.PATH]: C("#E9C79D"), [S.WATER]: C("#D9C08A"), [S.SNOW]: C("#F4F8FF"), [S.ICE]: C("#BFE6F7"),
  [S.LAVA]: C("#3A2A2A"), [S.BASALT]: C("#4A4250"), [S.MUD]: C("#7A6243"), [S.CLOUD]: C("#FFFFFF"), [S.DUNE]: C("#F0B86A"),
};
// what the sides of a column are made of, by zone
const SIDES = [["#A0714B", "#875D3C"], ["#D9B77A", "#C9A468"], ["#7E5A3A", "#6B4B30"], ["#5E4B36", "#4F3F2D"], ["#958B97", "#7E7581"],
  ["#3B3442", "#2E2836"], ["#D89A55", "#C4864A"], ["#EAF4FF", "#D6E6FA"], ["#A0714B", "#875D3C"]];
export const FLOWER_COLS = ["#FF6FA8", "#FFD23F", "#A77BFF", "#FF8C42", "#FFFFFF"];
const HUT_COLS = ["#E8604C", "#3F6FD8", "#3FA34F", "#F2A93B"];
const CRYSTAL_COLS = ["#2EC4B6", "#9B5DE5", "#F15BB5", "#FEE440"];
const NO_SHADOW = new Set(["wilt", "thorns", "bramble", "flowers", "stump", "fogbank", "dunepile", "stormcloud"]);   // tiny or misty: real shadows cost more than they show
const RAINBOW = ["#FF4D4D", "#FF9F1C", "#FFE14D", "#4CD964", "#36B5FF", "#5B6CFF", "#B45BFF"];

// The explorer: Word Wilds' young wizard, modelled in Blender from the game's own sprite (haven/models/wizard.glb).
let HERO = null;
/** Loads the explorer model once; if it cannot load, explorers keep the simple built-in figure. */
export async function loadHero() {
  const gl = new GLTFLoader();
  try { HERO = (await gl.loadAsync("haven/models/wizard.glb")).scene; } catch (e) { HERO = null; }
  await Promise.all(Object.keys(BUDDY_PIVOTS).map(id => gl.loadAsync("haven/models/" + id + ".glb").then(g => { BUDDY_GLB[id] = g.scene; }, () => {})));
}
// Buddies modelled in Blender (assets/models/CR_*): parts that move, and the point each one swings from.
// Each moving part: [mesh names, pivot in glTF metres, axis, swing in radians, speed, one-way (only swings one side), phase].
const BUDDY_PIVOTS = {
  letterpup: { tail: [/Tail$/, [0.114, 0.105, -0.09], "y", 0.45, 10], earL: [/EarL$|EarLineL/, [-0.143, 0.553, 0], "z", -0.18, 2.4, 1], earR: [/EarR$|EarLineR|EarMark/, [0.143, 0.553, 0], "z", 0.18, 2.4, 1, 0.6] },
  commakit: { tail: [/Tail/, [0.114, 0.095, -0.08], "y", 0.35, 6], paw: [/Paw/, [-0.133, 0.248, 0.12], "x", 0.6, 4, 1] },
  nounlet: { earL: [/EarL$/, [-0.105, 0.48, 0.02], "z", 0.3, 3, 1], earR: [/EarR$/, [0.105, 0.48, 0.02], "z", -0.3, 3, 1, 0.5], leaf: [/Leaf/, [0, 0.648, 0], "z", 0.25, 5] },
};
const BUDDY_GLB = {};

export class World {
  constructor(canvas, st, opts) {
    this.st = st; this.opts = opts; this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.08;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 1400);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 12, maxDistance: 95 * K,
      minPolarAngle: 0.38, maxPolarAngle: 1.15, rotateSpeed: 0.55, zoomSpeed: 0.9 });
    this.mats = new Map(); this.geos = new Map(); this.textureCache = new Map(); this.imgCache = new Map(); this.puffCache = new Map();
    this.timer = new THREE.Timer(); this.timer.connect(document);
    this.anims = new Map(); this.itemObjs = new Map(); this.residentObjs = new Map(); this.sightObjs = new Map(); this.remotes = new Map(); this.guardianObjs = [];
    this.tint = { col: C("#1A1033"), amt: 0, want: 0 }; this.shakeT = 0; this.focus = null; this.flight = null;
    this.buildSky(); this.buildLights(); this.buildPlinth(); this.buildTiles(); this.buildClouds(); this.buildMist(); this.buildAmbient(); this.buildParticles(); this.buildFireflies(); this.buildCursor();
    this.syncAllItems();
    this.buildPlayer(opts.colour);
    this.placePlayer(st.player, true);
    this.resize(); window.addEventListener("resize", () => this.resize());
    this.bindPointer();
  }

  // ---------- small helpers ----------
  mat(col, o = {}) {
    const k = col + JSON.stringify(o);
    if (!this.mats.has(k)) { const { flat, ...rest } = o; this.mats.set(k, new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, metalness: 0, flatShading: !!flat, ...rest })); }
    return this.mats.get(k);
  }
  glowMat(col, k = 0.6) { return this.mat(col, { emissive: col, emissiveIntensity: k, roughness: 0.4 }); }
  geo(key, make) { if (!this.geos.has(key)) this.geos.set(key, make()); return this.geos.get(key); }
  mesh(g, m, shadow = true) { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; }
  lift(i) { return isSky(i) ? SKY_Y : 0; }
  tileTop(i) { const s = this.st.surf[i]; return this.st.h[i] * L + this.lift(i) - (s === S.WATER ? 0.32 : s === S.LAVA ? 0.22 : 0); }
  worldOf(i) { const [x, z] = W(i); return new THREE.Vector3(x, this.st.h[i] * L + this.lift(i), z); }
  canvasTex(w, h, draw, key) {
    if (key && this.textureCache.has(key)) return this.textureCache.get(key);
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (key) this.textureCache.set(key, t); return t;
  }

  // ---------- sky, light, plinth ----------
  buildSky() {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: C("#FDF1DC") }, bottom: { value: C("#F6C48F") } },
      vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 p;
        void main(){ float t = smoothstep(-0.35, 0.55, p.y); gl_FragColor = vec4(mix(bottom, top, t), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.scene.add(this.sky);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(110 * K, 110 * K), new THREE.MeshBasicMaterial({ map: this.canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, "rgba(60,30,20,.45)"); gr.addColorStop(1, "rgba(60,30,20,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -5.4; this.scene.add(sh);
  }
  buildLights() {
    this.hemi = new THREE.HemisphereLight("#FFF6E5", "#7C6A9E", 1.25); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#FFE2B8", 2.4);
    this.sun.castShadow = true; const touch = window.matchMedia && matchMedia("(pointer: coarse)").matches; this.sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
  }
  buildPlinth() {
    const R = PLINTH_R;
    const sea = new THREE.Mesh(new THREE.CircleGeometry(R, 120), new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { t: { value: 0 }, deep: { value: C("#2E9ED6") }, shallow: { value: C("#7FE0E6") }, night: { value: 0 } },
      vertexShader: "varying vec2 vp; void main(){ vp = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `uniform float t; uniform vec3 deep; uniform vec3 shallow; uniform float night; varying vec2 vp;
        void main(){ float r = length(vp); float isl = smoothstep(${(19 * K).toFixed(1)}, ${(30 * K).toFixed(1)}, r);
          vec3 c = mix(shallow, deep, isl);
          float w = sin(vp.x*0.55 + sin(vp.y*0.35 + t*0.4)*1.6 + t*0.9) + sin(vp.y*1.9 + vp.x*0.25 - t*0.7)*0.6;
          c += smoothstep(1.15, 1.55, w) * 0.1;
          float foam = smoothstep(0.6, 0.0, abs(r - (${(22.5 * K).toFixed(1)} + sin(atan(vp.y, vp.x)*5. + t)*0.4))) * 0.0;
          float rim = smoothstep(${(R - 1.4).toFixed(1)}, ${R.toFixed(1)}, r); c = mix(c, vec3(1.), rim*0.35 + foam);
          c *= mix(1., 0.42, night);
          gl_FragColor = vec4(c, 0.92);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = 0.2; sea.renderOrder = 1; this.sea = sea; this.scene.add(sea);
    const bed = this.mesh(new THREE.CylinderGeometry(R, R, 0.4, 120), this.mat("#E7CE96"), false); bed.position.y = -1.3; this.scene.add(bed);
    const rimShape = new THREE.Shape(); rimShape.absarc(0, 0, R + 1.1, 0, Math.PI * 2);
    const hole = new THREE.Path(); hole.absarc(0, 0, R, 0, Math.PI * 2, true); rimShape.holes.push(hole);
    const rim = this.mesh(new THREE.ExtrudeGeometry(rimShape, { depth: 2.2, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 3, curveSegments: 120 }), this.mat("#C98B52"));
    rim.rotation.x = -Math.PI / 2; rim.position.y = -1.7; this.scene.add(rim);
    const base = this.mesh(new THREE.CylinderGeometry(R + 2.0, R + 2.4, 2.6, 120), this.mat("#8E5A35")); base.position.y = -3.4; this.scene.add(base);
    const band = this.mesh(new THREE.CylinderGeometry(R + 2.42, R + 2.42, 0.32, 120), this.mat("#6E4226")); band.position.y = -2.4; this.scene.add(band);
    const plate = this.mesh(new THREE.BoxGeometry(8.5, 1.1, 0.16), this.mat("#E8B94A", { metalness: 0.6, roughness: 0.35 }));
    plate.position.set(0, -3.3, R + 2.25); this.scene.add(plate);
    const label = this.textPlane("WILDHAVEN", 8.2, 1.0, { font: "800 66px 'Baloo 2', sans-serif", color: "#5B3A12" });
    label.position.set(0, -3.3, R + 2.34); this.scene.add(label);
  }
  textPlane(text, w, h, o = {}) {
    const tex = this.canvasTex(512, Math.round(512 * h / w), (g, cw, ch) => { g.fillStyle = o.color || "#000"; g.font = o.font || "700 48px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cw / 2, ch / 2 + 4); });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }));
  }

  // ---------- the tiles ----------
  buildTiles() {
    const cap = N * N * (MAX_H + 1);
    this.tiles = new THREE.InstancedMesh(this.paperBlock(1.0, L, 0.06), new THREE.MeshStandardMaterial({ map: this.paperGrain(), roughness: 0.86, metalness: 0 }), cap);
    this.tiles.castShadow = true; this.tiles.receiveShadow = true;
    this.instTile = new Int32Array(cap);
    this.scene.add(this.tiles);
    this.water = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshStandardMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.84, roughness: 0.12, metalness: 0.05, emissive: "#1A6FA0", emissiveIntensity: 0.12 }), N * N);
    this.water.receiveShadow = true; this.scene.add(this.water);
    // lava: a flowing glowing texture
    this.lavaTex = this.canvasTex(128, 128, (g) => {
      g.fillStyle = "#FF5A1F"; g.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 60; k++) { const x = hash(k, 1) * 128, y = hash(k, 2) * 128, r = 6 + hash(k, 3) * 18; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, k % 3 ? "#FFD23F" : "#FFF3A0"); gr.addColorStop(1, "rgba(255,90,31,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.strokeStyle = "rgba(90,20,10,.55)"; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(hash(k, 5) * 128, 0); g.bezierCurveTo(hash(k, 6) * 128, 40, hash(k, 7) * 128, 90, hash(k, 8) * 128, 128); g.stroke(); }
    });
    this.lavaTex.wrapS = this.lavaTex.wrapT = THREE.RepeatWrapping;
    this.lava = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshStandardMaterial({ map: this.lavaTex, emissive: "#FF6A00", emissiveMap: this.lavaTex, emissiveIntensity: 1.25, roughness: 0.6 }), N * N);
    this.scene.add(this.lava);
    // under the sky isles: hanging rock
    this.under = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 1, 5), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), N * N);
    this.under.castShadow = true; this.scene.add(this.under);
    this.buildTufts();
    this.rebuildTiles();
  }
  /** A block with cut, flat-shaded edges: catches the light like folded card. */
  paperBlock(w, h, c) {
    const sh = new THREE.Shape(), a = w / 2 - c; sh.moveTo(-a, -a); sh.lineTo(a, -a); sh.lineTo(a, a); sh.lineTo(-a, a); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2); g.center(); return g;
  }
  /** Soft paper fibres: one small shared texture; each tile's own colour tints it. */
  paperGrain() {
    const t = this.canvasTex(128, 128, (g) => {
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(70,50,30,${0.02 + hash(k, 31) * 0.05})`; g.fillRect(hash(k, 32) * 128, hash(k, 33) * 128, 1 + hash(k, 34) * 2, 1); }
      g.strokeStyle = "rgba(90,70,40,.06)"; g.lineWidth = 1;
      for (let k = 0; k < 40; k++) { const x = hash(k, 35) * 128, y = hash(k, 36) * 128, an = hash(k, 37) * 6.28, l = 4 + hash(k, 38) * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
      const e = g.createLinearGradient(0, 0, 0, 128); e.addColorStop(0, "rgba(255,255,255,.18)"); e.addColorStop(0.08, "rgba(255,255,255,0)"); e.addColorStop(0.92, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(60,40,20,.08)"); g.fillStyle = e; g.fillRect(0, 0, 128, 128);
    }, "paper");
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.offset.set(0.5, 0.5); t.anisotropy = 4; return t;
  }
  /** Grass tufts on awake meadow tiles: one instanced draw, swaying in the wind, no shadows. */
  buildTufts() {
    const pos = [], nor = [];
    for (let b = 0; b < 5; b++) {
      const an = b / 5 * Math.PI * 2 + 0.4, r = 0.05 + (b % 2) * 0.03, hgt = 0.16 + (b % 3) * 0.05, cx = Math.cos(an) * r, cz = Math.sin(an) * r, px = -Math.sin(an) * 0.035, pz = Math.cos(an) * 0.035, lean = 0.05;
      const a0 = [cx - px, 0, cz - pz], a1 = [cx + px, 0, cz + pz], tip = [cx * 1.8 + Math.cos(an) * lean, hgt, cz * 1.8 + Math.sin(an) * lean];
      pos.push(...a0, ...a1, ...tip, ...a1, ...a0, ...tip);   // both faces, so neither side turns dark
      for (let v = 0; v < 6; v++) nor.push(0, 1, 0);   // lit from above, like a soft lawn
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    const m = new THREE.MeshStandardMaterial({ roughness: 1 });
    this.windT = { value: 0 };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = this.windT;
      sh.vertexShader = "uniform float uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vec4 tuftAt = instanceMatrix * vec4(0., 0., 0., 1.);
        float sway = sin(uWind * 1.7 + tuftAt.x * 0.6 + tuftAt.z * 0.45) * 0.045 * transformed.y / 0.2;
        transformed.x += sway; transformed.z += sway * 0.5;`);
    };
    this.tufts = new THREE.InstancedMesh(g, m, N * N * 2); this.tufts.receiveShadow = true; this.tufts.count = 0;
    this.scene.add(this.tufts);
  }
  surfColour(i) {
    const st = this.st, s = st.surf[i], z = ZONE[i], zone = ZONES[z], v = hash(i);
    let col;
    if (s === S.GRASS) col = C(v < 0.5 ? zone.grass : zone.grass2);
    else col = (SURF_COL[s] || C("#ccc")).clone();
    if (s === S.SAND && z === Z.dunes) col = C("#F0B86A");
    if (s === S.CLOUD) col.offsetHSL(hash(i, 3) * 0.6, 0.25 * hash(i, 4), -0.02);
    if (st.fade[i]) col.lerp(GREY, s === S.SNOW || s === S.CLOUD ? 0.35 : s === S.PATH ? 0.3 : 0.78);   // paths stay easy to follow
    if (!isOpen(st, i)) col.lerp(C("#6E6684"), 0.6).multiplyScalar(0.72);   // still under the Hush: dark, so it reads as "not yet"
    col.offsetHSL(0, 0, (v - 0.5) * 0.045);
    return col;
  }
  rebuildTiles() {
    const st = this.st, m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0, w = 0, lv = 0, u = 0, tu = 0; const now = performance.now(), tq = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N * N; i++) {
      if (!LAND[i] || st.surf[i] === S.SEA) continue;
      const [x, z] = W(i), h = st.h[i], s = st.surf[i], lift = this.lift(i), zn = ZONE[i];
      const a = this.anims.get(i); let bounce = 0;
      if (a) { const t = (now - a) / 450; if (t >= 1) this.anims.delete(i); else if (t > 0) bounce = Math.sin(Math.PI * t) * (1 - t) * 0.5; }
      const side = SIDES[zn], rocky = s === S.ROCK || s === S.SNOW;
      // only the blocks you can see: those above the lowest neighbour (a flat field is one block deep)
      let low = h; if (!lift) { const [gx, gz] = xz(i); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(gx + dx, gz + dz); const nh = j < 0 || j >= N * N || !LAND[j] || st.surf[j] === S.SEA || isSky(j) ? 0 : st.h[j] - (st.surf[j] === S.WATER || st.surf[j] === S.LAVA ? 1 : 0); low = Math.min(low, nh); } }
      for (let k = lift ? Math.max(1, h - 1) : Math.max(1, Math.min(h, low + 1)); k <= h; k++) {
        const top = k === h;
        let y = (k - 0.5) * L + lift, sy = 1;
        if (top && (s === S.WATER || s === S.LAVA)) { sy = 0.36; y = (k - 1) * L + L * sy / 2 + lift; }
        if (top && bounce) { sy *= 1 + bounce; y += L * bounce / 2; }
        p.set(x, y, z); sc.set(1, sy, 1); m.compose(p, q, sc);
        this.tiles.setMatrixAt(n, m);
        const col = top ? this.surfColour(i) : C(rocky ? (k % 2 ? "#958B97" : "#7E7581") : side[k % 2]);
        if (!top && st.fade[i]) col.lerp(C("#8E8792"), 0.55);
        if (!top && !isOpen(st, i)) col.lerp(C("#5A5270"), 0.5).multiplyScalar(0.75);
        this.tiles.setColorAt(n, col); this.instTile[n] = i; n++;
        if (top && s === S.GRASS && !lift && !st.fade[i] && !st.items[i] && isOpen(st, i) && hash(i, 21) < 0.5) {
          const yTop = y + L * sy / 2, tc = col.clone().offsetHSL(0.02, 0.14, -0.07);
          for (let t = 0, nt = hash(i, 22) < 0.45 ? 2 : 1; t < nt; t++) {
            const ts = 0.8 + hash(i, 23 + t) * 0.6; tq.setFromAxisAngle(yAx, hash(i, 25 + t) * 6.28);
            p.set(x + (hash(i, 27 + t) - 0.5) * 0.7, yTop, z + (hash(i, 29 + t) - 0.5) * 0.7); sc.set(ts, ts, ts);
            this.tufts.setMatrixAt(tu, m.compose(p, tq, sc)); this.tufts.setColorAt(tu, tc); tu++;
          }
        }
      }
      if (s === S.WATER) {
        p.set(x, h * L - 0.12 + lift, z); sc.set(1, 1, 1); m.compose(p, q, sc); this.water.setMatrixAt(w, m);
        const wc = C(ZONES[zn].water); if (st.fade[i]) wc.lerp(C("#A9A6B8"), 0.75); this.water.setColorAt(w, wc); w++;
      }
      if (s === S.LAVA && !st.fade[i]) { p.set(x, h * L - 0.2 + lift, z); sc.set(1, 1, 1); m.compose(p, q, sc); this.lava.setMatrixAt(lv++, m); }
      if (lift) {
        const len = 1.4 + hash(i, 9) * 3.4; p.set(x, lift + (Math.max(1, h - 1) - 1) * L - len / 2, z); q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
        sc.set(1, len, 1); m.compose(p, q, sc); this.under.setMatrixAt(u, m); this.under.setColorAt(u, C(hash(i, 2) < 0.5 ? "#B7A9C6" : "#9E90B0")); u++; q.identity();
      }
    }
    for (const [mesh, count] of [[this.tiles, n], [this.water, w], [this.lava, lv], [this.under, u], [this.tufts, tu]]) {
      mesh.count = count; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere();
    }
    this.tilesDirty = this.anims.size > 0;
  }
  bounceTiles(list, gap = 18) { const t = performance.now(); list.forEach((i, k) => this.anims.set(i, t + k * gap)); this.tilesDirty = true; }
  /** A wave of colour rolling out from a tile across a zone (when a guardian wakes). */
  wave(z, from) {
    const [fx, fz] = xz(from), list = [];
    for (let i = 0; i < N * N; i++) if (LAND[i] && (ZONE[i] === z || z < 0)) { const [x, y] = xz(i); list.push([Math.hypot(x - fx, y - fz), i]); }
    const t = performance.now(); list.forEach(([d, i]) => this.anims.set(i, t + d * 55)); this.tilesDirty = true;
  }

  // ---------- clouds over zones the Hush still covers ----------
  buildClouds() {
    this.clouds = [];
    const g = this.geo("cloud", () => new THREE.IcosahedronGeometry(1, 2));
    const m = new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#F3EEF8", emissiveIntensity: 0.5, transparent: true, opacity: 0.95, roughness: 1 });
    for (let z = 1; z < ZONES.length; z++) {
      const grp = new THREE.Group(); grp.userData.zone = z; grp.userData.mat = m.clone();
      const tiles = []; for (let i = 0; i < N * N; i++) if (LAND[i] && ZONE[i] === z) tiles.push(i);
      const count = Math.min(36, Math.round((z === Z.heart ? 8 : 16) * K * K));
      // every ball of every puff in the zone is one instance: one draw call a zone (was four meshes a puff)
      const inst = new THREE.InstancedMesh(g, grp.userData.mat, count * 4), balls = [], mm = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (let k = 0; k < count; k++) {
        const i = tiles[Math.floor(hash(k, z * 7) * tiles.length)]; const [x, wz] = W(i);
        const py = (z === Z.sky ? SKY_Y + 1.5 : 5.2) + hash(k, z) * 1.8, phase = hash(k, z + 3) * 6;
        for (let b = 0; b < 4; b++) {
          const sc = 0.9 + hash(k, b + z * 11) * 1.0;
          const ball = { p: new THREE.Vector3(x + (b - 1.5) * 0.85, py + hash(k, b) * 0.35, wz + hash(b, k) - 0.5), s: new THREE.Vector3(sc * 1.15, sc * 0.62, sc * 0.95), phase };
          inst.setMatrixAt(balls.length, mm.compose(ball.p, q, ball.s)); balls.push(ball);
        }
      }
      inst.computeBoundingSphere(); grp.add(inst); grp.userData.inst = inst; grp.userData.balls = balls;
      grp.visible = !zoneOpen(this.st, z);
      this.scene.add(grp); this.clouds.push(grp);
    }
  }
  openZone(z) {
    this.buildMist();
    for (const [k, it] of Object.entries(this.st.items)) if (it.id === "page" && ZONE[+k] === z) this.syncItem(+k);   // its hidden pages start to twinkle
    const grp = this.clouds[z - 1]; if (!grp || !grp.visible) return; grp.userData.leaving = performance.now(); this.tilesDirty = true;
  }

  /** A shimmering wall of Hush mist along every edge where open land meets a biome that is still asleep. */
  buildMist() {
    if (!this.mist) {
      const tex = this.canvasTex(64, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(0.45, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(0,0,0,${0.25 + hash(k, 4) * 0.35})`; g.fillRect(hash(k, 5) * w, 0, 3 + hash(k, 6) * 6, h); }
      }, "mist");
      tex.wrapS = THREE.RepeatWrapping; this.mistTex = tex;
      this.mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 2.4), new THREE.MeshBasicMaterial({ map: tex, color: "#9B6BFF", transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.8 }), N * 8);
      this.mist.renderOrder = 2; this.mist.frustumCulled = false; this.scene.add(this.mist);
    }
    const st = this.st, m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < N * N && n < N * 8; i++) {
      if (!LAND[i] || !isOpen(st, i) || isSky(i)) continue;
      const [x, z] = xz(i);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = idx(x + dx, z + dz); if (!LAND[j] || isOpen(st, j) || isSky(j)) continue;
        const [wx, wz] = W(i);
        p.set(wx + dx / 2, Math.max(this.tileTop(i), this.tileTop(j)) + 1.2, wz + dz / 2);
        m.compose(p, dx ? turn : q, one); this.mist.setMatrixAt(n++, m);
      }
    }
    this.mist.count = n; this.mist.instanceMatrix.needsUpdate = true;
  }

  // ---------- biome weather: snow, embers, spores, fog… ----------
  buildAmbient() {
    this.ambient = [];
    const dot = this.canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }, "dot");
    const KIND = { spray: ["#FFFFFF", 50, 0.16], spores: ["#D4FF8A", 70, 0.14], fog: ["#E8EEF2", 26, 2.6], snow: ["#FFFFFF", 140, 0.14], embers: ["#FF9A3C", 90, 0.14], sand: ["#F7D29A", 70, 0.1], sparkle: ["#FFF6B0", 60, 0.16], petals: ["#FFB3D1", 50, 0.15] };
    ZONES.forEach((zone, z) => {
      const kind = zone.ambient; if (!kind) return;
      const [col, n0, size] = KIND[kind], n = Math.round(n0 * K * K);
      const tiles = []; for (let i = 0; i < N * N; i++) if (LAND[i] && ZONE[i] === z) tiles.push(i);
      const pos = new Float32Array(n * 3), base = [];
      for (let k = 0; k < n; k++) { const i = tiles[Math.floor(hash(k, z + 40) * tiles.length)]; const [x, y] = W(i); base.push([x + hash(k, 1) - 0.5, this.st.h[i] * L + this.lift(i), y + hash(k, 2) - 0.5, hash(k, 3) * 10]); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: col, size, map: dot, transparent: true, opacity: 0, depthWrite: false, blending: kind === "fog" ? THREE.NormalBlending : THREE.AdditiveBlending, sizeAttenuation: true });
      const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.userData = { kind, base, z };
      this.scene.add(pts); this.ambient.push(pts);
    });
    // a plume of smoke over the crater
    const [cx, cz] = W(SHRINES[Z.crater]);
    this.smoke = [];
    const smokeTex = this.canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(120,110,120,.55)"); gr.addColorStop(1, "rgba(120,110,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, "smoke");
    const [kx, kz] = xz(SHRINES[Z.crater]); const c0 = idx(kx, kz);
    const centre = this.craterCentre();
    for (let k = 0; k < 10; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); s.userData.ph = k / 10; s.position.set(centre.x, 3, centre.z); this.scene.add(s); this.smoke.push(s); }
    void cx; void cz; void c0;
  }
  craterCentre() { const a = Math.PI / 2 + Z.crater * (Math.PI * 2 / 7); return new THREE.Vector3(Math.cos(a) * 13 * K, 0, Math.sin(a) * 13 * K); }
  stepAmbient(dt, el) {
    for (const pts of this.ambient) {
      const u = pts.userData, open = zoneOpen(this.st, u.z), want = open ? (u.kind === "fog" ? 0.32 : 0.85) * (u.kind === "spores" || u.kind === "sparkle" ? 0.4 + this.night * 0.6 : 1) : 0;
      pts.material.opacity += (want - pts.material.opacity) * Math.min(1, dt * 2);
      if (pts.material.opacity < 0.01) { pts.visible = false; continue; } pts.visible = true;
      const a = pts.geometry.attributes.position;
      u.base.forEach(([x, y, z, ph], k) => {
        const t = el + ph;
        let px = x, py = y + 0.6, pz = z;
        switch (u.kind) {
          case "snow": py = y + 5 - ((t * 0.9) % 5); px += Math.sin(t * 1.3) * 0.3; break;
          case "embers": py = y + 0.3 + ((t * 0.7) % 4); px += Math.sin(t * 2 + k) * 0.25; pz += Math.cos(t * 1.7) * 0.25; break;
          case "spores": py = y + 0.4 + 1.6 * (0.5 + 0.5 * Math.sin(t * 0.4)); px += Math.sin(t * 0.5) * 0.6; pz += Math.cos(t * 0.37) * 0.6; break;
          case "fog": py = y + 0.55 + Math.sin(t * 0.2) * 0.15; px += Math.sin(t * 0.13 + k) * 1.2; pz += Math.cos(t * 0.11) * 1.2; break;
          case "sand": py = y + 0.2 + Math.abs(Math.sin(t * 1.5)) * 0.5; px += ((t * 1.4) % 5) - 2.5; break;
          case "spray": py = y + 0.1 + Math.abs(Math.sin(t * 2.2)) * 0.6; break;
          case "sparkle": py = y + 0.5 + Math.sin(t) * 0.8; break;
          case "petals": py = y + 3 - ((t * 0.5) % 3); px += Math.sin(t) * 0.8; pz += Math.cos(t * 0.8) * 0.4; break;
        }
        a.setXYZ(k, px, py, pz);
      });
      a.needsUpdate = true;
    }
    const crater = zoneOpen(this.st, Z.crater), c = this.craterCentre();
    this.smoke.forEach(s => { const k = (el * 0.08 + s.userData.ph) % 1; s.position.set(c.x + Math.sin(k * 6 + s.userData.ph * 9) * 0.6 * k, 3.4 + k * 7, c.z + Math.cos(k * 5) * 0.5 * k); const sz = 1.2 + k * 3.5; s.scale.set(sz, sz, 1); s.material.opacity = (crater ? 0.7 : 0.25) * Math.sin(k * Math.PI); });
  }

  // ---------- items ----------
  syncAllItems() { for (const k of Object.keys(this.st.items)) this.syncItem(+k); }
  syncItem(i) {
    const old = this.itemObjs.get(i); if (old) { this.scene.remove(old); this.itemObjs.delete(i); old.traverse(c => { if (c.userData.merged) c.geometry.dispose(); }); }
    const it = this.st.items[i]; if (!it) return;
    const hidden = it.id === "page" && !pageVisible(this.st, i);
    if (hidden && !isOpen(this.st, i)) return;
    const o = hidden ? this.pageBeacon() : this.mergeStatic(this.makeItem(it, i)); if (!o) return;   // a hidden page: a twinkle says "Bloom here!"
    const [x, z] = W(i); o.position.set(x, this.tileTop(i) + (it.id === "bridge" ? (this.st.surf[i] === S.LAVA ? 0.06 : 0.16) : 0), z);
    o.rotation.y = (it.r || 0) * Math.PI / 2;
    o.traverse(c => { c.userData.tile = i; });
    o.userData.born = performance.now(); o.userData.kind = it.id;
    if (NO_SHADOW.has(it.id)) o.traverse(c => { c.castShadow = false; });
    this.scene.add(o); this.itemObjs.set(i, o);
    if (it.id === "shrine" || it.id === "lexicon") this.dressShrine(o, it.g);
  }
  /** Joins a still prop's meshes into one per material: fewer draw calls. Props with moving parts are left alone. */
  mergeStatic(g) {
    if (!g || g.userData.fog || Object.values(g.userData).some(v => v && (v.isObject3D || Array.isArray(v)))) return g;   // fog layers move one by one
    const meshes = []; let ok = true;
    g.traverse(c => { if (c === g) return; if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material) && !Object.keys(c.userData).length) meshes.push(c); else if (!c.isGroup) ok = false; });
    if (!ok || meshes.length < 2) return g;
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), byMat = new Map();
    for (const c of meshes) { const k = c.material.uuid; if (!byMat.has(k)) byMat.set(k, []); byMat.get(k).push(c); }
    const out = new THREE.Group(); out.userData = g.userData;
    for (const list of byMat.values()) {
      const uv = list.every(c => c.geometry.attributes.uv), parts = list.map(c => { let q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); return q; });
      const geo = new THREE.BufferGeometry();
      for (const [name, size] of [["position", 3], ["normal", 3], ...(uv ? [["uv", 2]] : [])]) {
        const arr = new Float32Array(parts.reduce((n, q) => n + q.attributes[name].count * size, 0)); let o = 0;
        for (const q of parts) { arr.set(q.attributes[name].array, o); o += q.attributes[name].array.length; }
        geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
      }
      parts.forEach(q => q.dispose()); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list.some(c => c.castShadow); m.receiveShadow = true; m.userData.merged = true; out.add(m);
    }
    return out;
  }
  makeItem(it, i) {
    const g = new THREE.Group(), r = k => hash(i, k), M = (c, o) => this.mat(c, o);
    const add = (geo, mat, x = 0, y = 0, z = 0, s) => { const o = this.mesh(geo, mat); o.position.set(x, y, z); if (s) o.scale.set(...s); g.add(o); return o; };
    const box = (w, h, d) => this.geo(`b${w},${h},${d}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.18));
    const cyl = (a, b, h, s = 12) => this.geo(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
    const ico = (rad, d = 1) => this.geo(`i${rad},${d}`, () => new THREE.IcosahedronGeometry(rad, d));
    const cone = (rad, h, s = 8) => this.geo(`k${rad},${h},${s}`, () => new THREE.ConeGeometry(rad, h, s));
    const sph = (rad) => this.geo(`s${rad}`, () => new THREE.SphereGeometry(rad, 16, 12));
    const wood = M("#B07A4A"), woodD = M("#8A5A33"), paper = M("#FFF4DC");
    const zn = ZONE[i];
    switch (it.id) {
      case "flowers": {
        if (zn === Z.woods) { // mushrooms
          for (let k = 0; k < 4; k++) { const x = (r(k) - 0.5) * 0.6, z = (r(k + 9) - 0.5) * 0.6, s = 0.7 + r(k + 3) * 0.6, glow = k === 3;
            add(cyl(0.035 * s, 0.05 * s, 0.22 * s, 7), M("#F3E9D6"), x, 0.11 * s, z);
            const cap = add(this.geo("cap", () => new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), glow ? this.glowMat("#41E8D2", 0.5) : M(["#E8463A", "#F28B30", "#C2384C"][(it.col || 0) % 3]), x, 0.2 * s, z, [s, s * 0.8, s]);
            if (glow) g.userData.glow = cap.material; }
          for (let k = 0; k < 3; k++) add(ico(0.022, 0), M("#FFFFFF"), (r(k + 20) - 0.5) * 0.5, 0.25, (r(k + 21) - 0.5) * 0.5);
        } else if (zn === Z.swamp) { // lilies and cattails
          for (let k = 0; k < 4; k++) { const x = (r(k) - 0.5) * 0.6, z = (r(k + 9) - 0.5) * 0.6, hh = 0.3 + r(k + 3) * 0.25; add(cyl(0.015, 0.015, hh, 4), M("#5E7F3A"), x, hh / 2, z); add(cyl(0.035, 0.035, 0.12, 6), M("#7A4E2A"), x, hh, z); }
          const lily = add(cyl(0.18, 0.18, 0.02, 12), M("#5DA34A"), 0.1, 0.02, 0.1); void lily;
          const bloom = add(ico(0.08, 0), this.glowMat(["#FFB3D1", "#FFFFFF", "#D7CCFF"][(it.col || 0) % 3], 0.35), 0.1, 0.07, 0.1); g.userData.glow = bloom.material;
        } else if (zn === Z.peaks) { // snowdrops
          for (let k = 0; k < 6; k++) { const x = (r(k) - 0.5) * 0.6, z = (r(k + 9) - 0.5) * 0.6, hh = 0.14 + r(k + 3) * 0.1; add(cyl(0.012, 0.012, hh, 4), M("#5DA16A"), x, hh / 2, z); add(cone(0.045, 0.08, 6), M(k % 2 ? "#FFFFFF" : "#BFD9FF"), x, hh, z).rotation.x = Math.PI; }
        } else if (zn === Z.crater) { // fire lilies
          for (let k = 0; k < 4; k++) { const x = (r(k) - 0.5) * 0.6, z = (r(k + 9) - 0.5) * 0.6, hh = 0.2 + r(k + 3) * 0.15; add(cyl(0.015, 0.015, hh, 4), M("#3E3A2A"), x, hh / 2, z); const f = add(cone(0.07, 0.14, 5), this.glowMat(["#FF5A1F", "#FFB300", "#FF2E63"][k % 3], 0.6), x, hh + 0.05, z); f.rotation.x = Math.PI; g.userData.glow = f.material; }
        } else if (zn === Z.dunes) { // desert blooms on a succulent
          add(ico(0.16, 0), M("#7FA35A", { flat: true }), 0, 0.08, 0, [1.3, 0.6, 1.3]);
          for (let k = 0; k < 5; k++) add(ico(0.06, 0), M(["#FF6FA8", "#B45BFF", "#FFD23F"][k % 3], { flat: true }), Math.cos(k * 1.26) * 0.16, 0.14, Math.sin(k * 1.26) * 0.16);
        } else if (zn === Z.sky) { // star flowers
          for (let k = 0; k < 5; k++) { const x = (r(k) - 0.5) * 0.6, z = (r(k + 9) - 0.5) * 0.6, hh = 0.2 + r(k + 3) * 0.15; add(cyl(0.012, 0.012, hh, 4), M("#9AD9A0"), x, hh / 2, z); const s = add(this.geo("star", () => new THREE.OctahedronGeometry(0.06, 0)), this.glowMat(["#FFF3A0", "#BDE3FF", "#FFD1F0"][k % 3], 0.5), x, hh + 0.04, z); g.userData.glow = s.material; }
        } else {
          const head = FLOWER_COLS[it.col || 0];
          for (let k = 0; k < 6; k++) {
            const x = (r(k) - 0.5) * 0.7, z = (r(k + 9) - 0.5) * 0.7, hgt = 0.18 + r(k + 3) * 0.16;
            add(cyl(0.018, 0.018, hgt, 5), M("#4E9A3A"), x, hgt / 2, z);
            add(ico(0.085, 0), M(head, { flat: true, roughness: 0.6 }), x, hgt + 0.04, z);
            add(ico(0.035, 0), M("#FFE066"), x, hgt + 0.1, z);
          }
          add(ico(0.16, 0), M("#5DB34A", { flat: true }), 0.05, 0.06, -0.08, [1.4, 0.5, 1.1]);
        }
        break;
      }
      case "tree": {
        const v = it.v ?? zn;
        if (v === Z.woods || v === Z.peaks) { // pines (snowy in the peaks)
          add(cyl(0.08, 0.11, 0.5, 7), woodD, 0, 0.25, 0);
          const green = v === Z.peaks ? "#3E8E6A" : "#245F3A", tall = v === Z.woods ? 1.25 : 1;
          [[0.62, 0.7, 0.62], [0.5, 0.6, 1.0], [0.36, 0.5, 1.33]].forEach(([rad, h, y]) => add(cone(rad, h, 7), M(green, { flat: true }), 0, y * tall, 0, [1, tall, 1]));
          if (v === Z.peaks) { add(cone(0.24, 0.26, 7), M("#FFFFFF", { flat: true }), 0, 1.55, 0); add(cone(0.42, 0.14, 7), M("#FFFFFF", { flat: true }), 0, 1.06, 0); }
        } else if (v === Z.beach) { // palm
          for (let k = 0; k < 5; k++) add(cyl(0.07, 0.085, 0.3, 7), M(k % 2 ? "#A9784A" : "#8F6236"), k * 0.035, 0.15 + k * 0.28, 0).rotation.z = -0.1;
          for (let k = 0; k < 6; k++) { const leaf = add(box(0.85, 0.04, 0.2), M("#3FA34F", { flat: true }), 0, 1.5, 0); leaf.rotation.set(0, k * Math.PI / 3, -0.45); leaf.position.set(Math.cos(k * Math.PI / 3) * 0.36 + 0.17, 1.42, -Math.sin(k * Math.PI / 3) * 0.36); }
          add(ico(0.08, 0), M("#7A4E21"), 0.18, 1.38, 0.05);
        } else if (v === Z.swamp) { // willow
          add(cyl(0.1, 0.16, 0.8, 7), M("#5A4632"), 0, 0.4, 0);
          add(ico(0.55, 1), M("#6F9A4A", { flat: true }), 0, 1.05, 0, [1, 0.7, 1]);
          for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; add(cyl(0.025, 0.012, 0.7, 4), M("#86B25A"), Math.cos(a) * 0.46, 0.68, Math.sin(a) * 0.46); }
        } else if (v === Z.crater) { // ember tree
          add(cyl(0.07, 0.12, 0.7, 6), M("#2A2228"), 0, 0.35, 0);
          for (let k = 0; k < 3; k++) { const o = add(ico(0.3 - k * 0.05, 0), this.glowMat(["#FF5A1F", "#FF8C42", "#FFB300"][k], 0.55), Math.cos(k * 2.1) * 0.22, 0.85 + k * 0.18, Math.sin(k * 2.1) * 0.22); g.userData.glow = o.material; }
        } else if (v === Z.dunes) { // cactus
          const cg = M("#4FA35A", { roughness: 0.6 });
          add(this.geo("cact", () => new THREE.CapsuleGeometry(0.15, 0.7, 4, 10)), cg, 0, 0.5, 0);
          add(this.geo("cact2", () => new THREE.CapsuleGeometry(0.08, 0.25, 4, 8)), cg, 0.22, 0.6, 0).rotation.z = 0;
          add(this.geo("cact3", () => new THREE.CapsuleGeometry(0.08, 0.15, 4, 8)), cg, 0.14, 0.45, 0).rotation.z = Math.PI / 2;
          add(this.geo("cact2", () => new THREE.CapsuleGeometry(0.08, 0.25, 4, 8)), cg, -0.2, 0.75, 0);
          add(this.geo("cact3", () => new THREE.CapsuleGeometry(0.08, 0.15, 4, 8)), cg, -0.12, 0.62, 0).rotation.z = Math.PI / 2;
          add(ico(0.06, 0), M("#FF6FA8"), 0, 0.95, 0);
        } else if (v === Z.sky) { // cloud tree
          add(cyl(0.06, 0.1, 0.7, 7), M("#E9E2F5"), 0, 0.35, 0);
          [[0, 1.0, 0, 0.45], [0.3, 0.85, 0.1, 0.3], [-0.28, 0.9, -0.08, 0.32], [0.05, 1.3, 0.05, 0.3]].forEach(([x, y, z, s], k) => add(ico(s, 2), M(["#FFFFFF", "#FFE3F3", "#E3F1FF", "#FFF7D6"][k], { roughness: 1 }), x, y, z));
        } else { // round leafy tree (or blossom in the Heart Grove)
          add(cyl(0.08, 0.12, 0.65, 7), woodD, 0, 0.32, 0);
          const cols = v === Z.heart ? ["#FFB3D1", "#FF8FBE", "#FFD1E3"] : ["#5DBB4C", "#4CA83F", "#78CC5C"];
          add(ico(0.48, 1), M(cols[0], { flat: true }), 0, 0.95, 0);
          add(ico(0.34, 1), M(cols[1], { flat: true }), 0.28, 0.8, 0.12);
          add(ico(0.3, 1), M(cols[2], { flat: true }), -0.24, 1.18, -0.1);
          if (r(4) < 0.5 && v !== Z.heart) for (let k = 0; k < 3; k++) add(ico(0.055, 0), M("#E8463A"), Math.cos(k * 2.1) * 0.42, 0.85 + k * 0.08, Math.sin(k * 2.1) * 0.42);
        }
        g.userData.sway = true; break;
      }
      case "boulder": {
        const col = zn === Z.crater ? "#2A2530" : zn === Z.dunes ? "#D79B5A" : "#9E97A3";
        const rock = this.geo("rock", () => new THREE.DodecahedronGeometry(0.34, 0));
        add(rock, M(col, { flat: true, roughness: zn === Z.crater ? 0.25 : 0.8 }), 0, 0.22, 0, [1.1, 0.8, 1]).rotation.y = r(1) * 3;
        add(rock, M(zn === Z.peaks ? "#FFFFFF" : col, { flat: true }), 0.28, 0.1, 0.18, [0.45, 0.4, 0.45]);
        if (zn === Z.peaks) add(rock, M("#FFFFFF", { flat: true }), 0, 0.42, 0, [0.8, 0.25, 0.75]);
        if (zn === Z.dunes) { add(box(0.18, 0.8, 0.18), M("#E6B676"), -0.25, 0.4, -0.2); add(box(0.3, 0.08, 0.3), M("#D7A563"), -0.25, 0.82, -0.2); }
        break;
      }
      case "bridge": {
        if (it.book) { const cols = ["#E8604C", "#3F6FD8", "#F2A93B", "#3FA34F", "#9B5DE5"]; for (let k = 0; k < 5; k++) { add(box(0.19, 0.1, 0.9), M(cols[(k + i) % 5]), -0.4 + k * 0.2, 0, 0); add(box(0.17, 0.02, 0.84), paper, -0.4 + k * 0.2, 0.055, 0); } }
        else if (it.stone) { add(box(1.0, 0.14, 0.9), M("#8D96A0"), 0, 0, 0); for (const z of [-0.42, 0.42]) add(cone(0.12, 0.3, 3), this.glowMat("#2A9D8F", 0.3), 0, 0.2, z); }
        else { for (let k = 0; k < 5; k++) add(box(0.19, 0.07, 0.86), k % 2 ? wood : M("#C08A57"), -0.4 + k * 0.2, 0, 0);
          for (const z of [-0.42, 0.42]) { add(box(1.0, 0.06, 0.06), woodD, 0, 0.26, z); for (const x of [-0.45, 0.45]) add(cyl(0.035, 0.035, 0.32, 6), woodD, x, 0.12, z); } }
        break;
      }
      case "lantern": {
        add(cyl(0.04, 0.05, 0.9, 6), M("#4A3B52"), 0, 0.45, 0);
        add(box(0.36, 0.06, 0.36), M("#4A3B52"), 0, 0.9, 0);
        const glass = add(box(0.26, 0.3, 0.26), new THREE.MeshStandardMaterial({ color: "#FFE3A3", emissive: "#FFB347", emissiveIntensity: 0.4, roughness: 0.3 }), 0, 1.08, 0);
        add(cone(0.25, 0.2, 4), M("#4A3B52", { flat: true }), 0, 1.33, 0).rotation.y = Math.PI / 4;
        g.userData.glow = glass.material; g.add(this.glowSprite(0, 1.08, 0, 2.6)); break;
      }
      case "crystal": {
        const col = CRYSTAL_COLS[it.col || 0];
        const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9, flatShading: true });
        [[0, 0.42, 0, 1.0, 0], [0.2, 0.25, 0.12, 0.6, 0.5], [-0.18, 0.22, -0.1, 0.55, -0.4]].forEach(([x, y, z, s, rot]) => { const o = add(this.geo("oct", () => new THREE.OctahedronGeometry(0.22, 0)), m, x, y, z, [0.7 * s, 1.9 * s, 0.7 * s]); o.rotation.z = rot; });
        g.userData.glow = m; g.add(this.glowSprite(0, 0.5, 0, 1.6, col)); break;
      }
      case "hut": {
        const roof = HUT_COLS[it.col || 0], wall = zn === Z.peaks ? "#F4F8FF" : zn === Z.dunes ? "#F3D4A0" : zn === Z.crater ? "#5A5262" : "#FFF1DA";
        add(box(0.9, 0.62, 0.86), M(wall), 0, 0.31, 0);
        const rf = add(cone(0.78, 0.6, 4), M(zn === Z.dunes ? "#E6B676" : roof, { flat: true }), 0, 0.92, 0); rf.rotation.y = Math.PI / 4;
        if (zn === Z.peaks) add(cone(0.6, 0.25, 4), M("#FFFFFF", { flat: true }), 0, 1.12, 0).rotation.y = Math.PI / 4;
        add(box(0.24, 0.38, 0.05), M("#8A5A33"), 0, 0.19, 0.44);
        const win = add(this.geo("win", () => new THREE.CircleGeometry(0.1, 16)), new THREE.MeshStandardMaterial({ color: "#FFE8A8", emissive: "#FFB347", emissiveIntensity: 0.2 }), 0.28, 0.4, 0.435);
        add(box(0.12, 0.3, 0.12), M("#A04A3A"), -0.25, 1.05, -0.15);
        g.userData.glow = win.material; break;
      }
      case "bench": add(box(0.86, 0.07, 0.3), wood, 0, 0.3, 0); add(box(0.86, 0.22, 0.05), wood, 0, 0.47, -0.14); for (const x of [-0.36, 0.36]) add(box(0.06, 0.3, 0.26), woodD, x, 0.15, 0); break;
      case "fence": for (const x of [-0.42, 0, 0.42]) add(box(0.08, 0.5, 0.08), M("#F7EFE3"), x, 0.25, 0); for (const y of [0.18, 0.38]) add(box(0.96, 0.06, 0.04), M("#F7EFE3"), 0, y, 0); break;
      case "chest": {   // the Friendship Chest: lid lifts when opened (it.open)
        add(box(0.62, 0.36, 0.42), wood, 0, 0.18, 0); add(box(0.66, 0.06, 0.46), M("#E0A100"), 0, 0.3, 0);
        const lid = add(box(0.64, 0.14, 0.44), woodD, 0, 0.42, 0); add(box(0.12, 0.14, 0.04), M("#FFD447"), 0, 0.27, 0.23);
        if (it.open) { lid.rotation.x = -1.1; lid.position.set(0, 0.56, -0.2); add(ico(0.1, 0), this.glowMat("#FFE680", 1.2), 0, 0.42, 0); }
        break;
      }
      case "pad": add(cyl(0.38, 0.4, 0.05, 20), M("#F3E9D6"), 0, 0.025, 0); add(cyl(0.26, 0.26, 0.06, 20), this.glowMat("#FF9BD2", 0.45), 0, 0.03, 0); break;
      case "sign": {
        add(cyl(0.04, 0.04, 0.8, 6), woodD, 0, 0.4, 0);
        add(box(0.7, 0.36, 0.06), wood, 0, 0.75, 0.03);
        if (it.text) { const t = this.textPlane(it.text, 0.62, 0.3, { font: "800 54px 'Baloo 2', sans-serif", color: "#3B2410" }); t.position.set(0, 0.75, 0.065); g.add(t); }
        else add(box(0.5, 0.04, 0.01), paper, 0, 0.78, 0.065);
        break;
      }
      case "rug": { const c = ["#E8604C", "#3F6FD8", "#9B5DE5", "#2EC4B6"][it.col || 0]; add(cyl(0.44, 0.44, 0.03, 24), M(c), 0, 0.015, 0); add(cyl(0.32, 0.32, 0.035, 24), M("#FFE8B8"), 0, 0.02, 0); add(cyl(0.18, 0.18, 0.04, 24), M(c), 0, 0.025, 0); break; }
      case "potplant": add(cyl(0.16, 0.12, 0.24, 10), M("#D9734E"), 0, 0.12, 0); add(ico(0.2, 1), M("#4CA83F", { flat: true }), 0, 0.38, 0); add(ico(0.12, 0), M("#5DBB4C", { flat: true }), 0.12, 0.48, 0.05); break;
      case "picnic": {
        const tex = this.canvasTex(64, 64, (x2) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { x2.fillStyle = (a + b) % 2 ? "#FFFFFF" : "#E8463A"; x2.fillRect(a * 8, b * 8, 8, 8); } }, "check");
        tex.magFilter = THREE.NearestFilter;
        add(box(0.92, 0.02, 0.92), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), 0, 0.01, 0);
        add(box(0.3, 0.2, 0.22), M("#C08A57"), 0.18, 0.12, -0.15); add(this.geo("handle", () => new THREE.TorusGeometry(0.1, 0.015, 6, 12, Math.PI)), woodD, 0.18, 0.22, -0.15);
        add(ico(0.06, 0), M("#E8463A"), -0.2, 0.06, 0.15); add(ico(0.06, 0), M("#7BC452"), -0.08, 0.06, 0.22);
        break;
      }
      case "bookshelf": {
        add(box(0.78, 0.9, 0.32), M("#8A5A33"), 0, 0.45, 0);
        const cols = ["#E8604C", "#3F6FD8", "#F2A93B", "#3FA34F", "#9B5DE5", "#2EC4B6"];
        for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) { const hgt = 0.16 + r(row * 7 + k) * 0.06; add(box(0.09, hgt, 0.22), M(cols[(row + k) % 6]), -0.28 + k * 0.11, 0.12 + row * 0.28 + hgt / 2, 0.06); }
        break;
      }
      case "birdbath": add(cyl(0.08, 0.14, 0.5, 10), M("#D8D2C8"), 0, 0.25, 0); add(cyl(0.34, 0.18, 0.12, 16), M("#E4DED4"), 0, 0.55, 0); add(cyl(0.29, 0.29, 0.02, 16), M("#59C6F2", { roughness: 0.1 }), 0, 0.61, 0); break;
      case "swing": {
        for (const x of [-0.42, 0.42]) { add(box(0.07, 1.05, 0.07), wood, x, 0.5, -0.2).rotation.x = 0.22; add(box(0.07, 1.05, 0.07), wood, x, 0.5, 0.2).rotation.x = -0.22; }
        add(box(0.98, 0.07, 0.07), woodD, 0, 1.0, 0);
        for (const x of [-0.16, 0.16]) add(cyl(0.01, 0.01, 0.62, 4), M("#EEE"), x, 0.68, 0);
        add(box(0.42, 0.05, 0.18), M("#E8604C"), 0, 0.37, 0); break;
      }
      case "mailbox": add(cyl(0.035, 0.035, 0.6, 6), woodD, 0, 0.3, 0); add(box(0.3, 0.24, 0.4), M("#E8463A"), 0, 0.7, 0); add(box(0.04, 0.14, 0.04), M("#FFD23F"), 0.17, 0.82, 0.08); break;
      case "well": {
        add(cyl(0.38, 0.4, 0.4, 14), M("#B8AFA6", { flat: true }), 0, 0.2, 0); add(cyl(0.3, 0.3, 0.02, 14), M("#2E7FB0", { roughness: 0.1 }), 0, 0.36, 0);
        for (const x of [-0.34, 0.34]) add(box(0.06, 0.8, 0.06), wood, x, 0.6, 0);
        add(cone(0.55, 0.32, 4), M("#C2473A", { flat: true }), 0, 1.12, 0).rotation.y = Math.PI / 4;
        break;
      }
      case "drum": add(cyl(0.24, 0.22, 0.4, 14), M(["#E8604C", "#3F6FD8", "#F2A93B", "#9B5DE5"][it.col || 0]), 0, 0.2, 0); add(cyl(0.25, 0.25, 0.03, 14), M("#FFF1DA"), 0, 0.41, 0); add(cyl(0.255, 0.255, 0.04, 14), M("#FFD23F"), 0, 0.06, 0); break;
      case "windmill": {
        add(cyl(0.22, 0.34, 1.3, 8), M("#F7EFE3"), 0, 0.65, 0); add(cone(0.32, 0.35, 8), M("#C2473A", { flat: true }), 0, 1.47, 0);
        const blades = new THREE.Group(); blades.position.set(0, 1.15, 0.3); g.add(blades);
        for (let k = 0; k < 4; k++) { const b = this.mesh(box(0.12, 0.7, 0.03), M("#FFFFFF")); b.position.y = 0.35; const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; arm.add(b); blades.add(arm); }
        g.userData.spinZ = blades; break;
      }
      case "snowman": add(sph(0.26), M("#FFFFFF"), 0, 0.24, 0); add(sph(0.19), M("#FFFFFF"), 0, 0.6, 0); add(cone(0.04, 0.16, 6), M("#FF8C42"), 0, 0.6, 0.2).rotation.x = Math.PI / 2; add(cyl(0.12, 0.12, 0.16, 10), M("#2B2140"), 0, 0.83, 0); add(cyl(0.2, 0.2, 0.06, 6), M(["#E8604C", "#3F6FD8"][(it.col || 0) % 2]), 0, 0.44, 0); break;
      case "rainbow": { RAINBOW.forEach((c, k) => add(box(1.0, 0.04, 0.14), this.glowMat(RAINBOW[(k + (it.col || 0)) % 7], 0.25), 0, 0.02, -0.43 + k * 0.143)); break; }
      case "moonstep": { add(box(0.96, 0.06, 0.96), this.glowMat("#8C7BFF", 0.45), 0, 0.03, 0); g.add(this.glowSprite(0, 0.2, 0, 1.4, "#B9A8FF", true)); break; }
      case "stump": add(cyl(0.22, 0.27, 0.26, 9), M("#8C8088", { flat: true }), 0, 0.13, 0); add(cyl(0.2, 0.2, 0.02, 9), M("#B5A9AE"), 0, 0.27, 0); break;
      case "wilt": for (let k = 0; k < 5; k++) { const o = add(cyl(0.015, 0.022, 0.38, 4), M("#8E8392"), (r(k) - 0.5) * 0.3, 0.17, (r(k + 5) - 0.5) * 0.3); o.rotation.set((r(k + 2) - 0.5) * 1.1, 0, (r(k + 3) - 0.5) * 1.1); } break;
      // ----- obstacles -----
      case "bramble": for (let k = 0; k < 9; k++) { const o = add(cyl(0.03, 0.05, 0.75, 4), M("#8A7F90", { flat: true }), (r(k) - 0.5) * 0.6, 0.3, (r(k + 5) - 0.5) * 0.6); o.rotation.set((r(k + 2) - 0.5) * 1.6, r(k) * 3, (r(k + 3) - 0.5) * 1.6); if (k % 2) add(ico(0.1, 0), M("#A39AAB", { flat: true }), o.position.x, 0.5, o.position.z); } break;
      case "thorns": for (let k = 0; k < 8; k++) { const o = add(cone(0.08, 0.9, 4), M("#2B2140", { flat: true, roughness: 0.4 }), (r(k) - 0.5) * 0.65, 0.4, (r(k + 5) - 0.5) * 0.65); o.rotation.set((r(k + 2) - 0.5) * 0.9, 0, (r(k + 3) - 0.5) * 0.9); } add(ico(0.3, 0), M("#3C2F55", { flat: true }), 0, 0.15, 0, [1.3, 0.5, 1.3]); break;
      case "fogbank": { const m = new THREE.MeshStandardMaterial({ color: "#E3E6EA", transparent: true, opacity: 0.82, roughness: 1, emissive: "#C9CED6", emissiveIntensity: 0.3, depthWrite: false });
        for (let k = 0; k < 3; k++) { const o = this.mesh(ico(0.45 + r(k) * 0.2, 2), m, false); o.position.set((r(k + 1) - 0.5) * 0.4, 0.45 + k * 0.18, (r(k + 2) - 0.5) * 0.4); g.add(o); } g.userData.fog = true; break; }
      case "dunepile": add(sph(0.5), M("#E9AE5F", { roughness: 1 }), 0, 0.05, 0, [1, 0.62, 1]); add(sph(0.3), M("#F0BB6E", { roughness: 1 }), 0.15, 0.3, -0.1, [1, 0.6, 1]); break;
      case "stormcloud": { for (let k = 0; k < 3; k++) add(ico(0.32 + r(k) * 0.12, 1), M("#5C5470", { roughness: 1 }), (k - 1) * 0.3, 0.9 + r(k + 4) * 0.15, (r(k + 2) - 0.5) * 0.3);
        const bolt = add(cone(0.06, 0.55, 3), new THREE.MeshBasicMaterial({ color: "#FFF27A", transparent: true, opacity: 0 }), 0, 0.45, 0); bolt.rotation.z = 0.3; g.userData.bolt = bolt; break; }
      // ----- landmarks -----
      case "tent": {
        const t = add(cone(0.72, 0.95, 4), M("#F28B30", { flat: true }), 0, 0.48, 0); t.rotation.y = Math.PI / 4; t.scale.set(1.15, 1, 0.9);
        add(box(0.28, 0.42, 0.04), M("#7A3E12"), 0, 0.2, 0.36);
        add(cyl(0.012, 0.012, 0.5, 4), woodD, 0, 1.12, 0); const flag = add(box(0.22, 0.13, 0.01), M("#FFD23F"), 0.11, 1.3, 0); g.userData.flag = flag;
        break;
      }
      case "sparkwell": {
        add(cyl(0.4, 0.44, 0.36, 14), M("#9C8FB5", { flat: true }), 0, 0.18, 0);
        add(cyl(0.32, 0.32, 0.02, 14), new THREE.MeshStandardMaterial({ color: "#FFE9A6", emissive: "#FFC63A", emissiveIntensity: 0.9 }), 0, 0.37, 0);
        const star = add(this.geo("bigstar", () => new THREE.OctahedronGeometry(0.2, 0)), new THREE.MeshStandardMaterial({ color: "#FFE066", emissive: "#FFB800", emissiveIntensity: 1.2, flatShading: true }), 0, 0.95, 0);
        g.userData.spin = star; g.add(this.glowSprite(0, 0.95, 0, 2.0, "#FFD23F", true));
        break;
      }
      case "lighthouse": {
        for (let k = 0; k < 6; k++) add(cyl(0.42 - k * 0.04, 0.46 - k * 0.04, 0.42, 14), M(k % 2 ? "#E8463A" : "#FFFFFF"), 0, 0.21 + k * 0.42, 0);
        add(cyl(0.5, 0.5, 0.06, 14), M("#2B2140"), 0, 2.55, 0);
        const lamp = add(cyl(0.2, 0.2, 0.32, 10), new THREE.MeshStandardMaterial({ color: "#FFF3B0", emissive: "#FFD23F", emissiveIntensity: 0.6 }), 0, 2.75, 0);
        add(cone(0.32, 0.36, 10), M("#2B2140"), 0, 3.08, 0);
        const beam = new THREE.Mesh(this.geo("lbeam", () => { const c = new THREE.ConeGeometry(0.9, 7, 16, 1, true); c.translate(0, -3.5, 0); c.rotateZ(Math.PI / 2); return c; }), new THREE.MeshBasicMaterial({ color: "#FFF3B0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        beam.position.y = 2.75; g.add(beam); g.userData.beam = beam; g.userData.glow = lamp.material;
        add(box(0.7, 0.55, 0.6), M("#FFF1DA"), 0.55, 0.28, 0.25); add(cone(0.55, 0.38, 4), M("#3F6FD8", { flat: true }), 0.55, 0.72, 0.25).rotation.y = Math.PI / 4;
        g.add(this.glowSprite(0, 2.75, 0, 3.2, "#FFE680"));
        break;
      }
      case "wren": { this.buildWren(g); g.userData.wren = true; break; }
      case "updraft": {
        if (it.top) { add(cyl(0.48, 0.5, 0.08, 20), M("#FFFFFF", { roughness: 1 }), 0, 0.04, 0); for (let k = 0; k < 6; k++) add(ico(0.16, 1), M("#FFFFFF"), Math.cos(k) * 0.48, 0.1, Math.sin(k) * 0.48); break; }
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(box(0.16, 0.18, 0.16), M(it.on ? "#BDE3FF" : "#9E97A3", { flat: true }), Math.cos(a) * 0.42, 0.09, Math.sin(a) * 0.42); }
        if (it.on) {
          const pts = []; for (let k = 0; k <= 80; k++) { const t = k / 80; pts.push(new THREE.Vector3(Math.cos(t * 26) * 0.4, t * (SKY_Y + 1), Math.sin(t * 26) * 0.4)); }
          const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.035, 5), new THREE.MeshBasicMaterial({ color: "#DFF4FF", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
          g.add(tube); g.userData.spinY = tube; g.add(this.glowSprite(0, 0.5, 0, 2.2, "#BDE3FF", true));
          // it leans towards the isle it reaches
          const [ax, az] = W(UPDRAFT), [bx, bz] = W(UPDRAFT_TOP); tube.rotation.x = Math.atan2(bz - az, SKY_Y + 1) * 0.0; void ax; void bx;
        }
        break;
      }
      case "steps": for (const [x, z, s] of [[-0.22, -0.2, 1], [0.2, 0.05, 0.85], [-0.1, 0.27, 0.75]]) add(cyl(0.2 * s, 0.24 * s, 0.14, 7), M("#B9B1A6", { flat: true }), x, 0.06, z).rotation.y = r(x * 9) * 3; break;
      case "bouncer": {
        add(cyl(0.12, 0.17, 0.42, 10), M("#FFF1DA"), 0, 0.21, 0);
        const cap = new THREE.Group(); cap.position.y = 0.38; g.add(cap); g.userData.spring = cap;
        const top = this.mesh(this.geo("bcap", () => new THREE.SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), M(["#FF5A7A", "#FF8A3D", "#B96BFF"][zn % 3])); top.scale.y = 0.75; cap.add(top);
        for (let k = 0; k < 6; k++) { const a = k * 1.05 + r(3), d = k ? 0.3 : 0; const sp = this.mesh(sph(0.075), M("#FFFFFF"), false); sp.position.set(Math.cos(a) * d, k ? 0.27 : 0.38, Math.sin(a) * d); cap.add(sp); }
        add(cyl(0.48, 0.48, 0.02, 20), this.glowMat("#FFE680", 0.35), 0, 0.01, 0); break;
      }
      case "storystone": {
        const on = !!(this.st.stones && this.st.stones[it.key]);
        add(cyl(0.42, 0.48, 0.14, 8), M("#8E8599", { flat: true }), 0, 0.07, 0);
        add(box(0.5, 1.15, 0.24), M("#A79FB4", { flat: true }), 0, 0.7, 0).rotation.z = 0.04;
        add(box(0.3, 0.3, 0.02), on ? this.glowMat("#5FF2E1", 1.1) : M("#6F6680"), 0, 0.8, 0.125).rotation.z = Math.PI / 4;
        if (on) g.add(this.glowSprite(0, 0.8, 0.2, 1.8, "#5FF2E1", true));
        break;
      }
      case "cache": {
        add(cyl(0.17, 0.13, 0.3, 10), M("#C9774A"), 0, 0.15, 0); add(cyl(0.12, 0.17, 0.08, 10), M("#B5653C"), 0, 0.34, 0);
        add(cyl(0.18, 0.18, 0.04, 10), M("#FFD23F", { metalness: 0.4, roughness: 0.3 }), 0, 0.2, 0);
        g.add(this.glowSprite(0, 0.45, 0, 1.2, "#FFD23F", true)); break;
      }
      case "dock": {   // a little jetty with a raft tied up
        add(box(0.9, 0.08, 0.7), wood, 0, 0.12, 0); for (const [x, z] of [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]]) add(cyl(0.05, 0.05, 0.4, 6), woodD, x, 0.1, z);
        const raft = this.raftModel(); raft.position.set(0, 0.2, 0); raft.scale.setScalar(0.7); g.add(raft); g.userData.sway = true;
        add(cyl(0.02, 0.02, 0.9, 4), woodD, 0.38, 0.55, 0.28); const fl = add(box(0.3, 0.18, 0.02), M("#E8463A"), 0.53, 0.88, 0.28); g.userData.flag = fl;
        break;
      }
      case "starlamp": {
        add(cyl(0.05, 0.07, 1.1, 6), M("#3B3060"), 0, 0.55, 0);
        const star = add(this.geo("star5", () => { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + Math.PI / 2, rr = k % 2 ? 0.12 : 0.28; sh[k ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); }), new THREE.MeshStandardMaterial({ color: "#FFE680", emissive: "#FFC93C", emissiveIntensity: 0.6, roughness: 0.3 }), 0, 1.3, -0.04);
        g.userData.glow = star.material; g.userData.spinY = star; g.add(this.glowSprite(0, 1.3, 0, 2.8, "#FFE680")); break;
      }
      case "flowerarch": {
        const arch = add(this.geo("arch", () => new THREE.TorusGeometry(0.55, 0.06, 6, 16, Math.PI)), M("#7FB548"), 0, 0.05, 0);
        if (it.r % 2) arch.rotation.y = Math.PI / 2;
        for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, x = Math.cos(a) * 0.55, y = 0.05 + Math.sin(a) * 0.55; const f = add(ico(0.07, 0), M(FLOWER_COLS[k % FLOWER_COLS.length]), it.r % 2 ? 0 : x, y, it.r % 2 ? x : 0); f.rotation.y = k; }
        break;
      }
      case "lettertotem": {
        const cols = ["#E8463A", "#3F6FD8", "#3FA34F", "#F2A93B"];
        for (let k = 0; k < 3; k++) {
          add(box(0.34, 0.34, 0.34), M(cols[(k + (it.col || 0)) % 4]), 0, 0.17 + k * 0.36, 0).rotation.y = (r(k) - 0.5) * 0.4 + (it.r || 0) * Math.PI / 2;
          const t = this.textPlane("ABCDEFGHIJKLMNOPRSTUW"[Math.floor(r(k + 5) * 21)], 0.26, 0.26, { color: "#FFF6DF", font: "900 380px 'Baloo 2', sans-serif" }); t.position.set(0, 0.17 + k * 0.36, 0.175); g.add(t);
        }
        break;
      }
      case "lmpart": return null;
      case "landmark": this.landmark(g, it.kind, zn, add, { box, cyl, ico, cone, sph, M, r }); break;
      case "page": {
        const tex = this.canvasTex(64, 80, (x2) => { x2.fillStyle = "#FFF6DF"; x2.fillRect(0, 0, 64, 80); x2.strokeStyle = "#C9A06A"; x2.lineWidth = 3; x2.strokeRect(2, 2, 60, 76); x2.fillStyle = "#8A6A40"; for (let k = 0; k < 7; k++) x2.fillRect(9, 14 + k * 8, 30 + (k * 13) % 18, 3); x2.fillStyle = "#B0263A"; x2.font = "bold 18px serif"; x2.fillText("✦", 40, 72); }, "pagetex");
        const p = new THREE.Mesh(this.geo("pageplane", () => new THREE.PlaneGeometry(0.42, 0.52)), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, emissive: "#FFF2C0", emissiveIntensity: 0.35, roughness: 0.7 }));
        p.position.y = 0.75; p.castShadow = true; g.add(p); g.userData.page = p;
        g.add(this.glowSprite(0, 0.75, 0, 1.8, "#FFE680", true));
        add(cyl(0.3, 0.3, 0.02, 20), this.glowMat("#FFE680", 0.4), 0, 0.01, 0);
        break;
      }
      case "shrine": case "lexicon": {
        const gd = GUARDIANS[it.g], big = it.id === "lexicon";
        add(cyl(big ? 1.4 : 1.05, big ? 1.55 : 1.15, 0.34, 8), M("#A79FAE", { flat: true }), 0, 0.17, 0);
        add(cyl(big ? 1.1 : 0.82, big ? 1.2 : 0.9, 0.22, 8), M("#C4BCCB", { flat: true }), 0, 0.45, 0);
        const runes = []; const rm = new THREE.MeshStandardMaterial({ color: "#8E86A0", emissive: gd.aura, emissiveIntensity: 0, roughness: 0.6 });
        for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, rr = big ? 1.3 : 1.0; const pil = add(box(0.2, 0.9, 0.2), M("#B3AABB", { flat: true }), Math.cos(a) * rr, 0.6, Math.sin(a) * rr); void pil; const rune = add(box(0.21, 0.2, 0.21), rm, Math.cos(a) * rr, 0.85, Math.sin(a) * rr); runes.push(rune); }
        if (big) { // the Great Lexicon: a giant open book
          const pageTex = this.canvasTex(128, 96, (x2) => { x2.fillStyle = "#FFF6DF"; x2.fillRect(0, 0, 128, 96); x2.fillStyle = "#B9A27A"; for (let k = 0; k < 9; k++) { x2.fillRect(10, 12 + k * 9, 44, 3); x2.fillRect(74, 12 + k * 9, 44, 3); } }, "lexpage");
          const pm = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.8 });
          const l = add(box(0.9, 0.08, 1.1), pm, -0.46, 0.75, 0); l.rotation.z = 0.25; const rr = add(box(0.9, 0.08, 1.1), pm, 0.46, 0.75, 0); rr.rotation.z = -0.25;
          add(box(1.9, 0.06, 1.2), M("#7A1F2B"), 0, 0.62, 0);
        }
        g.userData.runes = runes; g.userData.runeMat = rm; g.userData.g = it.g;
        break;
      }
      default: add(box(0.4, 0.4, 0.4), M("#ccc"), 0, 0.2, 0);
    }
    return g;
  }
  buildWren(g) {
    const M = c => this.mat(c);
    const body = this.mesh(this.geo("wbody", () => new THREE.CapsuleGeometry(0.22, 0.26, 4, 12)), M("#FFC12E")); body.position.y = 0.38; g.add(body);
    const head = this.mesh(this.geo("whead", () => new THREE.SphereGeometry(0.22, 20, 16)), M("#F6D2B5")); head.position.y = 0.82; g.add(head);
    const hair = this.mesh(this.geo("whair", () => new THREE.SphereGeometry(0.235, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.2)), M("#C9C1D6")); hair.position.y = 0.85; hair.rotation.x = -0.3; g.add(hair);
    const bun = this.mesh(this.geo("wbun", () => new THREE.SphereGeometry(0.1, 12, 10)), M("#C9C1D6")); bun.position.set(0, 1.07, -0.08); g.add(bun);
    for (const x of [-0.08, 0.08]) { const gl = this.mesh(this.geo("wgl", () => new THREE.TorusGeometry(0.05, 0.012, 6, 14)), M("#3B2A5A"), false); gl.position.set(x, 0.82, 0.2); g.add(gl); const e = this.mesh(this.geo("weye", () => new THREE.SphereGeometry(0.022, 8, 8)), M("#2B2140"), false); e.position.set(x, 0.82, 0.205); g.add(e); }
    const book = this.mesh(this.geo("wbook", () => new RoundedBoxGeometry(0.2, 0.26, 0.06, 2, 0.02)), M("#B0263A")); book.position.set(0.24, 0.45, 0.12); book.rotation.z = 0.3; g.add(book);
    for (const x of [-0.09, 0.09]) { const f = this.mesh(this.geo("wfoot", () => new THREE.CapsuleGeometry(0.06, 0.06, 4, 8)), M("#2E5A8A")); f.position.set(x, 0.07, 0); g.add(f); }
    g.rotation.y = 0.5;
  }
  /** A biome's landmark: a big model standing on a 3 × 3 patch. */
  landmark(g, kind, zn, add, { box, cyl, ico, cone, sph, M, r }) {
    switch (kind) {
      case "oak": {   // the Great Oak
        add(cyl(0.5, 0.85, 2.6, 9), M("#8A5A33", { flat: true }), 0, 1.3, 0);
        for (const [x, y, z, s] of [[0, 3.4, 0, 1.5], [0.9, 3.0, 0.3, 1.1], [-0.9, 3.0, -0.2, 1.15], [0.2, 3.1, -0.9, 1.05], [-0.3, 3.0, 0.9, 1.0], [0, 4.2, 0, 0.9]]) add(ico(s, 1), M(["#5DB84A", "#4FA83F", "#6CC657"][Math.floor(r(x * 7 + z) * 3)], { flat: true }), x, y, z);
        for (let k = 0; k < 7; k++) add(sph(0.12), M("#FF6FA8"), Math.cos(k) * 1.3, 3 + r(k) * 1.1, Math.sin(k) * 1.3);
        break;
      }
      case "arch": {   // a stone sea arch (on the Skyreach Isles, made of cloud-stone)
        const col = zn === Z.sky ? "#F2EEFF" : "#E3B98A", col2 = zn === Z.sky ? "#D9D1F5" : "#CFA071";
        for (const x of [-1.05, 1.05]) for (let k = 0; k < 4; k++) add(box(0.75, 0.68, 0.75), M(k % 2 ? col : col2, { flat: true }), x + (r(k + x) - 0.5) * 0.1, 0.34 + k * 0.66, 0);
        add(box(3.0, 0.6, 0.8), M(col, { flat: true }), 0, 2.95, 0); add(box(2.0, 0.4, 0.7), M(col2, { flat: true }), 0.2, 3.45, 0);
        g.rotation.y = r(5) * Math.PI; break;
      }
      case "toadstool": {   // a giant glowing toadstool
        add(cyl(0.42, 0.6, 2.4, 12), M("#FFF1DA"), 0, 1.2, 0);
        const cap = add(this.geo("tcap", () => new THREE.SphereGeometry(1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), this.mat("#8E72FF", { emissive: "#5A3BE0", emissiveIntensity: 0.1, flatShading: true }), 0, 2.3, 0); cap.scale.y = 0.62;
        for (let k = 0; k < 9; k++) { const a = k * 0.7, d = 0.5 + r(k) * 0.9; add(sph(0.16), this.glowMat("#C9F7FF", 0.6), Math.cos(a) * d, 2.3 + Math.sqrt(Math.max(0, 1 - (d / 1.6) ** 2)) * 0.99, Math.sin(a) * d); }
        g.add(this.glowSprite(0, 2.0, 0, 4.5, "#9B8CFF")); break;
      }
      case "tower": {   // a tumbledown tower in the swamp
        for (let k = 0; k < 5; k++) add(cyl(0.95 - k * 0.04, 1.0 - k * 0.04, 0.72, 10), M(k % 2 ? "#8C9A80" : "#7C8A70", { flat: true }), 0, 0.36 + k * 0.72, 0);
        add(box(0.6, 0.7, 0.5), M("#7C8A70", { flat: true }), 0.55, 3.95, 0.3); add(box(0.5, 0.45, 0.5), M("#8C9A80", { flat: true }), -0.5, 3.8, -0.4);
        add(box(0.3, 0.5, 0.1), this.glowMat("#FFD27A", 0.5), 0, 2.2, 0.92);
        for (let k = 0; k < 6; k++) add(box(0.08, 1.4 + r(k) * 1.2, 0.05), M("#4E7F3A"), Math.cos(k * 1.1) * 0.95, 1.2 + r(k + 3), Math.sin(k * 1.1) * 0.95);
        break;
      }
      case "spire": {   // a spire of ice crystals
        const ice = this.mat("#BFEFFF", { emissive: "#7FD8FF", emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.1, flatShading: true });
        for (const [x, z, hgt, t] of [[0, 0, 4.2, 0], [0.7, 0.3, 2.6, 0.25], [-0.6, 0.5, 2.2, -0.3], [0.2, -0.75, 2.9, 0.2], [-0.5, -0.5, 1.8, -0.25]]) { const o = add(this.geo("oct", () => new THREE.OctahedronGeometry(0.22, 0)), ice, x, hgt / 2, z, [2.2, hgt * 2.2, 2.2]); o.rotation.z = t; }
        g.add(this.glowSprite(0, 2.5, 0, 4, "#BDE3FF")); break;
      }
      case "bones": {   // the bones of an ancient dragon
        const bone = M("#F1E9DA");
        for (let k = 0; k < 5; k++) { const rib = add(this.geo("rib", () => new THREE.TorusGeometry(1.0, 0.11, 6, 18, Math.PI)), bone, -1.1 + k * 0.55, 0.05, 0); rib.rotation.y = Math.PI / 2; rib.scale.setScalar(1 - Math.abs(k - 2) * 0.12); }
        add(box(3.0, 0.18, 0.18), bone, 0, 0.12, 0); add(ico(0.45, 0), bone, 1.65, 0.4, 0); add(cone(0.12, 0.5, 6), bone, 1.75, 0.85, 0.2);
        break;
      }
      case "pyramid": {   // a sand-stone step pyramid with a letter on top
        [[2.8, 0.6], [2.1, 0.6], [1.4, 0.6], [0.7, 0.6]].forEach(([w, hgt], k) => add(box(w, hgt, w), M(k % 2 ? "#E8B56A" : "#D9A35A", { flat: true }), 0, 0.3 + k * 0.6, 0));
        const letter = this.textPlane("W", 0.6, 0.6, { font: "900 380px 'Baloo 2', sans-serif", color: "#7A4E21" }); letter.position.set(0, 2.1, 0.36); g.add(letter);
        break;
      }
    }
  }
  /** Floats over a Lost Page that is still under grey ground or sand, so children know where to look. */
  pageBeacon() {
    const g = new THREE.Group();
    const tex = this.canvasTex(64, 64, (x2) => { x2.font = "900 52px sans-serif"; x2.textAlign = "center"; x2.textBaseline = "middle"; x2.shadowColor = "#FFB300"; x2.shadowBlur = 10; x2.fillStyle = "#FFE680"; x2.fillText("✦", 32, 34); }, "hintstar");
    const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    star.scale.set(1.3, 1.3, 1); g.add(star, this.glowSprite(0, 0, 0, 2.6, "#FFD23F", true));
    g.userData.beacon = g; return g;
  }
  glowSprite(x, y, z, size, col = "#FFC46B", always = false) {
    const tex = this.canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, col + "ff"); gr.addColorStop(0.35, col + "66"); gr.addColorStop(1, col + "00"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, "glow" + col);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: always ? 0.6 : 0 }));
    s.scale.set(size, size, 1); s.position.set(x, y, z); s.userData.nightGlow = !always; s.userData.alwaysGlow = always; s.castShadow = false;
    return s;
  }

  // ---------- creatures as chunky vinyl toys ----------
  async creatureImage(id, shiny) {
    const key = id + (shiny ? "*" : "");
    if (this.imgCache.has(key)) return this.imgCache.get(key);
    const p = (async () => {
      const svg = this.opts.svgFor(id, shiny).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ');
      const img = new Image();
      await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
      return img;
    })();
    this.imgCache.set(key, p); return p;
  }
  /**
   * Builds a puffy, closed 3D shape from the creature's artwork: the outline is traced on a grid,
   * the front and back bulge out like a vinyl toy, and the sides are sealed with the art's outline colour.
   * The result is 1 unit wide, standing on y = 0.
   */
  async puffy(id, shiny) {
    const key = id + (shiny ? "*" : "");
    if (this.puffCache.has(key)) return this.puffCache.get(key);
    const p = (async () => {
      const img = await this.creatureImage(id, shiny);
      const R = 256, G = 84, pad = 6;
      const tc = document.createElement("canvas"); tc.width = tc.height = R; const tg = tc.getContext("2d");
      tg.drawImage(img, pad, pad, R - pad * 2, R - pad * 2);
      const tex = new THREE.CanvasTexture(tc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mc = document.createElement("canvas"); mc.width = mc.height = G + 1; const mg = mc.getContext("2d", { willReadFrequently: true });
      mg.drawImage(tc, 0, 0, G + 1, G + 1);
      const a = mg.getImageData(0, 0, G + 1, G + 1).data, M1 = G + 1;
      const inside = new Uint8Array(M1 * M1); for (let k = 0; k < M1 * M1; k++) inside[k] = a[k * 4 + 3] > 110 ? 1 : 0;
      // distance to the outline (two-pass chamfer)
      const d = new Float32Array(M1 * M1); for (let k = 0; k < M1 * M1; k++) d[k] = inside[k] ? 1e4 : 0;
      const at = (x, y) => (x < 0 || y < 0 || x >= M1 || y >= M1) ? 0 : d[y * M1 + x];
      for (let y = 0; y < M1; y++) for (let x = 0; x < M1; x++) { const k = y * M1 + x; if (!inside[k]) continue; d[k] = Math.min(d[k], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
      for (let y = M1 - 1; y >= 0; y--) for (let x = M1 - 1; x >= 0; x--) { const k = y * M1 + x; if (!inside[k]) continue; d[k] = Math.min(d[k], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
      let dmax = 1; for (let k = 0; k < d.length; k++) dmax = Math.max(dmax, d[k]);
      const T = 0.15, rim = 0.035;
      const hAt = k => rim + T * Math.sqrt(Math.min(1, d[k] / (dmax * 0.7)));
      const pos = [], uv = [], col = [], index = [], vf = new Int32Array(M1 * M1).fill(-1), vb = new Int32Array(M1 * M1).fill(-1);
      let minY = 1, n = 0;
      for (let y = 0; y < M1; y++) for (let x = 0; x < M1; x++) {
        const k = y * M1 + x; if (!inside[k]) continue;
        const px = x / G - 0.5, py = 0.5 - y / G, hz = hAt(k), u = x / G, v = 1 - y / G;
        pos.push(px, py, hz); uv.push(u, v); col.push(1, 1, 1); vf[k] = n++;
        pos.push(px, py, -hz); uv.push(u, v); col.push(0.82, 0.82, 0.86); vb[k] = n++;
        minY = Math.min(minY, py);
      }
      const edges = new Map(), tri = (A, B, Cc) => {
        index.push(vf[A], vf[B], vf[Cc]); index.push(vb[A], vb[Cc], vb[B]);
        for (const [p1, p2] of [[A, B], [B, Cc], [Cc, A]]) { const key2 = p1 < p2 ? p1 + "," + p2 : p2 + "," + p1; const e = edges.get(key2); if (e) e.n++; else edges.set(key2, { n: 1, p: p1, q: p2 }); }
      };
      for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
        const A = y * M1 + x, B = A + 1, Cc = A + M1, D = Cc + 1, ia = inside[A], ib = inside[B], ic = inside[Cc], id2 = inside[D], cnt = ia + ib + ic + id2;
        // front faces look at +z: (A, C, B) is anticlockwise seen from the front (image y runs down)
        if (cnt === 4) { tri(A, Cc, B); tri(B, Cc, D); }
        else if (cnt === 3) { if (!ia) tri(B, Cc, D); else if (!ib) tri(A, Cc, D); else if (!ic) tri(A, D, B); else tri(A, Cc, B); }
      }
      // smooth the traced outline, so the edge is a clean curve instead of grid steps
      const nb = new Map(), link = (p1, p2) => { if (!nb.has(p1)) nb.set(p1, []); nb.get(p1).push(p2); };
      for (const e of edges.values()) if (e.n === 1) { link(e.p, e.q); link(e.q, e.p); }
      for (let pass = 0; pass < 4; pass++) {
        const next = new Map();
        for (const [k, list] of nb) {
          if (list.length !== 2) continue;
          const f = vf[k] * 3, f1 = vf[list[0]] * 3, f2 = vf[list[1]] * 3;
          next.set(k, [pos[f] * 0.5 + (pos[f1] + pos[f2]) * 0.25, pos[f + 1] * 0.5 + (pos[f1 + 1] + pos[f2 + 1]) * 0.25]);
        }
        for (const [k, [sx, sy]] of next) for (const v2 of [vf[k], vb[k]]) { pos[v2 * 3] = sx; pos[v2 * 3 + 1] = sy; }
      }
      // seal the sides
      for (const e of edges.values()) {
        if (e.n !== 1) continue;
        const pf = vf[e.p], qf = vf[e.q], pb = vb[e.p], qb = vb[e.q];
        const base2 = n; const P = i2 => [pos[i2 * 3], pos[i2 * 3 + 1], pos[i2 * 3 + 2]];
        for (const v2 of [pf, qf, qb, pb]) { pos.push(...P(v2)); uv.push(uv[v2 * 2], uv[v2 * 2 + 1]); col.push(0.9, 0.9, 0.92); n++; }
        index.push(base2, base2 + 2, base2 + 1, base2, base2 + 3, base2 + 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(index); geo.translate(0, -minY, 0); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const mat = new THREE.MeshPhysicalMaterial({ map: tex, vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, emissive: "#FFFFFF", emissiveMap: tex, emissiveIntensity: 0.12, side: THREE.DoubleSide });
      return { geo, mat, height: 1 - (minY + 0.5) * 0 };
    })();
    this.puffCache.set(key, p); return p;
  }
  /** A vinyl creature, `size` units wide, in a group whose origin is at its feet. */
  async makeCreature(id, shiny, size = 1.15, matOverride = null) {
    const grp = new THREE.Group(), body = new THREE.Group();
    let m;
    if (BUDDY_GLB[id]) { m = this.buddyModel(id, shiny, matOverride, grp); }
    else { const { geo, mat } = await this.puffy(id, shiny); m = this.mesh(geo, matOverride || mat); }
    m.scale.setScalar(size); body.add(m);
    grp.add(body); grp.userData.body = body; grp.userData.toy = m; grp.userData.size = size;
    // a soft round shadow, so it feels grounded even in shade
    const sh = new THREE.Mesh(this.geo("blob", () => new THREE.CircleGeometry(0.5, 20)), new THREE.MeshBasicMaterial({ map: this.canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(30,20,40,.35)"); gr.addColorStop(1, "rgba(30,20,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, "blobtex"), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.setScalar(size * 0.9); grp.add(sh);
    grp.userData.face = 0; grp.userData.squash = 0;
    return grp;
  }
  /** A Blender-modelled buddy: shiny ones are hue-turned like the sprite's shiny filter; moving parts get pivots in grp.userData.wag. */
  buddyModel(id, shiny, matOverride, grp) {
    const toy = new THREE.Group(), src = BUDDY_GLB[id].clone(true), wag = {};
    for (const [k, [, at]] of Object.entries(BUDDY_PIVOTS[id])) { const g = new THREE.Group(); g.position.fromArray(at); toy.add(g); wag[k] = g; }
    for (const o of [...src.children]) {
      if (!o.isMesh) continue;
      if (matOverride) o.material = matOverride;
      else if (shiny) { o.material = o.material.clone(); o.material.color.offsetHSL(150 / 360, 0, 0); }
      o.castShadow = !/Eye|Pupil|Shine|Blush|Mouth|Tongue|Nose|Line|Mark|Letter/.test(o.name); o.receiveShadow = true;
      const hit = Object.entries(BUDDY_PIVOTS[id]).find(([, [re]]) => re.test(o.name));
      if (hit) { o.position.sub(wag[hit[0]].position); wag[hit[0]].add(o); } else toy.add(o);
    }
    grp.userData.wag = Object.entries(wag).map(([k, g]) => [g, BUDDY_PIVOTS[id][k]]); return toy;
  }
  async addResident(id, tile, shiny) {
    if (this.residentObjs.has(id)) return;
    const o = await this.makeCreature(id, shiny, 1.1); o.traverse(c => c.userData.resident = id);
    Object.assign(o.userData, { resident: id, home: tile, at: tile, from: this.worldOf(tile), to: this.worldOf(tile), t: 1, wait: Math.random() * 3 });
    o.position.copy(this.worldOf(tile)); this.scene.add(o); this.residentObjs.set(id, o);
  }
  removeResident(id) { const o = this.residentObjs.get(id); if (o) { this.scene.remove(o); this.residentObjs.delete(id); } }
  setResidentHome(id, tile) { const o = this.residentObjs.get(id); if (o) o.userData.home = tile; }
  async setSighting(key, tile, sp) {
    this.clearSighting(key);
    const grp = new THREE.Group(); grp.userData.sighting = key;
    const star = this.mesh(this.geo("bigstar", () => new THREE.OctahedronGeometry(0.2, 0)), new THREE.MeshStandardMaterial({ color: "#FFE066", emissive: "#FFB800", emissiveIntensity: 1.3, flatShading: true }));
    star.position.y = 1.9; star.scale.setScalar(1.2); grp.add(star); grp.userData.star = star;
    const beam = new THREE.Mesh(this.geo("beam", () => new THREE.CylinderGeometry(0.35, 0.55, 3.2, 16, 1, true)), new THREE.MeshBasicMaterial({ color: "#FFE9A6", transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.y = 1.6; grp.add(beam);
    const sil = await this.makeCreature(sp, false, 0.95, this.mat("#2B2140", { roughness: 0.5, transparent: true, opacity: 0.88 }));
    grp.add(sil); grp.userData.sil = sil;
    grp.add(this.glowSprite(0, 1.9, 0, 2.2, "#FFD23F", true));
    grp.traverse(c => c.userData.sighting = key);
    grp.position.copy(this.worldOf(tile)); this.scene.add(grp); this.sightObjs.set(key, grp);
  }
  clearSighting(key) { const o = this.sightObjs.get(key); if (o) { this.scene.remove(o); this.sightObjs.delete(key); } }

  // ---------- the guardians on their shrines ----------
  async dressShrine(o, g) {
    const gd = GUARDIANS[g]; if (!gd) return;
    const awake = !!this.st.awake[g], size = g === Z.heart ? 3.2 : 2.1;
    const stone = new THREE.MeshStandardMaterial({ color: "#ABA3B5", roughness: 0.95, metalness: 0 });
    const statue = await this.makeCreature(gd.id, false, size, awake ? null : stone);
    if (this.itemObjs.get(this.tileOfShrine(g)) !== o) return;   // the shrine was redrawn meanwhile
    statue.position.y = 0.56; statue.userData.stone = stone; statue.traverse(c => c.userData.tile = this.tileOfShrine(g));
    o.add(statue); o.userData.statue = statue; o.userData.awake = awake;
    if (awake) this.addAura(o, gd);
    this.guardianObjs[g] = o;
  }
  tileOfShrine(g) { return SHRINES[g]; }
  addAura(o, gd) {
    if (o.userData.aura) return;
    const aura = new THREE.Group(); aura.position.y = 0.6;
    const ring = new THREE.Mesh(this.geo("auraRing", () => new THREE.TorusGeometry(1.25, 0.05, 8, 48)), new THREE.MeshBasicMaterial({ color: gd.aura, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; aura.add(ring);
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (let k = 0; k < 8; k++) {
      const ch = letters[(k * 7 + gd.id.length) % 26];
      const t = this.canvasTex(64, 64, (g) => { g.fillStyle = gd.aura; g.font = "900 46px 'Baloo 2', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#fff"; g.shadowBlur = 8; g.fillText(ch, 32, 36); }, "rune" + ch + gd.aura);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.set(0.45, 0.45, 1); s.userData.a = k / 8 * Math.PI * 2; aura.add(s);
    }
    aura.add(this.glowSprite(0, 1.2, 0, 4.2, gd.aura, true));
    o.add(aura); o.userData.aura = aura;
  }
  /** The shrine glows when its chapter’s goals are done. */
  setShrineReady(g, ready) { const o = this.guardianObjs[g] || this.itemObjs.get(SHRINES[g]); if (o) o.userData.ready = ready; }

  // ---------- cinematics ----------
  /** Points the camera at a world position for a while (null to follow the player again). */
  /** Moves the camera to look at pos. With dir (a direction from pos to the camera), it also swings round to that side. */
  focusOn(pos, dist = 14, height = 0.55, dir = null) { this.focus = pos ? { pos: pos.clone(), dist, height, dir: dir ? dir.clone().normalize() : null } : null; }
  shake(ms = 450, amt = 0.25) { this.shakeT = performance.now() + ms; this.shakeAmt = amt; }
  setTint(amt, col) { this.tint.want = amt; if (col) this.tint.col.set(col); }
  trialStart(g, runes) {
    const o = this.guardianObjs[g] || this.itemObjs.get(SHRINES[g]); if (!o) return;
    // aim below the statue so it sits in the top of the screen, above the question card
    const p = o.position.clone(); p.y += 0.4;
    // look from the outside of the island inwards, so the camp and lighthouse are never in the way
    const out = new THREE.Vector3(o.position.x, 0, o.position.z); if (out.lengthSq() < 1) out.set(0, 0, 1); out.normalize();
    this.focusOn(p, g === Z.heart ? 36 : 28, 0.5, new THREE.Vector3(out.x * 0.8, 1.05, out.z * 0.8)); this.viewLift = 0.24;
    this.setTint(0.7, "#1A1033");
    if (o.userData.statue) { o.userData.rise = performance.now(); }
    // a ring of rune stones to break, one per right answer needed
    const ring = new THREE.Group(); ring.position.y = 1.6;
    for (let k = 0; k < runes; k++) {
      const a = k / runes * Math.PI * 2;
      const r = this.mesh(this.geo("runestone", () => new THREE.OctahedronGeometry(0.26, 0)), new THREE.MeshStandardMaterial({ color: "#2B2140", emissive: GUARDIANS[g].aura, emissiveIntensity: 1.4, flatShading: true }), false);
      r.position.set(Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3); r.userData.a = a; ring.add(r);
    }
    o.add(ring); o.userData.trialRing = ring; this.trialObj = o;
  }
  trialHit(k) {
    const o = this.trialObj; if (!o || !o.userData.trialRing) return;
    const r = o.userData.trialRing.children[k]; if (!r || r.userData.broken) return;
    r.userData.broken = performance.now();
    const wp = new THREE.Vector3(); r.getWorldPosition(wp); this.burstAt(wp, ["#FFFFFF", GUARDIANS[o.userData.g].aura, "#FFE680"], 26);
  }
  trialMiss() { this.shake(500, 0.3); const o = this.trialObj; if (o && o.userData.statue) o.userData.roar = performance.now(); }
  trialEnd(win) {
    const o = this.trialObj; this.trialObj = null; if (!o) return;
    if (o.userData.trialRing) { o.remove(o.userData.trialRing); o.userData.trialRing = null; }
    const g = o.userData.g, gd = GUARDIANS[g];
    if (win && o.userData.statue) {
      const toy = o.userData.statue.userData.toy;
      this.puffy(gd.id, false).then(({ mat }) => { toy.material = mat; });
      this.addAura(o, gd); o.userData.awake = true; o.userData.rise = 0;
      this.burstAt(o.position.clone().add(new THREE.Vector3(0, 2, 0)), ["#FFFFFF", gd.aura, gd.colour, "#FFE680"], 80);
      this.wave(g === Z.heart ? -1 : g, SHRINES[g]);
    } else if (o.userData.statue) { o.userData.rise = 0; o.userData.statue.position.y = 0.56; }
    this.setTint(0); this.viewLift = 0;
  }
  /** The woken guardian flies a lap of the island, then lands again. Resolves when it’s home. */
  flyLap(g, ms = 7000) {
    const o = this.guardianObjs[g]; if (!o || !o.userData.statue) return Promise.resolve();
    return new Promise(done => { this.flight = { o, statue: o.userData.statue, t0: performance.now(), ms, done }; });
  }

  // ---------- the player, their buddy, and friends visiting ----------
  chibi(colour) {
    const col = PROFILE_COLOURS[colour] || colour || "#3E5BD8";
    if (HERO) return this.wizard(col);
    const p = new THREE.Group(), M = c => this.mat(c);
    const body = this.mesh(this.geo("pbody", () => new THREE.CapsuleGeometry(0.2, 0.22, 4, 12)), M(col)); body.position.y = 0.36; p.add(body);
    const belt = this.mesh(this.geo("pbelt", () => new THREE.CylinderGeometry(0.215, 0.215, 0.06, 16)), M("#4A3B52")); belt.position.y = 0.32; p.add(belt);
    const head = this.mesh(this.geo("phead", () => new THREE.SphereGeometry(0.22, 20, 16)), M("#F6D2B5")); head.position.y = 0.78; p.add(head);
    const hat = this.mesh(this.geo("phat", () => new THREE.SphereGeometry(0.235, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), M(col)); hat.position.y = 0.82; p.add(hat);
    const brim = this.mesh(this.geo("pbrim", () => new THREE.CylinderGeometry(0.17, 0.17, 0.03, 16)), M(col)); brim.position.set(0, 0.84, 0.2); brim.scale.set(1, 1, 0.7); p.add(brim);
    for (const x of [-0.08, 0.08]) { const e = this.mesh(this.geo("peye", () => new THREE.SphereGeometry(0.032, 8, 8)), M("#2B2140"), false); e.position.set(x, 0.77, 0.2); p.add(e); }
    const bag = this.mesh(this.geo("pbag", () => new RoundedBoxGeometry(0.26, 0.26, 0.12, 2, 0.04)), M("#F2A93B")); bag.position.set(0, 0.42, -0.2); p.add(bag);
    for (const x of [-0.09, 0.09]) { const f = this.mesh(this.geo("pfoot", () => new THREE.CapsuleGeometry(0.06, 0.06, 4, 8)), M("#4A3B52")); f.position.set(x, 0.07, 0); p.add(f); }
    p.parts = { hat, brim, bag, col };
    return p;
  }
  /** The wizard explorer in this player's colour: robe and hat take their colour, the gold belt takes the bag colour. */
  wizard(col) {
    const p = new THREE.Group(), hat = new THREE.Group(), src = HERO.clone(true), dark = C(col).offsetHSL(0, 0, -0.14);
    let brim = null, belt = null; const anim = {};
    hat.position.y = 0.75;   // the hat's pivot is the brim (HAT_Z in assets/models/CH_Wizard), so it sways from the head
    for (const o of [...src.children]) {
      if (!o.isMesh) continue;
      const role = (o.material.name || "").replace("MAT_Wizard_", "");
      if (role === "Robe") o.material = this.mat(col); else if (role === "RobeDark") o.material = this.mat("#" + dark.getHexString());
      o.castShadow = !/Eye|Shine|Blush|Mouth/.test(o.name); o.receiveShadow = true;
      if (/HatBrim/.test(o.name)) brim = o;
      if (/Belt/.test(o.name)) belt = o;
      const m = /(Hand|Boot)(L|R)$/.exec(o.name); if (m) anim[m[1].toLowerCase() + m[2]] = { o, base: o.position.clone() };
      if (/HatCone|HatBand|HatDot/.test(o.name)) { o.position.y -= 0.75; hat.add(o); } else p.add(o);
    }
    p.add(hat);
    p.parts = { hat, brim: brim || hat, bag: belt || hat, col, hatDrop: -0.17, anim };   // wardrobe hats sit lower: the wizard's head is lower
    return p;
  }
  /** The wizard's parts move about their pivots (rigid parts, so no rig): hands swing and boots step while walking, the hat flops. */
  animateWizard(p, el, walking) {
    const A = p.parts && p.parts.anim; if (!A || !A.handL) return;
    const w = (p.userData.walkMix || 0) + ((walking ? 1 : 0) - (p.userData.walkMix || 0)) * 0.15; p.userData.walkMix = w;   // ease between idle and walk
    const ph = el * 11, sw = Math.sin(ph), br = Math.sin(el * 2.2) * 0.006;
    for (const [k, s] of [["L", 1], ["R", -1]]) {
      const h = A["hand" + k]; h.o.position.set(h.base.x, h.base.y + br * (1 - w) + Math.abs(sw) * 0.012 * w, h.base.z + s * sw * 0.07 * w);
      const b = A["boot" + k]; b.o.position.set(b.base.x, b.base.y + Math.max(0, -s * sw) * 0.04 * w, b.base.z - s * sw * 0.035 * w);
    }
    const hat = p.parts.hat; hat.rotation.set(-0.1 * w + Math.sin(ph * 2) * 0.03 * w, 0, Math.sin(el * 1.4) * 0.05 * (1 - w) + sw * 0.05 * w);
  }
  /** Dress-up: swaps the explorer's hat and bag colour. outfit = { hat, bag } (ids from HATS, colours from BAGS). */
  setOutfit(outfit = {}, o = this.player) {
    const P = o.parts; if (!P) return;
    if (P.extra) { o.remove(P.extra); P.extra = null; }
    P.bag.material = this.mat(outfit.bagCol || (P.hatDrop ? "#FFD447" : "#F2A93B"));
    const cap = !outfit.hat || outfit.hat === "cap"; P.hat.visible = P.brim.visible = cap;
    if (cap) return;
    const g = new THREE.Group(), M = c => this.mat(c), add = (geo, m, x, y, z) => { const k = this.mesh(geo, m); k.position.set(x, y, z); g.add(k); return k; };
    switch (outfit.hat) {
      case "crown": add(this.geo("crownB", () => new THREE.CylinderGeometry(0.2, 0.18, 0.12, 10, 1, true)), this.mat("#FFD23F", { metalness: 0.5, roughness: 0.3 }), 0, 1.0, 0);
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; add(this.geo("crownP", () => new THREE.ConeGeometry(0.045, 0.1, 4)), this.mat("#FFD23F", { metalness: 0.5, roughness: 0.3 }), Math.cos(a) * 0.18, 1.1, Math.sin(a) * 0.18); }
        add(this.geo("gem", () => new THREE.OctahedronGeometry(0.04, 0)), this.glowMat("#E8463A", 0.6), 0, 1.0, 0.2); break;
      case "flower": add(this.geo("fring", () => new THREE.TorusGeometry(0.19, 0.035, 6, 18)), M("#7FB548"), 0, 0.97, 0).rotation.x = Math.PI / 2;
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; add(this.geo("fbud", () => new THREE.IcosahedronGeometry(0.055, 0)), M(FLOWER_COLS[k % FLOWER_COLS.length]), Math.cos(a) * 0.19, 0.99, Math.sin(a) * 0.19); } break;
      case "wizard": add(this.geo("wizC", () => new THREE.ConeGeometry(0.22, 0.6, 14)), M("#4B3BB0"), 0, 1.2, 0).rotation.x = -0.15;
        add(this.geo("wizB", () => new THREE.CylinderGeometry(0.33, 0.33, 0.03, 18)), M("#4B3BB0"), 0, 0.92, 0);
        add(this.geo("wizS", () => new THREE.OctahedronGeometry(0.05, 0)), this.glowMat("#FFE680", 0.8), 0.06, 1.2, 0.17); break;
      case "pirate": add(this.geo("pirB", () => new THREE.CylinderGeometry(0.3, 0.3, 0.05, 3)), M("#2B2140"), 0, 0.95, 0).rotation.y = Math.PI / 2;
        add(this.geo("pirT", () => new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), M("#2B2140"), 0, 0.96, 0);
        add(this.geo("pirX", () => new THREE.SphereGeometry(0.04, 8, 6)), M("#FFFFFF"), 0, 1.08, 0.16); break;
      case "beanie": add(this.geo("bean", () => new THREE.SphereGeometry(0.24, 18, 10, 0, Math.PI * 2, 0, Math.PI / 1.8)), M("#E8463A"), 0, 0.84, 0);
        add(this.geo("beanR", () => new THREE.TorusGeometry(0.22, 0.04, 6, 18)), M("#FFF4DC"), 0, 0.86, 0).rotation.x = Math.PI / 2;
        add(this.geo("pom", () => new THREE.IcosahedronGeometry(0.08, 1)), M("#FFF4DC"), 0, 1.1, 0); break;
    }
    g.position.y = P.hatDrop || 0; o.add(g); P.extra = g;
  }
  raftModel() {
    const g = new THREE.Group(), wood = this.mat("#B07A4A"), dark = this.mat("#8A5A33");
    for (let k = -2; k <= 2; k++) { const l = this.mesh(this.geo("log", () => new THREE.CylinderGeometry(0.1, 0.1, 1.1, 8)), k % 2 ? dark : wood); l.rotation.x = Math.PI / 2; l.position.set(k * 0.2, 0, 0); g.add(l); }
    for (const z of [-0.38, 0.38]) { const b = this.mesh(this.geo("rope", () => new THREE.BoxGeometry(1.05, 0.05, 0.08)), this.mat("#E9D6A8")); b.position.set(0, 0.09, z); g.add(b); }
    return g;
  }
  buildPlayer(colour) {
    const p = this.chibi(colour); p.userData = { path: [], at: this.st.player, t: 0 }; this.player = p; this.scene.add(p);
    // a ring in the explorer's own colour, so a child always finds themselves on the island
    this.playerRing = new THREE.Mesh(this.geo("pring", () => new THREE.RingGeometry(0.3, 0.5, 32).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: PROFILE_COLOURS[colour] || colour || "#3E5BD8", transparent: true, opacity: 0.7, depthWrite: false }));
    this.playerRing.position.y = 0.04; this.playerRing.renderOrder = 3; p.add(this.playerRing);
  }
  async setBuddy(id) {
    if (this.buddy) this.scene.remove(this.buddy);
    this.buddy = null; this.buddyId = id;
    if (!id) return;
    const b = await this.makeCreature(id, false, 0.95); if (this.buddyId !== id) return; this.buddy = b; this.buddy.position.copy(this.player.position).add(new THREE.Vector3(0.8, 0, 0.6));
    this.scene.add(this.buddy);
  }
  // ---------- daily surprises ----------
  get funObjs() { return this._fun || (this._fun = new Map()); }
  /** Puts a tappable thing (a fallen star, the merchant, a lost baby) on a tile. Every mesh in it reports that tile when tapped. */
  addFun(key, tile, obj) {
    this.removeFun(key); obj.position.copy(this.worldOf(tile)); obj.traverse(c => { if (c.isMesh) c.userData.tile = tile; });
    obj.userData.funTile = tile; obj.userData.born = performance.now(); this.scene.add(obj); this.funObjs.set(key, obj); return obj;
  }
  removeFun(key) { const o = this.funObjs.get(key); if (o) { this.scene.remove(o); this.funObjs.delete(key); } }
  fallenStar() {
    const g = new THREE.Group();
    const star = this.mesh(this.geo("star5", () => { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + Math.PI / 2, rr = k % 2 ? 0.12 : 0.28; sh[k ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); }), new THREE.MeshStandardMaterial({ color: "#FFE680", emissive: "#FFC93C", emissiveIntensity: 1.2, roughness: 0.3 }));
    star.position.y = 0.6; g.add(star); g.add(this.glowSprite(0, 0.6, 0, 2.2, "#FFE680", true)); g.userData.spinStar = star; return g;
  }
  async merchantStall(id) {
    const g = new THREE.Group(), add = (geo, m, x, y, z) => { const k = this.mesh(geo, m); k.position.set(x, y, z); g.add(k); return k; };
    add(new RoundedBoxGeometry(1.3, 0.5, 0.6, 2, 0.06), this.mat("#B07A4A"), 0, 0.25, 0.3);
    for (const x of [-0.6, 0.6]) add(this.geo("c0.04,0.04,1.4,6", () => new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6)), this.mat("#8A5A33"), x, 0.7, 0.55);
    for (let k = 0; k < 6; k++) add(this.geo("awn", () => new THREE.BoxGeometry(0.24, 0.05, 0.9)), this.mat(k % 2 ? "#FFF4DC" : "#E8463A"), -0.6 + k * 0.24, 1.42, 0.3).rotation.x = 0.25;
    for (let k = 0; k < 3; k++) add(this.geo("ware", () => new THREE.IcosahedronGeometry(0.1, 0)), this.glowMat(["#FFE680", "#FF6FA8", "#5FF2E1"][k], 0.5), -0.35 + k * 0.35, 0.58, 0.4);
    const c = await this.makeCreature(id, false, 0.9); c.position.set(0, 0, -0.35); g.add(c); g.userData.critter = c;
    return g;
  }
  /** Rainbow Day: a huge rainbow over the island. */
  setRainbow(on) {
    if (this.rainbowArc) { this.scene.remove(this.rainbowArc); this.rainbowArc = null; }
    if (!on) return;
    const g = new THREE.Group();
    RAINBOW.forEach((col, k) => { const m = new THREE.Mesh(new THREE.TorusGeometry(22 - k * 0.9, 0.48, 6, 64, Math.PI), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, fog: false })); m.renderOrder = 2; g.add(m); });
    this.scene.add(g); this.rainbowArc = g;   // it stays in the distance behind whatever you look at (see frame)
  }
  /** Meteor shower: shooting stars streak across the night sky. */
  stepMeteors(dt) {
    if (!this.meteors || this.night < 0.45) return;
    this.meteorList = this.meteorList || [];
    if (Math.random() < dt * 1.5) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.canvasTex(128, 16, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "#FFF6C8"); g.fillStyle = gr; g.fillRect(0, 5, 128, 6); }, "meteor"), transparent: true, depthWrite: false, fog: false }));
      const c = this.controls.target; s.scale.set(9, 1, 1); s.position.set(c.x + (Math.random() - 0.5) * 70, 28 + Math.random() * 14, c.z - 20 - Math.random() * 30);
      s.material.rotation = -0.5; s.userData.v = new THREE.Vector3(-26, -13, 0); s.userData.life = 1.1; this.scene.add(s); this.meteorList.push(s);
    }
    for (const m of [...this.meteorList]) { m.position.addScaledVector(m.userData.v, dt); m.userData.life -= dt; m.material.opacity = Math.min(1, m.userData.life * 2); if (m.userData.life <= 0) { this.scene.remove(m); this.meteorList.splice(this.meteorList.indexOf(m), 1); } }
  }
  /** A lost baby creature that follows you (null to send it away). */
  async setBaby(id) {
    if (this.baby) { this.scene.remove(this.baby); this.baby = null; }
    this.babyId = id; if (!id) return;
    this.babyId = id; const b = await this.makeCreature(id, false, 0.6); if (this.babyId !== id) return; b.position.copy(this.player.position); this.scene.add(b); this.baby = b;
  }
  /** Floats the explorer down a river on a raft. tiles: water tiles in order. onTile(k) is called at each one. Resolves at the end. */
  ride(tiles, onTile) {
    return new Promise(done => {
      const raft = this.raftModel(); raft.position.y = -0.6; this.player.add(raft);
      this.riding = { tiles, k: 0, t: 0, raft, onTile, done };
    });
  }
  stepRide(dt, el) {
    const R = this.riding, p = this.player, a = R.tiles[R.k], b = R.tiles[R.k + 1];
    const top = i => { const v = this.worldOf(i); v.y = this.st.h[i] * L - 0.12 + this.lift(i) + 0.62; return v; };
    if (b == null || this.st.surf[b] !== S.WATER) {   // the end of the river (or someone dammed it)
      p.remove(R.raft); this.riding = null; R.done(a); return;
    }
    const drop = this.st.h[a] - this.st.h[b];
    R.t += dt * (drop > 0 ? 3.4 : 2.6);
    const k = Math.min(1, R.t), A = top(a), Bv = top(b);
    p.position.lerpVectors(A, Bv, k); p.position.y = lerp(A.y, Bv.y, drop > 0 ? k * k : k) + Math.sin(el * 5) * 0.04;
    p.rotation.y = Math.atan2(Bv.x - A.x, Bv.z - A.z); p.rotation.z = Math.sin(el * 3) * 0.06; p.rotation.x = 0;
    if (R.t >= 1) {
      R.t = 0; R.k++; p.userData.at = b; this.st.player = b;
      if (drop > 0) { this.burst(b, "splash", 16); this.shake(250, 0.12); }
      if (R.onTile) R.onTile(R.k);
    }
  }
  placePlayer(i, snap) {
    const p = this.player; p.userData.at = i; p.userData.path = [];
    if (snap) { p.position.copy(this.worldOf(i)); this.controls.target.copy(p.position); this.camera.position.copy(p.position).add(new THREE.Vector3(0, 21, 29)); }
  }
  walk(path) { this.player.userData.path = path.slice(1); this.player.userData.t = 0; }
  get walking() { return this.player.userData.path.length > 0; }
  /** Shows (or moves) a friend’s explorer on this island. */
  setRemote(pid, info) {
    let o = this.remotes.get(pid);
    if (!o) {
      o = this.chibi(info.colour);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.canvasTex(256, 64, (g) => { g.fillStyle = "rgba(43,33,64,.85)"; g.beginPath(); g.roundRect(4, 8, 248, 48, 24); g.fill(); g.fillStyle = "#FFF3C4"; g.font = "800 30px 'Baloo 2', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(info.name || "Friend").slice(0, 14), 128, 34); }), transparent: true, depthWrite: false }));
      label.scale.set(1.6, 0.4, 1); label.position.y = 1.35; o.add(label);
      o.userData = { at: info.tile, to: this.worldOf(info.tile), emote: null };
      o.position.copy(this.worldOf(info.tile)); this.scene.add(o); this.remotes.set(pid, o);
    }
    if (info.tile != null && info.tile !== o.userData.at) { o.userData.at = info.tile; o.userData.to = this.worldOf(info.tile); }
    if (info.emote) this.emote(o, info.emote);
  }
  removeRemote(pid) { const o = this.remotes.get(pid); if (o) { this.scene.remove(o); this.remotes.delete(pid); } }
  /** A resident reacts to a pat or a snack: a big hop and a heart. */
  cheer(id, text = "💛") { const o = this.residentObjs.get(id) || (this.buddyId === id ? this.buddy : null); if (!o) return; o.userData.hop = performance.now(); o.userData.greeted = performance.now(); this.emote(o, text); this.burstAt(o.position.clone().add(new THREE.Vector3(0, 0.8, 0)), ["#FF6FA8", "#FFD23F", "#FFFFFF"], 16); }
  emote(o, text, keep = false) {
    if (o.userData.emoteObj) o.remove(o.userData.emoteObj);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.canvasTex(96, 96, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(48, 44, 40, 0, Math.PI * 2); g.fill(); g.font = "52px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 48, 46); }, "emote" + text), transparent: true, depthWrite: false }));
    s.scale.set(0.8, 0.8, 1); s.position.y = o.parts ? 1.9 : 1.5; s.userData.keep = keep; o.add(s); o.userData.emoteObj = s; o.userData.emoteT = performance.now();
  }
  playerEmote(text) { this.emote(this.player, text); }

  // ---------- particles ----------
  buildParticles() {
    this.pCount = 420;
    this.pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true, emissive: "#FFFFFF", emissiveIntensity: 0.2 }), this.pCount);
    this.pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.pMesh.frustumCulled = false;
    this.parts = Array.from({ length: this.pCount }, () => ({ life: 0 }));
    const m = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < this.pCount; k++) { this.pMesh.setMatrixAt(k, m); this.pMesh.setColorAt(k, C("#fff")); }
    this.scene.add(this.pMesh); this.pNext = 0;
  }
  burst(tile, kind, n = 18) {
    const cols = { bloom: ["#FF8FBE", "#8CD35F", "#FFE066", "#FFFFFF"], flowers: FLOWER_COLS, splash: ["#59C6F2", "#BDEBFF", "#FFFFFF"], sprout: ["#4CA83F", "#8CD35F", "#B07A4A"],
      stone: ["#B3ACB7", "#E9C79D", "#7E7581"], shape: ["#A0714B", "#C9A27A", "#8CD35F"], glow: ["#FFD23F", "#FFB347", "#FFFFFF"], count: CRYSTAL_COLS, steam: ["#FFFFFF", "#E3E6EA", "#FFB347"],
      build: ["#B07A4A", "#FFF1DA", "#E8604C"], craft: ["#B07A4A", "#FFF1DA", "#FFD23F"], heart: ["#FF6FA8", "#FF8FBE", "#FFD1E3", "#FFE066"], pickup: ["#FFFFFF", "#E9C79D"],
      page: ["#FFF6DF", "#FFE680", "#B0263A"], shelfbridge: ["#E8604C", "#3F6FD8", "#F2A93B"], inktide: ["#4B3FA0", "#9C8CFF", "#2B2140"], dawnsong: ["#FF8C42", "#FFE066", "#FFFFFF"],
      starstep: ["#8C7BFF", "#D7CCFF", "#FFFFFF"], tribridge: ["#2A9D8F", "#A6F3E8"], digengine: ["#E9AE5F", "#8D6E63", "#FFD23F"], sunburst: ["#FFB300", "#FFE680", "#FFFFFF"],
      wordfall: ["#B0263A", "#FFC93C", "#FFF6DF"], rainbow: RAINBOW }[kind] || ["#FFFFFF"];
    const pos = this.worldOf(tile); pos.y += 0.4;
    this.burstAt(pos, cols, n);
    if (n >= 18) {
      if (!this.ripple) { this.ripple = new THREE.Mesh(this.geo("ripple", () => new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); this.ripple.renderOrder = 3; this.scene.add(this.ripple); }
      this.ripple.material.color.set(cols[0]); this.ripple.position.set(pos.x, pos.y - 0.36, pos.z); this.ripple.userData.t0 = performance.now(); this.ripple.visible = true;
    }
  }
  burstAt(pos, cols, n) {
    for (let k = 0; k < n; k++) {
      const slot = this.pNext, p = this.parts[slot]; this.pNext = (slot + 1) % this.pCount;
      const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 2.2;
      Object.assign(p, { life: 1, max: 0.8 + Math.random() * 0.7, x: pos.x + (Math.random() - 0.5) * 0.6, y: pos.y, z: pos.z + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(a) * sp * 0.5, vy: 2.2 + Math.random() * 2.8, vz: Math.sin(a) * sp * 0.5, s: 0.6 + Math.random() * 0.9, rot: Math.random() * 6 });
      this.pMesh.setColorAt(slot, C(cols[k % cols.length]));
    }
    this.pMesh.instanceColor.needsUpdate = true;
  }
  stepParticles(dt) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    let any = false;
    this.parts.forEach((p, k) => {
      if (p.life <= 0) return; any = true;
      p.life -= dt / p.max; p.vy -= 7 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += dt * 5;
      const sc = Math.max(0, p.life) * p.s; e.set(p.rot, p.rot * 0.7, 0); q.setFromEuler(e);
      m.compose(v.set(p.x, p.y, p.z), q, s.set(sc, sc, sc)); this.pMesh.setMatrixAt(k, m);
    });
    if (any || this.pWasAny) this.pMesh.instanceMatrix.needsUpdate = true; this.pWasAny = any;
  }
  buildFireflies() {
    const n = 120, pos = new Float32Array(n * 3); this.ffBase = [];
    for (let k = 0; k < n; k++) { const a = hash(k, 1) * Math.PI * 2, r = hash(k, 2) * 21; this.ffBase.push([Math.cos(a) * r, 0.9 + hash(k, 3) * 2.2, Math.sin(a) * r, hash(k, 4) * 6]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.ff = new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFF3A0", size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.scene.add(this.ff);
  }

  // ---------- the tile cursor ----------
  buildCursor() {
    const tex = this.canvasTex(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.roundRect(5, 5, 54, 54, 12); g.stroke(); });
    this.cursor = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: "#FFFFFF" }));
    this.cursor.rotation.x = -Math.PI / 2; this.cursor.visible = false; this.cursor.renderOrder = 5; this.scene.add(this.cursor);
  }
  showCursor(i, ok) {
    if (i == null) { this.cursor.visible = false; return; }
    const [x, z] = W(i); this.cursor.position.set(x, this.tileTop(i) + 0.03, z); this.cursor.visible = true;
    this.cursor.material.color.set(ok === false ? "#FF6B6B" : ok === true ? "#7CFF9A" : "#FFFFFF");
  }

  // ---------- input ----------
  bindPointer() {
    const ray = new THREE.Raycaster(), v = new THREE.Vector2();
    let down = null;
    const pick = e => {
      const r = this.canvas.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(v, this.camera);
      const targets = [...this.sightObjs.values(), ...this.residentObjs.values(), ...this.funObjs.values(), ...this.itemObjs.values(), this.tiles];
      for (const h of ray.intersectObjects(targets, true)) {
        const u = h.object.userData;
        if (h.object.isSprite || h.object.isPoints) continue;
        if (u.sighting != null) return { kind: "sighting", key: u.sighting };
        if (u.resident) return { kind: "resident", id: u.resident, tile: this.residentObjs.get(u.resident)?.userData.at };
        if (u.tile != null) return { kind: "tile", tile: u.tile };
        if (h.object === this.tiles && h.instanceId != null) return { kind: "tile", tile: this.instTile[h.instanceId] };
      }
      return null;
    };
    this.canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    this.canvas.addEventListener("pointerup", e => {
      if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
      if (moved > 8 || dt > 700) return;
      const hit = pick(e); if (hit) this.opts.onTap(hit);
    });
    this.canvas.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse" || down) return;
      const hit = pick(e); this.opts.onHover(hit && hit.tile != null ? hit.tile : null);
    });
    this.canvas.addEventListener("pointerleave", () => this.opts.onHover(null));
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  /** Where a world point is on screen, in CSS pixels (or null when behind the camera). */
  screenOf(v3) {
    const p = v3.clone().project(this.camera); if (p.z > 1) return null;
    const r = this.canvas.getBoundingClientRect();
    return { x: (p.x + 1) / 2 * r.width + r.left, y: (1 - p.y) / 2 * r.height + r.top };
  }

  // ---------- every frame ----------
  frame(t) {
    this.timer.update(t); const dt = Math.min(this.timer.getDelta(), 0.1), el = this.timer.getElapsed(), st = this.st, now = performance.now();
    // day and night
    st.clock = (st.clock + dt / 480) % 1;
    if (this.windT) this.windT.value = el;
    if (this.playerRing) { const k = Math.sin(el * 3); this.playerRing.scale.setScalar(1 + k * 0.07); this.playerRing.material.opacity = 0.8 + k * 0.15; }
    if (this.ripple && this.ripple.visible) { const k = (now - this.ripple.userData.t0) / 700; if (k >= 1) this.ripple.visible = false; else { this.ripple.scale.setScalar(0.4 + 2.8 * (1 - (1 - k) * (1 - k))); this.ripple.material.opacity = 0.9 * (1 - k); } }
    const sunA = (st.clock - 0.25) * Math.PI * 2, sunH = Math.sin(sunA);
    const day = smooth(-0.12, 0.3, sunH), dusk = smooth(0.35, 0, Math.abs(sunH)) * 0.9;
    this.tint.amt += (this.tint.want - this.tint.amt) * Math.min(1, dt * 2.2);
    const ti = this.tint.amt;
    this.night = Math.max(1 - day, ti * 0.8);
    this.sun.position.set(Math.cos(sunA) * 40, Math.max(8, sunH * 50), 18);
    this.sun.color.set(C("#AFC3FF").lerp(C("#FFE2B8"), day).lerp(C("#FF9A6B"), dusk * 0.6).lerp(C("#9C8CFF"), ti * 0.6));
    this.sun.intensity = lerp(0.55, 2.5, day) * (1 - ti * 0.55);
    this.hemi.intensity = lerp(0.9, 1.25, day) * (1 - ti * 0.3);
    this.hemi.color.set(C("#9AA6F0").lerp(C("#FFF6E5"), day)); this.hemi.groundColor.set(C("#4A3A78").lerp(C("#8C7AA8"), day));
    const top = C("#1C1F4D").lerp(C("#FDF1DC"), day).lerp(C("#FFC59A"), dusk * 0.5).lerp(this.tint.col, ti), bot = C("#433070").lerp(C("#F6C48F"), day).lerp(C("#C86FA0"), dusk * 0.6).lerp(C("#4B2A7A"), ti);
    this.sky.material.uniforms.top.value.copy(top); this.sky.material.uniforms.bottom.value.copy(bot);
    this.sea.material.uniforms.t.value = el; this.sea.material.uniforms.night.value = this.night * 0.9;
    this.r.toneMappingExposure = lerp(1.2, 1.08, day);
    this.lavaTex.offset.set(el * 0.02, el * 0.05);
    if (this.mist) { this.mistTex.offset.x = el * 0.05; this.mist.material.opacity = 0.62 + Math.sin(el * 1.3) * 0.16; }
    // lanterns, crystals and windows glow at night; little things move
    for (const o of this.itemObjs.values()) {
      const u = o.userData;
      if (u.glow) u.glow.emissiveIntensity = lerp(0.3, 2.2, this.night);
      for (const c of o.children) if (c.isSprite && c.userData.nightGlow) c.material.opacity = this.night * 0.85;
      if (u.spin) { u.spin.rotation.y += dt * 1.6; u.spin.position.y = 0.95 + Math.sin(el * 2) * 0.08; }
      if (u.spinY) u.spinY.rotation.y += dt * 2.5;
      if (u.spinZ) u.spinZ.rotation.z += dt * 1.8;
      if (u.sway) o.rotation.z = Math.sin(el * 1.3 + o.position.x) * 0.025;
      if (u.flag) u.flag.scale.x = 1 + Math.sin(el * 6) * 0.15;
      if (u.beacon) { const k = Math.sin(el * 3 + o.position.x * 1.7); o.children.forEach(c => { c.position.y = 1.6 + Math.sin(el * 2 + o.position.z) * 0.25; c.material.opacity = 0.7 + 0.3 * k; }); }
      if (u.spring) { const a = (now - (u.squash || 0)) / 500; const k = a < 1 ? Math.sin(a * Math.PI * 3) * (1 - a) * 0.35 : Math.sin(el * 2.5 + o.position.x) * 0.04; u.spring.scale.set(1 + k * 0.6, 1 - k, 1 + k * 0.6); }
      if (u.page) { u.page.rotation.y = el * 1.4; u.page.position.y = 0.75 + Math.sin(el * 2.2 + o.position.x) * 0.1; }
      if (u.fog) o.children.forEach((c, k) => { c.position.y = 0.45 + k * 0.18 + Math.sin(el * 0.8 + k + o.position.x) * 0.06; });
      if (u.bolt) u.bolt.material.opacity = Math.sin(el * 3 + o.position.x * 7) > 0.97 ? 1 : 0;
      if (u.beam) { u.beam.rotation.y = el * 0.9; u.beam.material.opacity = this.night * 0.22; }
      if (u.wren) o.rotation.y = 0.5 + Math.sin(el * 0.7) * 0.25;
      if (u.runeMat) u.runeMat.emissiveIntensity = u.awake ? 1.4 : u.ready ? 0.8 + Math.sin(el * 4) * 0.6 : 0.05;
      if (u.statue) this.stepGuardian(o, dt, el, now);
      if (u.born) { const k = (now - u.born) / 380; if (k < 1) { const s = 0.4 + 0.6 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.15; o.scale.set(s, s, s); } else { o.scale.set(1, 1, 1); u.born = 0; } }
    }
    // fireflies
    const ffp = this.ff.geometry.attributes.position;
    this.ffBase.forEach(([x, y, z, ph], k) => ffp.setXYZ(k, x + Math.sin(el * 0.6 + ph) * 0.8, y + Math.sin(el * 1.4 + ph * 2) * 0.3, z + Math.cos(el * 0.5 + ph) * 0.8));
    ffp.needsUpdate = true; this.ff.material.opacity = smooth(0.5, 1, this.night);
    // clouds drift, and leave when a zone opens
    for (const grp of this.clouds) {
      if (!grp.visible) continue;
      { const u = grp.userData, mm = this._cm || (this._cm = new THREE.Matrix4()), v = this._cv || (this._cv = new THREE.Vector3()), q = this._cq || (this._cq = new THREE.Quaternion());
        u.balls.forEach((b, k) => { v.copy(b.p); v.y -= Math.cos(el * 0.5 + b.phase) * 0.24; u.inst.setMatrixAt(k, mm.compose(v, q, b.s)); });
        u.inst.instanceMatrix.needsUpdate = true; }
      if (grp.userData.leaving) {
        const k = (now - grp.userData.leaving) / 2400;
        grp.position.y += dt * 3; grp.userData.mat.opacity = Math.max(0, 0.95 * (1 - k));
        if (k >= 1) grp.visible = false;
      }
    }
    this.stepAmbient(dt, el);
    if (this.tilesDirty) this.rebuildTiles();
    this.stepPlayer(dt, el);
    this.stepResidents(dt, el);
    this.stepRemotes(dt, el, now);
    for (const s of this.sightObjs.values()) { s.userData.star.rotation.y += dt * 2; s.userData.star.position.y = 1.9 + Math.sin(el * 2.4) * 0.12; s.userData.sil.position.y = Math.abs(Math.sin(el * 3)) * 0.1; }
    this.stepParticles(dt);
    this.stepMeteors(dt);
    if (this.rainbowArc) { const t = this.controls.target, a = Math.atan2(this.camera.position.x - t.x, this.camera.position.z - t.z); this.rainbowArc.position.set(t.x - Math.sin(a) * 8, t.y - 2, t.z - Math.cos(a) * 8); this.rainbowArc.rotation.set(0, a, 0); this.rainbowArc.rotateX(-0.95); }
    for (const o of this.funObjs.values()) {
      const u = o.userData; if (u.spinStar) { u.spinStar.rotation.y += dt * 2.4; u.spinStar.position.y = 0.6 + Math.sin(el * 3) * 0.12; }
      if (u.critter) u.critter.userData.body.position.y = Math.abs(Math.sin(el * 3)) * 0.08;
      if (u.born) { const k = (now - u.born) / 380; if (k < 1) o.scale.setScalar(0.3 + 0.7 * k); else { o.scale.setScalar(1); u.born = 0; } }
    }
    // creatures turn to look at you, with a little wobble
    const camA = Math.atan2(this.camera.position.x - this.controls.target.x, this.camera.position.z - this.controls.target.z);
    const face = (o, extra = 0) => { if (!o || !o.userData.body) return; const u = o.userData; const want = (u.moving != null ? u.moving : camA + Math.sin(el * 0.6 + (u.size || 1) * 9) * 0.35) + extra;
      let d = want - u.face; d = Math.atan2(Math.sin(d), Math.cos(d)); u.face += d * Math.min(1, dt * 5); u.body.rotation.y = u.face - o.rotation.y;
      if (u.wag) { const t = el + (u.size || 1) * 7; for (const [g, [, , ax, amp, sp, one, ph]] of u.wag) { const v = Math.sin(t * sp + (ph || 0)); g.rotation[ax] = (one ? Math.max(0, v) : v) * amp; } } };
    this.residentObjs.forEach(o => face(o)); this.sightObjs.forEach(s => face(s.userData.sil)); face(this.buddy); face(this.baby);
    // the camera: follow the player, or a cinematic focus, or a flying guardian
    if (this.flight) this.stepFlight(now);
    const want = this.focus ? this.focus.pos.clone() : this.player.position.clone(); if (!this.focus) want.y = Math.max(0.5, want.y);
    const d = want.sub(this.controls.target).multiplyScalar(Math.min(1, dt * (this.focus ? 2.2 : 3)));
    this.controls.target.add(d); this.camera.position.add(d);
    if (this.focus) {
      const off = this.camera.position.clone().sub(this.controls.target); const len = off.length();
      if (this.focus.dir) off.normalize().lerp(this.focus.dir, Math.min(1, dt * 1.4)).normalize().multiplyScalar(len);
      off.multiplyScalar(lerp(len, this.focus.dist, Math.min(1, dt * 1.5)) / len); this.camera.position.copy(this.controls.target).add(off);
    }
    // during a trial the view slides down, so what the camera looks at sits above the question card
    const lift = (this.liftNow || 0) + ((this.viewLift || 0) - (this.liftNow || 0)) * Math.min(1, dt * 3); this.liftNow = lift;
    const cw = this.r.domElement.clientWidth, chh = this.r.domElement.clientHeight;
    if (Math.abs(lift) > 0.002) this.camera.setViewOffset(cw, chh, 0, chh * lift, cw, chh); else if (this.camera.view && this.camera.view.enabled) this.camera.clearViewOffset();
    this.controls.update();
    if (now < this.shakeT) { const k = (this.shakeT - now) / 500 * (this.shakeAmt || 0.25); this.camera.position.x += (Math.random() - 0.5) * k; this.camera.position.y += (Math.random() - 0.5) * k; }
    this.sun.target.position.copy(this.controls.target); this.sun.position.add(this.controls.target);
    this.r.render(this.scene, this.camera);
    // renderer counts for the graphics checks (threejs-qa-release inspector reads this)
    const ri = this.r.info; window.__THREE_GAME_DIAGNOSTICS__ = { renderer: { calls: ri.render.calls, triangles: ri.render.triangles, geometries: ri.memory.geometries, textures: ri.memory.textures } };
    return dt;
  }
  stepGuardian(o, dt, el, now) {
    const u = o.userData, s = u.statue, body = s.userData.body;
    if (this.flight && this.flight.o === o) return;
    let y = 0.56;
    if (u.rise) { const k = Math.min(1, (now - u.rise) / 1600); y = 0.56 + (1 - Math.pow(1 - k, 3)) * 1.1 + Math.sin(el * 2) * 0.08 * k; }
    else if (u.awake) y = 0.56 + 0.15 + Math.sin(el * 1.6) * 0.12;
    s.position.y = y;
    let sq = 0; if (u.roar) { const k = (now - u.roar) / 500; if (k < 1) sq = Math.sin(k * Math.PI * 3) * (1 - k) * 0.12; else u.roar = 0; }
    body.scale.set(1 + sq + (u.awake ? Math.sin(el * 2.1) * 0.015 : 0), 1 - sq + (u.awake ? Math.sin(el * 2.1 + 1) * 0.02 : 0), 1);
    if (u.aura) { u.aura.children[0].rotation.z = el * 0.6; u.aura.children.forEach(c => { if (c.isSprite && c.userData.a != null) { const a = c.userData.a + el * 0.7; c.position.set(Math.cos(a) * 1.35, 0.4 + Math.sin(el * 2 + c.userData.a * 3) * 0.25, Math.sin(a) * 1.35); } }); u.aura.position.y = y - 0.1; }
    if (u.trialRing) { u.trialRing.rotation.y = el * 0.5; u.trialRing.children.forEach(r => { if (r.userData.broken) { const k = (now - r.userData.broken) / 400; r.scale.setScalar(Math.max(0.001, 1 - k)); } else { r.rotation.y = el * 2; r.position.y = Math.sin(el * 3 + r.userData.a * 2) * 0.15; } }); }
    // face the camera
    const camA = Math.atan2(this.camera.position.x - o.position.x, this.camera.position.z - o.position.z);
    let d = camA - (s.userData.face || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); s.userData.face = (s.userData.face || 0) + d * Math.min(1, dt * 3); s.userData.body.rotation.y = s.userData.face;
  }
  stepFlight(now) {
    const f = this.flight, k = (now - f.t0) / f.ms, s = f.statue, home = f.o;
    if (k >= 1) { s.position.set(0, 0.7, 0); this.flight = null; this.focusOn(null); f.done(); return; }
    const a = k * Math.PI * 2 + Math.atan2(home.position.z, home.position.x), rr = 18, up = Math.sin(Math.min(1, k * 6) * Math.PI / 2) * (1 - Math.max(0, (k - 0.85) / 0.15));
    const wp = new THREE.Vector3(Math.cos(a) * rr * up + home.position.x * (1 - up), 9 * up + 1, Math.sin(a) * rr * up + home.position.z * (1 - up));
    s.position.copy(home.worldToLocal(wp.clone()));
    s.userData.body.rotation.y = -a; s.userData.body.rotation.z = Math.sin(now / 200) * 0.08;
    this.focusOn(wp, 34, 0.5);
  }
  stepPlayer(dt, el) {
    const p = this.player, u = p.userData;
    if (this.riding) this.stepRide(dt, el);
    else if (u.path.length) {
      const next = u.path[0], from = this.worldOf(u.at), to = this.worldOf(next), far = Math.hypot(to.x - from.x, to.z - from.z), jump = far > 1.5, fly = !jump && Math.abs(from.y - to.y) > 2;
      if (jump && u.t === 0) { if (this.opts.onJump) this.opts.onJump(u.at); const m = this.itemObjs.get(u.at); if (m) m.userData.squash = performance.now(); }
      const onPath = this.st.surf[u.at] === S.PATH && this.st.surf[next] === S.PATH;
      u.t += dt * (jump ? 1.1 : fly ? 0.9 : onPath ? 7 : 4.2);   // paths are quicker to walk
      const k = Math.min(1, u.t);
      p.position.lerpVectors(from, to, k); p.position.y = lerp(from.y, to.y, fly ? k * k * (3 - 2 * k) : k) + Math.abs(Math.sin(k * Math.PI)) * (jump ? 2 + far * 0.3 : fly ? 2 : 0.12);
      p.rotation.x = jump ? Math.sin(k * Math.PI * 2) * 0.4 : 0;   // a little flip mid-bounce
      p.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      if (u.t >= 1) { u.at = next; this.st.player = next; u.path.shift(); u.t = 0; if (this.opts.onStep) this.opts.onStep(next); if (!u.path.length && this.opts.onArrive) this.opts.onArrive(next); }
    } else {
      p.position.copy(this.worldOf(u.at)); p.position.y += Math.abs(Math.sin(el * 2)) * 0.015;
    }
    this.animateWizard(p, el, u.path.length > 0 && !this.riding);
    if (p.userData.emoteObj && performance.now() - p.userData.emoteT > 2500) { p.remove(p.userData.emoteObj); p.userData.emoteObj = null; }
    if (this.riding) { if (this.buddy) this.buddy.position.copy(p.position).add(new THREE.Vector3(0.25, -0.1, -0.2)); if (this.baby) this.baby.position.copy(p.position).add(new THREE.Vector3(-0.25, -0.1, 0.2)); return; }
    const follow = (b, side, back) => {
      const behind = new THREE.Vector3(Math.sin(p.rotation.y) * -back + side, 0, Math.cos(p.rotation.y) * -back);
      const want = p.position.clone().add(behind); want.y = p.position.y;
      const before = b.position.clone();
      b.position.lerp(want, Math.min(1, dt * 4)); const moving = this.walking;
      b.position.y = p.position.y + Math.abs(Math.sin(el * 7 + side)) * (moving ? 0.16 : 0.0) + (b.userData.hop && performance.now() - b.userData.hop < 500 ? Math.sin((performance.now() - b.userData.hop) / 500 * Math.PI) * 0.6 : 0);
      b.userData.moving = moving ? Math.atan2(b.position.x - before.x, b.position.z - before.z) : null;
      const sq = moving ? Math.abs(Math.cos(el * 7)) * 0.1 : Math.sin(el * 2.2) * 0.02; b.userData.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
      if (b.userData.emoteObj && performance.now() - b.userData.emoteT > 2500) { b.remove(b.userData.emoteObj); b.userData.emoteObj = null; }
    };
    if (this.buddy) follow(this.buddy, 0.35, 0.9);
    if (this.baby) follow(this.baby, -0.45, 1.5);
  }
  stepResidents(dt, el) {
    const st = this.st;
    for (const [id, o] of this.residentObjs) {
      const u = o.userData;
      if (u.t < 1) {
        u.t = Math.min(1, u.t + dt * 1.6);
        const k = u.t, hop = Math.abs(Math.sin(k * Math.PI * 2));
        o.position.lerpVectors(u.from, u.to, k); o.position.y = lerp(u.from.y, u.to.y, k) + hop * 0.22;
        const sq = (1 - hop) * 0.14; u.body.scale.set(1 + sq * 0.6, 1 - sq + hop * 0.08, 1 + sq * 0.6);
        u.moving = Math.atan2(u.to.x - u.from.x, u.to.z - u.from.z);
      } else {
        u.moving = null;
        const now = performance.now(), nap = this.night > 0.7, pd = o.position.distanceTo(this.player.position);
        if (nap !== !!u.napping) { u.napping = nap; if (nap) this.emote(o, "💤", true); else if (u.emoteObj) { o.remove(u.emoteObj); u.emoteObj = null; } }
        const br = nap ? Math.sin(el * 1.2 + id.length) * 0.05 : Math.sin(el * 2.2 + id.length) * 0.025; u.body.scale.set(1 - br * 0.5, 1 + br, 1 - br * 0.5);
        const hop = u.hop && now - u.hop < 600 ? Math.sin((now - u.hop) / 600 * Math.PI) * 0.7 : 0;
        o.position.y = u.to.y + hop;
        if (u.emoteObj && !u.emoteObj.userData.keep && now - u.emoteT > 2500) { o.remove(u.emoteObj); u.emoteObj = null; }
        if (!nap && pd < 2.6 && now - (u.greeted || 0) > 45000) { u.greeted = now; u.hop = now; this.emote(o, "👋"); }   // you came to visit!
        if (!nap && pd < 4) u.moving = Math.atan2(this.player.position.x - o.position.x, this.player.position.z - o.position.z);
        if (nap) continue;
        u.wait -= dt;
        if (u.wait <= 0) {
          u.wait = 2.5 + Math.random() * 5;
          const [hx, hz] = xz(u.home), opts = [];
          for (let z = hz - 2; z <= hz + 2; z++) for (let x = hx - 2; x <= hx + 2; x++) {
            if (x < 0 || z < 0 || x >= N || z >= N) continue; const j = idx(x, z);
            if (!LAND[j] || st.surf[j] === S.WATER || st.surf[j] === S.LAVA || isSky(j) !== isSky(u.at)) continue;
            const it = st.items[j]; if (it && !["flowers", "rug", "picnic", "bridge", "wilt", "rainbow", "moonstep"].includes(it.id)) continue;
            const [ax, az] = xz(u.at); if (Math.abs(ax - x) + Math.abs(az - z) > 2 || Math.abs(st.h[j] - st.h[u.at]) > 1) continue;
            opts.push(j);
          }
          if (opts.length) { const j = opts[Math.floor(Math.random() * opts.length)]; u.from = o.position.clone(); u.from.y = this.worldOf(u.at).y; u.to = this.worldOf(j); u.at = j; u.t = 0; }
        }
      }
    }
  }
  stepRemotes(dt, el, now) {
    for (const o of this.remotes.values()) {
      const u = o.userData, d = u.to.clone().sub(o.position), len = d.length();
      if (len > 0.02) { o.position.add(d.multiplyScalar(Math.min(1, dt * 6))); o.rotation.y = Math.atan2(u.to.x - o.position.x, u.to.z - o.position.z) || o.rotation.y; o.position.y += Math.abs(Math.sin(el * 12)) * 0.05; }
      if (u.emoteObj && now - u.emoteT > 2500) { o.remove(u.emoteObj); u.emoteObj = null; }
    }
  }
  start() { this.r.setAnimationLoop(t => { const dt = this.frame(t); this.opts.onFrame && this.opts.onFrame(dt); }); }
}

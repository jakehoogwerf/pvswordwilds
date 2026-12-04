// Draws Wildhaven: a toy diorama island on a wooden plinth, in three.js.
// It reads the island state (island.js) and draws it; it never changes the rules.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { N, S, FADED, ZONES, MAX_H, PROFILE_COLOURS } from "./data.js";
import { idx, xz, ZONE, LAND, isOpen } from "./island.js";

const L = 0.5;                                   // one land level
const W = i => { const [x, z] = xz(i); return [x - (N - 1) / 2, z - (N - 1) / 2]; };
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, k = 0) => { let h = (i * 374761393 + k * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const C = hex => new THREE.Color(hex);
const GREY = C("#B7AFC4"), GREY_SAND = C("#D6CBC6"), GREY_ROCK = C("#A59BAE");
const SURF = {
  [S.SAND]: C("#F4D899"), [S.ROCK]: C("#B9AC9C"), [S.PATH]: C("#E9C79D"), [S.WATER]: C("#E2CB92"),
};
const EARTH = C("#A0714B"), EARTH_D = C("#875D3C"), STONE = C("#958B97"), STONE_D = C("#7E7581");
export const FLOWER_COLS = ["#FF6FA8", "#FFD23F", "#A77BFF", "#FF8C42", "#FFFFFF"];
const HUT_COLS = ["#E8604C", "#3F6FD8", "#3FA34F", "#F2A93B"];
const CRYSTAL_COLS = ["#2EC4B6", "#9B5DE5", "#F15BB5", "#FEE440"];

export class World {
  constructor(canvas, st, opts) {
    this.st = st; this.opts = opts; this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.08;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 500);
    this.camera.position.set(0, 26, 40);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 13, maxDistance: 62,
      minPolarAngle: 0.42, maxPolarAngle: 1.13, rotateSpeed: 0.55, zoomSpeed: 0.9 });
    this.mats = new Map(); this.geos = new Map();
    this.timer = new THREE.Timer(); this.timer.connect(document);
    this.anims = new Map(); this.itemObjs = new Map(); this.residentObjs = new Map(); this.sightObjs = new Map();
    this.textureCache = new Map();
    this.buildSky(); this.buildLights(); this.buildPlinth(); this.buildTiles(); this.buildClouds(); this.buildParticles(); this.buildFireflies(); this.buildCursor();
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
  geo(key, make) { if (!this.geos.has(key)) this.geos.set(key, make()); return this.geos.get(key); }
  mesh(g, m, shadow = true) { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; }
  tileTop(i) { const s = this.st.surf[i]; return this.st.h[i] * L - (s === S.WATER ? 0.32 : 0); }
  worldOf(i) { const [x, z] = W(i); return new THREE.Vector3(x, this.st.h[i] * L, z); }

  // ---------- sky, light, plinth ----------
  buildSky() {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: C("#FDF1DC") }, bottom: { value: C("#F6C48F") } },
      vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 p;
        void main(){ float t = smoothstep(-0.35, 0.55, p.y); gl_FragColor = vec4(mix(bottom, top, t), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.scene.add(this.sky);
    // a soft drop shadow under the whole diorama
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, "rgba(60,30,20,.45)"); gr.addColorStop(1, "rgba(60,30,20,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -5.2; this.scene.add(sh);
  }
  buildLights() {
    this.hemi = new THREE.HemisphereLight("#FFF6E5", "#7C6A9E", 1.25); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#FFE2B8", 2.4);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
  }
  buildPlinth() {
    const R = 30.5;
    const sea = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { t: { value: 0 }, deep: { value: C("#2E9ED6") }, shallow: { value: C("#7FE0E6") }, night: { value: 0 } },
      vertexShader: "varying vec2 vp; void main(){ vp = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `uniform float t; uniform vec3 deep; uniform vec3 shallow; uniform float night; varying vec2 vp;
        void main(){ float r = length(vp); float isl = smoothstep(14., 24., r);
          vec3 c = mix(shallow, deep, isl);
          float w = sin(vp.x*0.55 + sin(vp.y*0.35 + t*0.4)*1.6 + t*0.9) + sin(vp.y*1.9 + vp.x*0.25 - t*0.7)*0.6;
          c += smoothstep(1.15, 1.55, w) * 0.1;
          float rim = smoothstep(${(R - 1.4).toFixed(1)}, ${R.toFixed(1)}, r); c = mix(c, vec3(1.), rim*0.35);
          c *= mix(1., 0.42, night);
          gl_FragColor = vec4(c, 0.92);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = 0.2; sea.renderOrder = 1; this.sea = sea; this.scene.add(sea);
    const bed = this.mesh(new THREE.CylinderGeometry(R, R, 0.4, 96), this.mat("#E7CE96"), false); bed.position.y = -1.3; this.scene.add(bed);
    // wooden rim, base and a brass name plate
    const rimShape = new THREE.Shape(); rimShape.absarc(0, 0, R + 1.1, 0, Math.PI * 2);
    const hole = new THREE.Path(); hole.absarc(0, 0, R, 0, Math.PI * 2, true); rimShape.holes.push(hole);
    const rim = this.mesh(new THREE.ExtrudeGeometry(rimShape, { depth: 2.2, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 3, curveSegments: 96 }), this.mat("#C98B52"));
    rim.rotation.x = -Math.PI / 2; rim.position.y = -1.7; this.scene.add(rim);
    const base = this.mesh(new THREE.CylinderGeometry(R + 2.0, R + 2.4, 2.6, 96), this.mat("#8E5A35")); base.position.y = -3.4; this.scene.add(base);
    const band = this.mesh(new THREE.CylinderGeometry(R + 2.42, R + 2.42, 0.32, 96), this.mat("#6E4226")); band.position.y = -2.4; this.scene.add(band);
    const plate = this.mesh(new THREE.BoxGeometry(7.5, 1.1, 0.16), this.mat("#E8B94A", { metalness: 0.6, roughness: 0.35 }));
    plate.position.set(0, -3.3, R + 2.25); this.scene.add(plate);
    const label = this.textPlane("WILDHAVEN", 7.2, 1.0, { font: "800 66px 'Baloo 2', sans-serif", color: "#5B3A12" });
    label.position.set(0, -3.3, R + 2.34); this.scene.add(label);
  }
  textPlane(text, w, h, o = {}) {
    const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext("2d");
    g.fillStyle = o.color || "#000"; g.font = o.font || "700 48px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, c.width / 2, c.height / 2 + 4);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }));
  }

  // ---------- the tiles ----------
  buildTiles() {
    const cap = N * N * (MAX_H + 1);
    const g = new RoundedBoxGeometry(1.0, L, 1.0, 2, 0.045);
    this.tiles = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0 }), cap);
    this.tiles.castShadow = true; this.tiles.receiveShadow = true;
    this.instTile = new Int32Array(cap);
    this.scene.add(this.tiles);
    this.water = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshStandardMaterial({ color: "#4CC3F0", transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.05, emissive: "#1A6FA0", emissiveIntensity: 0.15 }), N * N);
    this.water.receiveShadow = true; this.scene.add(this.water);
    this.rebuildTiles();
  }
  surfColour(i) {
    const s = this.st.surf[i], z = ZONE[i], zone = ZONES[z], v = hash(i);
    let col;
    if (s === S.GRASS || s === S.FGRASS) col = C(v < 0.5 ? zone.grass : zone.grass2);
    else col = (SURF[s] || C("#ccc")).clone();
    if (s === S.FGRASS) col.lerp(GREY, 0.78); if (s === S.FSAND) col.lerp(GREY_SAND, 0.8); if (s === S.FROCK) col.lerp(GREY_ROCK, 0.75);
    if (!isOpen(this.st, i)) col.lerp(C("#9C96A6"), 0.35).multiplyScalar(0.9);
    col.offsetHSL(0, 0, (v - 0.5) * 0.045);
    return col;
  }
  rebuildTiles() {
    const st = this.st, m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0, w = 0; const now = performance.now();
    for (let i = 0; i < N * N; i++) {
      if (!LAND[i] || st.surf[i] === S.SEA) continue;
      const [x, z] = W(i), h = st.h[i], s = st.surf[i];
      const a = this.anims.get(i); let bounce = 0;
      if (a) { const t = (now - a) / 450; if (t >= 1) this.anims.delete(i); else bounce = Math.sin(Math.PI * t) * (1 - t) * 0.5; }
      const rocky = s === S.ROCK || s === S.FROCK || ZONE[i] === 3;
      for (let k = 1; k <= h; k++) {
        const top = k === h;
        let y = (k - 0.5) * L, sy = 1;
        if (top && s === S.WATER) { sy = 0.36; y = (k - 1) * L + L * sy / 2; }
        if (top && bounce) { sy *= 1 + bounce; y += L * bounce / 2; }
        p.set(x, y, z); sc.set(1, sy, 1); m.compose(p, q, sc);
        this.tiles.setMatrixAt(n, m);
        const col = top ? this.surfColour(i) : (rocky ? (k % 2 ? STONE : STONE_D) : (k % 2 ? EARTH : EARTH_D)).clone();
        if (!top && FADED.has(s)) col.lerp(C("#8E8792"), 0.55);
        this.tiles.setColorAt(n, col); this.instTile[n] = i; n++;
      }
      if (s === S.WATER) { p.set(x, h * L - 0.12, z); sc.set(1, 1, 1); m.compose(p, q, sc); this.water.setMatrixAt(w++, m); }
    }
    this.tiles.count = n; this.tiles.instanceMatrix.needsUpdate = true; if (this.tiles.instanceColor) this.tiles.instanceColor.needsUpdate = true;
    this.tiles.computeBoundingSphere();
    this.water.count = w; this.water.instanceMatrix.needsUpdate = true; this.water.computeBoundingSphere();
    this.tilesDirty = this.anims.size > 0;
  }
  bounceTiles(list) { const t = performance.now(); list.forEach((i, k) => this.anims.set(i, t + k * 18)); this.tilesDirty = true; }

  // ---------- clouds over zones the Hush still covers ----------
  buildClouds() {
    this.clouds = [];
    const g = this.geo("cloud", () => new THREE.IcosahedronGeometry(1, 2));
    for (let z = 1; z < ZONES.length; z++) {
      const grp = new THREE.Group(); grp.userData.zone = z;
      const tiles = []; for (let i = 0; i < N * N; i++) if (LAND[i] && ZONE[i] === z) tiles.push(i);
      const count = z === 4 ? 5 : 14;
      for (let k = 0; k < count; k++) {
        const i = tiles[Math.floor(hash(k, z * 7) * tiles.length)]; const [x, wz] = W(i);
        const puff = new THREE.Group();
        for (let b = 0; b < 4; b++) {
          const s = 0.9 + hash(k, b + z * 11) * 0.9;
          const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#FFF4E8", emissiveIntensity: 0.55, transparent: true, opacity: 0.94, roughness: 1 }));
          o.scale.set(s * 1.15, s * 0.62, s * 0.95); o.position.set((b - 1.5) * 0.85, hash(k, b) * 0.35, hash(b, k) - 0.5);
          puff.add(o);
        }
        puff.position.set(x, 6.2 + hash(k, z) * 1.8, wz); puff.userData.phase = hash(k, z + 3) * 6;
        grp.add(puff);
      }
      grp.visible = !this.st.zonesOpen[z];
      this.scene.add(grp); this.clouds.push(grp);
    }
  }
  openZone(z) {
    const grp = this.clouds[z - 1]; if (!grp) return;
    grp.userData.leaving = performance.now();
    this.tilesDirty = true;
  }

  // ---------- items ----------
  syncAllItems() { for (const k of Object.keys(this.st.items)) this.syncItem(+k); }
  syncItem(i) {
    const old = this.itemObjs.get(i); if (old) { this.scene.remove(old); this.itemObjs.delete(i); }
    const it = this.st.items[i]; if (!it) return;
    const o = this.makeItem(it, i); if (!o) return;
    const [x, z] = W(i); o.position.set(x, this.tileTop(i) + (it.id === "bridge" ? 0.16 : 0), z);
    o.rotation.y = (it.r || 0) * Math.PI / 2;
    o.traverse(c => { c.userData.tile = i; });
    o.userData.born = performance.now();
    this.scene.add(o); this.itemObjs.set(i, o);
  }
  makeItem(it, i) {
    const g = new THREE.Group(), r = k => hash(i, k), M = (c, o) => this.mat(c, o);
    const add = (geo, mat, x = 0, y = 0, z = 0, s) => { const o = this.mesh(geo, mat); o.position.set(x, y, z); if (s) o.scale.set(...s); g.add(o); return o; };
    const box = (w, h, d) => this.geo(`b${w},${h},${d}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.18));
    const cyl = (a, b, h, s = 12) => this.geo(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
    const ico = (rad, d = 1) => this.geo(`i${rad},${d}`, () => new THREE.IcosahedronGeometry(rad, d));
    const cone = (rad, h, s = 8) => this.geo(`k${rad},${h},${s}`, () => new THREE.ConeGeometry(rad, h, s));
    const wood = M("#B07A4A"), woodD = M("#8A5A33"), paper = M("#FFF4DC");
    switch (it.id) {
      case "flowers": {
        const head = FLOWER_COLS[it.col || 0];
        for (let k = 0; k < 6; k++) {
          const x = (r(k) - 0.5) * 0.7, z = (r(k + 9) - 0.5) * 0.7, hgt = 0.18 + r(k + 3) * 0.16;
          add(cyl(0.018, 0.018, hgt, 5), M("#4E9A3A"), x, hgt / 2, z);
          add(ico(0.085, 0), M(head, { flat: true, roughness: 0.6 }), x, hgt + 0.04, z);
          add(ico(0.035, 0), M("#FFE066"), x, hgt + 0.1, z);
        }
        add(ico(0.16, 0), M("#5DB34A", { flat: true }), 0.05, 0.06, -0.08, [1.4, 0.5, 1.1]);
        break;
      }
      case "tree": {
        const v = it.v ?? ZONE[i];
        if (v === 2 || v === 3) { // pine
          add(cyl(0.08, 0.11, 0.5, 7), woodD, 0, 0.25, 0);
          const green = v === 3 ? "#3E8E6A" : "#2F7D44";
          [[0.62, 0.7, 0.62], [0.5, 0.6, 1.0], [0.36, 0.5, 1.33]].forEach(([rad, h, y]) => add(cone(rad, h, 7), M(green, { flat: true }), 0, y, 0));
          if (v === 3) add(cone(0.2, 0.26, 7), M("#FFFFFF", { flat: true }), 0, 1.55, 0);
        } else if (v === 1) { // palm
          for (let k = 0; k < 5; k++) add(cyl(0.07, 0.085, 0.3, 7), M(k % 2 ? "#A9784A" : "#8F6236"), k * 0.035, 0.15 + k * 0.28, 0).rotation.z = -0.1;
          for (let k = 0; k < 6; k++) { const leaf = add(box(0.85, 0.04, 0.2), M("#3FA34F", { flat: true }), 0, 1.5, 0); leaf.rotation.set(0, k * Math.PI / 3, -0.45); leaf.geometry = leaf.geometry; leaf.position.set(Math.cos(k * Math.PI / 3) * 0.36 + 0.17, 1.42, -Math.sin(k * Math.PI / 3) * 0.36); }
          add(ico(0.08, 0), M("#7A4E21"), 0.18, 1.38, 0.05);
        } else { // round leafy tree (or blossom in the Heart Grove)
          add(cyl(0.08, 0.12, 0.65, 7), woodD, 0, 0.32, 0);
          const cols = v === 4 ? ["#FFB3D1", "#FF8FBE", "#FFD1E3"] : ["#5DBB4C", "#4CA83F", "#78CC5C"];
          add(ico(0.48, 1), M(cols[0], { flat: true }), 0, 0.95, 0);
          add(ico(0.34, 1), M(cols[1], { flat: true }), 0.28, 0.8, 0.12);
          add(ico(0.3, 1), M(cols[2], { flat: true }), -0.24, 1.18, -0.1);
          if (r(4) < 0.5 && v !== 4) for (let k = 0; k < 3; k++) add(ico(0.055, 0), M("#E8463A"), Math.cos(k * 2.1) * 0.42, 0.85 + k * 0.08, Math.sin(k * 2.1) * 0.42);
        }
        g.userData.sway = true; break;
      }
      case "boulder": add(this.geo("rock", () => new THREE.DodecahedronGeometry(0.34, 0)), M("#9E97A3", { flat: true }), 0, 0.22, 0, [1.1, 0.8, 1]).rotation.y = r(1) * 3; add(this.geo("rock", () => new THREE.DodecahedronGeometry(0.34, 0)), M("#B3ACB7", { flat: true }), 0.28, 0.1, 0.18, [0.45, 0.4, 0.45]); break;
      case "bridge": {
        for (let k = 0; k < 5; k++) add(box(0.19, 0.07, 0.86), k % 2 ? wood : M("#C08A57"), -0.4 + k * 0.2, 0, 0);
        for (const z of [-0.42, 0.42]) { add(box(1.0, 0.06, 0.06), woodD, 0, 0.26, z); for (const x of [-0.45, 0.45]) add(cyl(0.035, 0.035, 0.32, 6), woodD, x, 0.12, z); }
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
        const roof = HUT_COLS[it.col || 0];
        add(box(0.9, 0.62, 0.86), M("#FFF1DA"), 0, 0.31, 0);
        const rf = add(cone(0.78, 0.6, 4), M(roof, { flat: true }), 0, 0.92, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.98);
        add(box(0.24, 0.38, 0.05), M("#8A5A33"), 0, 0.19, 0.44);
        const win = add(this.geo("win", () => new THREE.CircleGeometry(0.1, 16)), new THREE.MeshStandardMaterial({ color: "#FFE8A8", emissive: "#FFB347", emissiveIntensity: 0.2 }), 0.28, 0.4, 0.435);
        add(box(0.12, 0.3, 0.12), M("#A04A3A"), -0.25, 1.05, -0.15);
        g.userData.glow = win.material; break;
      }
      case "bench": add(box(0.86, 0.07, 0.3), wood, 0, 0.3, 0); add(box(0.86, 0.22, 0.05), wood, 0, 0.47, -0.14); for (const x of [-0.36, 0.36]) add(box(0.06, 0.3, 0.26), woodD, x, 0.15, 0); break;
      case "fence": for (const x of [-0.42, 0, 0.42]) add(box(0.08, 0.5, 0.08), M("#F7EFE3"), x, 0.25, 0); for (const y of [0.18, 0.38]) add(box(0.96, 0.06, 0.04), M("#F7EFE3"), 0, y, 0); break;
      case "sign": {
        add(cyl(0.04, 0.04, 0.8, 6), woodD, 0, 0.4, 0);
        add(box(0.7, 0.36, 0.06), wood, 0, 0.75, 0.03);
        if (it.text) { const t = this.textPlane(it.text, 0.62, 0.3, { font: "800 54px 'Baloo 2', sans-serif", color: "#3B2410" }); t.position.set(0, 0.75, 0.065); g.add(t); }
        else add(box(0.5, 0.04, 0.01), paper, 0, 0.78, 0.065);
        break;
      }
      case "rug": add(cyl(0.44, 0.44, 0.03, 24), M(["#E8604C", "#3F6FD8", "#9B5DE5", "#2EC4B6"][it.col || 0]), 0, 0.015, 0); add(cyl(0.32, 0.32, 0.035, 24), M("#FFE8B8"), 0, 0.02, 0); add(cyl(0.18, 0.18, 0.04, 24), M(["#E8604C", "#3F6FD8", "#9B5DE5", "#2EC4B6"][it.col || 0]), 0, 0.025, 0); break;
      case "potplant": add(cyl(0.16, 0.12, 0.24, 10), M("#D9734E"), 0, 0.12, 0); add(ico(0.2, 1), M("#4CA83F", { flat: true }), 0, 0.38, 0); add(ico(0.12, 0), M("#5DBB4C", { flat: true }), 0.12, 0.48, 0.05); break;
      case "picnic": {
        const c = document.createElement("canvas"); c.width = c.height = 64; const x2 = c.getContext("2d");
        for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { x2.fillStyle = (a + b) % 2 ? "#FFFFFF" : "#E8463A"; x2.fillRect(a * 8, b * 8, 8, 8); }
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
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
        add(box(0.42, 0.05, 0.18), M("#E8604C"), 0, 0.37, 0); g.userData.swing = true; break;
      }
      case "mailbox": add(cyl(0.035, 0.035, 0.6, 6), woodD, 0, 0.3, 0); add(box(0.3, 0.24, 0.4), M("#E8463A"), 0, 0.7, 0); add(box(0.04, 0.14, 0.04), M("#FFD23F"), 0.17, 0.82, 0.08); break;
      case "well": {
        add(cyl(0.38, 0.4, 0.4, 14), M("#B8AFA6", { flat: true }), 0, 0.2, 0); add(cyl(0.3, 0.3, 0.02, 14), M("#2E7FB0", { roughness: 0.1 }), 0, 0.36, 0);
        for (const x of [-0.34, 0.34]) add(box(0.06, 0.8, 0.06), wood, x, 0.6, 0);
        add(cone(0.55, 0.32, 4), M("#C2473A", { flat: true }), 0, 1.12, 0).rotation.y = Math.PI / 4;
        break;
      }
      case "drum": add(cyl(0.24, 0.22, 0.4, 14), M(["#E8604C", "#3F6FD8", "#F2A93B", "#9B5DE5"][it.col || 0]), 0, 0.2, 0); add(cyl(0.25, 0.25, 0.03, 14), M("#FFF1DA"), 0, 0.41, 0); add(cyl(0.255, 0.255, 0.04, 14), M("#FFD23F"), 0, 0.06, 0); break;
      case "stump": add(cyl(0.22, 0.27, 0.26, 9), M("#8C8088", { flat: true }), 0, 0.13, 0); add(cyl(0.2, 0.2, 0.02, 9), M("#B5A9AE"), 0, 0.27, 0); break;
      case "wilt": for (let k = 0; k < 5; k++) { const o = add(cyl(0.015, 0.022, 0.38, 4), M("#8E8392"), (r(k) - 0.5) * 0.3, 0.17, (r(k + 5) - 0.5) * 0.3); o.rotation.set((r(k + 2) - 0.5) * 1.1, 0, (r(k + 3) - 0.5) * 1.1); } break;
      case "tent": {
        const t = add(cone(0.72, 0.95, 4), M("#F28B30", { flat: true }), 0, 0.48, 0); t.rotation.y = Math.PI / 4; t.scale.set(1.15, 1, 0.9);
        add(box(0.28, 0.42, 0.04), M("#7A3E12"), 0, 0.2, 0.36);
        add(cyl(0.012, 0.012, 0.5, 4), woodD, 0, 1.12, 0); const flag = add(box(0.22, 0.13, 0.01), M("#FFD23F"), 0.11, 1.3, 0); g.userData.flag = flag;
        break;
      }
      case "sparkwell": {
        add(cyl(0.4, 0.44, 0.36, 14), M("#9C8FB5", { flat: true }), 0, 0.18, 0);
        add(cyl(0.32, 0.32, 0.02, 14), new THREE.MeshStandardMaterial({ color: "#FFE9A6", emissive: "#FFC63A", emissiveIntensity: 0.9 }), 0, 0.37, 0);
        const star = add(this.geo("star", () => new THREE.OctahedronGeometry(0.2, 0)), new THREE.MeshStandardMaterial({ color: "#FFE066", emissive: "#FFB800", emissiveIntensity: 1.2, flatShading: true }), 0, 0.95, 0);
        g.userData.spin = star; g.add(this.glowSprite(0, 0.95, 0, 2.0, "#FFD23F", true));
        break;
      }
      default: add(box(0.4, 0.4, 0.4), M("#ccc"), 0, 0.2, 0);
    }
    return g;
  }
  glowSprite(x, y, z, size, col = "#FFC46B", always = false) {
    const key = "glow" + col;
    if (!this.textureCache.has(key)) {
      const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, col + "ff"); gr.addColorStop(0.35, col + "66"); gr.addColorStop(1, col + "00");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.textureCache.set(key, t);
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.textureCache.get(key), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: always ? 0.6 : 0 }));
    s.scale.set(size, size, 1); s.position.set(x, y, z); s.userData.nightGlow = !always; s.userData.alwaysGlow = always; s.castShadow = false;
    return s;
  }

  // ---------- creatures as die-cut paper standees ----------
  async standeeTexture(id, shiny) {
    const key = "sp:" + id + (shiny ? "*" : "");
    if (this.textureCache.has(key)) return this.textureCache.get(key);
    const svg = this.opts.svgFor(id, shiny).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" ');
    const img = new Image();
    await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
    const S2 = 256, pad = 16, c = document.createElement("canvas"); c.width = c.height = S2; const g = c.getContext("2d");
    const sil = document.createElement("canvas"); sil.width = sil.height = S2; const sg = sil.getContext("2d");
    sg.drawImage(img, pad, pad, S2 - pad * 2, S2 - pad * 2); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#FFFFFF"; sg.fillRect(0, 0, S2, S2);
    for (let a = 0; a < 16; a++) g.drawImage(sil, Math.cos(a / 16 * Math.PI * 2) * 9, Math.sin(a / 16 * Math.PI * 2) * 9);
    g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(0,0,0,0.0)"; g.fillRect(0, 0, S2, S2); g.globalCompositeOperation = "source-over";
    g.drawImage(img, pad, pad, S2 - pad * 2, S2 - pad * 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    this.textureCache.set(key, tex); return tex;
  }
  async makeStandee(id, shiny, size = 1.25) {
    const tex = await this.standeeTexture(id, shiny);
    const grp = new THREE.Group();
    const base = this.mesh(this.geo("base", () => new THREE.CylinderGeometry(0.28, 0.33, 0.08, 24)), this.mat("#C98B52")); base.position.y = 0.04; grp.add(base);
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: "#FFFFFF", emissiveMap: tex, emissiveIntensity: 0.28 });
    const card = new THREE.Mesh(this.geo("card" + size, () => new THREE.PlaneGeometry(size, size)), mat);
    card.castShadow = true; card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    card.position.y = 0.08 + size * 0.47; grp.add(card); grp.userData.card = card; grp.userData.size = size;
    return grp;
  }
  async addResident(id, tile, shiny) {
    if (this.residentObjs.has(id)) return;
    const o = await this.makeStandee(id, shiny); o.userData.resident = id; o.traverse(c => c.userData.resident = id);
    o.userData.home = tile; o.userData.at = tile; o.userData.from = this.worldOf(tile); o.userData.to = this.worldOf(tile); o.userData.t = 1; o.userData.wait = Math.random() * 3;
    o.position.copy(this.worldOf(tile)); this.scene.add(o); this.residentObjs.set(id, o);
  }
  setResidentHome(id, tile) { const o = this.residentObjs.get(id); if (o) o.userData.home = tile; }
  async setSighting(key, tile, sp) {
    this.clearSighting(key);
    const grp = new THREE.Group(); grp.userData.sighting = key;
    const star = this.mesh(this.geo("star", () => new THREE.OctahedronGeometry(0.2, 0)), new THREE.MeshStandardMaterial({ color: "#FFE066", emissive: "#FFB800", emissiveIntensity: 1.3, flatShading: true }));
    star.position.y = 1.9; star.scale.setScalar(1.2); grp.add(star); grp.userData.star = star;
    const beam = new THREE.Mesh(this.geo("beam", () => new THREE.CylinderGeometry(0.35, 0.55, 3.2, 16, 1, true)), new THREE.MeshBasicMaterial({ color: "#FFE9A6", transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.y = 1.6; grp.add(beam);
    const sil = await this.makeStandee(sp, false, 1.0); sil.userData.card.material = sil.userData.card.material.clone();
    sil.userData.card.material.color.set("#2B2140"); sil.userData.card.material.emissiveIntensity = 0; sil.userData.card.material.opacity = 0.85;
    grp.add(sil); grp.userData.sil = sil;
    grp.add(this.glowSprite(0, 1.9, 0, 2.2, "#FFD23F", true));
    grp.traverse(c => c.userData.sighting = key);
    grp.position.copy(this.worldOf(tile)); this.scene.add(grp); this.sightObjs.set(key, grp);
  }
  clearSighting(key) { const o = this.sightObjs.get(key); if (o) { this.scene.remove(o); this.sightObjs.delete(key); } }

  // ---------- the player and their buddy ----------
  buildPlayer(colour) {
    const col = PROFILE_COLOURS[colour] || colour || "#3E5BD8";
    const p = new THREE.Group(), M = c => this.mat(c);
    const body = this.mesh(new THREE.CapsuleGeometry(0.2, 0.22, 4, 12), M(col)); body.position.y = 0.36; p.add(body);
    const belt = this.mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 16), M("#4A3B52")); belt.position.y = 0.32; p.add(belt);
    const head = this.mesh(new THREE.SphereGeometry(0.22, 20, 16), M("#F6D2B5")); head.position.y = 0.78; p.add(head);
    const hat = this.mesh(new THREE.SphereGeometry(0.235, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(col)); hat.position.y = 0.82; p.add(hat);
    const brim = this.mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 16), M(col)); brim.position.set(0, 0.84, 0.2); brim.scale.set(1, 1, 0.7); p.add(brim);
    for (const x of [-0.08, 0.08]) { const e = this.mesh(new THREE.SphereGeometry(0.032, 8, 8), M("#2B2140"), false); e.position.set(x, 0.77, 0.2); p.add(e); }
    const bag = this.mesh(new RoundedBoxGeometry(0.26, 0.26, 0.12, 2, 0.04), M("#F2A93B")); bag.position.set(0, 0.42, -0.2); p.add(bag);
    for (const x of [-0.09, 0.09]) { const f = this.mesh(new THREE.CapsuleGeometry(0.06, 0.06, 4, 8), M("#4A3B52")); f.position.set(x, 0.07, 0); p.add(f); }
    p.userData = { path: [], at: this.st.player, t: 0 };
    this.player = p; this.scene.add(p);
  }
  async setBuddy(id) {
    if (this.buddy) this.scene.remove(this.buddy);
    if (!id) return;
    this.buddy = await this.makeStandee(id, false, 1.1); this.buddy.position.copy(this.player.position).add(new THREE.Vector3(0.8, 0, 0.6));
    this.scene.add(this.buddy);
  }
  placePlayer(i, snap) {
    const p = this.player; p.userData.at = i; p.userData.path = [];
    if (snap) { p.position.copy(this.worldOf(i)); this.controls.target.copy(p.position); this.camera.position.copy(p.position).add(new THREE.Vector3(0, 22, 30)); }
  }
  walk(path) { this.player.userData.path = path.slice(1); this.player.userData.t = 0; }
  get walking() { return this.player.userData.path.length > 0; }

  // ---------- particles ----------
  buildParticles() {
    this.pCount = 320;
    this.pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true, emissive: "#FFFFFF", emissiveIntensity: 0.15 }), this.pCount);
    this.pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.pMesh.frustumCulled = false;
    this.parts = Array.from({ length: this.pCount }, () => ({ life: 0 }));
    const m = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < this.pCount; k++) { this.pMesh.setMatrixAt(k, m); this.pMesh.setColorAt(k, C("#fff")); }
    this.scene.add(this.pMesh); this.pNext = 0;
  }
  burst(tile, kind, n = 18) {
    const cols = { bloom: ["#FF8FBE", "#8CD35F", "#FFE066", "#FFFFFF"], flowers: FLOWER_COLS, splash: ["#59C6F2", "#BDEBFF", "#FFFFFF"], sprout: ["#4CA83F", "#8CD35F", "#B07A4A"],
      stone: ["#B3ACB7", "#E9C79D", "#7E7581"], shape: ["#A0714B", "#C9A27A", "#8CD35F"], glow: ["#FFD23F", "#FFB347", "#FFFFFF"], count: CRYSTAL_COLS,
      build: ["#B07A4A", "#FFF1DA", "#E8604C"], craft: ["#B07A4A", "#FFF1DA", "#FFD23F"], heart: ["#FF6FA8", "#FF8FBE", "#FFD1E3", "#FFE066"], pickup: ["#FFFFFF", "#E9C79D"] }[kind] || ["#FFFFFF"];
    const pos = this.worldOf(tile); pos.y += 0.4;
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
    const n = 90, pos = new Float32Array(n * 3); this.ffBase = [];
    for (let k = 0; k < n; k++) { const a = hash(k, 1) * Math.PI * 2, r = hash(k, 2) * 17; this.ffBase.push([Math.cos(a) * r, 0.8 + hash(k, 3) * 2.2, Math.sin(a) * r, hash(k, 4) * 6]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.ff = new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFF3A0", size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.scene.add(this.ff);
  }

  // ---------- the tile cursor ----------
  buildCursor() {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.roundRect(5, 5, 54, 54, 12); g.stroke();
    const tex = new THREE.CanvasTexture(c);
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
      const targets = [...this.sightObjs.values(), ...this.residentObjs.values(), ...this.itemObjs.values(), this.tiles];
      for (const h of ray.intersectObjects(targets, true)) {
        const u = h.object.userData;
        if (u.sighting) return { kind: "sighting", key: u.sighting };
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
    this.timer.update(t); const dt = Math.min(this.timer.getDelta(), 0.1), el = this.timer.getElapsed(), st = this.st;
    // day and night
    st.clock = (st.clock + dt / 480) % 1;
    const sunA = (st.clock - 0.25) * Math.PI * 2, sunH = Math.sin(sunA);
    const day = smooth(-0.12, 0.3, sunH), dusk = smooth(0.35, 0, Math.abs(sunH)) * 0.9;
    this.night = 1 - day;
    this.sun.position.set(Math.cos(sunA) * 40, Math.max(8, sunH * 50), 18);
    this.sun.color.set(C("#AFC3FF").lerp(C("#FFE2B8"), day).lerp(C("#FF9A6B"), dusk * 0.6));
    this.sun.intensity = lerp(0.55, 2.5, day);
    this.hemi.intensity = lerp(0.9, 1.25, day);
    this.hemi.color.set(C("#9AA6F0").lerp(C("#FFF6E5"), day)); this.hemi.groundColor.set(C("#4A3A78").lerp(C("#8C7AA8"), day));
    const top = C("#1C1F4D").lerp(C("#FDF1DC"), day).lerp(C("#FFC59A"), dusk * 0.5), bot = C("#433070").lerp(C("#F6C48F"), day).lerp(C("#C86FA0"), dusk * 0.6);
    this.sky.material.uniforms.top.value.copy(top); this.sky.material.uniforms.bottom.value.copy(bot);
    this.sea.material.uniforms.t.value = el; this.sea.material.uniforms.night.value = this.night * 0.9;
    this.r.toneMappingExposure = lerp(1.2, 1.08, day);
    // lanterns, crystals and windows glow at night
    for (const o of this.itemObjs.values()) {
      const u = o.userData;
      if (u.glow) u.glow.emissiveIntensity = lerp(0.25, 2.4, this.night);
      for (const c of o.children) if (c.isSprite && c.userData.nightGlow) c.material.opacity = this.night * 0.85;
      if (u.spin) { u.spin.rotation.y += dt * 1.6; u.spin.position.y = 0.95 + Math.sin(el * 2) * 0.08; }
      if (u.sway) o.rotation.z = Math.sin(el * 1.3 + o.position.x) * 0.025;
      if (u.flag) u.flag.scale.x = 1 + Math.sin(el * 6) * 0.15;
      if (u.born) { const k = (performance.now() - u.born) / 380; if (k < 1) { const s = 0.4 + 0.6 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.15; o.scale.set(s, s, s); } else { o.scale.set(1, 1, 1); u.born = 0; } }
    }
    // fireflies
    const ffp = this.ff.geometry.attributes.position;
    this.ffBase.forEach(([x, y, z, ph], k) => ffp.setXYZ(k, x + Math.sin(el * 0.6 + ph) * 0.8, y + Math.sin(el * 1.4 + ph * 2) * 0.3, z + Math.cos(el * 0.5 + ph) * 0.8));
    ffp.needsUpdate = true; this.ff.material.opacity = smooth(0.5, 1, this.night);
    // clouds drift, and leave when a zone opens
    for (const grp of this.clouds) {
      if (!grp.visible) continue;
      grp.children.forEach(p => { p.position.y += Math.sin(el * 0.5 + p.userData.phase) * 0.002; });
      if (grp.userData.leaving) {
        const k = (performance.now() - grp.userData.leaving) / 2200;
        grp.children.forEach(p => { p.position.y += dt * 3; p.children.forEach(b => { b.material.opacity = Math.max(0, 0.93 * (1 - k)); }); });
        if (k >= 1) grp.visible = false;
      }
    }
    if (this.tilesDirty) this.rebuildTiles();
    this.stepPlayer(dt, el);
    this.stepResidents(dt, el);
    for (const s of this.sightObjs.values()) { s.userData.star.rotation.y += dt * 2; s.userData.star.position.y = 1.9 + Math.sin(el * 2.4) * 0.12; s.userData.sil.position.y = Math.abs(Math.sin(el * 3)) * 0.08; }
    this.stepParticles(dt);
    // billboard the standees toward the camera
    const camA = Math.atan2(this.camera.position.x - this.controls.target.x, this.camera.position.z - this.controls.target.z);
    const face = o => { if (o && o.userData.card) o.userData.card.rotation.y = camA - o.rotation.y; };
    this.residentObjs.forEach(face); this.sightObjs.forEach(s => face(s.userData.sil)); face(this.buddy);
    // camera follows the player
    const want = this.player.position.clone(); want.y = Math.max(0.5, want.y);
    const d = want.sub(this.controls.target).multiplyScalar(Math.min(1, dt * 3));
    this.controls.target.add(d); this.camera.position.add(d);
    this.controls.update();
    this.sun.target.position.copy(this.controls.target); this.sun.position.add(this.controls.target);
    this.r.render(this.scene, this.camera);
    return dt;
  }
  stepPlayer(dt, el) {
    const p = this.player, u = p.userData;
    if (u.path.length) {
      const next = u.path[0], from = this.worldOf(u.at), to = this.worldOf(next);
      u.t += dt * 4.2;
      const k = Math.min(1, u.t);
      p.position.lerpVectors(from, to, k); p.position.y = lerp(from.y, to.y, k) + Math.abs(Math.sin(k * Math.PI)) * 0.12;
      p.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      if (u.t >= 1) { u.at = next; this.st.player = next; u.path.shift(); u.t = 0; if (!u.path.length && this.opts.onArrive) this.opts.onArrive(next); }
    } else {
      p.position.copy(this.worldOf(u.at)); p.position.y += Math.abs(Math.sin(el * 2)) * 0.015;
    }
    if (this.buddy) {
      const behind = new THREE.Vector3(Math.sin(p.rotation.y) * -0.85 + 0.35, 0, Math.cos(p.rotation.y) * -0.85);
      const want = p.position.clone().add(behind); want.y = p.position.y;
      this.buddy.position.lerp(want, Math.min(1, dt * 4)); this.buddy.position.y = p.position.y + Math.abs(Math.sin(el * 5)) * (this.walking ? 0.12 : 0.02);
    }
  }
  stepResidents(dt, el) {
    const st = this.st;
    for (const [id, o] of this.residentObjs) {
      const u = o.userData;
      if (u.t < 1) {
        u.t = Math.min(1, u.t + dt * 1.4);
        o.position.lerpVectors(u.from, u.to, u.t); o.position.y = lerp(u.from.y, u.to.y, u.t) + Math.abs(Math.sin(u.t * Math.PI * 2)) * 0.18;
      } else {
        o.position.y = u.to.y + Math.max(0, Math.sin(el * 2.2 + id.length)) * 0.04;
        u.wait -= dt;
        if (u.wait <= 0) {
          u.wait = 2.5 + Math.random() * 5;
          const [hx, hz] = xz(u.home), opts = [];
          for (let z = hz - 2; z <= hz + 2; z++) for (let x = hx - 2; x <= hx + 2; x++) {
            if (x < 0 || z < 0 || x >= N || z >= N) continue; const j = idx(x, z);
            if (st.surf[j] === S.SEA || st.surf[j] === S.WATER) continue;
            const it = st.items[j]; if (it && !["flowers", "rug", "picnic", "bridge", "wilt"].includes(it.id)) continue;
            const [ax, az] = xz(u.at); if (Math.abs(ax - x) + Math.abs(az - z) > 2 || Math.abs(st.h[j] - st.h[u.at]) > 1) continue;
            opts.push(j);
          }
          if (opts.length) { const j = opts[Math.floor(Math.random() * opts.length)]; u.from = o.position.clone(); u.from.y = this.worldOf(u.at).y; u.to = this.worldOf(j); u.at = j; u.t = 0; }
        }
      }
    }
  }
  start() { this.r.setAnimationLoop(t => { const dt = this.frame(t); this.opts.onFrame && this.opts.onFrame(dt); }); }
}

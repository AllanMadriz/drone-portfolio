import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { dirt } from "./terrain.js";
import { box } from "./interior.js";
import { right } from "./controls.js";

const TAU = Math.PI * 2;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(7), rr = (a, b) => a + R() * (b - a), pick = (arr) => arr[Math.floor(R() * arr.length)];
const rnd = (a, b) => a + Math.random() * (b - a);
// values written from more than one file (camera, day and night, lives, fishing) live here
const game = { yaw: 0, yawT: 0, hearts: 3, doorOpenT: 0, shakeT: 0, scareCD: 0, flashT: 0, phaseLeft: 0, boltF: 0, fishSeen: -99, caughtFx: null, catchTimer: 0, hatchFx: null };

// ---------- renderer / scene: night in the woods ----------
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
// phones get fewer pixels and a smaller shadow map: same look, far less GPU work
const TOUCH = matchMedia("(pointer: coarse)").matches;
renderer.setPixelRatio(Math.min(TOUCH ? 1.5 : 2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0e1317");
scene.fog = new THREE.Fog("#141b20", 20, 58);
const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 200);
const hemi = new THREE.HemisphereLight("#5f7390", "#1a140e", 0.75);
scene.add(hemi);
const moon = new THREE.DirectionalLight("#a9bde0", 1.0);
moon.position.set(-14, 24, 10);
moon.castShadow = true;
moon.shadow.mapSize.set(TOUCH ? 2048 : 4096, TOUCH ? 2048 : 4096);
Object.assign(moon.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 80 });
moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
scene.add(moon);

// ---------- materials & painted textures ----------
const gradMap = (() => { const t = new THREE.DataTexture(new Uint8Array([60, 150, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mats = new Map();
const M = (color, o = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color, gradientMap: gradMap, ...o })); return mats.get(k); };
const Mt = (map, color = "#ffffff", o = {}) => new THREE.MeshToonMaterial({ map, color, gradientMap: gradMap, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
const G = { sphere: new THREE.SphereGeometry(1, 24, 16), cyl: new THREE.CylinderGeometry(1, 1, 1, 16), cone: new THREE.ConeGeometry(1, 1, 16), box: new THREE.BoxGeometry(1, 1, 1), rock: new THREE.DodecahedronGeometry(1, 0) };
const rbCache = new Map();
const RB = (w, h, d, r = 0.08, seg = 3) => { const k = [w, h, d, r].join(); if (!rbCache.has(k)) rbCache.set(k, new RoundedBoxGeometry(w, h, d, seg, r)); return rbCache.get(k); };
function roundRectShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function canvasTex(w, h, draw, rep) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } t.anisotropy = 8; return t; }
function strokes(g, w, h, n, cols, len, lw, ang, spread, alpha) {
  g.globalAlpha = alpha; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, a = ang + rr(-spread, spread), l = len * rr(.6, 1.3);
    g.strokeStyle = pick(cols); g.lineWidth = lw * rr(.7, 1.3);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const sx = x + ox, sy = y + oy; if (sx < -l || sx > w + l || sy < -l || sy > h + l) continue;
      g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + Math.cos(a) * l * .5 + rr(-2, 2), sy + Math.sin(a) * l * .5, sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke();
    }
  }
  g.globalAlpha = 1;
}
function blotches(g, w, h, n, cols, r0, r1, alpha) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = rr(r0, r1), k = rr(.5, 1), a = rr(0, 3); g.fillStyle = pick(cols);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox < -r || x + ox > w + r || y + oy < -r || y + oy > h + r) continue; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * k, a, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}
const INKC = "#1c130c";
const TX = {
  grass: canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = "#4d5733"; g.fillRect(0, 0, w, h); blotches(g, w, h, 70, ["#3f482a", "#58613b", "#464e2f", "#5a5636", "#3a3a26"], 40, 150, .5); strokes(g, w, h, 5000, ["#2e3520", "#363f24"], 14, 3, -1.57, .5, .75); strokes(g, w, h, 3000, ["#6a6f45", "#737249", "#626a44"], 11, 2.6, -1.57, .6, .6); blotches(g, w, h, 180, ["#7a5a2c", "#6a3e26", "#8a8670"], 2, 4, .75); }, [1 / 7, 1 / 7]),
  dirt: canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#5e4128"; g.fillRect(0, 0, w, h); strokes(g, w, h, 700, ["#4e3520", "#73523a", "#42301c"], 40, 5, 0, .15, .6); blotches(g, w, h, 120, ["#7a5e44", "#3a2818", "#8a6e50"], 3, 9, .7); }, [1 / 4, 1 / 3]),
  wood: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#6e4a30"; g.fillRect(0, 0, w, h); strokes(g, w, h, 280, ["#5a3a24", "#86603e", "#4c301c", "#94704a"], 70, 3, 1.57, .05, .7); blotches(g, w, h, 8, ["#3a2414"], 4, 7, .8); blotches(g, w, h, 14, ["#5e6a4a"], 6, 14, .25); }),
  plank: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7a5a3c"; g.fillRect(0, 0, w, h); strokes(g, w, h, 240, ["#5e4430", "#8e6c4a", "#4e3826"], 60, 3, 1.57, .04, .7); g.strokeStyle = INKC; g.lineWidth = 4; for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x + rr(-2, 2), 0); g.lineTo(x + rr(-2, 2), h); g.stroke(); } }),
  stone: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7c786e"; g.fillRect(0, 0, w, h); blotches(g, w, h, 80, ["#6c685f", "#8e897d", "#625e56"], 8, 26, .5); blotches(g, w, h, 200, ["#4c4943", "#a6a092", "#4f5a3a"], 1.5, 3, .7); strokes(g, w, h, 40, ["#4c4943"], 20, 2, 0, 3, .5); }),
  stoneWall: canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#2a2622"; g.fillRect(0, 0, w, h); for (let row = 0; row < 8; row++) for (let k = -1; k < 6; k++) { const x = k * 50 + (row % 2) * 25 + rr(-4, 4), y = row * 32 + rr(-2, 2); g.fillStyle = pick(["#7a766c", "#6a665e", "#86817a", "#5e6248"]); g.beginPath(); g.roundRect(x + 3, y + 3, 44, 26, 8); g.fill(); g.strokeStyle = INKC; g.lineWidth = 2.5; g.stroke(); } }, [2, 2]),
};
function leafTex(base, dark, light) {
  return canvasTex(256, 256, (g) => {
    const p = new Path2D(); p.moveTo(128, 250); p.bezierCurveTo(14, 190, 44, 60, 128, 8); p.bezierCurveTo(212, 60, 242, 190, 128, 250);
    g.fillStyle = base; g.fill(p); g.save(); g.clip(p);
    const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,.15)"); gr.addColorStop(.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.3)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    strokes(g, 256, 256, 120, [dark, light], 22, 3, -1.2, .6, .4);
    g.strokeStyle = dark; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 248); g.quadraticCurveTo(122, 130, 128, 14); g.stroke();
    g.lineWidth = 3; for (let y = 214; y > 50; y -= 26) for (const sd of [-1, 1]) { const reach = 30 + (y - 40) * .25; g.beginPath(); g.moveTo(127, y); g.quadraticCurveTo(128 + sd * reach * .5, y - 10, 128 + sd * reach, y - 34); g.stroke(); }
    g.restore(); g.lineWidth = 7; g.strokeStyle = INKC; g.stroke(p);
  });
}
function canopyTex(cols, dark) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = dark; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      const x = R() * w, y = R() * h, a = rr(0, TAU), l = rr(16, 30), c = pick(cols);
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox < -l || x + ox > w + l || y + oy < -l || y + oy > h + l) continue;
        g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, l * .45, 0, 0, TAU); g.fillStyle = c; g.fill();
        g.lineWidth = 2.5; g.strokeStyle = "rgba(20,14,8,.65)"; g.stroke(); g.beginPath(); g.moveTo(-l * .8, 0); g.lineTo(l * .8, 0); g.lineWidth = 1.5; g.stroke(); g.restore();
      }
    }
  }, [2, 2]);
}
function bladesTex(cols) {
  return canvasTex(256, 256, (g) => {
    for (let i = 0; i < 14; i++) {
      const x = rr(40, 216), top = rr(30, 130), lean = rr(-50, 50), p = new Path2D();
      p.moveTo(x - 8, 256); p.quadraticCurveTo(x - 4 + lean * .3, (256 + top) / 2, x + lean, top); p.quadraticCurveTo(x + 6 + lean * .3, (256 + top) / 2, x + 8, 256); p.closePath();
      g.fillStyle = pick(cols); g.fill(p); g.lineWidth = 3.5; g.strokeStyle = INKC; g.stroke(p);
    }
  });
}
function plantTex(base, dark, light) {
  return canvasTex(256, 256, (g) => {
    for (let i = 0; i < 7; i++) {
      const a = -1.15 + i * (2.3 / 6) + rr(-.1, .1), L = rr(140, 205), wd = L * .26;
      g.save(); g.translate(128, 252); g.rotate(a);
      const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(-wd, -L * .3, -wd * .7, -L * .8, 0, -L); p.bezierCurveTo(wd * .7, -L * .8, wd, -L * .3, 0, 0);
      g.fillStyle = i % 2 ? base : light; g.fill(p);
      g.save(); g.clip(p); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, -L, wd, L); g.restore();
      g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -L * .92); g.stroke();
      g.lineWidth = 4.5; g.strokeStyle = INKC; g.stroke(p); g.restore();
    }
  });
}
const softTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

export { G, M, Mt, R, RB, TAU, TX, bladesTex, blotches, camera, canopyTex, canvasTex, game, gradMap, hemi, leafTex, mats, mesh, moon, pick, plantTex, renderer, rnd, rng, roundRectShape, rr, scene, softTex, strokes };

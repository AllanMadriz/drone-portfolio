// Vuelos as a drone remote held over a desk: the touch screen is a gallery of flights.
// Tapping a flight brings a finger onto it, the photo fills the screen and the page dives into it.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const { S, $, reduced } = window.AM;
const box = $("[data-rc]");
const canvas = $("[data-rc3d]");
const flights = S.proyectos.map((p, i) => ({ ...p, n: i + 1, open: Boolean(p.pagina) }));

// ---------- Screen UI (Canvas 2D, drawn into the 3D screen) ----------
const W = 1280, H = 720;
const ui = document.createElement("canvas");
ui.width = W; ui.height = H;
const g = ui.getContext("2d");
const GAP = 28, X0 = 40, Y0 = 132;
const TW = (W - X0 * 2 - GAP * 2) / 3, TH = TW * 0.82;
const tileRect = (i) => ({ x: X0 + i * (TW + GAP), y: Y0, w: TW, h: TH });
const imgs = flights.map((f) => {
  if (!f.portada) return null;
  const im = new Image();
  im.src = f.portada;
  im.onload = () => (dirty = true);
  return im;
});

const st = { hover: -1, pressed: -1, ripple: null, expand: 0, sel: -1, toast: 0, power: 1, hint: false, hintT: 0 };
let dirty = true;

const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const cover = (im, x, y, w, h) => {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const sw = w / s, sh = h / s;
  g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
};
const mono = (px, w = 500) => `${w} ${px}px "IBM Plex Mono", monospace`;
const sans = (px, w = 600) => `${w} ${px}px Archivo, sans-serif`;

function drawTile(i) {
  const f = flights[i], r = tileRect(i), im = imgs[i];
  const press = st.pressed === i ? 0.96 : 1;
  g.save();
  g.translate(r.x + r.w / 2, r.y + r.h / 2);
  g.scale(press, press);
  g.translate(-r.w / 2, -r.h / 2);
  rr(0, 0, r.w, r.h, 14);
  g.save();
  g.clip();
  if (im && im.complete && im.naturalWidth) {
    cover(im, 0, 0, r.w, r.h);
    if (st.hover !== i) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 0, r.w, r.h); }
  } else {
    g.fillStyle = "#1c1d20";
    g.fillRect(0, 0, r.w, r.h);
    g.strokeStyle = "rgba(255,255,255,0.05)";
    g.lineWidth = 2;
    for (let k = -r.h; k < r.w; k += 22) { g.beginPath(); g.moveTo(k, r.h); g.lineTo(k + r.h, 0); g.stroke(); }
    if (!f.open) { // padlock
      g.strokeStyle = "rgba(232,228,220,0.55)"; g.fillStyle = "rgba(232,228,220,0.55)"; g.lineWidth = 6;
      g.beginPath(); g.arc(r.w / 2, r.h / 2 - 12, 18, Math.PI, 0); g.stroke();
      rr(r.w / 2 - 28, r.h / 2 - 12, 56, 44, 6); g.fill();
    }
  }
  if (f.open) { // video badge, as in a drone app's album
    g.fillStyle = "rgba(0,0,0,0.55)"; rr(12, 12, 74, 30, 6); g.fill();
    g.fillStyle = "#f5f2ec"; g.font = mono(17, 600); g.fillText("4K 60", 22, 33);
  }
  // Touch ripple
  if (st.ripple && st.ripple.i === i) {
    const k = st.ripple.k;
    g.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`;
    g.beginPath(); g.arc(st.ripple.x - r.x, st.ripple.y - r.y, 20 + k * 220, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // Until the visitor interacts, the open flights pulse one after another: they are buttons
  if (st.hint && st.hover < 0 && f.open) {
    const a = Math.max(0, Math.sin(st.hintT * 3 - i * 1.2));
    g.strokeStyle = `rgba(245,242,236,${(a * 0.9).toFixed(3)})`; g.lineWidth = 3 + a * 3; rr(-2, -2, r.w + 4, r.h + 4, 16); g.stroke();
  }
  if (st.hover === i) { g.strokeStyle = f.open ? "#f5f2ec" : "rgba(245,242,236,0.4)"; g.lineWidth = 5; rr(0, 0, r.w, r.h, 14); g.stroke(); }
  // Caption
  g.fillStyle = "#8d8a84"; g.font = mono(18); g.fillText(`Nº ${String(f.n).padStart(2, "0")}`, 4, r.h + 34);
  g.fillStyle = f.open ? "#f5f2ec" : "#8d8a84"; g.font = sans(31); g.fillText(f.titulo, 4, r.h + 72, r.w - 8);
  g.fillStyle = f.open ? "#b3352a" : "#55534f";
  g.beginPath(); g.arc(10, r.h + 99, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#a8a49c"; g.font = mono(18); g.fillText(f.open ? f.estado : "Próximamente", 24, r.h + 105, r.w - 28);
  g.restore();
}

function drawUI() {
  g.fillStyle = "#0b0c0e";
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1 - st.expand;
  // Status bar
  g.fillStyle = "#f5f2ec"; g.font = sans(30); g.fillText("‹  Álbum", 30, 46);
  g.fillStyle = "#8d8a84"; g.font = mono(19); g.textAlign = "center"; g.fillText("VUELOS · " + (S.rollo || ""), W / 2, 44);
  g.textAlign = "right"; g.fillText("GPS 14   4K 60", W - 108, 44); g.textAlign = "left";
  g.strokeStyle = "#f5f2ec"; g.lineWidth = 2; rr(W - 92, 28, 46, 22, 4); g.stroke();
  g.fillStyle = "#f5f2ec"; g.fillRect(W - 88, 32, 32, 14); g.fillRect(W - 44, 34, 4, 10);
  g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, 70, W, 2);
  flights.slice(0, 3).forEach((_, i) => drawTile(i));
  g.fillStyle = "#6d6a64"; g.font = mono(19); g.textAlign = "center";
  g.fillText("Tocá un vuelo para despegar", W / 2, H - 34); g.textAlign = "left";
  g.globalAlpha = 1;
  // The chosen photo grows to fill the screen
  if (st.expand > 0 && imgs[st.sel]) {
    const r = tileRect(st.sel), k = st.expand;
    const L = (a, b) => a + (b - a) * k;
    g.save(); rr(L(r.x, 0), L(r.y, 0), L(r.w, W), L(r.h, H), L(14, 0)); g.clip();
    cover(imgs[st.sel], L(r.x, 0), L(r.y, 0), L(r.w, W), L(r.h, H)); g.restore();
  }
  if (st.toast > 0) {
    g.globalAlpha = Math.min(1, st.toast * 3);
    g.fillStyle = "rgba(20,20,19,0.92)"; rr(W / 2 - 230, H / 2 - 36, 460, 72, 36); g.fill();
    g.fillStyle = "#f5f2ec"; g.font = mono(22); g.textAlign = "center";
    g.fillText("Este vuelo sigue en tierra", W / 2, H / 2 + 8); g.textAlign = "left";
    g.globalAlpha = 1;
  }
  if (st.power < 1) { g.fillStyle = `rgba(0,0,0,${1 - st.power})`; g.fillRect(0, 0, W, H); } // powering on
}

const hitTile = (x, y) => {
  for (let i = 0; i < Math.min(3, flights.length); i++) {
    const r = tileRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h + 112) return i;
  }
  return -1;
};

// ---------- 3D ----------
let api = null;
const start = async () => {
  await document.fonts.ready;
  // Shown before building: its visibility observers must see the box laid out, or a page opened
  // straight at #vuelos never learns the scene is on screen and never draws it
  document.documentElement.classList.add("has-rc");
  try { api = build(); } catch (err) { console.warn("Control 3D desactivado:", err); document.documentElement.classList.remove("has-rc"); }
};
new IntersectionObserver((es, io) => {
  if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
}, { rootMargin: "600px" }).observe($("#vuelos"));

// Hand skeleton (WebXR joint names): every joint sits directly under the armature, so a pose is
// forward kinematics done by hand — each flexed joint carries the rest of its finger with it.
const CHAINS = {
  thumb: ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"],
  ...Object.fromEntries(["index", "middle", "ring", "pinky"].map((f) => [f,
    ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"].map((j) => `${f}-finger-${j}`)]))
};
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
function rigHand(root) {
  const bones = {}, rest = {};
  root.traverse((o) => { if (o.isBone) { bones[o.name] = o; rest[o.name] = { p: o.position.clone(), q: o.quaternion.clone() }; } });
  return { root, bones, rest };
}
// angles[k] flexes joint k; spread turns the whole finger sideways at its base
function curlFinger(h, name, angles, spread = 0) {
  const ch = CHAINS[name], B = h.bones, R = h.rest;
  let acc = new THREE.Quaternion();
  let p = R[ch[0]].p.clone();
  for (let k = 0; k < ch.length; k++) {
    const n = ch[k];
    if (k > 0) p = p.clone().add(R[n].p.clone().sub(R[ch[k - 1]].p).applyQuaternion(acc));
    B[n].position.copy(p);
    if (k === 1 && spread) acc = new THREE.Quaternion().setFromAxisAngle(Y.clone().applyQuaternion(R[n].q).applyQuaternion(acc), spread).multiply(acc);
    if (angles[k]) acc = new THREE.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(R[n].q).applyQuaternion(acc), -angles[k]).multiply(acc);
    B[n].quaternion.copy(acc).multiply(R[n].q);
  }
}
const GRIP = { index: [0, 1.25, 1.2, 0.7], middle: [0, 1.3, 1.25, 0.7], ring: [0, 1.35, 1.25, 0.7], pinky: [0, 1.4, 1.2, 0.7] };
// Pointing: index out, the rest folded, thumb tucked over them
const POINT = { index: [0, 0.08, 0.06, 0.04], middle: [0, 1.55, 1.4, 0.8], ring: [0, 1.6, 1.4, 0.8], pinky: [0, 1.6, 1.3, 0.8] };
const POINT_THUMB = [0.55, 0.5, 0.4, 0];
// k blends the grip (0) into the point (1)
function poseHand(h, thumb, spread = 0, k = 0) {
  for (const f in GRIP) curlFinger(h, f, GRIP[f].map((a, i) => a + (POINT[f][i] - a) * k));
  curlFinger(h, "thumb", thumb.map((a, i) => a + (POINT_THUMB[i] - a) * k), spread * (1 - k));
}

function build() {
  const hintEl = $("[data-rc-hint]");
  const lite = matchMedia("(pointer: coarse)").matches || (navigator.deviceMemory || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const FOG = new THREE.Color(0xe8e7e3);
  scene.background = FOG;
  scene.fog = new THREE.Fog(FOG, 16, 34);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 60);
  // Window light from the left, warm lamp bounce, faint safelight rim on the remote
  const sun = new THREE.DirectionalLight(0xfff1df, 2.6);
  sun.position.set(-7, 11, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xb3352a, 2);
  rim.position.set(5, 2, -5);
  scene.add(sun, rim, new THREE.HemisphereLight(0xf4efe6, 0x5a4636, 0.5));

  const canvasTex = (w, h, draw, srgb = true) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  const noise = (x, w, h, lo, hi) => {
    const d = x.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { const v = lo + Math.random() * (hi - lo); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
  };
  const grain = canvasTex(256, 256, (x) => noise(x, 256, 256, 150, 240), false);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(4, 4);
  const plastic = new THREE.MeshStandardMaterial({ color: 0x1e1f21, roughness: 0.62, roughnessMap: grain });
  const plasticDark = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.35, metalness: 1 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xbfc2c6, roughness: 0.38, metalness: 0.9 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.55, roughnessMap: grain });
  const lensGlass = new THREE.MeshPhysicalMaterial({ color: 0x0a0c12, roughness: 0.05, metalness: 0.2, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 });
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
  };

  // ---------- Desk (the workspace behind the remote) ----------
  const DESK = -3.4;
  const desk = new THREE.Group();
  desk.position.y = DESK;
  scene.add(desk);
  const wood = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = "#7a5638"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * h, a = 0.04 + Math.random() * 0.1;
      x.strokeStyle = Math.random() < 0.5 ? `rgba(40,22,10,${a})` : `rgba(200,150,100,${a})`;
      x.lineWidth = 1 + Math.random() * 3;
      x.beginPath(); x.moveTo(0, y);
      for (let k = 0; k <= w; k += 64) x.lineTo(k, y + Math.sin(k * 0.004 + i) * 6 + Math.sin(k * 0.02 + i * 3) * 1.5);
      x.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2, 2);
  const top = mesh(new THREE.BoxGeometry(44, 0.6, 26), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, roughnessMap: grain }), 0, -0.3, -6);
  top.castShadow = false;
  desk.add(top);
  // Felt desk mat under the hands
  const mat = mesh(new RoundedBoxGeometry(15, 0.05, 8, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0x2f3134, roughness: 0.95, roughnessMap: grain }), 0, 0.025, -1.6);
  desk.add(mat);
  const items = []; // dropped in during the build-up
  const place = (o, x, z, ry = 0) => { o.position.set(x, o.position.y, z); o.rotation.y = ry; desk.add(o); items.push(o); return o; };

  // Laptop with an edit timeline open
  const cover = new Image(); cover.src = flights.find((f) => f.portada)?.portada || "";
  const timeline = canvasTex(1024, 640, (x, w, h) => {
    x.fillStyle = "#1a1b1e"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#0e0f11"; x.fillRect(300, 40, 640, 330);
    x.fillStyle = "#26272b"; x.fillRect(20, 40, 260, 330);
    for (let i = 0; i < 6; i++) { x.fillStyle = "#33353a"; x.fillRect(36 + (i % 2) * 120, 60 + Math.floor(i / 2) * 100, 104, 70); }
    const tracks = ["#b3352a", "#3d6b8f", "#6f8f3d", "#8f7a3d"];
    for (let r = 0; r < 4; r++) {
      let cx = 60;
      while (cx < w - 40) { const cw = 60 + Math.random() * 160; x.fillStyle = tracks[r]; x.globalAlpha = 0.75; x.fillRect(cx, 410 + r * 52, cw - 6, 40); cx += cw; }
    }
    x.globalAlpha = 1; x.fillStyle = "#f5f2ec"; x.fillRect(620, 395, 3, 230);
  });
  const laptop = new THREE.Group();
  laptop.add(mesh(new RoundedBoxGeometry(5.4, 0.16, 3.7, 3, 0.07), alu, 0, 0.08, 0));
  const keys = mesh(new THREE.PlaneGeometry(4.6, 1.6), new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.8 }), 0, 0.165, -0.35);
  keys.rotation.x = -Math.PI / 2;
  laptop.add(keys);
  const lid = new THREE.Group();
  lid.position.set(0, 0.16, -1.82);
  lid.rotation.x = -0.32;
  lid.add(mesh(new RoundedBoxGeometry(5.4, 3.6, 0.12, 3, 0.05), alu, 0, 1.8, -0.06));
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.15), new THREE.MeshBasicMaterial({ map: timeline, toneMapped: false }));
  disp.position.set(0, 1.84, 0.005);
  lid.add(disp);
  laptop.add(lid);
  cover.onload = () => { // the shot being graded sits in the editor's viewer
    const c = timeline.image.getContext("2d");
    const s = Math.max(640 / cover.width, 330 / cover.height);
    c.drawImage(cover, (cover.width - 640 / s) / 2, (cover.height - 330 / s) / 2, 640 / s, 330 / s, 300, 40, 640, 330);
    timeline.needsUpdate = true;
  };
  place(laptop, 6.6, -8.8, -0.4);

  // Mirrorless camera with its lens toward the room
  const cam = new THREE.Group();
  cam.add(mesh(new RoundedBoxGeometry(2.1, 1.35, 0.8, 4, 0.12), black, 0, 0.7, 0));
  cam.add(mesh(new RoundedBoxGeometry(0.55, 1.25, 0.55, 4, 0.2), black, -0.85, 0.66, 0.3)); // grip
  cam.add(mesh(new RoundedBoxGeometry(0.8, 0.4, 0.7, 3, 0.1), black, 0.2, 1.5, -0.05));     // viewfinder hump
  cam.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 24), metal, -0.6, 1.42, 0));
  cam.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 24), black, 0.75, 1.42, 0.05));
  const lens = new THREE.Group();
  lens.position.set(0.15, 0.68, 0.4);
  lens.rotation.x = Math.PI / 2;
  lens.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 40), metal, 0, 0.06, 0));
  lens.add(mesh(new THREE.CylinderGeometry(0.56, 0.6, 1.1, 40), black, 0, 0.65, 0));
  lens.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.35, 40), new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.95 }), 0, 0.75, 0));
  lens.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.02, 40), lensGlass, 0, 1.21, 0));
  cam.add(lens);
  place(cam, -5.4, -3.2, 0.55);

  // The drone itself, parked
  const droneSlot = new THREE.Group();
  place(droneSlot, 6.2, -3.4, -0.9);

  // Mug, SD cards, spare battery, notebook
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.3, clearcoat: 0.6 });
  const mug = new THREE.Group();
  const prof = [[0, 0], [0.62, 0], [0.66, 0.06], [0.68, 1.45], [0.62, 1.45], [0.6, 0.12], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x, y));
  mug.add(mesh(new THREE.LatheGeometry(prof, 40), ceramic));
  const coffee = mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshStandardMaterial({ color: 0x2a160b, roughness: 0.15 }), 0, 1.2, 0);
  coffee.rotation.x = -Math.PI / 2;
  mug.add(coffee);
  const handle = mesh(new THREE.TorusGeometry(0.34, 0.08, 12, 24, Math.PI * 1.2), ceramic, 0.68, 0.75, 0);
  handle.rotation.z = -Math.PI * 0.6;
  mug.add(handle);
  place(mug, 8.6, -1.6, 0.9);
  [[2.8, -2.6, 0.3, 0x1f4fa8], [3.3, -2.3, -0.4, 0x111111], [3.0, -1.9, 0.9, 0x1f4fa8]].forEach(([x, z, r, c]) => {
    const sd = new THREE.Group();
    sd.add(mesh(new RoundedBoxGeometry(0.42, 0.035, 0.56, 2, 0.015), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), 0, 0.02, 0));
    place(sd, x, z, r);
  });
  const batt = new THREE.Group();
  batt.add(mesh(new RoundedBoxGeometry(1.1, 0.45, 1.6, 3, 0.1), new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.4 }), 0, 0.23, 0));
  place(batt, 1.6, -6.2, -0.3);
  const book = new THREE.Group();
  book.add(mesh(new RoundedBoxGeometry(2.6, 0.16, 3.6, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x3a3631, roughness: 0.85 }), 0, 0.08, 0));
  book.add(mesh(new THREE.BoxGeometry(0.06, 0.17, 3.62), new THREE.MeshStandardMaterial({ color: 0xb3352a, roughness: 0.6 }), 0.9, 0.085, 0));
  place(book, -7.8, -1.4, -0.25);

  // ---------- Remote, front face toward +z. Units ≈ 6 cm ----------
  const BW = 2.75, BH = 1.95, BD = 0.34;
  const pose = new THREE.Group(); // held in the hands, breathing slightly
  const rc = new THREE.Group();
  pose.add(rc);
  scene.add(pose);
  const parts = [];
  const part = (o) => { rc.add(o); parts.push(o); return o; };
  part(mesh(new RoundedBoxGeometry(BW, BH, BD, 6, 0.14), plastic));
  const gripGeo = new THREE.CapsuleGeometry(0.28, 0.55, 8, 20);
  [-1, 1].forEach((s) => {
    const gp = part(mesh(gripGeo, plastic, s * 0.98, -0.5, -0.3));
    gp.rotation.z = s * 0.5; gp.scale.set(1, 1, 0.85);
  });
  const SW = 2.2, SH = SW * 9 / 16, SY = 0.3, SZ = BD / 2;
  part(mesh(new RoundedBoxGeometry(SW + 0.16, SH + 0.16, 0.03, 4, 0.06), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.25 }), 0, SY, SZ + 0.005));
  const uiTex = new THREE.CanvasTexture(ui);
  uiTex.colorSpace = THREE.SRGBColorSpace;
  uiTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const screen = part(mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: uiTex, toneMapped: false }), 0, SY, SZ + 0.022));
  screen.castShadow = false;
  const glass = mesh(new THREE.PlaneGeometry(SW + 0.12, SH + 0.12),
    new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.12, depthWrite: false }), 0, SY, SZ + 0.024);
  glass.castShadow = false;
  screen.add(glass); glass.position.set(0, 0, 0.002);
  const knurl = canvasTex(64, 8, (x) => { x.fillStyle = "#777"; x.fillRect(0, 0, 64, 8); x.fillStyle = "#222"; for (let i = 0; i < 64; i += 4) x.fillRect(i, 0, 2, 8); }, false);
  knurl.wrapS = THREE.RepeatWrapping; knurl.repeat.set(4, 1);
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.75, bumpMap: knurl, bumpScale: 2 });
  const sticks = [-1, 1].map((s) => {
    const base = new THREE.Group();
    base.position.set(s * 0.98, -0.62, SZ);
    base.add(mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 32), plasticDark, 0, 0, 0.01));
    const stick = new THREE.Group();
    stick.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 12).rotateX(Math.PI / 2), metal, 0, 0, 0.1));
    stick.add(mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.08, 32).rotateX(Math.PI / 2), capMat, 0, 0, 0.22));
    base.add(stick);
    part(base);
    return stick;
  });
  const btn = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24).rotateX(Math.PI / 2);
  part(mesh(btn, plasticDark, -0.2, -0.62, SZ + 0.01)); part(mesh(btn, plasticDark, 0.2, -0.62, SZ + 0.01));
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x9fe3b0 });
  const leds = new THREE.Group();
  for (let i = 0; i < 4; i++) leds.add(mesh(new THREE.CircleGeometry(0.016, 12), ledMat, -0.09 + i * 0.06, -0.82, SZ + 0.002));
  part(leds);
  part(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 24).rotateZ(Math.PI / 2), capMat, -1.05, BH / 2 + 0.02, -0.02));
  part(mesh(new RoundedBoxGeometry(0.26, 0.06, 0.14, 3, 0.025), plasticDark, 1.05, BH / 2 + 0.02, 0));
  [-1, 1].forEach((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(s * 0.6, BH / 2 - 0.02, -0.08);
    hinge.rotation.set(-0.55, 0, s * -0.06);
    hinge.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 16).rotateZ(Math.PI / 2), plasticDark));
    hinge.add(mesh(new RoundedBoxGeometry(0.5, 0.4, 0.022, 4, 0.01), plastic, 0, 0.21, 0)); // slim fold-out panels
    part(hinge);
  });
  parts.forEach((o) => { o.userData.home = o.position.clone(); o.userData.rot = o.rotation.clone(); });

  // ---------- Hands ----------
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xc08a6c, roughness: 0.55, sheen: 0.7, sheenColor: 0xff8a70, sheenRoughness: 0.45, clearcoat: 0.05 });
  const hands = {}; // L / R: { root, bones, rest, home, rot }
  const HAND = 16.4; // model metres → remote units
  // Resting grip in remote space (solved offline): palms behind the grips, thumb pads on the sticks,
  // fingers out of sight behind the body
  const HOLD = {
    R: { p: new THREE.Vector3(1.579, -1.021, -0.467), q: new THREE.Quaternion(0.9971, 0.0682, 0.0339, -0.0058), thumb: [0, 0.215, 0.107, 0], sp: 0.4 },
    L: { p: new THREE.Vector3(-1.602, -1.019, -0.493), q: new THREE.Quaternion(-0.9972, 0.0529, 0.0526, 0.0078), thumb: [0, 0.048, 0.512, 0], sp: -0.4 }
  };
  for (const k in HOLD) HOLD[k].q.normalize();
  const loader = new GLTFLoader();
  const load = (u) => new Promise((res) => loader.load(u, res, undefined, () => res(null)));
  const ready = Promise.all([load("assets/models/hand-left.glb"), load("assets/models/hand-right.glb"), load("assets/models/drone.glb")])
    .then(([l, r, d]) => {
      [["L", l], ["R", r]].forEach(([k, gl]) => {
        if (!gl) return;
        const root = new THREE.Group();
        root.add(gl.scene);
        gl.scene.scale.setScalar(HAND);
        gl.scene.traverse((o) => { if (o.isMesh) { o.material = skin; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
        const h = rigHand(gl.scene);
        h.root = root;
        poseHand(h, HOLD[k].thumb, HOLD[k].sp);
        root.position.copy(HOLD[k].p);
        root.quaternion.copy(HOLD[k].q);
        rc.add(root);
        hands[k] = h;
      });
      if (d) {
        d.scene.scale.setScalar(2.2);
        d.scene.position.y = 0.27 * 2.2;
        d.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
        droneSlot.add(d.scene);
      }
    });

  // ---------- Post: depth of field focused on the remote ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = lite ? null : new BokehPass(scene, camera, { focus: 8, aperture: 0.0016, maxblur: 0.006 });
  if (bokeh) composer.addPass(bokeh);
  composer.addPass(new OutputPass());

  // ---------- Layout ----------
  const HOME = { rx: -0.62, y: 0 };
  const camHome = new THREE.Vector3(), aimAt = new THREE.Vector3(0, -0.45, -2.2);
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Seen over the hands: on tall screens widen the lens, then back off only as far as needed
    // to keep both hands (~5 units across) in frame
    camera.fov = camera.aspect < 1 ? 48 : 36;
    const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    // 8.46 = camera distance at fit 1. Wide screens keep both hands in frame; tall (phone) screens
    // frame the remote itself edge to edge so the gallery is big enough to read and tap
    const portrait = camera.aspect < 1;
    const fit = portrait ? 1.6 / halfW / 8.46 : Math.max(1, 2.6 / halfW / 8.46);
    aimAt.set(0, portrait ? -0.15 : -0.45, portrait ? -0.4 : -2.2);
    camHome.set(0, 4.1 * fit, 7.4 * fit);
    camera.position.copy(camHome);
    camera.lookAt(aimAt);
    camera.updateProjectionMatrix();
    if (bokeh) bokeh.uniforms.focus.value = camera.position.distanceTo(pose.position);
    // The tap hint sits centred just above the remote, wherever the remote lands on this screen
    pose.rotation.set(HOME.rx, 0, 0);
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(); // not in the scene graph, so project() would use a stale view
    const a = rc.localToWorld(new THREE.Vector3(0, BH / 2 + 0.2, 0.2)).project(camera);
    hintEl.style.left = ((a.x + 1) / 2 * w).toFixed(1) + "px";
    hintEl.style.top = ((1 - a.y) / 2 * h).toFixed(1) + "px";
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---------- Pointer ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(), aim = new THREE.Vector2();
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(screen, false)[0];
    if (!hit) return null;
    const x = hit.uv.x * W, y = (1 - hit.uv.y) * H;
    return { i: hitTile(x, y), x, y, local: rc.worldToLocal(hit.point.clone()) };
  };
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    aim.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    if (e.pointerType !== "mouse" || seq || !built) return;
    const p = pick(e), i = p ? p.i : -1;
    canvas.style.cursor = i >= 0 ? "pointer" : "";
    if (i !== st.hover) { st.hover = i; dirty = true; }
  });
  canvas.addEventListener("pointerleave", () => { aim.set(0, 0); if (st.hover !== -1) { st.hover = -1; dirty = true; } });
  canvas.addEventListener("click", (e) => {
    if (seq || !built) return;
    const p = pick(e);
    if (!p || p.i < 0) return;
    stopHint();
    const f = flights[p.i];
    if (reduced) {
      if (!f.open) { st.toast = 1.6; dirty = true; return; }
      document.body.classList.add("page-out");
      setTimeout(() => (location.href = f.pagina), 280);
      return;
    }
    st.hover = -1;
    // The hand on that side of the screen lets go to tap it
    const k = p.local.x < 0 ? "L" : "R";
    seq = { t: 0, i: p.i, open: f.open, at: p.local, x: p.x, y: p.y, flip: false, hand: hands[k] ? k : null };
    canvas.style.cursor = "";
  });

  // ---------- "You can tap these" hint ----------
  const startHint = () => { st.hint = true; hintEl.classList.add("is-on"); };
  const stopHint = () => { if (!st.hint) return; st.hint = false; dirty = true; hintEl.classList.add("is-off"); };

  // ---------- Tap → dive ----------
  let seq = null;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const dive = document.createElement("div");
  dive.className = "rc-dive";
  dive.setAttribute("aria-hidden", "true");
  dive.innerHTML = '<img alt="">';
  document.body.append(dive);

  const screenRect = () => {
    const r = canvas.getBoundingClientRect(), pts = [];
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = new THREE.Vector3(sx * SW / 2, SY + sy * SH / 2, SZ + 0.022);
      rc.localToWorld(v).project(camera);
      pts.push([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]);
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };
  const startFlip = (f) => {
    const r = screenRect();
    dive.querySelector("img").src = f.portada;
    Object.assign(dive.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px", borderRadius: "8px" });
    dive.classList.add("is-on");
    void dive.offsetWidth;
    dive.classList.add("is-open");
    Object.assign(dive.style, { left: "0px", top: "0px", width: "100vw", height: "100vh", borderRadius: "0px" });
    setTimeout(() => document.body.classList.add("page-out"), 450);
    setTimeout(() => (location.href = f.pagina), 820);
  };
  // Where the free hand must be for its index tip to rest just off the glass at "at" (remote space).
  // The finger comes in from below and outside, angled into the screen, palm toward the lower edge.
  const solvePoint = (k, at) => {
    const h = hands[k], sx = k === "R" ? 1 : -1, V = THREE.Vector3;
    const keepP = h.root.position.clone(), keepQ = h.root.quaternion.clone();
    poseHand(h, HOLD[k].thumb, HOLD[k].sp, 1);
    h.root.position.set(0, 0, 0); h.root.quaternion.identity(); h.root.updateMatrixWorld(true);
    const L = (n) => rc.worldToLocal(h.bones[n].getWorldPosition(new V()));
    const w = L("wrist"), tip = L("index-finger-tip"), mt = L("middle-finger-tip"), mb = L("middle-finger-phalanx-proximal");
    const f = tip.clone().sub(w).normalize();
    const c = mt.clone().sub(mb), n = c.sub(f.clone().multiplyScalar(c.dot(f))).normalize();
    const basis = (a, b) => {
      const x = a.clone().normalize(), y = b.clone().sub(x.clone().multiplyScalar(b.dot(x))).normalize();
      return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y));
    };
    const rot = basis(new V(-0.3 * sx, 0.5, -0.8), new V(0, -0.75, -0.6)).multiply(basis(f, n).transpose());
    const q = new THREE.Quaternion().setFromRotationMatrix(rot);
    const p = at.clone().add(new V(0, 0, 0.1)).sub(tip.applyQuaternion(q));
    h.root.position.copy(keepP); h.root.quaternion.copy(keepQ);
    return { p, q };
  };
  const bez = (a, b, c, d, t) => {
    const u = 1 - t;
    return a.clone().multiplyScalar(u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
  };
  const runSeq = (dt) => {
    seq.t += dt;
    const t = seq.t, s = seq;
    const reach = ease(seg(t, 0, 0.55)) - ease(seg(t, 0.85, 1.35));
    const press = ease(seg(t, 0.55, 0.66)) - ease(seg(t, 0.74, 0.86));
    if (s.hand) {
      // The free hand lets go, swings out and around the front so it never passes through the remote,
      // and taps with its index finger
      const h = hands[s.hand], home = HOLD[s.hand], sx = s.hand === "R" ? 1 : -1;
      if (!s.pt) s.pt = solvePoint(s.hand, s.at);
      const end = s.pt.p.clone().add(new THREE.Vector3(0, 0, -0.07 * press));
      h.root.position.copy(bez(home.p, home.p.clone().add(new THREE.Vector3(1.4 * sx, -0.3, 0.2)),
        s.pt.p.clone().add(new THREE.Vector3(0.9 * sx, -0.9, 1.4)), end, reach));
      h.root.quaternion.copy(home.q).slerp(s.pt.q, ease(seg(reach, 0.1, 0.85)));
      poseHand(h, home.thumb, home.sp, ease(seg(reach, 0, 0.6)));
    }
    if (t > 0.64 && st.pressed !== s.i && t < 0.8) { st.pressed = s.i; st.ripple = { i: s.i, x: s.x, y: s.y, k: 0 }; }
    if (st.ripple) st.ripple.k = Math.min(1, st.ripple.k + dt * 2.2);
    if (t > 0.8) st.pressed = -1;
    dirty = true;
    if (!s.open) {
      if (t > 0.75 && !s.toasted) { s.toasted = true; st.toast = 1.6; }
      if (t > 1.4) { seq = null; st.ripple = null; }
      return;
    }
    st.sel = s.i;
    st.expand = ease(seg(t, 0.8, 1.3));
    // Lean in toward the screen before diving through it
    const k = ease(seg(t, 1.05, 1.65));
    const target = rc.localToWorld(new THREE.Vector3(0, SY, SZ));
    camera.position.copy(camHome).lerp(target, k * 0.5);
    camera.lookAt(aimAt.clone().lerp(target, k));
    if (t > 1.65 && !s.flip) { s.flip = true; startFlip(flights[s.i]); }
  };
  addEventListener("pageshow", (e) => { // back button restores the page mid-dive
    if (!e.persisted) return;
    seq = null; Object.assign(st, { hover: -1, pressed: -1, ripple: null, expand: 0, sel: -1, toast: 0 });
    for (const k in hands) { poseHand(hands[k], HOLD[k].thumb, HOLD[k].sp); hands[k].root.position.copy(HOLD[k].p); hands[k].root.quaternion.copy(HOLD[k].q); }
    dive.className = "rc-dive"; dive.removeAttribute("style");
    dirty = true; resize();
  });

  // ---------- Build-up: the desk and the remote fall into place, then the hands take it ----------
  let built = reduced, buildT = reduced ? 9 : -1;
  const upInRc = new THREE.Vector3();
  // Falls under gravity (accelerating), then a small rebound off the surface
  const drop = (t, h) => {
    if (t <= 0) return { y: h, spin: 1 };
    if (t >= 1) return { y: 0, spin: 0 };
    if (t < 0.72) { const f = t / 0.72; return { y: h * (1 - f * f), spin: 1 - f }; }
    return { y: Math.sin((t - 0.72) / 0.28 * Math.PI) * 0.18, spin: 0 };
  };
  items.forEach((o, i) => { o.userData.home = o.position.clone(); o.userData.ry = o.rotation.y; o.userData.d = 0.05 + i * 0.07; });
  parts.forEach((o, i) => { o.userData.d = 0.55 + i * 0.045; });
  const applyBuild = (t) => {
    items.forEach((o) => {
      const d = drop(seg(t, o.userData.d, o.userData.d + 0.6), 18);
      o.position.y = o.userData.home.y + d.y;
      o.rotation.y = o.userData.ry + d.spin * 1.2;
      o.visible = t > o.userData.d;
    });
    upInRc.set(0, 1, 0).applyQuaternion(rc.getWorldQuaternion(new THREE.Quaternion()).invert());
    parts.forEach((o) => {
      const d = drop(seg(t, o.userData.d, o.userData.d + 0.5), 12);
      o.position.copy(o.userData.home).addScaledVector(upInRc, d.y * (d.spin > 0 ? 1 : 0.4)); // remote parts snap in with a smaller rebound
      o.rotation.set(o.userData.rot.x + d.spin * 1.6, o.userData.rot.y + d.spin * 1.1, o.userData.rot.z);
      o.visible = t > o.userData.d;
    });
    const hk = ease(seg(t, 1.45, 1.95));
    for (const k in hands) {
      const s = k === "R" ? 1 : -1;
      hands[k].root.position.copy(HOLD[k].p).add(new THREE.Vector3(s * 2.5 * (1 - hk), -3 * (1 - hk), 1.5 * (1 - hk)));
      hands[k].root.visible = hk > 0;
    }
    st.power = seg(t, 1.9, 2.3);
    dirty = true;
  };

  // ---------- Loop ----------
  let last = performance.now(), time = 0, loaded = false;
  // Applied again once the models are in, so the hands also wait off-screen for the build-up
  ready.then(() => { loaded = true; applyBuild(reduced ? 9 : Math.max(0, buildT)); if (reduced) hintEl.classList.add("is-on"); });
  if (!reduced) applyBuild(0);
  const tilt = new THREE.Vector2();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Visibility measured every frame: observers proved unreliable when the page opens at #vuelos
    const r = box.getBoundingClientRect();
    const onScreen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (onScreen <= 0 && !seq) return;
    time += dt;
    if (buildT < 0 && !built && loaded && onScreen > innerHeight * 0.35) buildT = 0;
    if (buildT >= 0 && !built && loaded) {
      buildT += dt;
      applyBuild(buildT);
      if (buildT > 2.4) { built = true; startHint(); }
    }
    const damp = 1 - Math.exp(-dt * 3);
    tilt.x += ((seq ? 0 : aim.x) - tilt.x) * damp;
    tilt.y += ((seq ? 0 : aim.y) - tilt.y) * damp;
    // Hands breathe a little; the remote leans toward the pointer as if turned in the hands
    pose.rotation.set(HOME.rx + tilt.y * 0.05, tilt.x * 0.1, -tilt.x * 0.03);
    pose.position.y = HOME.y + (reduced ? 0 : Math.sin(time * 1.1) * 0.012);
    if (!reduced) sticks.forEach((s, i) => s.rotation.set(Math.sin(time * 0.7 + i * 2) * 0.08, Math.cos(time * 0.5 + i) * 0.08, 0));
    if (seq) runSeq(dt);
    if (st.toast > 0) { st.toast = Math.max(0, st.toast - dt); dirty = true; }
    if (st.hint) { st.hintT += dt; dirty = true; }
    if (dirty) { drawUI(); uiTex.needsUpdate = true; dirty = false; }
    composer.render();
  });
  return { renderer };
}

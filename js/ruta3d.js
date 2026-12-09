// Naturaleza entry: a grey double-cab pickup parked in a jungle clearing by a dirt road, next to a wooden
// signpost. Picking a sign starts the truck, it drives off down the road and the page lands on that destination.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const { $, $$, reduced } = window.AM;
const section = $("[data-route]");
const canvas = $("[data-route3d]");
const pin = $("[data-route-pin]");
const fade = $("[data-route-fade]");
const links = [...$$("[data-dest]", section)];

const land = (id) => {
  document.getElementById(id).scrollIntoView({ behavior: "instant", block: "start" });
  history.replaceState(null, "", `#${id}`);
  document.dispatchEvent(new CustomEvent("nt:arrive", { detail: id }));
};

let api = null;
try { api = build(); } catch (err) { api = null; }
if (!api) section.classList.add("nt-route--flat");
// The signs' twins on the scene and the rows of the destination index below it
$$("[data-dest]").forEach((a) => a.addEventListener("click", (e) => {
  if (!api || reduced) return; // plain anchor jump
  e.preventDefault();
  api.go(a.dataset.dest);
}));

function build() {
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return null;

  const V3 = THREE.Vector3;
  const lite = matchMedia("(pointer: coarse)").matches || (navigator.deviceMemory || 8) <= 4;
  const rand = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20261208);
  const rr = (a, b) => a + rand() * (b - a);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const FOG = new THREE.Color("#8a9a86");
  scene.background = FOG;
  scene.fog = new THREE.Fog(FOG, 24, 90);
  // Reflections only on the truck: the jungle is lit by sky and sun alone
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 260);

  // ---------- Light & sky ----------
  scene.add(new THREE.HemisphereLight("#e4ecd8", "#3b4628", 1.15));
  const sun = new THREE.DirectionalLight("#ffd7a3", 2.8);
  sun.position.set(-12, 17, 11);
  sun.target.position.set(2, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const skyG = new THREE.SphereGeometry(200, 24, 12);
  const skyC = [], top = new THREE.Color("#c9d6c6"), glow = new THREE.Color("#f3dcb4");
  const sp = skyG.attributes.position, sunDir = new V3(-12, 17, 11).normalize();
  for (let i = 0; i < sp.count; i++) {
    const d = new V3().fromBufferAttribute(sp, i).normalize();
    const c = FOG.clone().lerp(top, THREE.MathUtils.smoothstep(d.y, 0, 0.6)).lerp(glow, Math.max(0, d.dot(sunDir)) ** 6 * 0.7);
    skyC.push(c.r, c.g, c.b);
  }
  skyG.setAttribute("color", new THREE.Float32BufferAttribute(skyC, 3));
  scene.add(new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));

  // ---------- Canvas textures ----------
  const canvasTex = (w, h, draw, repeat) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.userData.draw = draw;
    return t;
  };
  const speckle = (g, w, h, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = 0.25 + rand() * 0.5;
      g.fillRect(rand() * w, rand() * h, size * rand() + 1, size * rand() + 1);
    }
    g.globalAlpha = 1;
  };
  const dirtTex = canvasTex(256, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, "#4b5230"); grd.addColorStop(0.12, "#7d6443"); grd.addColorStop(0.5, "#8a6f4c");
    grd.addColorStop(0.88, "#7d6443"); grd.addColorStop(1, "#4b5230");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 2600, ["#5e4a33", "#a08562", "#6f5a3c", "#b39a74"], 3);
    // Tyre ruts
    [0.3, 0.7].forEach((x) => { g.fillStyle = "rgba(70,52,34,0.35)"; g.fillRect(x * w - 14, 0, 28, h); });
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(60,80,40,0.5)"; g.fillRect(rand() < 0.5 ? rand() * 18 : w - rand() * 18, rand() * h, 6, 10); }
  }, true);
  const woodDraw = (g, w, h) => {
    g.fillStyle = "#6e4628"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      g.strokeStyle = `rgba(${rand() < 0.5 ? "40,22,10" : "150,100,60"},${0.08 + rand() * 0.18})`;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 1.5);
      g.stroke();
    }
  };
  const woodTex = canvasTex(256, 128, woodDraw, true);

  // ---------- Road ----------
  const road = new THREE.CatmullRomCurve3([
    [-50, 7], [-22, 2.6], [-8, 0.6], [4, 0], [14, -1], [23, -4.8], [31, -11.5], [37, -21], [41, -34], [43, -50], [44, -70]
  ].map(([x, z]) => new V3(x, 0, z)));
  const ROAD_W = 4.6, LANE = 0.95;
  const roadLen = road.getLength();
  const roadPts = road.getSpacedPoints(160);
  {
    const N = 320, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = road.getPointAt(u), t = road.getTangentAt(u);
      const r = new V3(-t.z, 0, t.x);
      [-1, 1].forEach((s) => { pos.push(p.x + r.x * s * ROAD_W / 2, 0.02, p.z + r.z * s * ROAD_W / 2); uv.push(s < 0 ? 0 : 1, (u * roadLen) / 6); });
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 }));
    m.receiveShadow = true;
    scene.add(m);
  }
  const roadDist = (x, z) => roadPts.reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), Infinity);

  // Ground and the trampled clearing
  const groundTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#435230"; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 3000, ["#2f3f22", "#56663a", "#3b4a2a", "#6a7445"], 4);
  }, true);
  groundTex.repeat.set(60, 60);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const patchTex = canvasTex(256, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, "rgba(120,104,70,0.85)"); grd.addColorStop(0.6, "rgba(104,98,62,0.5)"); grd.addColorStop(1, "rgba(80,90,50,0)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  const patch = new THREE.Mesh(new THREE.CircleGeometry(10, 40), new THREE.MeshStandardMaterial({ map: patchTex, transparent: true, depthWrite: false, roughness: 1 }));
  patch.rotation.x = -Math.PI / 2;
  patch.scale.set(1.5, 1, 1);
  patch.position.set(1.5, 0.01, 2);
  patch.receiveShadow = true;
  scene.add(patch);

  // ---------- Truck: a 2017-style double-cab pickup, built in code (no badges) ----------
  const std = (color, roughness = 0.6, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: env, envMapIntensity: 0.6, ...extra });
  const paint = new THREE.MeshPhysicalMaterial({
    color: "#6f7479", metalness: 0.55, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.06, envMap: env, envMapIntensity: 0.95
  });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#0b0e11", metalness: 0.2, roughness: 0.05, clearcoat: 1, envMap: env, envMapIntensity: 1.5 });
  const plastic = std("#1c1d1f", 0.7);
  const gloss = std("#0e0f10", 0.15, 0.3, { envMapIntensity: 1.2 });
  const chrome = std("#c4c8cc", 0.16, 1, { envMapIntensity: 1.3 });
  const alloy = std("#b3b7bb", 0.28, 1, { envMapIntensity: 1.1 });
  const grilleMat = std("#24272a", 0.45, 0.6);
  const rubber = std("#18191a", 0.92);
  const housing = std("#30343a", 0.12, 1, { envMapIntensity: 1.4 });
  const drl = std("#ffffff", 0.2, 0, { emissive: "#f2f6ff", emissiveIntensity: 1.6 });
  const lamp = std("#f4f1e6", 0.15, 0, { emissive: "#fff6df", emissiveIntensity: 0.4 });
  const tail = std("#8e1410", 0.25, 0, { emissive: "#ff2a1a", emissiveIntensity: 0.35 });

  const truck = new THREE.Group();
  const body = new THREE.Group();
  truck.add(body);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const extrude = (shape, depth, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 18 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const shape = (pts) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach((p) => s.lineTo(...p)); s.closePath(); return s; };
  // Squeeze the width of a side-profile extrusion: rounds the nose in plan and gives the cab its tumblehome
  const narrow = (g, f) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * f(p.getX(i), p.getY(i)));
    g.computeVertexNormals();
    return g;
  };
  // Face-on part (grille, lamps): shape drawn as (outward, y), extruded forward along +x
  const faceOn = (pts, depth, bevel, s = 1) => {
    const g = extrude(shape(pts.map(([o, y]) => [-s * o, y])), depth, bevel);
    g.rotateY(Math.PI / 2);
    return g;
  };
  const sm = THREE.MathUtils.smoothstep;
  const FX = 1.55, RX = -1.545, WR = 0.382, TRACK = 0.79;
  const ARC = 0.52, arcA = Math.asin(0.06 / ARC);
  const NOSE = (x) => 1 - 0.1 * sm(x, 1.9, 2.75);
  const TUMBLE = (y) => 1 - 0.1 * sm(y, 1.2, 1.84);

  // Cab and bonnet: side profile with the front arch cut out, a rising rear-door beltline and a sloping hood
  const front = new THREE.Shape();
  front.moveTo(-0.62, 0.5);
  front.lineTo(FX - Math.cos(arcA) * ARC, 0.5);
  front.absarc(FX, 0.44, ARC, Math.PI - arcA, arcA, true);
  [[2.42, 0.5], [2.6, 0.55], [2.66, 0.7], [2.66, 0.98], [2.6, 1.06], [2.42, 1.1], [1.9, 1.16], [1.44, 1.2],
    [0.2, 1.22], [-0.3, 1.25], [-0.62, 1.31]].forEach((p) => front.lineTo(...p));
  front.closePath();
  add(body, narrow(extrude(front, 1.7, 0.05), (x) => NOSE(x)), paint);
  // Power bulge on the bonnet
  add(body, new RoundedBoxGeometry(0.95, 0.06, 0.82, 3, 0.03), paint, 1.95, 1.135, 0).rotation.z = -0.1;
  // Greenhouse (glass) and roof, both leaning in
  add(body, narrow(extrude(shape([[-0.6, 1.3], [-0.3, 1.24], [0.2, 1.21], [1.42, 1.19], [0.73, 1.75], [-0.5, 1.77]]), 1.56, 0.04), (x, y) => TUMBLE(y)), glass);
  add(body, narrow(extrude(shape([[-0.54, 1.74], [0.76, 1.73], [0.7, 1.81], [-0.49, 1.82]]), 1.6, 0.03), (x, y) => TUMBLE(y)), paint);
  const gz = (y) => 0.82 * TUMBLE(y) + 0.006;
  const strut = (a, b, w, mat) => {
    const d = new V3().subVectors(b, a);
    const m = add(body, new THREE.BoxGeometry(d.length(), w, w), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new V3(1, 0, 0), d.normalize());
    return m;
  };
  [-1, 1].forEach((s) => {
    // Pillars: body-colour A and C, gloss-black B
    strut(new V3(1.43, 1.2, s * gz(1.2)), new V3(0.73, 1.76, s * gz(1.76)), 0.075, paint);
    const lean = -s * 0.13;
    add(body, new THREE.BoxGeometry(0.1, 0.56, 0.035), gloss, 0.37, 1.49, s * gz(1.49)).rotation.x = lean;
    const cpG = extrude(shape([[-0.62, 1.31], [-0.36, 1.26], [-0.33, 1.77], [-0.52, 1.77]]), 0.03, 0.01);
    cpG.translate(0, -1.52, 0);
    add(body, cpG, paint, 0, 1.52, s * gz(1.52)).rotation.x = lean;
    // Flared body-colour arches, character line, door seams, chrome handles and mirrors, side steps
    [FX, RX].forEach((x) => {
      const fl = add(body, new THREE.TorusGeometry(ARC + 0.02, 0.07, 8, 26, Math.PI), paint, x, 0.44, s * 0.88);
      fl.scale.z = 0.75;
      fl.rotation.z = -0.02;
    });
    add(body, new THREE.BoxGeometry(4.35, 0.022, 0.02), paint, -0.3, 1.02, s * 0.907);
    [1.22, 0.37].forEach((x) => add(body, new THREE.BoxGeometry(0.012, 0.68, 0.01), plastic, x, 0.88, s * 0.906));
    add(body, new THREE.BoxGeometry(0.012, 0.74, 0.01), plastic, -0.5, 0.9, s * 0.906);
    [0.92, -0.08].forEach((x) => add(body, new RoundedBoxGeometry(0.2, 0.04, 0.035, 2, 0.015), chrome, x, 1.1, s * 0.915));
    add(body, new THREE.BoxGeometry(0.1, 0.05, 0.1), plastic, 1.3, 1.24, s * 0.9);
    add(body, new RoundedBoxGeometry(0.11, 0.17, 0.25, 3, 0.04), chrome, 1.28, 1.33, s * 1.0);
    add(body, new THREE.BoxGeometry(0.01, 0.13, 0.2), glass, 1.22, 1.33, s * 1.0);
    add(body, new THREE.BoxGeometry(1.9, 0.05, 0.2), alloy, 0.02, 0.44, s * 0.97);
    add(body, new THREE.BoxGeometry(1.84, 0.012, 0.14), plastic, 0.02, 0.47, s * 0.97);
  });

  // Nose: trapezoid grille with two thick chrome bars that run into swept headlamps; bumper intake, fog lamps
  add(body, faceOn([[-0.5, 1.03], [0.5, 1.03], [0.42, 0.73], [-0.42, 0.73]], 0.05, 0.01), grilleMat, 2.71, 0, 0);
  for (let y = 0.76; y < 1.01; y += 0.035) add(body, new THREE.BoxGeometry(0.02, 0.008, 0.9 + (y - 0.76) * 0.3), plastic, 2.715, y, 0);
  add(body, new RoundedBoxGeometry(0.05, 0.075, 1.42, 3, 0.025), chrome, 2.77, 0.96, 0);
  add(body, new RoundedBoxGeometry(0.05, 0.06, 1.02, 3, 0.02), chrome, 2.77, 0.83, 0);
  [-1, 1].forEach((s) => {
    // Headlamp: face-on part beside the grille plus a wing that sweeps back over the fender
    add(body, faceOn([[0.49, 0.9], [0.49, 1.06], [0.73, 1.08], [0.82, 1.04], [0.77, 0.95], [0.62, 0.9]], 0.04, 0.008, s), housing, 2.715, 0, 0);
    add(body, faceOn([[0.52, 1.035], [0.74, 1.055], [0.76, 1.04], [0.53, 1.02]], 0.01, 0.004, s), drl, 2.74, 0, 0);
    add(body, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16).rotateZ(Math.PI / 2), lamp, 2.745, 0.985, s * 0.62);
    // Wing geometry sits at the body side and is squeezed with the same nose taper, so it hugs the fender
    const hug = (pts, depth, bevel, z) => { const g = extrude(shape(pts), depth, bevel); g.translate(0, 0, s * z); return narrow(g, NOSE); };
    add(body, hug([[2.66, 0.96], [2.66, 1.07], [2.4, 1.12], [2.26, 1.115], [2.42, 1.02]], 0.02, 0.01, 0.9), housing);
    add(body, hug([[2.62, 1.065], [2.34, 1.115], [2.3, 1.11], [2.6, 1.05]], 0.004, 0.004, 0.925), drl);
    // Fog lamps in black pods at the bumper corners
    add(body, new RoundedBoxGeometry(0.06, 0.12, 0.2, 3, 0.03), plastic, 2.72, 0.62, s * 0.66);
    add(body, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16).rotateZ(Math.PI / 2), lamp, 2.755, 0.62, s * 0.66);
    // Tail lamps: tall red cluster with a clear band
    add(body, new RoundedBoxGeometry(0.07, 0.4, 0.13, 3, 0.02), tail, -2.66, 0.96, s * 0.83);
    add(body, new THREE.BoxGeometry(0.075, 0.07, 0.12), std("#e9e6e0", 0.15), -2.66, 0.88, s * 0.83);
  });
  add(body, faceOn([[-0.55, 0.64], [0.55, 0.64], [0.46, 0.52], [-0.46, 0.52]], 0.04, 0.01), plastic, 2.7, 0, 0);
  add(body, new THREE.BoxGeometry(0.28, 0.04, 0.9), alloy, 2.52, 0.43, 0);

  // Bed: side walls share the side profile with the rear arch cut out; floor, front wall, tailgate, rails
  const bedSide = new THREE.Shape();
  bedSide.moveTo(-2.64, 0.5);
  bedSide.lineTo(RX - Math.cos(arcA) * ARC, 0.5);
  bedSide.absarc(RX, 0.44, ARC, Math.PI - arcA, arcA, true);
  [[-0.69, 0.5], [-0.69, 1.17], [-2.62, 1.17]].forEach((p) => bedSide.lineTo(...p));
  bedSide.closePath();
  const bedG = extrude(bedSide, 0.05, 0.03);
  [-1, 1].forEach((s) => {
    add(body, bedG, paint, 0, 0, s * 0.85);
    add(body, new THREE.BoxGeometry(1.96, 0.035, 0.12), plastic, -1.65, 1.21, s * 0.85);
  });
  add(body, new THREE.BoxGeometry(1.92, 0.05, 1.64), std("#232425", 0.9), -1.66, 0.76, 0);
  add(body, new THREE.BoxGeometry(0.08, 0.64, 1.7), paint, -0.74, 0.88, 0);
  add(body, new RoundedBoxGeometry(0.09, 0.66, 1.76, 3, 0.03), paint, -2.62, 0.88, 0);
  add(body, new THREE.BoxGeometry(0.06, 0.025, 1.7), plastic, -2.62, 1.22, 0);
  add(body, new RoundedBoxGeometry(0.03, 0.05, 0.26, 2, 0.015), chrome, -2.675, 1.06, 0);
  add(body, new RoundedBoxGeometry(0.2, 0.16, 1.82, 3, 0.04), chrome, -2.68, 0.5, 0);
  add(body, new THREE.BoxGeometry(0.12, 0.012, 0.6), plastic, -2.68, 0.585, 0);
  // Chassis fill so the gap under the body is not see-through
  add(body, new THREE.BoxGeometry(4.9, 0.26, 1.4), std("#121314", 0.9), 0, 0.52, 0);
  const pipe = add(body, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), chrome, -2.55, 0.34, 0.5);
  pipe.rotation.z = Math.PI / 2;
  const exhaust = new THREE.Object3D();
  exhaust.position.set(-2.7, 0.34, 0.5);
  body.add(exhaust);

  // Wheels: 18" two-tone alloys with six twin spokes on rounded-sidewall tyres
  const tyreG = new THREE.LatheGeometry([[0.23, -0.13], [0.31, -0.135], [0.365, -0.12], [WR, -0.08], [WR, 0.08], [0.365, 0.12], [0.31, 0.135], [0.23, 0.13]].map(([x, y]) => new THREE.Vector2(x, y)), 30);
  tyreG.rotateX(Math.PI / 2);
  const wellG = new THREE.CylinderGeometry(0.232, 0.232, 0.2, 24); wellG.rotateX(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(0.055, 0.06, 0.235, 12); hubG.rotateX(Math.PI / 2);
  const spokeG = new THREE.BoxGeometry(0.17, 0.03, 0.03); spokeG.translate(0.14, 0, 0);
  const lipG = new THREE.TorusGeometry(0.232, 0.014, 6, 30);
  const wellMat = std("#2b2d30", 0.5, 0.6);
  const wheels = [];
  [[FX, 1], [FX, -1], [RX, 1], [RX, -1]].forEach(([x, s]) => {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(x, WR, s * TRACK);
    pivot.add(spin);
    add(spin, tyreG, rubber);
    add(spin, wellG, wellMat);
    add(spin, hubG, alloy);
    for (let k = 0; k < 12; k++) {
      const sp = add(spin, spokeG, alloy, 0, 0, s * 0.105);
      sp.rotation.z = Math.floor(k / 2) * (Math.PI / 3) + (k % 2 ? 0.11 : -0.11);
    }
    add(spin, lipG, alloy, 0, 0, s * 0.108);
    truck.add(pivot);
    wheels.push({ pivot, spin, front: x > 0, side: s });
  });
  scene.add(truck);
  const BODY_Y = 0;

  // Parked spot: the point of the road nearest x = 0, on the right-hand shoulder
  let S0 = 0;
  {
    let best = Infinity;
    for (let i = 0; i <= 600; i++) {
      const p = road.getPointAt(i / 600);
      if (Math.abs(p.x) < best) { best = Math.abs(p.x); S0 = (i / 600) * roadLen; }
    }
  }
  const tmpT = new V3();
  const placeTruck = (s) => {
    const u = THREE.MathUtils.clamp(s / roadLen, 0, 1);
    const p = road.getPointAt(u);
    road.getTangentAt(u, tmpT);
    truck.position.set(p.x - tmpT.z * LANE, 0, p.z + tmpT.x * LANE);
    truck.rotation.y = Math.atan2(-tmpT.z, tmpT.x);
  };
  placeTruck(S0);

  // ---------- Signpost ----------
  const SIGN = new V3(5.4, 0, 3.7);
  const sign = new THREE.Group();
  sign.position.copy(SIGN);
  sign.rotation.y = 0.1;
  scene.add(sign);
  const wood = std("#8a5a33", 0.85, 0, { map: woodTex, envMapIntensity: 0.2 });
  add(sign, new THREE.BoxGeometry(0.15, 2.95, 0.15), wood, 0, 1.475, 0);
  add(sign, new THREE.ConeGeometry(0.13, 0.14, 4), wood, 0, 3.02, 0).rotation.y = Math.PI / 4;
  [[0.3, 0.12, 0.2], [-0.25, 0.1, -0.15], [0.05, 0.09, 0.32]].forEach(([x, r, z]) =>
    add(sign, new THREE.DodecahedronGeometry(r, 0), std("#6d6a60", 0.95), x, r * 0.6, z));

  const BL = 1.62, BH = 0.34;
  const boardG = extrude(shape([[0, -BH / 2], [BL - 0.24, -BH / 2], [BL, 0], [BL - 0.24, BH / 2], [0, BH / 2]]), 0.05, 0.012);
  const labelG = new THREE.PlaneGeometry(BL - 0.34, BH * 0.84);
  labelG.translate((BL - 0.34) / 2 + 0.06, 0, 0.04);
  const boards = links.map((a, i) => {
    const label = a.textContent.trim().toUpperCase();
    const tex = canvasTex(768, 160, (g, w, h) => {
      woodDraw(g, w, h);
      let size = 104;
      g.font = `400 ${size}px Anton, "Arial Narrow", sans-serif`;
      while (g.measureText(label).width > w - 40 && size > 40) { size -= 4; g.font = `400 ${size}px Anton, "Arial Narrow", sans-serif`; }
      g.textBaseline = "middle";
      g.fillStyle = "rgba(30,16,6,0.55)";
      g.fillText(label, 22, h / 2 + 5);
      g.fillStyle = "#f3e2b8";
      g.fillText(label, 18, h / 2 + 2);
    });
    const holder = new THREE.Group();
    holder.position.set(-0.1, 2.55 - i * 0.48, 0.09);
    holder.rotation.y = [0.1, -0.06, 0.16][i % 3];
    sign.add(holder);
    const board = add(holder, boardG, wood);
    const textMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0 });
    const face = add(holder, labelG, textMat);
    face.castShadow = false;
    board.userData.dest = face.userData.dest = a.dataset.dest;
    return { id: a.dataset.dest, link: a, holder, board, face, tex, mat: textMat, baseX: -0.1, hot: 0 };
  });
  const pickables = boards.flatMap((b) => [b.board, b.face]);
  document.fonts?.load('400 100px "Anton"').then(() => boards.forEach((b) => {
    const c = b.tex.image;
    b.tex.userData.draw(c.getContext("2d"), c.width, c.height);
    b.tex.needsUpdate = true;
  })).catch(() => {});

  // ---------- Jungle ----------
  const clearing = (x, z) => ((x - 1.5) / 13) ** 2 + ((z - 1.5) / 9) ** 2 < 1;
  const blob = new THREE.IcosahedronGeometry(1, 1);
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const barkMat = new THREE.MeshStandardMaterial({ color: "#5a4a3a", roughness: 0.95 });
  const greens = ["#2e5a29", "#3d6c2f", "#254a29", "#4b7a33", "#36602c", "#58843a"].map((c) => new THREE.Color(c));
  const instanced = (geo, mat, items, shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.copy(it.p); o.rotation.copy(it.r || new THREE.Euler()); o.scale.copy(it.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (it.c) m.setColorAt(i, it.c);
    });
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const trunks = [], crowns = [], palms = [], fronds = [], bushes = [];
  const pickGreen = () => greens[Math.floor(rand() * greens.length)].clone().multiplyScalar(rr(0.85, 1.1));
  const okTree = (x, z) => !clearing(x, z) && roadDist(x, z) > 4.2 && !(z > 5 && Math.abs(x - 1.5) < 16);
  for (let n = 0, tries = 0; n < (lite ? 70 : 140) && tries < 4000; tries++) {
    const x = rr(-55, 65), z = rr(-75, 9);
    if (!okTree(x, z)) continue;
    n++;
    const h = rr(5.5, 12), w = rr(0.8, 1.3);
    trunks.push({ p: new V3(x, 0, z), s: new V3(w, h, w) });
    const k = 2 + Math.floor(rand() * 3);
    for (let j = 0; j < k; j++) {
      const r = rr(2, 3.6);
      crowns.push({ p: new V3(x + rr(-1.6, 1.6), h + rr(-0.6, 1.4), z + rr(-1.6, 1.6)), r: new THREE.Euler(rand() * 3, rand() * 3, 0), s: new V3(r, r * rr(0.6, 0.85), r), c: pickGreen() });
    }
  }
  // Palms ring the clearing; ferns and bushes fill its edge and the roadside
  for (let n = 0, tries = 0; n < (lite ? 9 : 16) && tries < 2000; tries++) {
    const a = rand() * Math.PI * 2, d = rr(1.05, 1.5);
    const x = 1.5 + Math.cos(a) * 13 * d, z = 1.5 + Math.sin(a) * 9 * d;
    if (roadDist(x, z) < 3.6 || z > 6) continue;
    n++;
    const h = rr(5.5, 9), tilt = new THREE.Euler(rr(-0.18, 0.18), 0, rr(-0.18, 0.18));
    palms.push({ p: new V3(x, 0, z), r: tilt, s: new V3(1, h, 1) });
    const topP = new V3(0, h, 0).applyEuler(tilt).add(new V3(x, 0, z));
    const yaw0 = rand() * 6;
    for (let j = 0; j < 9; j++) fronds.push({ p: topP, r: new THREE.Euler(0, yaw0 + (j / 9) * Math.PI * 2, rr(-0.25, 0.15), "YXZ"), s: new V3(1, 1, 1).multiplyScalar(rr(0.85, 1.1)), c: pickGreen() });
  }
  for (let n = 0, tries = 0; n < (lite ? 70 : 150) && tries < 5000; tries++) {
    const x = rr(-30, 40), z = rr(-30, 9);
    const rd = roadDist(x, z), inC = clearing(x, z);
    if (rd < 2.8 || (inC && rand() < 0.85) || Math.hypot(x - SIGN.x, z - SIGN.z) < 1.2 || (Math.abs(x) < 3.4 && Math.abs(z - 1) < 1.8)) continue;
    n++;
    const fern = rand() < 0.55;
    if (fern) {
      const sc = rr(0.28, 0.45), yaw0 = rand() * 6, c = pickGreen();
      for (let j = 0; j < 6; j++) fronds.push({ p: new V3(x, 0.05, z), r: new THREE.Euler(0, yaw0 + j * 1.05, rr(0.35, 0.7), "YXZ"), s: new V3(sc, sc, sc), c });
    } else {
      const r = rr(0.6, 1.5);
      bushes.push({ p: new V3(x, r * 0.25, z), r: new THREE.Euler(0, rand() * 3, 0), s: new V3(r * rr(1, 1.5), r * rr(0.55, 0.9), r), c: pickGreen() });
    }
  }
  // Framing bushes in the foreground corners
  [[-10, 6, 2.2], [13, 5.5, 2.4]].forEach(([x, z, r]) =>
    bushes.push({ p: new V3(x, r * 0.3, z), r: new THREE.Euler(0, rand() * 3, 0), s: new V3(r * 1.3, r * 0.8, r), c: pickGreen() }));

  const trunkG = new THREE.CylinderGeometry(0.16, 0.28, 1, 6); trunkG.translate(0, 0.5, 0);
  const palmG = new THREE.CylinderGeometry(0.12, 0.2, 1, 7); palmG.translate(0, 0.5, 0);
  // Frond: a strip that rises then droops, tapered at both ends and folded along its rib
  const frondG = new THREE.PlaneGeometry(3.2, 0.9, 12, 2);
  frondG.rotateX(-Math.PI / 2);
  frondG.translate(1.6, 0, 0);
  {
    const p = frondG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), t = x / 3.2;
      const z = p.getZ(i) * Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.05))) ** 0.7;
      p.setXYZ(i, x, 0.55 * x - 0.24 * x * x - Math.abs(z) * 0.35, z);
    }
    frondG.computeVertexNormals();
  }
  instanced(trunkG, barkMat, trunks);
  instanced(blob, leafMat, crowns);
  instanced(palmG, new THREE.MeshStandardMaterial({ color: "#6b5a46", roughness: 0.95 }), palms);
  instanced(frondG, new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), fronds);
  instanced(blob, leafMat, bushes);

  // ---------- Exhaust smoke and road dust ----------
  const puffG = new THREE.SphereGeometry(1, 10, 8);
  const puffs = Array.from({ length: lite ? 26 : 44 }, () => {
    const mesh = new THREE.Mesh(puffG, new THREE.MeshStandardMaterial({ color: "#cfcfcb", transparent: true, opacity: 0, depthWrite: false, roughness: 1 }));
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, age: 0, life: 1, vel: new V3(), size: 0.1, grow: 1, op: 0.5 };
  });
  let puffI = 0;
  const spawn = (pos, vel, color, size, life, grow, op) => {
    const p = puffs[puffI++ % puffs.length];
    p.mesh.position.copy(pos);
    p.mesh.material.color.set(color);
    Object.assign(p, { age: 0, life, size, grow, op });
    p.vel.copy(vel);
    p.mesh.visible = true;
  };
  const stepPuffs = (dt) => puffs.forEach((p) => {
    if (!p.mesh.visible) return;
    p.age += dt;
    if (p.age >= p.life) { p.mesh.visible = false; return; }
    const k = p.age / p.life;
    p.vel.multiplyScalar(1 - dt * 1.6);
    p.vel.y += dt * 0.25;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(p.size * (1 + k * p.grow));
    p.mesh.material.opacity = p.op * (1 - k) * Math.min(1, p.age * 8);
  });

  // ---------- Camera framing: landscape and portrait tuned separately ----------
  const FRAMES = {
    wide: { pos: new V3(7.2, 2.5, 12.6), look: new V3(1.4, 1.1, 0.6), fov: 36 },
    tall: { pos: new V3(11, 3.4, 15), look: new V3(2.2, 1.9, 1.8), fov: 58 },
  };
  const frame = { pos: new V3(), look: new V3(), fov: 40 };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const k = THREE.MathUtils.smoothstep(camera.aspect, 0.56, 1.3);
    frame.pos.lerpVectors(FRAMES.tall.pos, FRAMES.wide.pos, k);
    frame.look.lerpVectors(FRAMES.tall.look, FRAMES.wide.look, k);
    frame.fov = THREE.MathUtils.lerp(FRAMES.tall.fov, FRAMES.wide.fov, k);
    camera.fov = frame.fov;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  const camLook = frame.look.clone();
  camera.position.copy(frame.pos);
  camera.lookAt(camLook);

  // ---------- Picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const aim = new THREE.Vector2();
  let hot = null;
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(pickables, false)[0]?.object.userData.dest || null;
  };
  const setHot = (id) => {
    if (id === hot) return;
    hot = id;
    canvas.style.cursor = id ? "pointer" : "";
    boards.forEach((b) => b.link.classList.toggle("is-hot", b.id === id));
  };
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      const r = canvas.getBoundingClientRect();
      aim.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    }
    setHot(seq ? null : pick(e));
  });
  canvas.addEventListener("pointerleave", () => { setHot(null); aim.set(0, 0); });
  canvas.addEventListener("click", (e) => { const id = pick(e); if (id) go(id); });
  links.forEach((a) => {
    a.addEventListener("mouseenter", () => setHot(a.dataset.dest));
    a.addEventListener("mouseleave", () => setHot(null));
  });

  // ---------- Drive-off sequence ----------
  let seq = null;
  const START = 0.55, A = 6, VMAX = 14, FADE_AT = 1.75;
  const fwd = new V3(), right = new V3(), tmp = new V3(), chase = new V3(), lookAt = new V3();
  // Chase camera end point, in the truck's frame: behind and to the right
  const CHASE = { a: Math.atan2(2.8, -7.5), r: Math.hypot(2.8, 7.5), y: 3.0 };
  const go = (id) => {
    if (seq) return;
    if (reduced) return land(id);
    // Picked from the index further down: bring the truck back on screen first
    if (Math.abs(section.getBoundingClientRect().top) > 2) scrollTo({ top: section.offsetTop, behavior: "instant" });
    // Camera start as an orbit around the truck, so the swing to the chase view stays clear of the signpost
    fwd.set(Math.cos(truck.rotation.y), 0, -Math.sin(truck.rotation.y));
    tmp.subVectors(camera.position, truck.position);
    const lx = tmp.dot(fwd), lz = tmp.x * -fwd.z + tmp.z * fwd.x;
    seq = { id, t: 0, s: S0, v: 0, puff: 0, dust: 0, fading: false, a0: Math.atan2(lz, lx), r0: Math.hypot(lx, lz), y0: camera.position.y, look0: camLook.clone() };
    setHot(null);
    section.classList.add("is-driving");
  };
  const reset = () => {
    seq = null;
    placeTruck(S0);
    body.position.set(0, BODY_Y, 0);
    body.rotation.set(0, 0, 0);
    wheels.forEach((w) => w.pivot.rotation.set(0, 0, 0));
    puffs.forEach((p) => (p.mesh.visible = false));
    camera.position.copy(frame.pos);
    camLook.copy(frame.look);
    section.classList.remove("is-driving");
  };
  const runSeq = (dt) => {
    seq.t += dt;
    const t = seq.t;
    fwd.set(Math.cos(truck.rotation.y), 0, -Math.sin(truck.rotation.y));
    right.set(-fwd.z, 0, fwd.x);
    if (t < START) {
      // Crank, catch, settle into idle
      const amp = t < 0.2 ? 1.6 : 0.6;
      body.position.y = BODY_Y + Math.sin(t * 75) * 0.006 * amp;
      body.rotation.x = Math.sin(t * 57) * 0.005 * amp;
      seq.puff -= dt;
      if (seq.puff <= 0) {
        seq.puff = t < 0.28 ? 0.05 : 0.12;
        exhaust.getWorldPosition(tmp);
        spawn(tmp, fwd.clone().multiplyScalar(-rr(0.8, 1.4)).add(new V3(rr(-0.2, 0.2), rr(0.1, 0.4), rr(-0.2, 0.2))),
          t < 0.28 ? "#8f8f8c" : "#d4d4cf", t < 0.28 ? 0.16 : 0.1, rr(1, 1.6), 4, t < 0.28 ? 0.6 : 0.35);
      }
      return;
    }
    const td = t - START;
    const accel = seq.v < VMAX ? A : 0;
    seq.v = Math.min(VMAX, seq.v + accel * dt);
    const ds = seq.v * dt;
    seq.s += ds;
    placeTruck(seq.s);
    // Steering from how much the road turns just ahead; body roll from speed in the bend
    const u = seq.s / roadLen;
    road.getTangentAt(Math.min(1, u + 3 / roadLen), tmp);
    const turn = Math.atan2(-tmp.z, tmp.x) - truck.rotation.y;
    wheels.forEach((w) => {
      w.spin.rotation.z -= ds / WR;
      if (w.front) w.pivot.rotation.y = THREE.MathUtils.clamp(turn * 2.5, -0.45, 0.45);
    });
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, accel * 0.011, 1 - Math.exp(-dt * 4));
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, -turn * seq.v * 0.012, 1 - Math.exp(-dt * 3));
    body.position.y = BODY_Y + Math.sin(seq.s * 2.3) * 0.012 + Math.sin(seq.s * 5.9) * 0.006;
    // Exhaust while pulling away, dust off the rear tyres
    seq.puff -= dt;
    if (seq.puff <= 0) {
      seq.puff = 0.09;
      exhaust.getWorldPosition(tmp);
      spawn(tmp, fwd.clone().multiplyScalar(-0.6).add(new V3(0, 0.3, 0)), "#bdbdb8", 0.1, 1.1, 4, 0.3);
    }
    seq.dust -= dt * seq.v;
    if (seq.dust <= 0) {
      seq.dust = 0.7;
      wheels.forEach((w) => {
        if (w.front) return;
        w.pivot.getWorldPosition(tmp);
        tmp.y = 0.15;
        spawn(tmp, fwd.clone().multiplyScalar(-seq.v * 0.12).add(new V3(rr(-0.3, 0.3), rr(0.4, 0.9), rr(-0.3, 0.3))), "#a48b69", 0.3, rr(1.2, 1.8), 3, 0.45);
      });
    }
    // Camera rides with the truck and orbits from the framing shot round to the chase view
    const w = THREE.MathUtils.smoothstep(td, 0, 1.4);
    const a = THREE.MathUtils.lerp(seq.a0, CHASE.a, w), rad = THREE.MathUtils.lerp(seq.r0, CHASE.r, w);
    chase.copy(truck.position).addScaledVector(fwd, Math.cos(a) * rad).addScaledVector(right, Math.sin(a) * rad)
      .setY(THREE.MathUtils.lerp(seq.y0, CHASE.y, w));
    camera.position.copy(chase);
    lookAt.copy(truck.position).addScaledVector(fwd, 4).setY(1.1);
    camLook.lerpVectors(seq.look0, lookAt, THREE.MathUtils.smoothstep(td, 0, 0.5));
    if (td > FADE_AT && !seq.fading) {
      seq.fading = true;
      fade.classList.add("is-on");
      const id = seq.id;
      setTimeout(() => {
        land(id);
        reset();
        requestAnimationFrame(() => fade.classList.remove("is-on"));
      }, 420);
    }
  };

  // ---------- Loop ----------
  const pinAt = new V3();
  let last = performance.now(), time = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Visibility measured every frame: observers proved unreliable when the page opens at a #hash
    const r = section.getBoundingClientRect();
    if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) <= 0 && !seq) return;
    time += dt;
    if (seq) runSeq(dt);
    else if (reduced) {
      camera.position.copy(frame.pos);
      camLook.copy(frame.look);
    } else {
      // Idle: the camera drifts a little with the pointer
      const damp = 1 - Math.exp(-dt * 2.5);
      tmp.copy(frame.pos).add(new V3(aim.x * 0.6, -aim.y * 0.3, 0));
      camera.position.lerp(tmp, damp);
      camLook.lerp(frame.look, damp);
    }
    camera.lookAt(camLook);
    boards.forEach((b, i) => {
      b.hot += ((hot === b.id ? 1 : 0) - b.hot) * Math.min(1, dt * 10);
      b.holder.position.x = b.baseX + b.hot * 0.08;
      b.holder.rotation.z = reduced ? 0 : Math.sin(time * 1.3 + i * 2) * 0.012 + b.hot * 0.03;
      b.mat.emissiveIntensity = b.hot * 0.35;
    });
    stepPuffs(dt);
    // Hint pinned above the signpost
    pinAt.set(0.55, 3.25, 0).applyMatrix4(sign.matrixWorld).project(camera);
    pin.style.left = `${THREE.MathUtils.clamp((pinAt.x * 0.5 + 0.5) * r.width, 90, r.width - 90)}px`;
    pin.style.top = `${(-pinAt.y * 0.5 + 0.5) * r.height}px`;
    pin.classList.toggle("is-on", !seq && !hot && pinAt.z < 1);
    renderer.render(scene, camera);
  });

  return { go };
}

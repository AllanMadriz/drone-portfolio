// Vuelo Nº 01 · Iglesias: a 3D church in a park. Outside it invites you in; inside, each display case
// (vitrina) holds one church from SITE.iglesias. Clicking a case flies the camera to it and opens its panel.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const { S, $, $$, esc, pad, reduced } = window.AM;
const items = S.iglesias || [];
const roman = (n) => [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]
  .reduce((acc, [v, r]) => { while (n >= v) { acc += r; n -= v; } return acc; }, "");

const stage = $("[data-chapel]");
const canvas = $("[data-chapel3d]");
const stateEl = $("[data-state]");
const labelsEl = $("[data-labels]");
const panel = $("[data-case]");
const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
const isPortrait = () => innerHeight > innerWidth * 1.1;

// ---------- Panel (works with or without 3D) ----------
const mediaHTML = (it) => {
  if (it.youtube) {
    return `<iframe src="https://www.youtube-nocookie.com/embed/${esc(it.youtube)}?rel=0&playsinline=1"
      title="${esc(it.nombre)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  }
  if (it.video) return `<video src="${esc(it.video)}" ${it.portada ? `poster="${esc(it.portada)}"` : ""} controls playsinline preload="metadata"></video>`;
  if (it.portada) return `<img src="${esc(it.portada)}" alt="${esc(it.nombre)}">`;
  return `<div class="case__soon"><span>[ Video en edición ]</span><b>${esc(it.lugar || it.nombre)}</b></div>`;
};
let current = -1;
const fillPanel = (i) => {
  const it = items[i];
  $("[data-c-no]").textContent = `Vitrina ${roman(i + 1)}`;
  $("[data-c-count]").textContent = `${pad(i + 1)} / ${pad(items.length)}`;
  $("[data-c-meta]").textContent = [it.lugar, it.provincia].filter(Boolean).join(" · ");
  $("[data-c-title]").textContent = it.nombre;
  $("[data-c-lead]").textContent = it.resumen || "";
  $("[data-c-media]").innerHTML = mediaHTML(it);
  $("[data-c-text]").textContent = it.texto || "";
  $("[data-c-fotos]").innerHTML = (it.fotos || []).map((src) =>
    `<a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(it.nombre)}" loading="lazy"></a>`).join("");
  $("[data-c-prev]").disabled = items.length < 2;
  $("[data-c-next]").disabled = items.length < 2;
};
const showPanel = (on) => {
  panel.classList.toggle("is-open", on);
  panel.setAttribute("aria-hidden", String(!on));
  panel.inert = !on;
  document.body.classList.toggle("case-open", on);
  if (!on) $("[data-c-media]").innerHTML = ""; // stops any playing video
};

// ---------- Index list + suggestion link ----------
$("[data-index]").innerHTML = items.map((it, i) => `
  <li class="reveal">
    <button type="button" data-open="${i}">
      <span class="index__no">${roman(i + 1)}</span>
      <span class="index__name">${esc(it.nombre)}<small>${esc([it.lugar, it.provincia].filter(Boolean).join(" · "))}</small></span>
      <span class="index__sum">${esc(it.resumen || "")}</span>
      <span class="index__go" aria-hidden="true">Ver vitrina →</span>
    </button>
  </li>`).join("");
window.AM.reveal();
const ig = (S.redes || []).find((r) => /instagram/i.test(r.nombre));
if (ig) $("[data-suggest]").href = ig.url;
else $("[data-suggest]").remove();

// ---------- 3D ----------
let api = null; // { enter, exit, focus, unfocus, state }
await document.fonts.ready; // the brass plaques are drawn with the site's mono font
try { api = build(); } catch (err) { console.warn("3D desactivado:", err); }

if (!api) {
  // No WebGL: the stage keeps its copy, the panel works as a plain overlay
  stage.classList.add("no-3d");
  $("[data-loader]").remove();
  $("[data-enter]").textContent = "Ver los templos ↓";
  $("[data-enter]").addEventListener("click", () => $("#indice").scrollIntoView({ behavior: reduced ? "auto" : "smooth" }));
}

const open = (i) => {
  current = (i + items.length) % items.length;
  fillPanel(current);
  if (!api) return showPanel(true);
  const want = current;
  // Ignored while the camera is passing through the door; a newer pick wins
  api.focus(current).then((ok) => {
    if (ok && current === want) showPanel(true);
    else if (!ok) current = -1;
  });
};
const close = () => {
  if (current < 0) return;
  showPanel(false);
  current = -1;
  if (api) api.unfocus();
};
$("[data-c-close]").addEventListener("click", close);
$("[data-c-prev]").addEventListener("click", () => open(current - 1));
$("[data-c-next]").addEventListener("click", () => open(current + 1));
addEventListener("keydown", (e) => {
  if (current < 0) return;
  if (e.key === "Escape") close();
  else if (e.key === "ArrowRight") open(current + 1);
  else if (e.key === "ArrowLeft") open(current - 1);
});
$$("[data-open]").forEach((b) => b.addEventListener("click", () => {
  const i = Number(b.dataset.open);
  if (!api) return open(i);
  // Back up to the church first, then fly in
  stage.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  setTimeout(() => open(i), reduced ? 0 : 550);
}));

function build() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const FOG = new THREE.Color(0xe4e3dc);
  scene.fog = new THREE.Fog(FOG, 34, 150);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);

  // Seeded random so the park is the same on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadows = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadows) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tex = (w, h, draw, repeat) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };

  // ---------- Lights ----------
  const sun = new THREE.DirectionalLight(0xfff0da, 2.4);
  sun.position.set(-16, 24, 14);
  sun.target.position.set(0, 0, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const hemi = new THREE.HemisphereLight(0xe6eef4, 0x7b8a5a, 0.9);
  scene.add(sun, sun.target, hemi);

  // ---------- Materials ----------
  const M = {
    wall: std(0xf1ede4, { envMapIntensity: 0.6 }),
    trim: std(0xddd5c5, { envMapIntensity: 0.6 }),
    roof: std(0x9c5037, { roughness: 0.75 }),
    wood: std(0x5e3f2b, { roughness: 0.6 }),
    ceiling: std(0x8a6748, { roughness: 0.7 }),
    dark: std(0x24211e, { roughness: 0.5 }),
    stone: std(0xcfc6b6),
    gold: std(0xc9a463, { roughness: 0.35, metalness: 0.7 }),
    brass: std(0xb8925a, { roughness: 0.3, metalness: 0.85 }),
    hedge: std(0x4f6d3c, { flatShading: true }),
    glassOut: std(0x2f3d47, { roughness: 0.15, metalness: 0.3, envMapIntensity: 1.4 }),
    velvet: std(0x1f2a36, { roughness: 1 })
  };

  // ---------- Park ----------
  const L = 14, W = 7, H = 5.4, G = 2.2;        // nave length/width/wall height, gable rise
  const FRONT = L / 2;                           // facade plane z
  const groundGeo = new THREE.PlaneGeometry(260, 260, 120, 120);
  groundGeo.rotateX(-Math.PI / 2);
  {
    const pos = groundGeo.attributes.position, col = [];
    const cA = new THREE.Color(0x7f9b58), cB = new THREE.Color(0x6a8a49), cC = new THREE.Color(0x9aae6c), haze = new THREE.Color(0xa9b39a);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z - 4);
      const n = Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin((x + z) * 0.09) * 0.6;
      const rise = THREE.MathUtils.smoothstep(r, 20, 90);
      pos.setY(i, rise * rise * (10 + n * 4) + Math.sin(x * 0.8) * Math.cos(z * 0.7) * 0.06 * Math.min(1, r / 12));
      c.copy(cA).lerp(n > 0 ? cC : cB, Math.min(1, Math.abs(n) * 0.7)).lerp(haze, THREE.MathUtils.smoothstep(r, 30, 110));
      col.push(c.r, c.g, c.b);
    }
    groundGeo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    groundGeo.computeVertexNormals();
  }
  const ground = mesh(groundGeo, std(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0, scene, false);
  ground.receiveShadow = true;

  // Distant ranges: a valley like Orosi, faded by the fog
  const hillMat = std(0x7f978c, { flatShading: true, roughness: 1 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + rnd() * 0.2, r = 105 + rnd() * 25;
    const h = 16 + rnd() * 22;
    const hill = mesh(new THREE.ConeGeometry(18 + rnd() * 14, h, 7), hillMat, Math.sin(a) * r, h / 2 + 8, Math.cos(a) * r, scene, false);
    hill.rotation.y = rnd() * 3;
  }

  // Plaza in front of the church, and the path that leads to it
  const plazaTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = "#d9d0bf"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(120,105,85,.25)"; g.lineWidth = 2;
    for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); }
  }, [6, 5]);
  const plaza = mesh(new THREE.PlaneGeometry(13, 11), std(0xffffff, { map: plazaTex, roughness: 0.95 }), 0, 0.04, FRONT + 5.5, scene, false);
  plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true;
  const path = mesh(new THREE.PlaneGeometry(2.8, 60), std(0xd3c8b4, { roughness: 1 }), 0, 0.035, FRONT + 41, scene, false);
  path.rotation.x = -Math.PI / 2; path.receiveShadow = true;
  // Hedges, flower beds, lamps and benches around the plaza
  [-1, 1].forEach((s) => {
    mesh(new RoundedBoxGeometry(0.7, 0.7, 10, 2, 0.2), M.hedge, s * 6.7, 0.35, FRONT + 6);
    [FRONT + 2.4, FRONT + 9.2].forEach((z) => {
      mesh(box(2.2, 0.16, 1.4), M.stone, s * 4.4, 0.08, z);
      mesh(box(2, 0.12, 1.2), std(0x5c4632), s * 4.4, 0.17, z);
    });
    [FRONT + 1.4, FRONT + 10].forEach((z) => {
      mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8), M.dark, s * 5.9, 1.4, z);
      mesh(box(0.34, 0.44, 0.34), std(0xfff3d6, { emissive: 0xffd9a0, emissiveIntensity: 0.6 }), s * 5.9, 3, z);
      mesh(new THREE.ConeGeometry(0.3, 0.22, 4), M.dark, s * 5.9, 3.33, z).rotation.y = Math.PI / 4;
    });
    const bench = new THREE.Group();
    mesh(box(1.8, 0.08, 0.5), M.wood, 0, 0.48, 0, bench);
    mesh(box(1.8, 0.45, 0.07), M.wood, 0, 0.78, -0.24, bench);
    [-0.75, 0.75].forEach((x) => mesh(box(0.08, 0.48, 0.45), M.dark, x, 0.24, 0, bench));
    bench.position.set(s * 5.6, 0, FRONT + 5.8);
    bench.rotation.y = -s * Math.PI / 2;
    scene.add(bench);
  });
  {
    const flowerGeo = new THREE.SphereGeometry(0.075, 6, 4);
    const flowers = new THREE.InstancedMesh(flowerGeo, std(0xffffff, { roughness: 0.6 }), 160);
    const tints = [0xd9476b, 0xf2efe6, 0xf1c24a, 0xc23a3a, 0xe58fb0].map((h) => new THREE.Color(h));
    const m4 = new THREE.Matrix4();
    let k = 0;
    [-1, 1].forEach((s) => [FRONT + 2.4, FRONT + 9.2].forEach((z) => {
      for (let n = 0; n < 40; n++, k++) {
        m4.makeTranslation(s * 4.4 + (rnd() - 0.5) * 1.8, 0.27 + rnd() * 0.06, z + (rnd() - 0.5) * 1);
        flowers.setMatrixAt(k, m4);
        flowers.setColorAt(k, tints[Math.floor(rnd() * tints.length)]);
      }
    }));
    scene.add(flowers);
  }

  // Trees: low-poly canopies around the park, cypresses beside the church
  {
    const spots = [];
    while (spots.length < 90) {
      const a = rnd() * Math.PI * 2, r = 13 + rnd() * 34;
      const x = Math.sin(a) * r, z = Math.cos(a) * r + 2;
      if (z > FRONT - 1 && Math.abs(x) < 8.5) continue;            // plaza and path
      if (z > 8 && x > -6 && x < 24 && r < 34) continue;           // keep the camera's view of the facade clear
      spots.push([x, z, 1.3 + rnd() * 1.3]);
    }
    const n = spots.length;
    const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std(0xffffff, { flatShading: true }), n);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6), M.wood, n);
    const greens = [0x587a3e, 0x6b8c46, 0x4b6b39, 0x7c9a4e].map((h) => new THREE.Color(h));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    spots.forEach(([x, z, s], i) => {
      const th = 1.4 * s;
      q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0));
      m4.compose(V(x, th / 2, z), q, sc.set(1, th, 1)); trunk.setMatrixAt(i, m4);
      m4.compose(V(x, th + s * 0.9, z), q, sc.set(s * 1.25, s * 1.05, s * 1.25)); canopy.setMatrixAt(i, m4);
      canopy.setColorAt(i, greens[i % greens.length]);
    });
    canopy.castShadow = trunk.castShadow = true;
    canopy.receiveShadow = true;
    scene.add(canopy, trunk);
    const cypress = std(0x3f5b34, { flatShading: true });
    [-1, 1].forEach((s) => [-5, -1, 3].forEach((z) => mesh(new THREE.ConeGeometry(0.75, 4.6, 7), cypress, s * 7.2, 2.3, z)));
  }

  // ---------- The church ----------
  const church = new THREE.Group();
  scene.add(church);
  const fw = W / 2 + 0.35;
  const dw = 1.15, dh = 2.75;                    // door half-width and spring line of its arch
  const facadeShape = (withDoor) => {
    const s = new THREE.Shape();
    s.moveTo(-fw, 0); s.lineTo(fw, 0); s.lineTo(fw, H); s.lineTo(0, H + G); s.lineTo(-fw, H); s.closePath();
    if (withDoor) {
      const d = new THREE.Path();
      d.moveTo(-dw, 0.05); d.lineTo(dw, 0.05); d.lineTo(dw, dh); d.absarc(0, dh, dw, 0, Math.PI, false); d.lineTo(-dw, 0.05);
      s.holes.push(d);
    }
    const o = new THREE.Path();
    o.absarc(0, H + 0.75, 0.55, 0, Math.PI * 2, true);
    s.holes.push(o);
    return s;
  };
  const facade = mesh(new THREE.ExtrudeGeometry(facadeShape(true), { depth: 0.5, bevelEnabled: false, curveSegments: 20 }), M.wall, 0, 0, FRONT - 0.5, church);
  const back = mesh(new THREE.ExtrudeGeometry(facadeShape(false), { depth: 0.4, bevelEnabled: false }), M.wall, 0, 0, -FRONT, church);
  [-1, 1].forEach((s) => mesh(box(0.4, H, L), M.wall, s * W / 2, H / 2, 0, church));
  // Stained-glass rose window, glowing from inside
  const glassTex = tex(128, 256, (g, w, h) => {
    const cols = ["#27407a", "#8e2433", "#c98a2b", "#2f6b52", "#5a2f6e", "#d9b25a"];
    g.fillStyle = "#1a1714"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
      g.fillStyle = cols[Math.floor(Math.random() * cols.length)];
      g.fillRect(x + 1.5, y + 1.5, 13, 13);
    }
  });
  const stained = std(0x111111, { emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 1.1, roughness: 0.3 });
  const rose = mesh(new THREE.CircleGeometry(0.56, 32), stained, 0, H + 0.75, FRONT - 0.48, church, false);
  mesh(new THREE.CircleGeometry(0.56, 32), M.glassOut, 0, H + 0.75, FRONT - 0.02, church, false);
  rose.rotation.y = Math.PI;                     // the coloured face looks into the nave
  // Roof
  const hs = W / 2 + 0.65, slope = Math.hypot(hs, G), ang = Math.atan2(G, hs);
  [-1, 1].forEach((s) => {
    const r = mesh(box(slope + 0.2, 0.22, L + 1), M.roof, s * hs / 2, H + G / 2 + 0.14, 0, church);
    r.rotation.z = -s * ang;
  });
  mesh(box(0.34, 0.3, L + 1.05), M.roof, 0, H + G + 0.16, 0, church);
  // Facade details: pilasters, cornice, steps
  [-fw + 0.2, -dw - 0.55, dw + 0.55, fw - 0.2].forEach((x) => mesh(box(0.4, H, 0.16), M.trim, x, H / 2, FRONT + 0.06, church));
  mesh(box(fw * 2 + 0.3, 0.28, 0.34), M.trim, 0, H + 0.04, FRONT + 0.05, church);
  [0, 1, 2].forEach((k) => mesh(box(3.6 + k * 0.7, 0.05 * (3 - k), 0.5 + k * 0.45), M.stone, 0, 0.025 * (3 - k), FRONT + 0.25 + k * 0.225, church));
  // Twin bell towers
  const tower = (x, z, h, w, parent, cap = "dome") => {
    mesh(box(w, h, w), M.wall, x, h / 2, z, parent);
    mesh(box(w + 0.16, 0.2, w + 0.16), M.trim, x, h - 1.9, z, parent);
    mesh(box(w + 0.2, 0.22, w + 0.2), M.trim, x, h, z, parent);
    // belfry openings on each face
    const archShape = new THREE.Shape();
    const ow = w * 0.22, oh = 0.9;
    archShape.moveTo(-ow, 0); archShape.lineTo(ow, 0); archShape.lineTo(ow, oh); archShape.absarc(0, oh, ow, 0, Math.PI, false); archShape.closePath();
    const archGeo = new THREE.ShapeGeometry(archShape, 10);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const o = mesh(archGeo, M.dark, x + Math.sin(a) * (w / 2 + 0.01), h - 1.55, z + Math.cos(a) * (w / 2 + 0.01), parent, false);
      o.rotation.y = a;
    }
    if (cap === "dome") {
      mesh(new THREE.SphereGeometry(w * 0.48, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.wall, x, h + 0.1, z, parent);
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), M.gold, x, h + w * 0.48 + 0.4, z, parent);
      mesh(box(0.34, 0.05, 0.05), M.gold, x, h + w * 0.48 + 0.55, z, parent);
    } else {
      mesh(new THREE.ConeGeometry(w * 0.62, 1.2, 4), M.roof, x, h + 0.7, z, parent).rotation.y = Math.PI / 4;
    }
  };
  [-1, 1].forEach((s) => tower(s * (W / 2 + 0.95), FRONT - 0.95, H + 3.4, 1.9, church));
  // Side windows: dark glass outside, stained glass inside
  const winShape = new THREE.Shape();
  winShape.moveTo(-0.42, 0); winShape.lineTo(0.42, 0); winShape.lineTo(0.42, 1.5); winShape.absarc(0, 1.5, 0.42, 0, Math.PI, false); winShape.closePath();
  const winGeo = new THREE.ShapeGeometry(winShape, 12);
  const winZ = [-4.2, -1.4, 1.4, 4.2];
  [-1, 1].forEach((s) => winZ.forEach((z) => {
    const out = mesh(winGeo, M.glassOut, s * (W / 2 + 0.21), 2.3, z, church, false);
    out.rotation.y = s * Math.PI / 2;
    const inn = mesh(winGeo, stained, s * (W / 2 - 0.21), 2.3, z, church, false);
    inn.rotation.y = -s * Math.PI / 2;
  }));

  // Doors: two leaves hinged at the jambs, ajar to invite you in
  const doorMat = std(0x6b4a33, { roughness: 0.55 });
  const leaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * dw, 0.05, FRONT - 0.25);
    const leaf = mesh(box(dw - 0.02, dh - 0.05, 0.08), doorMat, -s * (dw / 2), (dh - 0.05) / 2, 0, pivot);
    [0.7, 1.9].forEach((y) => mesh(box(dw * 0.66, 0.85, 0.02), M.wood, -s * (dw / 2), y, 0.05, pivot));
    mesh(new THREE.SphereGeometry(0.05, 8, 6), M.brass, -s * (dw - 0.14), 1.3, 0.07, pivot);
    leaf.userData.door = true;
    church.add(pivot);
    return { pivot, s };
  });
  // Fan light above the leaves lets the warm interior glow out
  mesh(new THREE.CircleGeometry(dw, 24, 0, Math.PI), std(0x1a1410, { emissive: 0xffc27a, emissiveIntensity: 0.35 }), 0, dh, FRONT - 0.25, church, false);

  // ---------- Interior ----------
  const inside = new THREE.Group();
  scene.add(inside);
  const tileTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = "#ebe3d3"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#b9967a";
    g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
    g.strokeStyle = "rgba(60,45,30,.18)"; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
  }, [W / 1.4, L / 1.4]);
  const floor = mesh(new THREE.PlaneGeometry(W - 0.4, L - 0.9), std(0xffffff, { map: tileTex, roughness: 0.42, envMapIntensity: 0.8 }), 0, 0.06, -0.2, inside, false);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const ceil = mesh(new THREE.PlaneGeometry(W - 0.4, L - 0.9), M.ceiling, 0, H - 0.02, -0.2, inside, false);
  ceil.rotation.x = Math.PI / 2;
  for (let z = -FRONT + 1; z < FRONT - 0.5; z += 1.3) mesh(box(W - 0.4, 0.18, 0.16), M.wood, 0, H - 0.12, z, inside, false);
  // Wainscot and colonnades
  [-1, 1].forEach((s) => {
    mesh(box(0.04, 1.1, L - 0.9), std(0xb9ae9b), s * (W / 2 - 0.22), 0.6, -0.2, inside, false);
    for (let z = -4.8; z <= 4.4; z += 2.3) {
      mesh(new THREE.CylinderGeometry(0.2, 0.22, H - 0.6, 14), M.wall, s * 2.35, (H - 0.6) / 2 + 0.06, z, inside);
      mesh(box(0.55, 0.22, 0.55), M.trim, s * 2.35, 0.17, z, inside);
      mesh(box(0.6, 0.28, 0.6), M.trim, s * 2.35, H - 0.54, z, inside);
    }
    mesh(box(0.5, 0.36, L - 1.6), M.trim, s * 2.35, H - 0.22, -0.2, inside);
  });
  // Altar: platform, table, gilded retablo with a cross, candles
  const AZ = -FRONT + 0.4;
  mesh(box(W - 0.4, 0.3, 2.2), M.stone, 0, 0.2, AZ + 1.1, inside);
  mesh(box(W - 0.4, 0.15, 2.7), M.stone, 0, 0.1, AZ + 1.35, inside);
  mesh(box(2, 0.95, 0.75), M.wall, 0, 0.82, AZ + 1.2, inside);
  mesh(box(2.1, 0.06, 0.85), M.gold, 0, 1.31, AZ + 1.2, inside);
  const retShape = new THREE.Shape();
  retShape.moveTo(-1.8, 0); retShape.lineTo(1.8, 0); retShape.lineTo(1.8, 2.9); retShape.absarc(0, 2.9, 1.8, 0, Math.PI, false); retShape.closePath();
  mesh(new THREE.ExtrudeGeometry(retShape, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }), M.gold, 0, 0.35, AZ, inside);
  mesh(box(0.14, 1.9, 0.1), M.wood, 0, 2.7, AZ + 0.2, inside);
  mesh(box(1.05, 0.14, 0.1), M.wood, 0, 3.15, AZ + 0.2, inside);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd38a });
  [-0.8, -0.5, 0.5, 0.8].forEach((x) => {
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), std(0xf3ecdc), x, 1.5, AZ + 1.2, inside);
    mesh(new THREE.ConeGeometry(0.025, 0.07, 6), flameMat, x, 1.7, AZ + 1.2, inside, false);
  });
  const altarLight = new THREE.PointLight(0xffc98a, 18, 12, 1.6);
  altarLight.position.set(0, 2.6, AZ + 2.2);
  const naveLight = new THREE.PointLight(0xfff0dc, 14, 14, 1.6);
  naveLight.position.set(0, H - 0.8, 1.5);
  inside.add(altarLight, naveLight);

  // Light shafts from the sunny side windows
  const shaftTex = tex(64, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "rgba(255,236,200,.9)"); grd.addColorStop(1, "rgba(255,236,200,0)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  winZ.forEach((z) => {
    const a = V(-W / 2 + 0.25, 3.3, z), b = V(-0.4, 0.06, z - 0.7);
    const dir = b.clone().sub(a), len = dir.length();
    const holder = new THREE.Group();
    holder.position.copy(a).add(b).multiplyScalar(0.5);
    holder.quaternion.setFromUnitVectors(V(0, -1, 0), dir.normalize());
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.85, len), shaftMat);
    sh.rotation.y = Math.PI / 2;
    holder.add(sh);
    inside.add(holder);
  });
  // Dust in the air, catching the light
  const DUST = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dust = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) dust.set([(rnd() - 0.5) * (W - 1), 0.3 + rnd() * (H - 0.8), (rnd() - 0.5) * (L - 1.5)], i * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xfff1d6, size: 0.03, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
  inside.add(dustPts);

  // ---------- Display cases ----------
  const miniChurch = (m = {}) => {
    const g = new THREE.Group();
    const tipo = m.tipo || "colonial";
    const wall = std(new THREE.Color(m.color || "#f1ede4"), { envMapIntensity: 0.7 });
    const roof = tipo === "dos-torres" ? std(0x6c7174, { roughness: 0.4, metalness: 0.5 }) : M.roof;
    const add = (geo, mat, x, y, z) => mesh(geo, mat, x, y, z, g);
    const cross = (x, y, z) => { add(box(0.025, 0.16, 0.025), M.gold, x, y + 0.08, z); add(box(0.09, 0.025, 0.025), M.gold, x, y + 0.11, z); };
    if (tipo === "ruinas") {
      // Walls without a roof, broken at the top, grass growing inside
      add(box(0.96, 0.02, 1.76), std(0x6f8d4c), 0, 0.01, 0);
      [[-0.48, [0.62, 0.48, 0.7, 0.4]], [0.48, [0.55, 0.7, 0.36, 0.6]]].forEach(([x, hs]) => hs.forEach((h, k) =>
        add(box(0.08, h, 0.45), wall, x, h / 2, -0.67 + k * 0.45)));
      add(box(0.32, 0.86, 0.08), wall, -0.32, 0.43, 0.88);
      add(box(0.32, 0.86, 0.08), wall, 0.32, 0.43, 0.88);
      add(box(0.96, 0.18, 0.08), wall, 0, 0.92, 0.88);
      add(box(0.96, 0.5, 0.08), wall, 0, 0.25, -0.88);
      return g;
    }
    add(box(1, 0.8, 1.8), wall, 0, 0.4, 0);
    [-1, 1].forEach((s) => { const r = add(box(0.68, 0.05, 1.9), roof, s * 0.275, 0.99, 0); r.rotation.z = -s * 0.58; });
    const ped = new THREE.Shape(); ped.moveTo(-0.5, 0); ped.lineTo(0.5, 0); ped.lineTo(0, 0.36); ped.closePath();
    add(new THREE.ExtrudeGeometry(ped, { depth: 0.04, bevelEnabled: false }), wall, 0, 0.8, 0.88);
    add(box(0.24, 0.38, 0.02), M.dark, 0, 0.19, 0.91);
    const tw = (x, h, cap) => {
      add(box(0.3, h, 0.3), wall, x, h / 2, 0.75);
      add(box(0.12, 0.16, 0.01), M.dark, x, h - 0.14, 0.905);
      if (cap === "spire") { add(new THREE.ConeGeometry(0.19, 0.55, 8), roof, x, h + 0.27, 0.75); cross(x, h + 0.54, 0.75); }
      else if (cap === "dome") { add(new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), wall, x, h, 0.75); cross(x, h + 0.15, 0.75); }
      else { const p = add(new THREE.ConeGeometry(0.24, 0.3, 4), roof, x, h + 0.15, 0.75); p.rotation.y = Math.PI / 4; cross(x, h + 0.3, 0.75); }
    };
    if (tipo === "dos-torres") { tw(-0.42, 1.3, "spire"); tw(0.42, 1.3, "spire"); }
    else if (tipo === "cupula") {
      tw(-0.42, 1.05, "dome"); tw(0.42, 1.05, "dome");
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 20), wall, 0, 1.2, -0.25);
      add(new THREE.SphereGeometry(0.31, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), wall, 0, 1.31, -0.25);
      cross(0, 1.62, -0.25);
    } else tw(-0.62, 1.2, "pyramid");
    return g;
  };
  const plaqueTex = (i, it) => tex(256, 96, (g, w, h) => {
    g.fillStyle = "#b8925a"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#6e5430"; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#2a2116"; g.textAlign = "center";
    g.font = "600 30px 'IBM Plex Mono', monospace"; g.fillText(roman(i + 1), w / 2, 44);
    g.font = "500 17px 'IBM Plex Mono', monospace"; g.fillText((it.lugar || "").toUpperCase().slice(0, 22), w / 2, 74);
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, envMapIntensity: 0.35, depthWrite: false });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xb8925a });
  const caseGeo = box(0.8, 0.82, 0.8);
  const caseEdges = new THREE.EdgesGeometry(caseGeo);
  const rows = Math.ceil(items.length / 2);
  const step = Math.min(2.3, 7.4 / Math.max(1, rows - 1));
  const cases = items.map((it, i) => {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
    const g = new THREE.Group();
    g.position.set(side * 1.2, 0.06, 2.9 - row * step);
    mesh(new RoundedBoxGeometry(0.86, 0.95, 0.86, 2, 0.03), std(0x3a2b20, { roughness: 0.5 }), 0, 0.475, 0, g);
    mesh(box(0.9, 0.04, 0.9), M.brass, 0, 0.97, 0, g);
    const plaque = mesh(new THREE.PlaneGeometry(0.5, 0.19), std(0xffffff, { map: plaqueTex(i, it), roughness: 0.4, metalness: 0.5 }), 0, 0.68, 0.432, g, false);
    plaque.rotation.y = 0;
    mesh(box(0.66, 0.03, 0.66), M.velvet, 0, 1.005, 0, g, false);
    const mini = miniChurch(it.maqueta);
    mini.scale.setScalar(0.32);
    mini.position.set(0, 1.02, 0);
    mini.rotation.y = -side * 0.5;
    g.add(mini);
    const glass = new THREE.Mesh(caseGeo, glassMat);
    glass.position.y = 0.99 + 0.41;
    glass.renderOrder = 2;
    const edges = new THREE.LineSegments(caseEdges, edgeMat);
    edges.position.copy(glass.position);
    // Warm light panel at the top of the glass, facing down; it brightens on hover
    const lamp = mesh(new THREE.PlaneGeometry(0.7, 0.7), std(0x222222, { emissive: 0xffe2b0, emissiveIntensity: 0.6 }), 0, 1.805, 0, g, false);
    lamp.rotation.x = Math.PI / 2;
    g.add(glass, edges);
    const hit = new THREE.Mesh(box(1.1, 2, 1.1), new THREE.MeshBasicMaterial());
    hit.position.y = 1; hit.visible = false; hit.userData.caseIndex = i;
    g.add(hit);
    inside.add(g);
    return { g, mini, lamp, hit, side, hover: 0, baseRot: mini.rotation.y };
  });

  // ---------- Labels over the cases ----------
  labelsEl.innerHTML = items.map((it, i) => `
    <button type="button" class="vlabel" data-vlabel="${i}" aria-label="Abrir vitrina ${roman(i + 1)}: ${esc(it.nombre)}">
      <b>${roman(i + 1)}</b><span>${esc(it.lugar || it.nombre)}</span><em>${esc(it.nombre)}</em>
    </button>`).join("");
  const labelEls = [...$$("[data-vlabel]", labelsEl)];
  labelEls.forEach((b) => b.addEventListener("click", () => openCase(Number(b.dataset.vlabel))));
  labelEls.forEach((b) => {
    b.addEventListener("pointerenter", () => (hovered = Number(b.dataset.vlabel)));
    b.addEventListener("pointerleave", () => (hovered = -1));
  });

  // ---------- Camera choreography ----------
  let state = "ext";              // ext | enter | in | focus | exit
  let orbitA = 0.5;
  const cam = { pos: V(0, 0, 0), look: V(0, 0, 0) };
  const extView = () => {
    const p = isPortrait();
    const R = p ? 34 : 27, y = p ? 8.5 : 6.6;
    return { pos: V(Math.sin(orbitA) * R, y, Math.cos(orbitA) * R + 2), look: V(p ? -2.6 : -8.5, p ? 1.6 : 3.4, 0.5) };
  };
  const inView = () => isPortrait()
    ? { pos: V(0, 4.1, FRONT - 0.7), look: V(0, 0.2, -1.6) }
    : { pos: V(0, 3.1, FRONT - 0.9), look: V(0, 0.7, -2.6) };
  const focusView = (i) => {
    const c = cases[i], p = c.g.position;
    return isPortrait()
      ? { pos: V(p.x - c.side * 0.8, 2.55, p.z + 2.9), look: V(p.x, 1.15, p.z) }
      : { pos: V(p.x - c.side * 1.3, 2.05, p.z + 2.1), look: V(p.x, 1.3, p.z) };
  };
  {
    const v = extView();
    cam.pos.copy(v.pos); cam.look.copy(v.look);
  }
  let flight = null;
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const curve = (pts) => (pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, "centripetal") : new THREE.LineCurve3(pts[0], pts[1]));
  const fly = (posPts, lookPts, dur) => new Promise((res) => {
    flight = { t0: performance.now(), dur: reduced ? 1 : dur, pc: curve([cam.pos.clone(), ...posPts]), lc: curve([cam.look.clone(), ...lookPts]), res };
  });

  const setState = (s) => {
    state = s;
    stage.dataset.state = s;
    const inside_ = s === "in" || s === "focus";
    stateEl.textContent = s === "focus" && current >= 0
      ? `Vitrina ${roman(current + 1)} · ${items[current].lugar || ""}`
      : inside_ ? `Nave · ${items.length} vitrinas` : "Exterior · Parque central";
  };
  setState("ext");

  let doorTarget = 0.16;
  const enter = async () => {
    if (state !== "ext") return;
    setState("enter");
    doorTarget = 1.75;
    const iv = inView();
    await fly([V(0, 2.3, FRONT + 7.5), V(0, 1.9, FRONT + 0.8), iv.pos], [V(0, 2.1, FRONT), V(0, 1.7, 0), iv.look], 3400);
    setState("in");
  };
  const exit = async () => {
    if (state === "focus") { showPanel(false); current = -1; }
    else if (state !== "in") return;
    setState("exit");
    const ev = extView();
    await fly([V(0, 1.9, FRONT + 0.8), V(0, 2.4, FRONT + 7.5), ev.pos], [V(0, 1.8, FRONT + 3), V(0, 2.4, FRONT + 12), ev.look], 3200);
    doorTarget = 0.16;
    setState("ext");
  };
  // Resolves (true) part-way through the approach so the panel slides in as the camera arrives
  const focus = async (i) => {
    if (state === "enter" || state === "exit") return false;
    if (state === "ext") await enter();
    const fv = focusView(i);
    fly([fv.pos], [fv.look], 1500);
    setState("focus");
    await new Promise((r) => setTimeout(r, reduced ? 0 : 800));
    return true;
  };
  const unfocus = async () => {
    if (state !== "focus") return;
    const iv = inView();
    await fly([iv.pos], [iv.look], 1400);
    setState("in");
  };
  const openCase = (i) => open(i);

  $("[data-enter]").addEventListener("click", enter);
  $("[data-exit]").addEventListener("click", exit);

  // ---------- Pointer: hover, click, gentle parallax ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  let hovered = -1, churchHover = false;
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (state === "in" || state === "focus") {
      const hit = ray.intersectObjects(cases.map((c) => c.hit), false)[0];
      return { caseIndex: hit ? hit.object.userData.caseIndex : -1, church: false };
    }
    return { caseIndex: -1, church: state === "ext" && ray.intersectObject(church, true).length > 0 };
  };
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { par.tx = (e.clientX / innerWidth) * 2 - 1; par.ty = (e.clientY / innerHeight) * 2 - 1; }
    if (touch) return;
    const p = pick(e);
    hovered = p.caseIndex;
    churchHover = p.church;
    canvas.style.cursor = hovered >= 0 || churchHover ? "pointer" : "";
  });
  canvas.addEventListener("pointerleave", () => { hovered = -1; churchHover = false; par.tx = par.ty = 0; });
  canvas.addEventListener("click", (e) => {
    const p = pick(e);
    if (p.church) enter();
    else if (p.caseIndex >= 0) openCase(p.caseIndex);
    else if (state === "focus" && current >= 0) close();
  });

  // ---------- Resize ----------
  let viewShift = { x: 0, y: 0, tx: 0, ty: 0 };
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = isPortrait() ? 56 : 40;
    camera.updateProjectionMatrix();
    if (state === "ext" && !flight) { const v = extView(); cam.pos.copy(v.pos); cam.look.copy(v.look); }
    if (state === "in" && !flight) { const v = inView(); cam.pos.copy(v.pos); cam.look.copy(v.look); }
  };
  addEventListener("resize", resize);
  resize();

  // ---------- Loop ----------
  // Renders only while the church is on screen
  let running = true, looping = false, last = performance.now(), t = 0, firstFrame = true;
  const loop = () => { if (running && !looping) { looping = true; last = performance.now(); requestAnimationFrame(tick); } };
  new IntersectionObserver(([en]) => { running = en.isIntersecting; loop(); }).observe(stage);
  const proj = new THREE.Vector3();
  const lookP = new THREE.Vector3();
  const lerpK = (rate, dt) => 1 - Math.exp(-rate * dt);
  function tick(now) {
    if (!running) { looping = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;

    if (flight) {
      const k = THREE.MathUtils.clamp((now - flight.t0) / flight.dur, 0, 1), e = ease(k);
      cam.pos.copy(flight.pc.getPoint(e));
      cam.look.copy(flight.lc.getPoint(e));
      if (k >= 1) { const r = flight.res; flight = null; r(); }
    } else if (state === "ext" && !reduced) {
      orbitA = 0.5 + Math.sin(t * 0.07) * 0.28;
      const v = extView();
      cam.pos.copy(v.pos); cam.look.copy(v.look);
    }
    // Panel open: shift the picture so the case sits in the free part of the screen
    if (panel.classList.contains("is-open")) {
      const r = panel.getBoundingClientRect();
      if (r.height < innerHeight * 0.8 && r.width > innerWidth * 0.8) { viewShift.tx = 0; viewShift.ty = r.height / 2; }
      else { viewShift.tx = (innerWidth - r.left) / 2; viewShift.ty = 0; }
    } else viewShift.tx = viewShift.ty = 0;
    viewShift.x += (viewShift.tx - viewShift.x) * lerpK(4, dt);
    viewShift.y += (viewShift.ty - viewShift.y) * lerpK(4, dt);
    const w = stage.clientWidth, h = stage.clientHeight;
    if (Math.abs(viewShift.x) > 0.5 || Math.abs(viewShift.y) > 0.5) camera.setViewOffset(w, h, viewShift.x, viewShift.y, w, h);
    else camera.clearViewOffset();

    par.x += (par.tx - par.x) * lerpK(3, dt);
    par.y += (par.ty - par.y) * lerpK(3, dt);
    const amp = state === "ext" ? 1.4 : state === "focus" ? 0.12 : 0.5;
    camera.position.copy(cam.pos);
    camera.lookAt(lookP.copy(cam.look).add(proj.set(par.x * amp, -par.y * amp * 0.5, 0)));

    // Doors
    const dTarget = state === "ext" && churchHover ? 0.5 : doorTarget;
    leaves.forEach(({ pivot, s }) => { pivot.rotation.y += (-s * dTarget - pivot.rotation.y) * lerpK(state === "enter" ? 2.2 : 3, dt); });

    // Inside: fog thins, exposure lifts a touch
    const inK = THREE.MathUtils.clamp((FRONT - 0.2 - camera.position.z) / 1.5, 0, 1);
    scene.fog.near = 34 + inK * 80; scene.fog.far = 150 + inK * 200;
    renderer.toneMappingExposure = 1 + inK * 0.12;

    // Cases: hover glow, the focused model turns slowly on its base
    cases.forEach((c, i) => {
      const target = i === hovered || i === current ? 1 : 0;
      c.hover += (target - c.hover) * lerpK(8, dt);
      c.lamp.material.emissiveIntensity = 0.6 + c.hover * 1.6;
      c.mini.position.y = 1.02 + c.hover * 0.04;
      if (i === current && state === "focus" && !reduced) c.mini.rotation.y += dt * 0.35;
      else c.mini.rotation.y += (c.baseRot - c.mini.rotation.y) * lerpK(2, dt);
    });

    // Dust drifts up and loops
    if (!reduced) {
      const a = dustGeo.attributes.position;
      for (let i = 0; i < DUST; i++) {
        let y = a.getY(i) + dt * 0.05;
        if (y > H - 0.4) y = 0.3;
        a.setY(i, y);
        a.setX(i, a.getX(i) + Math.sin(t * 0.4 + i) * dt * 0.02);
      }
      a.needsUpdate = true;
    }

    // Labels follow their cases (inside only)
    const showLabels = state === "in" || state === "focus";
    labelsEl.classList.toggle("is-on", showLabels);
    if (showLabels) {
      const rw = canvas.clientWidth, rh = canvas.clientHeight;
      cases.forEach((c, i) => {
        c.g.localToWorld(proj.set(0, 2.08, 0));
        proj.project(camera);
        const el = labelEls[i];
        const behind = proj.z > 1;
        el.style.transform = `translate(${((proj.x + 1) / 2 * rw).toFixed(1)}px, ${((1 - proj.y) / 2 * rh).toFixed(1)}px) translate(-50%, -100%)`;
        el.classList.toggle("is-hidden", behind || (state === "focus" && i !== current));
        el.classList.toggle("is-hot", i === hovered || i === current);
      });
    }

    renderer.render(scene, camera);
    if (firstFrame) { firstFrame = false; stage.classList.add("is-ready"); }
    requestAnimationFrame(tick);
  }
  loop();

  return { enter, exit, focus, unfocus, get state() { return state; } };
}

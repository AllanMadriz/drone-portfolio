// Volcanes mirador: the view from the driver's seat of the truck, parked at a lookout over a sea of clouds.
// Across the valley stand the volcanoes of SITE.volcanes; picking one turns the view toward it and opens
// its panel of videos (window.NT, js/naturaleza.js).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Reflector } from "three/addons/objects/Reflector.js";

const { S, $, esc, pad, reduced } = window.AM;
const NT = window.NT;
const items = S.volcanes || [];
const stage = $("[data-mirador]");
const canvas = $("[data-mirador3d]");
const labelsEl = $("[data-m-labels]");

let api = null;
try { api = items.length ? build() : null; } catch (err) { api = null; }
if (!api) stage.classList.add("no-3d");

function build() {
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return null;

  const V3 = THREE.Vector3;
  const lite = matchMedia("(pointer: coarse)").matches || (navigator.deviceMemory || 8) <= 4;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + rnd() * (b - a);
  const sm = THREE.MathUtils.smoothstep;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const FOG = new THREE.Color("#cfd8db");
  scene.background = FOG;
  scene.fog = new THREE.Fog(FOG, 1500, 17000);
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  // ---------- Light & sky ----------
  const SUN = new V3(-0.75, 0.45, 0.2).normalize();
  scene.add(new THREE.HemisphereLight("#e3ecf3", "#4b5a3c", 1.05));
  const sun = new THREE.DirectionalLight("#ffe1b5", 2.7);
  sun.position.copy(SUN).multiplyScalar(100);
  scene.add(sun);
  {
    const g = new THREE.SphereGeometry(19000, 32, 16), p = g.attributes.position, c = [];
    const zen = new THREE.Color("#86abc8"), glow = new THREE.Color("#fbe3bd");
    for (let i = 0; i < p.count; i++) {
      const d = new V3().fromBufferAttribute(p, i).normalize();
      const col = FOG.clone().lerp(zen, sm(d.y, 0.02, 0.55)).lerp(glow, Math.max(0, d.dot(SUN)) ** 8 * 0.6);
      c.push(col.r, col.g, col.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  }

  const std = (color, roughness = 0.8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const vcolor = (g, f) => {
    const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const col = f(p.getX(i), p.getY(i), p.getZ(i)); c.push(col.r, col.g, col.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    return g;
  };

  // ---------- Valley, hillside below the lookout and the sea of clouds ----------
  const BASE = -380;
  const greens = ["#3e6a34", "#4b7a3a", "#36602f", "#5a8442"].map((c) => new THREE.Color(c));
  {
    const g = new THREE.PlaneGeometry(40000, 20000, lite ? 80 : 140, lite ? 40 : 70);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, 70 * Math.sin(x * 0.0021) * Math.cos(z * 0.0017) + 28 * Math.sin(x * 0.009 + z * 0.006));
    }
    vcolor(g, (x, y) => greens[Math.abs(Math.floor(x * 0.006 + y * 0.05)) % 4].clone().multiplyScalar(0.9 + y / 900));
    g.computeVertexNormals();
    mesh(g, std("#ffffff", 1, 0, { vertexColors: true, flatShading: true }), 0, BASE, -9500);
  }
  {
    const g = new THREE.PlaneGeometry(1400, 260, 40, 16);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), t = (z + 130) / 260; // 0 at the far end, 1 at the lookout
      p.setY(i, THREE.MathUtils.lerp(BASE + 60, -1, t ** 2.4) + 6 * Math.sin(x * 0.05) * (1 - t));
    }
    vcolor(g, (x, y) => greens[Math.abs(Math.floor(x * 0.07)) % 4].clone().multiplyScalar(0.75));
    g.computeVertexNormals();
    mesh(g, std("#ffffff", 1, 0, { vertexColors: true, flatShading: true }), 0, 0, -9.5 - 130);
  }
  const blob = new THREE.IcosahedronGeometry(1, 1);
  {
    const n = lite ? 70 : 140, m = new THREE.InstancedMesh(blob, std("#f6f7f7", 1, 0, { flatShading: true }), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(rr(-9000, 9000), BASE + rr(150, 260), rr(-1200, -11000));
      o.scale.set(rr(250, 650), rr(40, 110), rr(160, 400));
      o.rotation.y = rnd() * 3;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    scene.add(m);
  }

  // ---------- The lookout: gravel, wooden railing, bushes, one tree ----------
  const near = new THREE.Group();
  scene.add(near);
  {
    const gravel = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#8e877a"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { g.fillStyle = ["#6f695e", "#a59e90", "#7c766a"][i % 3]; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    });
    gravel.wrapS = gravel.wrapT = THREE.RepeatWrapping;
    gravel.repeat.set(14, 12);
    // Gravel runs from the cliff edge back past the truck, where the dirt road it came in on leaves into the trees
    const ground = mesh(new THREE.PlaneGeometry(60, 50), std("#ffffff", 1, 0, { map: gravel }), 0, 0, 15.5, near);
    ground.rotation.x = -Math.PI / 2;
    const track = mesh(new THREE.PlaneGeometry(4.6, 38), std("#8a6c4b", 1), 0.4, 0.01, 21, near);
    track.rotation.x = -Math.PI / 2;
    const back = [];
    for (let k = 0, tries = 0; k < 26 && tries < 400; tries++) {
      const x = rr(-28, 28), z = rr(9, 42);
      if (Math.abs(x - 0.4) < 4.5) continue;
      back.push([x, z, rr(4.5, 9)]);
      k++;
    }
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.26, 1, 6).translate(0, 0.5, 0), std("#5b4a3a", 0.95), back.length);
    const crowns = new THREE.InstancedMesh(blob, std("#ffffff", 0.9, 0, { flatShading: true }), back.length * 2);
    const ob = new THREE.Object3D();
    back.forEach(([x, z, h], k) => {
      ob.position.set(x, 0, z); ob.scale.set(1, h, 1); ob.rotation.set(0, 0, 0); ob.updateMatrix();
      trunks.setMatrixAt(k, ob.matrix);
      [0, 1].forEach((j) => {
        const r = rr(1.8, 3);
        ob.position.set(x + rr(-1, 1), h + rr(-0.4, 0.8), z + rr(-1, 1)); ob.scale.set(r, r * 0.75, r); ob.rotation.y = rnd() * 3; ob.updateMatrix();
        crowns.setMatrixAt(k * 2 + j, ob.matrix);
        crowns.setColorAt(k * 2 + j, greens[(k + j) % 4]);
      });
    });
    near.add(trunks, crowns);
    const wood = std("#7a5634", 0.9);
    const postG = new THREE.BoxGeometry(0.13, 1.05, 0.13);
    for (let x = -14; x <= 14; x += 1.6) mesh(postG, wood, x, 0.52, -8.6, near);
    [0.98, 0.55].forEach((y) => mesh(new THREE.BoxGeometry(28.4, 0.09, 0.07), wood, 0, y, -8.6, near));
    const leaf = std("#ffffff", 0.9, 0, { flatShading: true });
    const bushes = [[-6.5, -6, 1.3], [-9, -4, 1.7], [-11, -8, 2.2], [7, -7, 1.4], [9.5, -5, 1.9], [12, -8, 2.4]];
    const bm = new THREE.InstancedMesh(blob, leaf, bushes.length + 3), o = new THREE.Object3D();
    bushes.forEach(([x, z, r], i) => {
      o.position.set(x, r * 0.35, z); o.scale.set(r * 1.3, r * 0.8, r); o.updateMatrix();
      bm.setMatrixAt(i, o.matrix); bm.setColorAt(i, greens[i % 4]);
    });
    // Tree on the left framing the view: trunk plus a canopy of three blobs
    mesh(new THREE.CylinderGeometry(0.18, 0.3, 6, 7), std("#5b4a3a", 0.95), -8.2, 3, -9.5, near);
    [[-8.2, 6.4, -9.5, 2.6], [-7, 5.6, -10.2, 2.1], [-9.4, 5.8, -8.8, 2.2]].forEach(([x, y, z, r], k) => {
      o.position.set(x, y, z); o.scale.set(r, r * 0.75, r); o.updateMatrix();
      bm.setMatrixAt(bushes.length + k, o.matrix); bm.setColorAt(bushes.length + k, greens[(k + 1) % 4]);
    });
    near.add(bm);
  }

  // ---------- Volcanoes ----------
  const CAM = new V3(-0.3, 1.3, 0.34);
  const n = items.length;
  const DIST = [5600, 7800, 6400, 5000, 7200, 6000, 8600, 6900];
  const vcol = { forest: new THREE.Color("#46733a"), scrub: new THREE.Color("#71703f"), rock: new THREE.Color("#7f766a"), ash: new THREE.Color("#8d8a86"), pit: new THREE.Color("#4e4842") };
  const lathe = (H, R, rim, p, crater, segs) => {
    const pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector2(rim + (R - rim) * (1 - t) ** p, H * t)); }
    pts.push(new THREE.Vector2(rim * 0.72, H - crater), new THREE.Vector2(0.01, H - crater));
    return new THREE.LatheGeometry(pts, segs);
  };
  const volcanoes = items.map((it, i) => {
    const alt = parseFloat(it.altura) || 2000;
    const H = 700 + (alt - 1600) * 0.55;
    const forma = it.forma || "ancho";
    const P = { cono: [1.15, 0.05, 2.1, 0.02], ancho: [1.7, 0.13, 1.4, 0.03], crater: [1.5, 0.28, 1.6, 0.08], cordillera: [1.6, 0.12, 1.5, 0.03] }[forma] || [1.7, 0.13, 1.4, 0.03];
    const g = lathe(H, H * P[0], H * P[1], P[2], H * P[3], lite ? 30 : 44);
    // Gullies down the flanks and a little asymmetry, so each cone has its own silhouette
    const ph = rr(0, 6), sx = rr(0.85, 1.15), pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), t = y / H, a = Math.atan2(z, x);
      const f = 1 + (0.06 * Math.sin(a * 9 + ph) + 0.035 * Math.sin(a * 23 + ph * 2)) * (1 - t * 0.6);
      pos.setXYZ(k, x * f * sx, y, z * f);
    }
    const barren = it.humo ? 0.55 : 0.72;
    vcolor(g, (x, y, z) => {
      const t = y / H;
      const c = t < 0.4 ? vcol.forest.clone().lerp(vcol.scrub, sm(t, 0.25, 0.4)) : t < barren ? vcol.scrub.clone().lerp(vcol.rock, sm(t, 0.4, barren)) : (it.humo ? vcol.ash : vcol.rock).clone();
      if (t > 0.9 && Math.hypot(x, z) < H * P[1] * 0.9) c.copy(vcol.pit);
      return c.multiplyScalar(0.92 + 0.16 * Math.sin(x * 0.02 + y * 0.03));
    });
    g.computeVertexNormals();
    const mat = std("#ffffff", 0.95, 0, { vertexColors: true, flatShading: true, emissive: "#fff3dd", emissiveIntensity: 0 });
    const a = THREE.MathUtils.lerp(-0.38, 0.66, n > 1 ? i / (n - 1) : 0.5);
    const d = DIST[i % DIST.length];
    const group = new THREE.Group();
    group.position.set(CAM.x + Math.sin(a) * d, BASE, -Math.cos(a) * d);
    const main = mesh(g, mat, 0, 0, 0, group);
    main.userData.index = i;
    const parts = [main];
    if (forma === "cordillera") {
      [[-0.9, 0.62], [0.85, 0.5]].forEach(([dx, s]) => {
        const sg = lathe(H * s, H * s * 2.2, H * s * 0.1, 1.4, H * s * 0.02, lite ? 22 : 30);
        vcolor(sg, (x, y) => vcol.forest.clone().lerp(vcol.scrub, sm(y / (H * s), 0.3, 0.8)));
        sg.computeVertexNormals();
        const m = mesh(sg, mat, dx * H, 0, rr(-0.2, 0.3) * H, group);
        m.userData.index = i;
        parts.push(m);
      });
    }
    scene.add(group);
    // Fumarole: a few puffs drifting up and away with the wind
    const puffs = it.humo ? Array.from({ length: 6 }, (_, k) => {
      const m = mesh(blob, new THREE.MeshStandardMaterial({ color: "#f1f0ec", roughness: 1, transparent: true, opacity: 0, depthWrite: false, flatShading: true }), 0, H, 0, group);
      return { m, t: k / 6 };
    }) : [];
    return { i, a, d, H, group, mat, parts, puffs, top: new V3(group.position.x, BASE + H + 30, group.position.z) };
  });
  const pickables = volcanoes.flatMap((v) => v.parts);

  // ---------- The truck from the driver's seat ----------
  const car = new THREE.Group();
  scene.add(car);
  const dash = std("#1d1d1f", 0.75), trim = std("#2a2a2c", 0.7), pad_ = std("#262628", 0.85);
  const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);
  const strut = (a, b, w, mat) => {
    const dir = new V3().subVectors(b, a);
    const m = mesh(new THREE.BoxGeometry(dir.length(), w, w * 0.8), mat, 0, 0, 0, car);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new V3(1, 0, 0), dir.normalize());
    return m;
  };
  // Hood: a gently domed, tapering panel that falls away at the edges
  {
    const g = new THREE.PlaneGeometry(1.72, 2.0, 16, 12);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), t = (1 - z) / 2; // 0 at the windshield, 1 at the nose
      const e = Math.abs(x) / 0.86;
      p.setXYZ(i, x * (1 - 0.08 * t), 1.03 - 0.07 * t - 0.09 * e ** 4 + 0.025 * Math.max(0, 1 - (x / 0.45) ** 2) * (1 - t * 0.4), z);
    }
    g.computeVertexNormals();
    // Seen at a grazing angle the clearcoat mirrors the dark room env, so the hood gets a softer finish
    mesh(g, std("#7a7f84", 0.42, 0.3, { envMap: env, envMapIntensity: 0.5 }), 0, 0, -1.95, car);
    [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.55, 0.012, 0.02), std("#111", 0.6), s * 0.28 - 0.05, 1.04, -1.0, car).rotation.y = s * 0.08);
  }
  // Dashboard, instrument hood with two glowing dials, centre screen, vents
  mesh(rbox(1.74, 0.3, 0.5, 0.08), dash, 0, 0.84, -0.88, car);
  mesh(rbox(1.7, 0.05, 0.42, 0.02), pad_, 0, 0.995, -0.9, car);
  mesh(new THREE.BoxGeometry(1.2, 0.006, 0.035), std("#0c0c0d"), 0, 1.022, -1.04, car);
  mesh(rbox(0.46, 0.09, 0.22, 0.04), dash, -0.37, 1.04, -0.7, car);
  const dial = canvasTex(128, 128, (g, w) => {
    g.fillStyle = "#05070a"; g.fillRect(0, 0, w, w);
    g.strokeStyle = "#cfe3ff"; g.lineWidth = 3;
    g.beginPath(); g.arc(64, 64, 52, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.75 + k * 0.15); g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); g.stroke(); }
    g.strokeStyle = "#ff8a3d"; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(Math.PI * 0.85) * 40, 64 + Math.sin(Math.PI * 0.85) * 40); g.stroke();
  });
  const dialMat = new THREE.MeshBasicMaterial({ map: dial });
  [-0.44, -0.3].forEach((x) => mesh(new THREE.CircleGeometry(0.055, 32), dialMat, x, 0.975, -0.6, car));
  const screen = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = "#0b1622"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(140,190,255,0.35)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(20, 130); g.bezierCurveTo(80, 60, 150, 140, 236, 40); g.stroke();
    g.fillStyle = "#ff9f43"; g.beginPath(); g.arc(236, 40, 6, 0, 7); g.fill();
    g.fillStyle = "#cfe3ff"; g.font = "600 18px monospace"; g.fillText("MIRADOR", 20, 34);
    g.font = "14px monospace"; g.fillText("N ↑  P  0 km/h", 20, 56);
  });
  const scr = mesh(new THREE.PlaneGeometry(0.25, 0.155), new THREE.MeshBasicMaterial({ map: screen }), 0.04, 0.985, -0.665, car);
  scr.rotation.x = -0.3;
  [-0.1, 0.18].forEach((x) => mesh(rbox(0.1, 0.05, 0.03, 0.01), trim, x, 0.89, -0.63, car));
  // Steering wheel (no badge): rim, three spokes, hub and column
  {
    const wheel = new THREE.Group();
    wheel.position.set(-0.37, 0.9, -0.46);
    wheel.rotation.x = 0.38;
    car.add(wheel);
    const leather = std("#121212", 0.6);
    mesh(new THREE.TorusGeometry(0.185, 0.026, 12, 44), leather, 0, 0, 0, wheel);
    mesh(rbox(0.13, 0.11, 0.06, 0.03), leather, 0, -0.01, 0, wheel);
    [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.12, 0.03, 0.025), trim, s * 0.11, 0, 0, wheel));
    mesh(new THREE.BoxGeometry(0.03, 0.1, 0.025), trim, 0, -0.12, 0, wheel);
    mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 10), dash, 0, -0.05, -0.15, wheel).rotation.x = Math.PI / 2;
  }
  // Windshield frame: A-pillars, top trim, roof header, sun visors; door sills
  const lining = std("#4a4843", 0.9);
  [-1, 1].forEach((s) => {
    strut(new V3(s * 0.76, 0.99, -0.84), new V3(s * 0.66, 1.62, -0.22), 0.1, trim);
    mesh(new THREE.BoxGeometry(0.1, 0.32, 1.4), trim, s * 0.83, 0.86, -0.1, car);
    mesh(rbox(0.55, 0.025, 0.2, 0.01), lining, s * 0.36, 1.65, -0.02, car);
  });
  mesh(new THREE.BoxGeometry(1.36, 0.06, 0.08), trim, 0, 1.615, -0.23, car);
  mesh(rbox(1.5, 0.08, 0.32, 0.03), lining, 0, 1.68, 0.02, car);
  mesh(new THREE.BoxGeometry(1.5, 0.04, 1.6), lining, 0, 1.7, 0.85, car);

  // What the mirrors see behind the driver: seats, the cab's back wall and rear window, the truck's flanks and bed
  const seat = std("#232325", 0.85);
  [-0.37, 0.37].forEach((x) => {
    mesh(rbox(0.5, 0.62, 0.14, 0.06), seat, x, 1.0, 0.68, car);
    mesh(rbox(0.26, 0.18, 0.12, 0.05), seat, x, 1.44, 0.7, car);
  });
  mesh(rbox(1.42, 0.55, 0.16, 0.06), seat, 0, 0.98, 1.42, car);
  [-0.42, 0, 0.42].forEach((x) => mesh(rbox(0.22, 0.14, 0.1, 0.04), seat, x, 1.32, 1.45, car));
  mesh(new THREE.BoxGeometry(1.6, 0.5, 0.06), trim, 0, 0.95, 1.62, car);
  mesh(new THREE.BoxGeometry(1.6, 0.14, 0.06), lining, 0, 1.63, 1.62, car);
  [-1, 1].forEach((s) => mesh(new THREE.BoxGeometry(0.17, 0.42, 0.06), trim, s * 0.72, 1.39, 1.62, car));
  const body = std("#757a7f", 0.38, 0.45, { envMap: env, envMapIntensity: 0.8 });
  [-1, 1].forEach((s) => mesh(rbox(0.06, 0.5, 3.8, 0.025), body, s * 0.95, 0.76, 0.95, car));
  mesh(new THREE.BoxGeometry(1.8, 0.04, 1.2), std("#232425", 0.9), 0, 0.62, 2.25, car);
  mesh(rbox(1.86, 0.62, 0.07, 0.025), body, 0, 0.88, 2.85, car);

  // Mirrors: real planar reflections in rounded glass, each turned the way a driver sets it
  // (halfway between "toward my eyes" and "straight behind")
  const roundRect = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const housing = std("#1e1f21", 0.4, 0.25, { envMap: env, envMapIntensity: 0.7 });
  const mirror = (pos, w, h, behind, texW) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    car.add(g);
    const n = new V3().subVectors(CAM, pos).normalize().add(behind.normalize()).normalize();
    g.lookAt(pos.clone().add(n));
    mesh(new RoundedBoxGeometry(w + 0.03, h + 0.03, 0.09, 4, Math.min(w, h) * 0.3), housing, 0, 0, -0.05, g);
    const glassMesh = new Reflector(new THREE.ShapeGeometry(roundRect(w, h, Math.min(w, h) * 0.25), 6), {
      clipBias: 0.003, textureWidth: texW, textureHeight: Math.round((texW * h) / w), color: 0xb4bcc2
    });
    glassMesh.position.z = 0.003;
    g.add(glassMesh);
    return g;
  };
  const sideTex = lite ? 200 : 320;
  [-1, 1].forEach((s) => {
    mirror(new V3(s * 1.0, 1.1, -0.62), 0.21, 0.14, new V3(s * 0.04, -0.07, 1), sideTex);
    mesh(new THREE.BoxGeometry(0.12, 0.035, 0.05), housing, s * 0.9, 1.04, -0.68, car);
  });
  mirror(new V3(0.06, 1.53, -0.3), 0.25, 0.075, new V3(0, -0.05, 1), lite ? 320 : 512);
  strut(new V3(0.06, 1.6, -0.24), new V3(0.06, 1.57, -0.29), 0.024, trim);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 21000);
  camera.rotation.order = "YXZ";
  camera.position.copy(CAM);
  car.add(camera);

  // ---------- Labels over the summits ----------
  labelsEl.innerHTML = items.map((it, i) => `
    <button type="button" class="vlabel is-hidden" data-vl="${i}" aria-label="Ver ${esc(it.nombre)}">
      <b>${pad(i + 1)}</b><span>${esc(it.nombre)}</span><em>${esc(it.altura || it.nombre)}</em>
    </button>`).join("");
  const labelEls = [...labelsEl.querySelectorAll("[data-vl]")];
  let hovered = -1, focused = -1;
  labelEls.forEach((b) => {
    b.addEventListener("click", () => NT.open("volcanes", Number(b.dataset.vl)));
    b.addEventListener("pointerenter", () => (hovered = Number(b.dataset.vl)));
    b.addEventListener("pointerleave", () => (hovered = -1));
  });

  // ---------- View: head turn, drag on touch, focus a volcano ----------
  const BASE_YAW = -0.13, BASE_PITCH = 0.05;
  const view = { yaw: BASE_YAW, pitch: BASE_PITCH, fov: 55, offX: 0, offY: 0 };
  const aim = { x: 0, y: 0 };
  let drag = 0, fovBase = 55;
  const target = () => {
    if (focused >= 0) {
      const v = volcanoes[focused];
      return { yaw: -v.a, pitch: Math.atan2(BASE + v.H * 0.55 - CAM.y, v.d) - 0.03, fov: THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan((v.H * 1.1) / v.d)), 30, 40) };
    }
    return { yaw: BASE_YAW + drag - aim.x * 0.2, pitch: BASE_PITCH - aim.y * 0.05, fov: fovBase };
  };
  const portrait = () => canvas.clientHeight > canvas.clientWidth * 1.1;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fovBase = portrait() ? 70 : 55;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.index : -1;
  };
  let downX = null, moved = 0;
  canvas.addEventListener("pointerdown", (e) => { downX = e.clientX; moved = 0; });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      const r = canvas.getBoundingClientRect();
      aim.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      aim.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      hovered = pick(e);
      canvas.style.cursor = hovered >= 0 ? "pointer" : "";
    } else if (downX !== null && focused < 0) {
      // Touch: drag sideways to look along the range
      const dx = e.clientX - downX;
      downX = e.clientX;
      moved += Math.abs(dx);
      drag = THREE.MathUtils.clamp(drag + dx * 0.004, -0.55, 0.75);
    }
  });
  addEventListener("pointerup", () => (downX = null));
  canvas.addEventListener("pointerleave", () => { hovered = -1; aim.x = aim.y = 0; });
  canvas.addEventListener("click", (e) => {
    if (moved > 8) return;
    const i = pick(e);
    if (i >= 0) NT.open("volcanes", i);
  });

  NT.onOpen = (key, i) => {
    if (key !== "volcanes") return;
    focused = i;
    stage.classList.add("is-focused");
  };
  NT.onClose = (key) => {
    if (key !== "volcanes") return;
    focused = -1;
    stage.classList.remove("is-focused");
  };

  // Arriving from the route: the lookout rolls in and the truck settles on its brakes
  let arrive = -1;
  document.addEventListener("nt:arrive", (e) => { if (e.detail === "volcanes" && !reduced) arrive = 0; });

  // ---------- Loop ----------
  const tmp = new V3();
  let last = performance.now(), time = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const r = stage.getBoundingClientRect();
    if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) <= 0) return;
    time += dt;

    if (arrive >= 0) {
      arrive += dt;
      const k = Math.min(1, arrive / 1.3), e = 1 - (1 - k) ** 3;
      near.position.z = -3.2 * (1 - e);
      car.rotation.x = -Math.sin(Math.min(1, arrive / 1.6) * Math.PI) * 0.012 * (1 - k * 0.5);
      if (arrive > 1.6) { arrive = -1; near.position.z = 0; car.rotation.x = 0; }
    }

    const t = target();
    const damp = reduced ? 1 : 1 - Math.exp(-dt * (focused >= 0 ? 2.6 : 3));
    view.yaw += (t.yaw - view.yaw) * damp;
    view.pitch += (t.pitch - view.pitch) * damp;
    view.fov += (t.fov - view.fov) * damp;
    // With the panel open, keep the volcano in the free part of the screen (left of the panel / above the sheet)
    const w = r.width, h = r.height, open = focused >= 0;
    const wantX = open && !portrait() ? Math.min(430, w * 0.4) / 2 : 0, wantY = open && portrait() ? h * 0.22 : 0;
    view.offX += (wantX - view.offX) * damp;
    view.offY += (wantY - view.offY) * damp;
    camera.rotation.set(view.pitch, view.yaw, 0);
    camera.fov = view.fov;
    if (view.offX > 0.5 || view.offY > 0.5) camera.setViewOffset(w, h, view.offX, view.offY, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    volcanoes.forEach((v) => {
      const want = v.i === focused ? 0.18 : v.i === hovered ? 0.12 : 0;
      v.mat.emissiveIntensity += (want - v.mat.emissiveIntensity) * Math.min(1, dt * 8);
      v.puffs.forEach((p) => {
        p.t = (p.t + dt * (reduced ? 0 : 0.045)) % 1;
        const s = v.H * (0.05 + p.t * 0.16);
        p.m.position.set(p.t * v.H * 0.5, v.H * (0.97 + p.t * 0.55), -p.t * v.H * 0.15);
        p.m.scale.set(s * 1.3, s * 0.8, s);
        p.m.material.opacity = 0.75 * Math.sin(Math.PI * p.t);
      });
    });

    camera.updateMatrixWorld();
    labelEls.forEach((el, i) => {
      tmp.copy(volcanoes[i].top).project(camera);
      const hidden = tmp.z > 1 || Math.abs(tmp.x) > 1.05 || (open && i !== focused);
      el.classList.toggle("is-hidden", hidden);
      el.classList.toggle("is-hot", i === hovered || i === focused);
      if (!hidden) el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%, calc(-100% - 14px))`;
    });
    renderer.render(scene, camera);
  });
  return { renderer };
}

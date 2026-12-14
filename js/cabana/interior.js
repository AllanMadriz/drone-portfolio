import "./outline.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, R, RB, TAU, TX, camera, canvasTex, game, mesh, pick, rr, strokes } from "./core.js";
import { segDist } from "./layout.js";
import { church } from "./church.js";
import { P } from "./hero.js";
import { cat } from "./cat.js";
import { stainM } from "./interior-church.js";
import { right } from "./controls.js";
import { say } from "./speech.js";
import { sndAt } from "./sound.js";
import { isNight, lerp, nightK } from "./daynight.js";

// ---------- cabin interior: two floors, shown one at a time as a cut-away dollhouse ----------
const interior = new THREE.Scene();
interior.background = new THREE.Color("#120c08");
const iHemi = new THREE.HemisphereLight("#ffe8c8", "#3a2818", 1.0); interior.add(iHemi);
const iSun = new THREE.DirectionalLight("#ffe0b8", .8); iSun.position.set(-7, 14, 9); iSun.castShadow = true;
iSun.shadow.mapSize.set(2048, 2048); Object.assign(iSun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); iSun.shadow.bias = -0.0005; iSun.shadow.normalBias = .03;
interior.add(iSun);
const IW2 = 6, ID2 = 4.5, WALL_H = 3.0;
// half-size of each floor: the ground floor is roomier than the office floor for now
const IB = [[9, 6.5], [IW2, ID2], [6.6, 9.5], [4, 4]];
const floors = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()]; floors.forEach((f) => interior.add(f));
const inRects = [[], [], [], []], inSegs = [[], [], [], []], inWalls = [[], [], [], []], inLights = [], spots = [], ISEATS = [];
let curFloor = 0;
const logWallTex = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const y = i * 32, gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "#a87e56"); gr.addColorStop(.5, "#c89c70"); gr.addColorStop(1, "#7e5838"); g.fillStyle = gr; g.fillRect(0, y, w, 32); g.fillStyle = "rgba(40,24,12,.85)"; g.fillRect(0, y + 30, w, 3); } strokes(g, w, h, 160, ["#8e6644", "#b88c62"], 60, 2, 0, .04, .5); });
const wallM = Mt(logWallTex), windowM = M("#9fc8e8", { emissive: "#9fc8e8", emissiveIntensity: .8 });
const dayWin = new THREE.Color("#a8d0ec"), nightWin = new THREE.Color("#1c2a44");
const floorTex = TX.plank.clone(); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 4); floorTex.needsUpdate = true;
const floorM = Mt(floorTex, "#e8d0b4"), wallGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
const woodM = (c) => Mt(TX.wood, c);
function box(p, w, h, d, x, y, z, m, ry = 0, r = 0.04) {
  const rad = Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002);
  const o = mesh(rad > 0.005 ? RB(w, h, d, rad) : G.box, m, x, y, z, p);
  if (rad <= 0.005) o.scale.set(w, h, d);
  o.rotation.y = ry; return o;
}
const solid = (f, x, z, w, d) => inRects[f].push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
function wall(f, ax, az, bx, bz, ext, wins = [], wm = wallM, glass = windowM, wh = WALL_H) {
  const len = Math.hypot(bx - ax, bz - az), g = new THREE.Group();
  g.position.set((ax + bx) / 2, 0, (az + bz) / 2); g.rotation.y = -Math.atan2(bz - az, bx - ax); floors[f].add(g);
  mesh(wallGeo, wm, 0, 0, 0, g).scale.set(len + .25, wh, .25);
  for (const [u, y, w, h] of wins) {
    mesh(G.box, M("#5a3e26"), u, y, 0, g).scale.set(w + .18, h + .18, .3);
    mesh(G.box, glass, u, y, 0, g, false).scale.set(w, h, .34);
    mesh(G.box, M("#5a3e26"), u, y, 0, g, false).scale.set(.06, h, .36); mesh(G.box, M("#5a3e26"), u, y, 0, g, false).scale.set(w, .06, .36);
  }
  let nx = -(bz - az) / len, nz = (bx - ax) / len;
  if (nx * g.position.x + nz * g.position.z < 0) { nx = -nx; nz = -nz; }
  inWalls[f].push({ g, ax, az, bx, bz, ext, nx, nz, k: 1 });
  inSegs[f].push({ ax, az, bx, bz, r: .15 });
}
function lamp(f, x, z, color = "#ffd49a", base = 4, dist = 9) {
  // no ceiling is drawn, so only the light itself is placed
  const L = new THREE.PointLight(color, base, dist, 2); L.position.set(x, 2.1, z); interior.add(L); inLights.push({ L, base, f });
}
// you stand up in front of the seat, or behind it when something sits in front (sofa, desk)
function seat(f, x, z, y, rot, label, lines, onSit, back = false) { const s = back ? -1.2 : 1.05; ISEATS.push({ f, x, z, y, rot, ox: Math.sin(rot) * s, oz: Math.cos(rot) * s, label, lines, onSit }); }
// the figure is ~1.2 wide and its hips sit 0.41 above its feet, so seats are sized to it:
// 1.4 of cushion per person, cushion top at 0.52 → SIT_Y puts the shorts on the cushion
const SIT_Y = 0.09, SEAT_D = 1.2;
const local = (x, z, rot, lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
function couch(F, x, z, rot, col, L) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; F.add(g);
  const m = M(col), cush = M(new THREE.Color(col).offsetHSL(0, -.05, .07).getStyle()), D = SEAT_D, inner = L - .52;
  box(g, L, .38, D, 0, .19, 0, m, 0, .12); box(g, L, 1.1, .32, 0, .55, -D / 2 + .16, m, 0, .14);
  for (const sx of [-L / 2 + .13, L / 2 - .13]) box(g, .26, .72, D, sx, .36, 0, m, 0, .11);
  const n = Math.max(1, Math.round(inner / 1.4));
  for (let i = 0; i < n; i++) {
    const cx = -inner / 2 + (i + .5) * inner / n, cw = inner / n - .05;
    box(g, cw, .14, D - .37, cx, .45, .135, cush, 0, .06);
    box(g, cw, .55, .12, cx, .8, -D / 2 + .38, cush, 0, .05);
  }
  return { g, n, inner };
}
// a couch plus one sit spot per cushion; back = stand up behind it (something sits in front)
function sofa(f, x, z, rot, col, label, lines, L = 3.4, back = false, onSit = null) {
  const c = couch(floors[f], x, z, rot, col, L);
  for (let i = 0; i < c.n; i++) { const [sx, sz] = local(x, z, rot, -c.inner / 2 + (i + .5) * c.inner / c.n, .12); seat(f, sx, sz, SIT_Y, rot, label, lines, onSit, back); }
  const a = Math.abs(Math.sin(rot)) > .7; solid(f, x, z, a ? SEAT_D : L, a ? L : SEAT_D);
  return c.g;
}
const armchair = (f, x, z, rot, col, label, lines) => sofa(f, x, z, rot, col, label, lines, 1.8);
function plant(F, x, z, s = 1) {
  mesh(new THREE.CylinderGeometry(.22, .17, .4, 12), M("#a8583a"), x, .2 * s, z, F).scale.setScalar(s);
  for (const [dx, dy, dz, r] of [[0, .62, 0, .3], [.15, .5, .08, .22], [-.13, .52, -.05, .22]]) mesh(new THREE.IcosahedronGeometry(1, 1), M("#4f7a3e"), x + dx * s, dy * s, z + dz * s, F).scale.setScalar(r * s);
}
function frame(F, x, y, z, ry, w, h, tex) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; F.add(g);
  box(g, w + .1, h + .1, .05, 0, 0, 0, M("#3a2818"), 0, 0);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), Mt(tex)); p.position.z = .03; g.add(p);
  return g;
}
// painted textures for posters, comics, screens, rugs and blankets
function coverTex(bg, title, sub, kind) {
  return canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,.16)"; for (let y = 6; y < h; y += 10) for (let x = (y / 10 % 2) * 5; x < w; x += 10) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
    g.fillStyle = "#ffe14d"; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 70 : 110; g.lineTo(128 + Math.cos(a) * r, 210 + Math.sin(a) * r * .8); } g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = "#111"; g.stroke();
    g.fillStyle = "#1a1a1a";
    if (kind === "drone") { g.fillRect(100, 200, 56, 18); for (const [x, y] of [[80, 190], [176, 190], [80, 230], [176, 230]]) { g.fillRect(x - 22, y - 3, 44, 6); } g.fillRect(118, 218, 20, 10); }
    else if (kind === "cat") { g.beginPath(); g.ellipse(128, 225, 46, 40, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(90, 200); g.lineTo(98, 160); g.lineTo(115, 190); g.moveTo(166, 200); g.lineTo(158, 160); g.lineTo(141, 190); g.fill(); g.fillStyle = "#8ad05a"; g.beginPath(); g.arc(112, 220, 7, 0, TAU); g.arc(144, 220, 7, 0, TAU); g.fill(); }
    else if (kind === "zombie") { g.fillRect(104, 170, 48, 50); g.fillRect(96, 220, 64, 70); g.fillRect(60, 230, 40, 14); g.fillRect(156, 230, 40, 14); g.fillStyle = "#c8ff6a"; g.fillRect(114, 186, 9, 9); g.fillRect(134, 186, 9, 9); }
    else { g.beginPath(); g.ellipse(128, 215, 46, 62, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(112, 200, 12, 0, TAU); g.arc(144, 200, 12, 0, TAU); g.fill(); g.fillStyle = "#111"; g.fillRect(124, 198, 8, 3); }
    g.fillStyle = "#111"; g.fillRect(0, 0, w, 74);
    g.font = "900 34px Impact, Arial Black, sans-serif"; g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = "#111";
    g.fillStyle = "#fff"; g.fillText(title, 128, 44);
    g.font = "700 18px Arial, sans-serif"; g.fillStyle = "#ffe14d"; g.fillText(sub, 128, 66);
    g.lineWidth = 8; g.strokeStyle = "#111"; g.strokeRect(0, 0, w, h);
  });
}
const COVERS = [coverTex("#d8402a", "DRON-MAN", "#1 · ¡Despegue!", "drone"), coverTex("#2a6ad8", "LILY", "La gata atigrada", "cat"), coverTex("#3a7a3a", "ZOMBIS", "del bosque", "zombie"), coverTex("#6a3ab8", "EL BARBUDO", "fantasma", "ghost")];
const rugTex = canvasTex(256, 256, (g, w, h) => { const cols = ["#8a3a2a", "#c8823a", "#e8c070", "#5a6a3a", "#8a3a2a", "#3a2a1e"]; cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(128, 128, 128 - i * 20, 128 - i * 20, 0, 0, TAU); g.fill(); }); g.strokeStyle = "#e8c070"; g.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.moveTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60); g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.stroke(); } });
const plaidTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#2a4a7a"; g.fillRect(0, 0, w, h); g.globalAlpha = .5; g.fillStyle = "#c8402a"; for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 20, 0, 18, h); g.fillRect(0, i * 64 + 20, w, 18); } g.fillStyle = "#e8d8b0"; for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 46, 0, 4, h); g.fillRect(0, i * 64 + 46, w, 4); } g.globalAlpha = 1; });
const tileTex = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#e8e4da" : "#5a9aa0"; g.fillRect(x * 32, y * 32, 32, 32); } g.strokeStyle = "rgba(0,0,0,.25)"; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
const editTex = canvasTex(512, 300, (g, w, h) => {
  g.fillStyle = "#1c1e24"; g.fillRect(0, 0, w, h);
  const sky = g.createLinearGradient(0, 10, 0, 170); sky.addColorStop(0, "#f2a65a"); sky.addColorStop(1, "#7ab0d8"); g.fillStyle = sky; g.fillRect(110, 10, 290, 160);
  g.fillStyle = "#3a5a3a"; g.beginPath(); g.moveTo(110, 170); g.lineTo(180, 90); g.lineTo(240, 140); g.lineTo(300, 70); g.lineTo(400, 170); g.fill();
  g.fillStyle = "#2a2c34"; g.fillRect(10, 10, 90, 160); g.fillRect(410, 10, 92, 160);
  const clips = ["#d8823a", "#4a8ad8", "#5aa85a", "#c84a6a", "#8a6ad8"];
  for (let t = 0; t < 4; t++) { g.fillStyle = "#2a2c34"; g.fillRect(10, 185 + t * 26, 492, 20); for (let x = 20; x < 490;) { const cw = 30 + Math.random() * 80; g.fillStyle = clips[(t + x) % 5 | 0]; g.fillRect(x, 187 + t * 26, Math.min(cw, 490 - x), 16); x += cw + 6; } }
  g.fillStyle = "#ff4a3a"; g.fillRect(250, 180, 3, 110);
});
const codeTex = canvasTex(512, 300, (g, w, h) => { g.fillStyle = "#14161c"; g.fillRect(0, 0, w, h); for (let y = 16; y < h; y += 16) { let x = 14 + (Math.random() * 3 | 0) * 18; while (x < w - 40) { const cw = 20 + Math.random() * 70; g.fillStyle = pick(["#c678dd", "#61afef", "#98c379", "#e5c07b", "#abb2bf"]); g.fillRect(x, y, cw, 7); x += cw + 10; if (Math.random() < .25) break; } } });
const gameTex = canvasTex(512, 300, (g, w, h) => {
  g.fillStyle = "#5ab0f0"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; for (const [x, y] of [[80, 50], [300, 40], [420, 80]]) { g.fillRect(x, y, 60, 18); g.fillRect(x + 12, y - 12, 36, 12); }
  g.fillStyle = "#4a9a3a"; g.fillRect(0, 230, w, 70); g.fillStyle = "#8a5a2a"; g.fillRect(0, 250, w, 50);
  for (let x = 0; x < w; x += 32) { g.fillStyle = "#3a8a2a"; g.fillRect(x, 226, 30, 8); }
  g.fillStyle = "#c8782a"; for (const x of [200, 232, 264]) g.fillRect(x, 140, 30, 30); g.fillStyle = "#ffd84a"; g.fillRect(232, 140, 30, 30); g.fillStyle = "#8a4a1a"; g.font = "bold 24px monospace"; g.fillText("?", 240, 164);
  g.fillStyle = "#d84a3a"; g.fillRect(120, 186, 26, 22); g.fillStyle = "#f0c8a0"; g.fillRect(122, 170, 22, 18); g.fillStyle = "#4a3020"; g.fillRect(118, 166, 30, 8); g.fillStyle = "#2a4a8a"; g.fillRect(120, 208, 26, 20);
  g.fillStyle = "#4a8a3a"; g.beginPath(); g.arc(400, 200, 34, Math.PI, 0); g.fill(); g.fillRect(366, 200, 68, 30);
  g.fillStyle = "#ffe14d"; for (const x of [300, 330, 360]) { g.beginPath(); g.ellipse(x, 110, 8, 12, 0, 0, TAU); g.fill(); }
  g.fillStyle = "#fff"; g.font = "bold 20px monospace"; g.fillText("x 07   ★ 3   1-1", 16, 28);
});
const comicCols = ["#d8402a", "#2a6ad8", "#e8c040", "#3a9a4a", "#8a4ad8", "#e86a2a", "#1a1a1a", "#f0f0f0", "#d83a8a"];
const rgbM = M("#ff00aa", { emissive: "#ff00aa", emissiveIntensity: 2 });

function setFloor(f) { curFloor = f; floors.forEach((g, i) => { g.visible = i === f; }); interior.background.set(f === 2 ? "#07080b" : f === 3 ? "#0c1016" : "#120c08"); }
function blockedIn(x, z, r = .35) {
  const [bw, bd] = IB[curFloor]; if (Math.abs(x) > bw - .2 - r || Math.abs(z) > bd - .2 - r) return true;
  for (const q of inRects[curFloor]) if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return true;
  for (const w of inSegs[curFloor]) if (segDist(x, z, w.ax, w.az, w.bx, w.bz) < w.r + r) return true;
  return false;
}
function segCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-6) return false;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}
// every 12-25 s the basement lid lifts a crack, two eyes look around, blink, and it slams shut
function updateHatch(dt, time) {
  const h = game.hatchFx; if (!h) return;
  if (curFloor !== 0) { h.on = 0; h.t = Math.max(h.t, 4); }
  if (h.on === 0) { h.t -= dt; if (h.t < 0) { h.on = 3.2; sndAt("growl", h.x, h.z); if (Math.hypot(P.x - h.x, P.z - h.z) < 5 && R() < .6) say(pick(["…¿Hay alguien ahí abajo?", "Juro que algo me miró.", "Lily… ¿viste eso?"]), 2.4); } }
  else { h.on = Math.max(0, h.on - dt); if (h.on === 0) h.t = rr(12, 25); }
  const k = h.on > 0 ? Math.min(1, (3.2 - h.on) * 4, h.on * 5) : 0;
  h.lid.rotation.x = -.22 * k + (h.on > 0 && h.on < .2 ? Math.sin(time * 60) * .02 : 0);
  h.eyes.visible = k > .5;
  h.eyes.position.x = Math.sin(time * 1.7) * .18;
  h.eyes.scale.y = (time % 1.3) < .1 ? .15 : 1;
  h.glow.emissiveIntensity = 1.6 + k * 2;
}
function updateInterior(dt, time) {
  if (!P.inside) return;
  updateHatch(dt, time);
  iHemi.intensity = lerp(1.15, .5, nightK); iSun.intensity = lerp(.9, .12, nightK);
  // the nave stays dim, but every bolt outside lights it up through the stained glass
  if (curFloor === 2) { const f = church.f > .55 ? 1 : church.f > .4 ? .1 : church.f; iHemi.intensity = .62 + f * 1.4; iSun.intensity = .22 + f * .8; stainM.emissiveIntensity = 1 + f * 3; }
  windowM.color.lerpColors(dayWin, nightWin, nightK); windowM.emissive.copy(windowM.color);
  for (const l of inLights) {
    if (l.f !== curFloor) { l.L.intensity = 0; continue; }
    let k = l.always ? 1 : lerp(.55, 1, nightK);
    if (l.flick) k *= .8 + Math.sin(time * 9) * .1 + Math.random() * .1;
    l.L.intensity = l.base * k;
    if (l.rgb) { l.L.color.setHSL((time * .15) % 1, .9, .55); rgbM.emissive.copy(l.L.color); rgbM.color.copy(l.L.color); }
  }
  // lower any wall that sits between the camera and you
  for (const w of inWalls[curFloor]) {
    const cx = w.g.position.x, cz = w.g.position.z, vx = camera.position.x - cx, vz = camera.position.z - cz, vl = Math.hypot(vx, vz) || 1;
    const hide = (w.ext && (vx * w.nx + vz * w.nz) / vl > 0.25) || segCross(camera.position.x, camera.position.z, P.x, P.z, w.ax, w.az, w.bx, w.bz);
    w.k += ((hide ? .1 : 1) - w.k) * Math.min(1, dt * 8); w.g.scale.y = w.k;
  }
}
function nearestInside() {
  if (P.mode === "sit") return { type: "stand", label: "Levantarse" };
  let best = null, bd = 1e9;
  for (const s of ISEATS) if (s.f === curFloor) { const d = Math.hypot(P.x - s.x, P.z - s.z); if (d < 1.45 && d < bd) { bd = d; best = { type: "sit", c: s, label: s.label }; } }
  for (const s of spots) if (s.f === curFloor) { const d = Math.hypot(P.x - s.x, P.z - s.z); if (d < s.r && d < bd) { bd = d; best = { type: s.type, s, label: s.type === "sleep" ? (isNight ? "Dormir hasta el día" : "Tomar una siesta") : s.label }; } }
  if (best) return best;
  if (Math.hypot(P.x - cat.x, P.z - cat.z) < 1.5) return { type: "pet", label: "Acariciar a Lily" };
  return null;
}

export { COVERS, IB, ISEATS, SIT_Y, WALL_H, armchair, blockedIn, box, codeTex, comicCols, curFloor, editTex, floorM, floorTex, floors, frame, gameTex, inLights, inSegs, interior, lamp, nearestInside, plaidTex, plant, rgbM, rugTex, seat, setFloor, sofa, solid, spots, tileTex, updateInterior, wall, windowM, woodM };

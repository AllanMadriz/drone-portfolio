import "./cabin.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { G, M, Mt, R, TAU, TX, bladesTex, canopyTex, canvasTex, gradMap, leafTex, mesh, pick, plantTex, rr, scene, strokes } from "./core.js";
import { BRANCH, CAB, CDOOR, CH, CPATH, FIRE, ID, IW, LAKE, PATH, PEN, PORCH, SIGN, START, TDOOR, TOWER, TPATH, obstacles, segDist, walls } from "./layout.js";
import { flickers } from "./cabin.js";
import { P } from "./hero.js";

// ---------- trees (living, autumn, dead) ----------
const PAL = {
  olive: { cols: ["#4f5c32", "#5c6a3a", "#43502b", "#66703f"], dark: "#232b15", leaf: ["#56633a", "#232b15", "#7a8250"] },
  ochre: { cols: ["#8a7032", "#9a7e3c", "#7a602a", "#a88a48"], dark: "#3e2e12", leaf: ["#93783a", "#3e2e12", "#b4985a"] },
  rust: { cols: ["#7a4028", "#8a4c2e", "#6a3420", "#995a36"], dark: "#34180e", leaf: ["#844a2c", "#34180e", "#a86a44"] },
};
const canopyMats = {}, leafCardMats = {};
for (const [k, p] of Object.entries(PAL)) { canopyMats[k] = Mt(canopyTex(p.cols, p.dark)); leafCardMats[k] = Mt(leafTex(...p.leaf), "#ffffff", { alphaTest: .5, side: THREE.DoubleSide }); }
const needle = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#26382c"; g.fillRect(0, 0, w, h); strokes(g, w, h, 900, ["#18261c", "#1f3024"], 26, 4, 1.9, .25, .8); strokes(g, w, h, 500, ["#3e5a44", "#344e3a"], 18, 3, 1.9, .3, .7); }, [3, 1]);
const pineMats = [Mt(needle), Mt(needle, "#d0dcd0"), Mt(needle, "#b8c8bc")];
const trunkMat = Mt(TX.wood, "#a89078"), deadMat = Mt(TX.wood, "#8a8078");
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const xf = (geo, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => geo.clone().applyMatrix4(tmpM.compose(tmpV.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), tmpS.set(sx, sy, sz)));
const canopyBase = new THREE.IcosahedronGeometry(1, 1), leafPlane = new THREE.PlaneGeometry(0.8, 0.8), coneBase = new THREE.ConeGeometry(1, 1, 9, 1), branchBase = new THREE.CylinderGeometry(0.7, 1, 1, 7);
const swayers = [];
function leafCards(blobs, n, mat, parent) {
  const cards = [];
  for (let i = 0; i < n; i++) { const [dx, dy, dz, r] = pick(blobs), a = rr(0, TAU), el = rr(-.2, 1), nx = Math.cos(a) * Math.cos(el), ny = Math.sin(el), nz = Math.sin(a) * Math.cos(el); cards.push(xf(leafPlane, dx + nx * r * .95, dy + ny * r * .9, dz + nz * r * .95, 1, 1, 1, rr(-.6, .6), Math.atan2(nx, nz), rr(0, TAU))); }
  const m = mesh(mergeGeometries(cards), mat, 0, 0, 0, parent); m.castShadow = false; m.userData.noOutline = true; return m;
}
let lastTree = null;
function treeGroup(x, z, s) { const t = lastTree = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = rr(0, TAU); scene.add(t); swayers.push({ t, o: rr(0, TAU) }); obstacles.push({ x, z, r: 0.45 * s }); return t; }
function roundTree(x, z, s) {
  const t = treeGroup(x, z, s), k = pick(["olive", "olive", "ochre", "rust", "rust"]);
  mesh(G.cyl, trunkMat, 0, 0.8, 0, t).scale.set(0.22, 1.6, 0.22);
  const blobs = [[0, 2.4, 0, 1.15], [0.65, 2.05, 0.2, 0.8], [-0.6, 2.1, -0.15, 0.85], [0.1, 3.05, -0.1, 0.8], [-0.2, 2.2, 0.6, 0.7]];
  mesh(mergeGeometries(blobs.map(([dx, dy, dz, r]) => { const q = r * rr(.9, 1.1); return xf(canopyBase, dx, dy, dz, q, q * .9, q, rr(0, 3), rr(0, 3), 0); })), canopyMats[k], 0, 0, 0, t);
  leafCards(blobs, 12, leafCardMats[k], t);
}
function pineTree(x, z, s) {
  const t = treeGroup(x, z, s * rr(1, 1.25));
  mesh(G.cyl, trunkMat, 0, 0.5, 0, t).scale.set(0.2, 1, 0.2);
  mesh(mergeGeometries([[1.3, 1.6, 1.4], [1.05, 1.45, 2.35], [0.78, 1.3, 3.2], [0.5, 1.1, 3.95]].map(([r, h, y]) => xf(coneBase, 0, y, 0, r, h, r, rr(-.05, .05), rr(0, 3), rr(-.05, .05)))), pick(pineMats), 0, 0, 0, t);
}
function deadTree(x, z, s) {
  const t = treeGroup(x, z, s), parts = [];
  const grow = (p, dir, len, rad, depth) => {
    const end = p.clone().addScaledVector(dir, len), mid = p.clone().lerp(end, .5);
    parts.push(branchBase.clone().applyMatrix4(tmpM.compose(mid, tmpQ.setFromUnitVectors(UP, dir), tmpS.set(rad, len, rad))));
    if (depth > 0) for (let i = 0; i < (depth > 2 ? 2 : 3); i++) { const d = dir.clone().applyAxisAngle(new THREE.Vector3(rr(-1, 1), 0, rr(-1, 1)).normalize(), rr(.4, .9)).normalize(); grow(end, d, len * rr(.55, .75), rad * .62, depth - 1); }
  };
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(rr(-.1, .1), 1, rr(-.1, .1)).normalize(), 2.2, 0.2, 4);
  mesh(mergeGeometries(parts), deadMat, 0, 0, 0, t);
}
const trees = [];
// the forest was laid out before the church and the tower existed; it keeps that layout (same random draws)
// and their grounds and paths are carved out of it afterwards
const forestFree = (x, z, m = 0) => {
  if (Math.hypot(x - FIRE.x, z - FIRE.z) < 3.2 + m) return false;
  if (x > CAB.x - CAB.W / 2 - 3.5 - m && x < CAB.x + CAB.W / 2 + 3 + m && z > CAB.z - CAB.D / 2 - 3 - m && z < PORCH.z1 + 2.5 + m) return false;
  if (Math.hypot((x - LAKE.x) / (LAKE.rx + 2 + m), (z - LAKE.z) / (LAKE.rz + 2 + m)) < 1) return false;
  for (const P of [PATH, BRANCH]) for (let i = 0; i < P.length - 1; i++) if (segDist(x, z, ...P[i], ...P[i + 1]) < 1.6 + m) return false;
  if (x > PEN.x0 - 1 - m && x < PEN.x1 + 1 + m && z > PEN.z0 - 1 - m && z < PEN.z1 + 1 + m) return false;
  if (Math.hypot(x - SIGN.x, z - SIGN.z) < 1.5 + m || Math.hypot(x - START.x, z - START.z) < 2.5 + m) return false;
  return true;
};
const clearedGround = (x, z, m = 0) => (Math.abs(x - CH.x) < 11 + m && z > CH.z - 9 - m && z < CDOOR.z + 1.5 + m)
  // the walk to the church stays open, so nothing hides it from the camera
  || CPATH.some((a, i) => i < CPATH.length - 1 && segDist(x, z, ...a, ...CPATH[i + 1]) < 3.4 + m)
  // and the way into the chicken pen (its gate is the gap in the east fence)
  || (x > PEN.x1 - .5 && x < PEN.x1 + 4.5 && z > 2.6 - m && z < 10.5 + m)
  // the lookout tower and the walk out to it
  || (Math.abs(x - TOWER.x) < 5.5 + m && Math.abs(z - TOWER.z) < 5.2 + m) || Math.hypot(x - TDOOR.x, z - TDOOR.z) < 4 + m
  || TPATH.some((a, i) => i < TPATH.length - 1 && segDist(x, z, ...a, ...TPATH[i + 1]) < 2.6 + m);
const freeSpot = (x, z, m = 0) => forestFree(x, z, m) && !clearedGround(x, z, m);
for (let i = 0; i < 3000 && trees.length < 100; i++) {
  const x = rr(-IW / 2 + 1.5, IW / 2 - 1.5), z = rr(-ID / 2 + 1.5, ID / 2 - 1.5);
  const edge = Math.abs(x) > IW / 2 - 7 || Math.abs(z) > ID / 2 - 6;
  if (!edge && R() < 0.72) continue;
  if (!forestFree(x, z) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.3)) continue;
  if (z > ID / 2 - 5 && Math.abs(x + 8) < 3) continue;
  trees.push({ x, z }); const r = R(); (r < 0.5 ? pineTree : r < 0.88 ? roundTree : deadTree)(x, z, rr(.85, 1.25));
  if (clearedGround(x, z)) { scene.remove(lastTree); obstacles.splice(obstacles.findIndex((o) => o.x === x && o.z === z), 1); }
}
for (const [x, z] of [[CAB.x + 8.5, CAB.z + 1], [-15, -6], [LAKE.x - 1, LAKE.z - LAKE.rz - 2.8]]) if (forestFree(x, z, -2) && !clearedGround(x, z) && !trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2)) { trees.push({ x, z }); deadTree(x, z, 1.25); }
// bushes, rocks, mushrooms
for (let i = 0; i < 40; i++) {
  const x = rr(-26, 26), z = rr(-19, 19); if (!freeSpot(x, z, -0.8) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.5)) continue;
  const kind = R();
  if (kind < .45) { const b = new THREE.Group(); b.position.set(x, 0, z); scene.add(b); const lm = canopyMats[pick(["olive", "olive", "rust"])]; for (const [dx, dz, r] of [[0, 0, .55], [.45, .1, .4], [-.4, .15, .42]]) mesh(canopyBase, lm, dx, r * .7, dz, b).scale.setScalar(r); if (R() < .5) for (let k = 0; k < 5; k++) mesh(G.sphere, M("#7a2a24"), rr(-.5, .5), rr(.4, .8), rr(.2, .5), b).scale.setScalar(.07); obstacles.push({ x, z, r: .5 }); }
  else if (kind < .8) { const r = mesh(G.rock, Mt(TX.stone, pick(["#ffffff", "#d8d0c4"])), x, .2, z); r.scale.set(rr(.4, .7), rr(.3, .5), rr(.4, .6)); r.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); obstacles.push({ x, z, r: .5 }); }
  else for (let k = 0; k < 3; k++) { const mx = x + rr(-.3, .3), mz = z + rr(-.3, .3), h = rr(.15, .3); mesh(G.cyl, M("#d8ccb0"), mx, h / 2, mz).scale.set(.05, h, .05); const cap = mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), M("#8a2e22"), mx, h, mz); cap.scale.set(.16, .12, .16); }
}
// grass and plants as painted cut-out cards
{
  const cross = mergeGeometries([new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(Math.PI / 2)]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), V = new THREE.Vector3(), Sv = new THREE.Vector3();
  const spot = () => { let x, z; do { x = rr(-27, 27); z = rr(-20, 20); } while (!freeSpot(x, z, -1.2) && !(x > PEN.x0 && x < PEN.x1 && z > PEN.z0 && z < PEN.z1)); return [x, z]; };
  for (const [tex, n, a, b] of [
    [bladesTex(["#4e5a32", "#5c663a", "#434e2b", "#6a6a40"]), 700, .5, .9],
    [bladesTex(["#7a6a34", "#6a5a2a", "#6e6a40"]), 220, .45, .8],
    [plantTex("#5e3a52", "#2e1a28", "#7e5070"), 60, .7, 1.1],
    [plantTex("#56633a", "#232b15", "#7a8250"), 70, .8, 1.2],
    [plantTex("#844a2c", "#34180e", "#a86a44"), 45, .6, 1],
  ]) {
    const im = new THREE.InstancedMesh(cross, Mt(tex, "#ffffff", { alphaTest: .5, side: THREE.DoubleSide }), n);
    for (let i = 0; i < n; i++) { const [x, z] = spot(), sc = rr(a, b); m4.compose(V.set(x, 0, z), q.setFromEuler(e.set(0, rr(0, TAU), 0)), Sv.set(sc, sc * rr(.8, 1.2), sc)); im.setMatrixAt(i, m4); }
    im.receiveShadow = true; scene.add(im);
  }
  const fn = 120, fim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshToonMaterial({ gradientMap: gradMap }), fn);
  for (let i = 0; i < fn; i++) { let x, z; do { x = rr(-26, 26); z = rr(-19, 19); } while (!freeSpot(x, z, -1.2)); m4.compose(V.set(x, 0.14, z), q.identity(), Sv.set(1, .8, 1)); fim.setMatrixAt(i, m4); fim.setColorAt(i, c.set(pick(["#c8bea2", "#a8904a", "#9a6a7a", "#7a6a94"]))); }
  fim.castShadow = true; scene.add(fim);
}
// sign
{
  const s = new THREE.Group(); s.position.set(SIGN.x, 0, SIGN.z); s.rotation.y = -0.3; s.rotation.z = 0.06; scene.add(s);
  mesh(G.cyl, Mt(TX.wood, "#a89078"), 0, 0.7, 0, s).scale.set(0.09, 1.4, 0.09);
  const tx = canvasTex(256, 96, (g, w, h) => { g.fillStyle = "#8a6e4e"; g.fillRect(0, 0, w, h); g.strokeStyle = "#5a4430"; g.lineWidth = 3; for (let y = 22; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 3); g.stroke(); } g.fillStyle = "#1c120a"; g.font = "700 36px Fredoka, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Bienvenido", w / 2, h / 2 + 2); });
  const side = Mt(TX.wood, "#c0a890");
  mesh(G.box, [side, side, side, side, Mt(tx), side], 0, 1.3, 0.06, s).scale.set(1.7, 0.6, 0.1);
  obstacles.push({ x: SIGN.x, z: SIGN.z, r: 0.3 });
}
// campfire with a stone ring, a log teepee and live flames
const flames = [];
{
  const f = new THREE.Group(); f.position.set(FIRE.x, 0, FIRE.z); scene.add(f);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = mesh(G.rock, Mt(TX.stone, pick(["#ffffff", "#d8d0c4"])), Math.cos(a) * .75, .12, Math.sin(a) * .75, f); r.scale.set(rr(.2, .28), rr(.15, .22), rr(.2, .26)); r.rotation.set(rr(0, 3), rr(0, 3), 0); }
  mesh(G.cyl, M("#1c1410"), 0, .02, 0, f, false).scale.set(.62, .04, .62);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .3, l = mesh(G.cyl, Mt(TX.wood, "#8a6a50"), Math.cos(a) * .22, .3, Math.sin(a) * .22, f); l.scale.set(.07, .8, .07); l.rotation.set(-Math.sin(a) * .55, 0, Math.cos(a) * .55); }
  const ember = mesh(G.sphere, M("#ff6a1a", { emissive: "#ff4a0a", emissiveIntensity: 2 }), 0, .08, 0, f, false); ember.scale.set(.35, .08, .35); ember.userData.noOutline = true;
  const outer = M("#ff9a30", { emissive: "#ff7a10", emissiveIntensity: 2.2, transparent: true, opacity: .85 }), inner = M("#ffe08a", { emissive: "#ffd060", emissiveIntensity: 2.4, transparent: true, opacity: .9 });
  for (const [x, z, h, m] of [[0, 0, .9, outer], [.12, .06, .6, outer], [-.1, -.08, .7, outer], [.02, .02, .5, inner], [-.06, .08, .35, inner]]) { const fl = mesh(G.cone, m, x, .1 + h / 2, z, f, false); fl.scale.set(.16 * h + .05, h, .16 * h + .05); flames.push({ fl, h, o: rr(0, TAU), y0: .1 + h / 2 }); }
  const L = new THREE.PointLight("#ff9a40", 9, 12, 2); L.position.set(FIRE.x, 1.2, FIRE.z); scene.add(L); flickers.push({ L, base: 9 });
  obstacles.push({ x: FIRE.x, z: FIRE.z, r: 1.0 });
}
// chicken pen
{
  const fm = Mt(TX.wood, "#c8b098"), seg = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.2));
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; const p = mesh(G.box, fm, x, 0.45, z); p.scale.set(0.16, 0.9, 0.16); p.rotation.z = rr(-.08, .08); }
    for (const y of [0.35, 0.7]) { const r = mesh(G.box, fm, (ax + bx) / 2, y, (az + bz) / 2); r.scale.set(L, 0.1, 0.07); r.rotation.y = -Math.atan2(bz - az, bx - ax); }
    walls.push({ ax, az, bx, bz, r: 0.15 });
  };
  seg(PEN.x0, PEN.z0, PEN.x1, PEN.z0); seg(PEN.x0, PEN.z0, PEN.x0, PEN.z1); seg(PEN.x0, PEN.z1, PEN.x1, PEN.z1);
  seg(PEN.x1, PEN.z0, PEN.x1, 4.6); seg(PEN.x1, 7, PEN.x1, PEN.z1);
  const coop = new THREE.Group(); coop.position.set(PEN.x0 + 1.8, 0, PEN.z0 + 1.8); scene.add(coop);
  mesh(G.box, Mt(TX.plank, "#c8b8a0"), 0, 0.75, 0, coop).scale.set(1.8, 1.1, 1.4);
  const rf = mesh(new THREE.ConeGeometry(1.45, 0.8, 4), M("#4c2c1e"), 0, 1.7, 0, coop); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, .8);
  mesh(G.box, M("#140e08"), 0, 0.6, 0.71, coop, false).scale.set(0.5, 0.5, 0.02);
  for (const [x, z] of [[-.75, -.55], [.75, -.55], [-.75, .55], [.75, .55]]) mesh(G.box, M("#4a3020"), x, 0.1, z, coop).scale.set(.12, .4, .12);
  obstacles.push({ x: coop.position.x, z: coop.position.z, r: 1.1 });
  mesh(G.box, Mt(TX.wood), PEN.x0 + 5, 0.15, PEN.z1 - 1.3).scale.set(1.4, 0.3, 0.45);
}

export { deadTree, flames, swayers };

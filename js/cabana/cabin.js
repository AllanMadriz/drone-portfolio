import "./terrain.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { G, M, Mt, R, TAU, TX, bladesTex, blotches, canvasTex, leafTex, mats, mesh, pick, rr, scene } from "./core.js";
import { CAB, CHAIRS, DOCK, PORCH, obstacles, rects, walls } from "./layout.js";

// ---------- rustic two-storey cabin ----------
const flickers = [];
let porchRoof, doorPivot, doorGlow;
const dockLamp = new THREE.PointLight("#ffa650", 4, 7, 2); dockLamp.position.set(DOCK.x1 - 0.2, 1.8, DOCK.z0 + 0.15); scene.add(dockLamp); flickers.push({ L: dockLamp, base: 4 });
const cabin = new THREE.Group(); cabin.position.set(CAB.x, 0, CAB.z); scene.add(cabin);
{
  const { W, D } = CAB, rows = 13, logR = 0.22, base = 0.5;
  const logMats = [Mt(TX.wood), Mt(TX.wood, "#d6c4b0"), Mt(TX.wood, "#c8b8a6")], oldLogs = [...logMats, Mt(TX.wood, "#a9b496"), Mt(TX.wood, "#8f8478"), Mt(TX.wood, "#9aa088")];
  const logGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
  mesh(G.box, Mt(TX.stoneWall), 0, base / 2, 0, cabin).scale.set(W + 0.5, base, D + 0.5);
  for (let i = 0; i < rows; i++) {
    const y = base + logR + i * logR * 1.75;
    for (const z of [-D / 2, D / 2]) { const l = mesh(logGeo, pick(oldLogs), rr(-.08, .08), y, z, cabin); l.scale.set(logR * rr(.95, 1.08), W + 0.7, logR); l.rotation.z = Math.PI / 2 + rr(-.012, .012); }
    for (const x of [-W / 2, W / 2]) { const l = mesh(logGeo, pick(oldLogs), x, y + logR * 0.87, rr(-.08, .08), cabin); l.scale.set(logR * rr(.95, 1.08), D + 0.7, logR); l.rotation.x = Math.PI / 2; }
  }
  const wallTop = base + logR + (rows - 1) * logR * 1.75 + logR;
  mesh(G.box, M("#2e2016"), 0, wallTop / 2 + 0.2, 0, cabin, false).scale.set(W - 0.2, wallTop - 0.4, D - 0.2);
  for (const z of [-D / 2 - 0.12, D / 2 + 0.12]) mesh(G.box, M("#3a2a1c"), 0, base + 2.75, z, cabin).scale.set(W + 0.4, 0.22, 0.2);
  // gables of vertical planks with a round attic window
  const gH = 3.0, gShape = new THREE.Shape(); gShape.moveTo(-W / 2 - 0.1, 0); gShape.lineTo(W / 2 + 0.1, 0); gShape.lineTo(0, gH); gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.3, bevelEnabled: false });
  const plankTex = TX.plank.clone(); plankTex.wrapS = plankTex.wrapT = THREE.RepeatWrapping; plankTex.repeat.set(0.35, 0.35); plankTex.needsUpdate = true;
  for (const z of [-D / 2 - 0.15, D / 2 - 0.15]) mesh(gGeo, Mt(plankTex, "#bba890"), 0, wallTop, z, cabin);
  const attic = mesh(G.cyl, M("#ffcf80", { emissive: "#ff9a3a", emissiveIntensity: 0.6 }), 0, wallTop + 1.15, D / 2 + 0.18, cabin, false);
  attic.scale.set(.38, .06, .38); attic.rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 24), M("#3a2a1c"), 0, wallTop + 1.15, D / 2 + 0.2, cabin);
  // steep roof with moss
  const shingles = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#2a1810"; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) for (let col = -1; col < 9; col++) {
      const x = col * 32 + (row % 2) * 16 + rr(-2, 2), y = row * 32 + rr(-2, 2);
      g.fillStyle = pick(["#5a3424", "#4c2c1e", "#64402c", "#46362a"]); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y); g.lineTo(x + 32, y + 22); g.quadraticCurveTo(x + 16, y + 34, x, y + 22); g.closePath(); g.fill();
      g.strokeStyle = "rgba(20,12,6,.85)"; g.lineWidth = 3; g.stroke();
    }
    blotches(g, w, h, 26, ["#4a5a2c", "#56663a", "#3e4c26"], 8, 26, .7);
  }, [3, 2]);
  const roofMat = Mt(shingles), roofEdge = M("#2e1c12");
  const slope = Math.atan2(gH, W / 2), len = Math.hypot(gH, W / 2) + 1.1;
  for (const s of [-1, 1]) { const r = mesh(G.box, [roofEdge, roofEdge, roofMat, roofEdge, roofEdge, roofEdge], s * (W / 4 + 0.08), wallTop + gH / 2 + 0.12, 0, cabin); r.scale.set(len, 0.3, D + 1.5); r.rotation.z = -s * slope + s * 0.015; }
  const ridge = mesh(logGeo, M("#2e1c12"), 0, wallTop + gH + 0.12, 0, cabin); ridge.scale.set(0.2, D + 1.7, 0.2); ridge.rotation.x = Math.PI / 2;
  // full-height stone chimney on the right side
  mesh(G.box, Mt(TX.stoneWall), W / 2 + 0.55, (wallTop + gH + 1.2) / 2, -1.0, cabin).scale.set(1.1, wallTop + gH + 1.2, 1.2);
  mesh(G.box, M("#3a3630"), W / 2 + 0.55, wallTop + gH + 1.3, -1.0, cabin).scale.set(1.35, 0.22, 1.45);
  const fz = D / 2 + logR;
  // windows: ground floor lit, upstairs one lit and one boarded up
  const winGlow = M("#ffcf7a", { emissive: "#ff9030", emissiveIntensity: 1.0 });
  const addWindow = (x, y, lit) => {
    mesh(G.box, lit ? winGlow : M("#141210"), x, y, fz + 0.02, cabin, false).scale.set(1.0, 1.0, 0.08);
    mesh(G.box, M("#3a2a1c"), x, y, fz + 0.08, cabin, false).scale.set(0.08, 1.0, 0.04);
    mesh(G.box, M("#3a2a1c"), x, y, fz + 0.08, cabin, false).scale.set(1.0, 0.08, 0.04);
    for (const dy of [-.56, .56]) mesh(G.box, Mt(TX.wood, "#c0a890"), x, y + dy, fz + 0.08, cabin).scale.set(1.3, 0.14, 0.16);
    for (const dx of [-.56, .56]) mesh(G.box, Mt(TX.wood, "#c0a890"), x + dx, y, fz + 0.08, cabin).scale.set(0.14, 1.2, 0.16);
    if (lit) { const L = new THREE.PointLight("#ff9a40", 5, 9, 2); L.position.set(CAB.x + x, y, CAB.z + fz + 0.9); scene.add(L); flickers.push({ L, base: 5, m: winGlow }); }
  };
  addWindow(-2.3, base + 1.5, true); addWindow(2.3, base + 1.5, true); addWindow(-2.1, base + 3.9, true); addWindow(2.1, base + 3.9, false);
  for (const [r, y] of [[0.5, base + 3.9], [-0.45, base + 3.75]]) { const b = mesh(G.box, Mt(TX.wood, "#a89078"), 2.1, y, fz + 0.2, cabin); b.scale.set(1.4, 0.18, 0.06); b.rotation.z = r; }
  const shut = mesh(G.box, Mt(TX.plank, "#a89078"), 2.85, base + 3.75, fz + 0.15, cabin); shut.scale.set(0.5, 1.1, 0.06); shut.rotation.z = -0.18;
  // door
  doorPivot = new THREE.Group(); doorPivot.position.set(-0.6, base + 1.05, fz + 0.02); cabin.add(doorPivot);
  mesh(G.box, Mt(TX.plank, "#a08868"), 0.6, 0, 0, doorPivot).scale.set(1.2, 2.1, 0.12);
  for (const y of [-.65, .65]) mesh(G.box, M("#2a2622"), 0.4, y, 0.08, doorPivot, false).scale.set(0.8, 0.08, 0.02);
  mesh(G.sphere, M("#a88a4a"), 1.02, -0.05, 0.1, doorPivot).scale.setScalar(0.07);
  doorGlow = new THREE.PointLight("#ffa040", 0, 7, 2); doorGlow.position.set(CAB.x, base + 1.2, CAB.z + fz + 0.4); scene.add(doorGlow);
  for (const x of [-0.7, 0.7]) mesh(G.box, Mt(TX.wood, "#c0a890"), x, base + 1.1, fz + 0.08, cabin).scale.set(0.16, 2.3, 0.2);
  mesh(G.box, Mt(TX.wood, "#c0a890"), 0, base + 2.25, fz + 0.08, cabin).scale.set(1.6, 0.18, 0.2);
  // porch: deck, steps, posts, lean-to roof, railing
  const pz0 = PORCH.z0 - CAB.z, pz1 = PORCH.z1 - CAB.z, px = (PORCH.x1 - PORCH.x0) / 2;
  const deckTex = TX.plank.clone(); deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(3, 1); deckTex.needsUpdate = true;
  mesh(G.box, [M("#3a2a1c"), M("#3a2a1c"), Mt(deckTex, "#c8b49c"), M("#3a2a1c"), M("#3a2a1c"), M("#3a2a1c")], 0, 0.27, (pz0 + pz1) / 2, cabin).scale.set(px * 2, 0.54, pz1 - pz0);
  for (let i = 0; i < 2; i++) mesh(G.box, Mt(TX.plank, "#b8a48c"), 0, 0.09 + i * 0.18, pz1 + 0.55 - i * 0.3, cabin).scale.set(1.8, 0.18 + i * 0.18, 0.6 - i * 0.3);
  const postM = Mt(TX.wood, "#b8a28c");
  for (const x of [-px + 0.15, -1.1, 1.1, px - 0.15]) mesh(G.box, postM, x, 0.54 + 1.4, pz1 - 0.15, cabin).scale.set(0.2, 2.8, 0.2);
  const prMats = [roofEdge.clone(), roofEdge.clone(), roofMat.clone(), roofEdge.clone(), roofEdge.clone(), roofEdge.clone()];
  prMats.forEach((m) => { m.transparent = true; m.userData.fade = true; });
  const pr = mesh(G.box, prMats, 0, 3.55, (pz0 + pz1) / 2 + 0.2, cabin); pr.userData.noOutline = true; porchRoof = { mesh: pr, mats: prMats, o: 1 };
  pr.scale.set(px * 2 + 0.6, 0.22, pz1 - pz0 + 0.9); pr.rotation.x = 0.2; pr.rotation.z = 0.035;
  const railM = Mt(TX.wood, "#a89078");
  const rail = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 0.35)), ang = -Math.atan2(bz - az, bx - ax);
    const r = mesh(G.box, railM, (ax + bx) / 2, 1.5, (az + bz) / 2, cabin); r.scale.set(L, 0.12, 0.12); r.rotation.y = ang;
    const r2 = mesh(G.box, railM, (ax + bx) / 2, 0.7, (az + bz) / 2, cabin); r2.scale.set(L, 0.08, 0.08); r2.rotation.y = ang;
    for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; const b = mesh(G.box, railM, x, 1.05, z, cabin); b.scale.set(0.06, 0.8, 0.06); b.rotation.z = rr(-.06, .06); }
    walls.push({ ax: CAB.x + ax, az: CAB.z + az, bx: CAB.x + bx, bz: CAB.z + bz, r: 0.12 });
  };
  rail(-px + 0.15, pz1 - 0.15, -1.1, pz1 - 0.15); rail(1.1, pz1 - 0.15, px - 0.15, pz1 - 0.15);
  rail(-px + 0.15, pz0 + 0.1, -px + 0.15, pz1 - 0.15); rail(px - 0.15, pz0 + 0.1, px - 0.15, pz1 - 0.15);
  // two rustic chairs and a small table with a candle
  for (const c of CHAIRS) {
    const ch = new THREE.Group(); ch.position.set(c.x, c.y - 0.02, c.z); ch.rotation.y = c.rot; scene.add(ch); obstacles.push({ x: c.x, z: c.z, r: 0.35 });
    const cm = Mt(TX.wood, "#d4bea4");
    mesh(G.box, cm, 0, 0.45, 0, ch).scale.set(0.8, 0.08, 0.7);
    for (const [x, z] of [[-.34, -.28], [.34, -.28], [-.34, .28], [.34, .28]]) mesh(G.box, cm, x, 0.22, z, ch).scale.set(0.08, 0.45, 0.08);
    const back = new THREE.Group(); back.position.set(0, 0.45, -0.33); back.rotation.x = -0.22; ch.add(back);
    for (const x of [-.28, -.09, .09, .28]) mesh(G.box, cm, x, 0.4, 0, back).scale.set(0.14, 0.8, 0.05);
    mesh(G.box, cm, 0, 0.78, 0, back).scale.set(0.8, 0.08, 0.07);
    for (const x of [-.42, .42]) mesh(G.box, cm, x, 0.72, -0.02, ch).scale.set(0.1, 0.06, 0.72);
  }
  const tbl = new THREE.Group(); tbl.position.set(-1.9, 0.54, pz0 + 1.2); cabin.add(tbl);
  mesh(G.cyl, Mt(TX.wood, "#c8b098"), 0, 0.55, 0, tbl).scale.set(0.32, 0.06, 0.32);
  mesh(G.cyl, Mt(TX.wood, "#a89078"), 0, 0.27, 0, tbl).scale.set(0.06, 0.54, 0.06);
  mesh(G.cyl, M("#e8dcc0"), 0, 0.68, 0, tbl).scale.set(0.05, 0.2, 0.05);
  const flame = mesh(G.sphere, M("#ffd070", { emissive: "#ffb040", emissiveIntensity: 2 }), 0, 0.82, 0, tbl, false); flame.scale.set(0.035, 0.07, 0.035);
  const candle = new THREE.PointLight("#ffb050", 2.5, 4, 2); candle.position.set(CAB.x - 1.9, 1.5, PORCH.z0 + 1.2); scene.add(candle); flickers.push({ L: candle, base: 2.5, flame });
  obstacles.push({ x: CAB.x - 1.9, z: PORCH.z0 + 1.2, r: 0.32 });
  // hanging porch lantern
  mesh(G.box, M("#ffd890", { emissive: "#ffa040", emissiveIntensity: 1.6 }), 1.2, 2.7, fz + 0.35, cabin, false).scale.set(0.2, 0.3, 0.2);
  mesh(G.box, M("#2a2018"), 1.2, 2.9, fz + 0.35, cabin).scale.set(0.28, 0.06, 0.28);
  const lan = new THREE.PointLight("#ffa650", 7, 9, 2); lan.position.set(CAB.x + 1.2, 2.5, CAB.z + fz + 0.8); scene.add(lan); flickers.push({ L: lan, base: 7 });
  // woodpile and stump with an axe on the left side
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) { const l = mesh(logGeo, logMats[k % 3], -W / 2 - 1.0, 0.18 + row * 0.32, -1.4 + k * 0.38 + row * 0.19, cabin); l.scale.set(0.17, 1.4, 0.17); l.rotation.z = Math.PI / 2; }
  const stump = mesh(G.cyl, Mt(TX.wood, "#c0a890"), -W / 2 - 1.3, 0.3, 1.4, cabin); stump.scale.set(0.45, 0.6, 0.45);
  const axe = new THREE.Group(); axe.position.set(-W / 2 - 1.3, 0.62, 1.4); axe.rotation.set(0.3, 0.5, 0.4); cabin.add(axe);
  mesh(G.cyl, M("#5a3a22"), 0, 0.45, 0, axe).scale.set(0.04, 0.9, 0.04);
  mesh(G.box, M("#7a7e84"), 0.12, 0.05, 0, axe).scale.set(0.3, 0.2, 0.05);
  // ---- age and decay: moss, holes, ivy, cobwebs, junk
  const blobG = new THREE.IcosahedronGeometry(1, 1), mossM = [M("#3e4f24"), M("#4c5e2c"), M("#56682f")];
  const onRoof = (s, u) => [s * u * (W / 2 + 0.55), wallTop + 0.3 + gH * (1 - u * (W / 2 + 0.55) / (W / 2))];
  for (let i = 0; i < 30; i++) { const s = R() < .5 ? -1 : 1, [x, y] = onRoof(s, rr(.08, .98)), m = mesh(blobG, pick(mossM), x, y, rr(-D / 2 - .6, D / 2 + .6), cabin); m.scale.set(rr(.3, .75), .1, rr(.25, .6)); m.rotation.z = -s * slope; }
  for (let i = 0; i < 4; i++) { const s = R() < .5 ? -1 : 1, [x, y] = onRoof(s, rr(.3, .8)), m = mesh(G.box, M("#0c0806"), x, y - 0.04, rr(-D / 2, D / 2), cabin, false); m.scale.set(rr(.5, .9), .06, rr(.4, .7)); m.rotation.z = -s * slope; }
  for (let i = 0; i < 10; i++) { const a = rr(0, TAU), m = mesh(G.box, M("#4c2c1e"), Math.cos(a) * rr(4.6, 6), 0.04, Math.sin(a) * rr(3.6, 5), cabin); m.scale.set(.45, .05, .3); m.rotation.set(rr(-.2, .2), rr(0, 3), rr(-.2, .2)); }
  for (let i = 0; i < 22; i++) { const side = i % 4, t = rr(-.5, .5); const x = side < 2 ? t * (W + .4) : (side === 2 ? -1 : 1) * (W / 2 + .3), z = side < 2 ? (side ? 1 : -1) * (D / 2 + .3) : t * (D + .4); const m = mesh(blobG, pick(mossM), x, rr(.15, .5), z, cabin); m.scale.set(rr(.25, .45), rr(.12, .25), rr(.2, .4)); }
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) for (let k = 0; k < 3; k++) mesh(blobG, pick(mossM), x + rr(-.25, .25), base + rr(.3, 4.5), z + rr(-.2, .2), cabin).scale.set(.18, .14, .18);
  for (let i = 0; i < 5; i++) { const r = mesh(G.rock, Mt(TX.stone, "#d0c8b8"), W / 2 + rr(.3, 1.6), .12, -1 + rr(-1, 1.2), cabin); r.scale.setScalar(rr(.15, .28)); r.rotation.set(rr(0, 3), rr(0, 3), 0); }
  // ivy climbing the front wall and the chimney
  const ivyM = Mt(leafTex("#4a5e2e", "#22300f", "#6a7e40"), "#ffffff", { alphaTest: .5, side: THREE.DoubleSide }), leafP = new THREE.PlaneGeometry(.36, .36), ivy = [];
  const vine = (x0, z, h, sway) => { for (let y = 0.1; y < h; y += .14) { const x = x0 + Math.sin(y * 2.4 + x0) * sway + rr(-.16, .16); ivy.push(leafP.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z + rr(0, .07)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-.4, .4), rr(-.4, .4), rr(0, TAU))), new THREE.Vector3(1, 1, 1).multiplyScalar(rr(.8, 1.2))))); } };
  vine(-W / 2 + .3, fz + .1, 4.8, .25); vine(-3.3, fz + .1, 2.6, .3); vine(3.5, fz + .1, 3.4, .2); vine(W / 2 - .2, fz + .1, 5.4, .3); vine(W / 2 + .55, -0.38, 6.5, .25);
  const ivyMesh = mesh(mergeGeometries(ivy), ivyM, 0, 0, 0, cabin); ivyMesh.castShadow = false; ivyMesh.userData.noOutline = true;
  // cobwebs in the porch corners
  const webTex = canvasTex(256, 256, (g) => { g.strokeStyle = "rgba(235,235,230,.9)"; g.lineWidth = 2; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); } for (let r = 30; r < 250; r += 28) { g.beginPath(); for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2, rr2 = r * (k % 2 ? .93 : 1); k ? g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : g.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } g.stroke(); } });
  const webM = new THREE.MeshBasicMaterial({ map: webTex, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
  for (const [x, y, z, ry, rz] of [[-px + .55, 2.95, pz1 - .2, 0, 0], [px - .55, 2.95, pz1 - .2, 0, Math.PI / 2], [-2.3 - .3, base + 2.3, fz + .2, 0, 0], [-1.1 + .4, 2.9, pz1 - .2, 0, Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), webM); w.position.set(x, y, z); w.rotation.set(0, ry, rz + Math.PI); cabin.add(w); }
  // junk: barrel, bucket, loose planks, broken railing
  const barrel = new THREE.Group(); barrel.position.set(W / 2 + 1.3, 0, 1.8); cabin.add(barrel);
  mesh(new THREE.CylinderGeometry(.33, .36, .9, 14), Mt(TX.plank, "#a08868"), 0, .45, 0, barrel);
  for (const y of [.2, .7]) { const t = mesh(new THREE.TorusGeometry(.35, .025, 6, 20), M("#3a3430"), 0, y, 0, barrel); t.rotation.x = Math.PI / 2; }
  mesh(blobG, pick(mossM), .1, .9, .1, barrel).scale.set(.2, .06, .18);
  const bucket = mesh(new THREE.CylinderGeometry(.18, .14, .28, 12), M("#6a4a34"), W / 2 + 1.9, .15, 2.5, cabin); bucket.rotation.set(Math.PI / 2, 0, .6);
  for (let i = 0; i < 3; i++) { const b = mesh(G.box, Mt(TX.wood, "#b8a08a"), -2.6 + i * .3, .05 + i * .05, pz1 + 1.4 + rr(-.2, .2), cabin); b.scale.set(1.4, .06, .2); b.rotation.y = rr(-.6, .6); }
  const brk = mesh(G.box, railM, 2.4, 1.05, pz1 - .05, cabin); brk.scale.set(1.0, .1, .1); brk.rotation.z = .55;
  // weeds along the foundation
  { const cross = mergeGeometries([new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(Math.PI / 2)]);
    const im = new THREE.InstancedMesh(cross, Mt(bladesTex(["#4e5a32", "#5c663a", "#6a6a40", "#7a6a34"]), "#ffffff", { alphaTest: .5, side: THREE.DoubleSide }), 44), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 44; i++) { const side = i % 4, t = rr(-.5, .5), x = side < 2 ? t * (W + .6) : (side === 2 ? -1 : 1) * (W / 2 + .4), z = side < 2 ? -(D / 2 + .4) : t * (D + .6), sc = rr(.6, 1.1); m4.compose(new THREE.Vector3(CAB.x + x, 0, CAB.z + z), q.setFromEuler(e.set(0, rr(0, TAU), 0)), new THREE.Vector3(sc, sc, sc)); im.setMatrixAt(i, m4); }
    scene.add(im); }
  rects.push({ x0: CAB.x - W / 2 - 0.45, x1: CAB.x + W / 2 + 1.15, z0: CAB.z - D / 2 - 0.45, z1: CAB.z + D / 2 + 0.2 });
  rects.push({ x0: CAB.x - W / 2 - 1.8, x1: CAB.x - W / 2 - 0.3, z0: CAB.z - 1.8, z1: CAB.z + 0.2 });
  obstacles.push({ x: CAB.x - W / 2 - 1.3, z: CAB.z + 1.4, r: 0.5 });
}

export { doorGlow, doorPivot, flickers, porchRoof };

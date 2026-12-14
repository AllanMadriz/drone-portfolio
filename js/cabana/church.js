import "./forest.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { G, M, Mt, R, RB, TAU, TX, mesh, pick, rnd, rr, scene } from "./core.js";
import { CH, obstacles, rects, walls } from "./layout.js";
import { deadTree } from "./forest.js";
import { P } from "./hero.js";
import { spawnAsh } from "./effects.js";
import { curFloor } from "./interior.js";
import { snd } from "./sound.js";
import { lampK, lerp } from "./daynight.js";
import { boltT, flashEl, introOn } from "./main.js";

// ---------- the crooked church: old stone, a leaning bell tower, a walled graveyard, its own storm ----------
const church = { bolt: null, t: 5, f: 0, L: new THREE.PointLight("#c8d4ff", 0, 45, 1.4), winM: M("#ff7a30", { emissive: "#d04818", emissiveIntensity: 1.2 }) };
{
  const g = new THREE.Group(); g.position.set(CH.x, 0, CH.z); scene.add(g);
  const swTex = (x, y) => { const t = TX.stoneWall.clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; };
  const wallM = Mt(swTex(3.5, 2.5), "#e8e0d2"), towerM = Mt(swTex(1.4, 4), "#e8e0d2"), trimM = Mt(TX.stone, "#c8c0b0"), baseM = Mt(TX.stone, "#8e887c");
  const slateM = Mt(TX.stone, "#626674"), darkM = M("#0e0b0a"), woodM2 = Mt(TX.wood, "#6a4a34"), ironM = M("#1c1a1a"), ivyM = M("#34422a");
  const bx = (m, w, h, d, x, y, z, p = g) => { const o = mesh(G.box, m, x, y, z, p); o.scale.set(w, h, d); return o; };
  const tri = (w, h) => { const t = new THREE.Shape(); t.moveTo(-w / 2, 0); t.lineTo(w / 2, 0); t.lineTo(0, h); t.closePath(); return t; };
  // pointed (gothic) window: stone frame, glowing glass, lancet tip
  const lancet = (p, w, h, x, y, z, ry = 0, glass = church.winM) => {
    const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; p.add(o);
    bx(trimM, w + .24, h + .1, .16, 0, 0, 0, o); mesh(new THREE.ExtrudeGeometry(tri(w + .24, w * .9), { depth: .16, bevelEnabled: false }), trimM, 0, h / 2 + .03, -.08, o);
    bx(glass, w, h, .2, 0, 0, 0, o); mesh(new THREE.ExtrudeGeometry(tri(w, w * .75), { depth: .2, bevelEnabled: false }), glass, 0, h / 2, -.1, o);
    bx(trimM, .06, h, .22, 0, 0, 0, o);
    return o;
  };
  // nave: leans a little, buttresses along the sides
  const nave = new THREE.Group(); nave.rotation.z = .022; g.add(nave);
  bx(baseM, 7.6, .5, 10.6, 0, .25, 0, nave);
  bx(wallM, 7, 5, 10, 0, 2.5, 0, nave);
  for (const z of [5, -5.3]) mesh(new THREE.ExtrudeGeometry(tri(7.1, 3.6), { depth: .3, bevelEnabled: false }), wallM, 0, 5, z, nave);
  for (const sd of [-1, 1]) { const r = bx(slateM, 5.5, .22, 10.8, sd * 1.72, 6.82, 0, nave); r.rotation.z = -sd * .8; }
  bx(trimM, .3, .3, 10.9, 0, 8.62, 0, nave);
  // broken roof: a missing patch with the rafters showing
  bx(darkM, 1.4, .24, 1.8, 1.75, 6.84, -2, nave).rotation.z = -.8;
  for (let i = 0; i < 3; i++) bx(woodM2, .12, .16, 2.1, 1.75 + (i - 1) * .4, 6.95 + (i - 1) * -.35, -2, nave).rotation.z = -.8;
  for (const sd of [-1, 1]) {
    for (const z of [-4.6, -1.6, 1.6, 4.6]) { bx(trimM, .55, 4, .7, sd * 3.75, 2, z, nave); const cap = bx(trimM, .55, .9, .7, sd * 3.62, 4.25, z, nave); cap.rotation.z = sd * .5; }
    for (const z of [-3.1, 0, 3.1]) lancet(nave, .78, 2.1, sd * 3.48, 2.7, z, sd * Math.PI / 2);
  }
  // facade: rose window, pointed doorway, steps
  const rose = mesh(G.cyl, church.winM, 0, 6.3, 5.36, nave); rose.scale.set(.9, .12, .9); rose.rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(.95, .14, 6, 24), trimM, 0, 6.3, 5.42, nave);
  for (let i = 0; i < 4; i++) bx(trimM, 1.8, .07, .08, 0, 6.3, 5.46, nave).rotation.z = i * Math.PI / 4;
  for (const [w, h, z] of [[2.5, 3.3, 5.06], [2.1, 3.05, 5.12], [1.7, 2.8, 5.18]]) { bx(trimM, w, h - .4, .1, 0, (h - .4) / 2 + .5, z, nave); mesh(new THREE.ExtrudeGeometry(tri(w, w * .55), { depth: .1, bevelEnabled: false }), trimM, 0, h + .08, z - .05, nave); }
  bx(darkM, 1.4, 2.5, .1, 0, 1.75, 5.24, nave); mesh(new THREE.ExtrudeGeometry(tri(1.4, .6), { depth: .1, bevelEnabled: false }), darkM, 0, 3, 5.19, nave);
  bx(woodM2, .66, 2.4, .1, -.36, 1.72, 5.3, nave);
  const leaf = new THREE.Group(); leaf.position.set(.7, 0, 5.28); leaf.rotation.y = -1.15; nave.add(leaf); bx(woodM2, .66, 2.4, .1, -.33, 1.72, 0, leaf);
  for (let i = 0; i < 3; i++) bx(baseM, 3 - i * .4, .2, .6, 0, .1 + i * .2, 6.3 - i * .45, nave);
  // apse: the rounded back end
  const apse = mesh(new THREE.CylinderGeometry(3.2, 3.2, 5, 18, 1, false, Math.PI / 2, Math.PI), wallM, 0, 2.5, -5.2, nave);
  mesh(new THREE.ConeGeometry(3.5, 2.8, 18, 1, false, Math.PI / 2, Math.PI), slateM, 0, 6.4, -5.2, nave);
  for (const a of [-.9, 0, .9]) lancet(nave, .55, 1.7, Math.sin(Math.PI + a) * 3.22, 2.8, -5.2 + Math.cos(Math.PI + a) * 3.22, Math.PI + a);
  // cracks
  for (const [x, y, z, ry] of [[3.52, 1.2, -1.5, Math.PI / 2], [-3.52, 3.4, 1.6, Math.PI / 2], [1.9, 2.2, 5.02, 0]]) { let cy = y, cx = 0; const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; nave.add(c); for (let i = 0; i < 5; i++) { const nx = cx + rr(-.3, .3), ny = cy - rr(.25, .45); const seg = bx(darkM, .05, Math.hypot(nx - cx, ny - cy) + .04, .04, (cx + nx) / 2, (cy + ny) / 2, .02, c); seg.rotation.z = Math.atan2(nx - cx, cy - ny); cx = nx; cy = ny; } }
  // bell tower at the front corner, leaning against the storm, with a twisted spire
  const tw = new THREE.Group(); tw.position.set(-3.4, 0, 4.4); tw.rotation.z = .07; tw.rotation.x = -.04; g.add(tw);
  bx(baseM, 3.2, .6, 3.2, 0, .3, 0, tw);
  bx(towerM, 2.8, 8.4, 2.8, 0, 4.5, 0, tw);
  for (const y of [3.2, 6.4]) bx(trimM, 3, .2, 3, 0, y, 0, tw);
  for (const [x, z, ry] of [[0, 1.41, 0], [0, -1.41, Math.PI], [1.41, 0, Math.PI / 2], [-1.41, 0, -Math.PI / 2]]) { const w = lancet(tw, .8, 1.3, x, 7.5, z, ry, darkM); if (z > 1) lancet(tw, .4, 1, x, 4.6, z, ry); }
  const bell = mesh(new THREE.CylinderGeometry(.25, .45, .6, 12, 1, true), M("#6a5a3a", { side: THREE.DoubleSide }), 0, 7.5, 0, tw); bell.rotation.z = .3;
  bx(trimM, 3.1, .25, 3.1, 0, 8.8, 0, tw);
  for (const [x, z] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) { bx(trimM, .35, .7, .35, x, 9.2, z, tw); mesh(new THREE.ConeGeometry(.22, .7, 4), trimM, x, 9.9, z, tw).rotation.y = Math.PI / 4; }
  const spire = new THREE.Group(); spire.position.y = 8.9; spire.rotation.z = .12; spire.rotation.x = -.06; tw.add(spire);
  const cone = mesh(new THREE.ConeGeometry(1.45, 5, 8, 4), slateM, 0, 2.5, 0, spire);
  { const pos = cone.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + 2.5; pos.setX(i, pos.getX(i) + y * y * .02); } cone.geometry.computeVertexNormals(); }
  const cross = new THREE.Group(); cross.position.set(.5, 5, 0); cross.rotation.z = -.45; spire.add(cross);
  bx(ironM, .12, 1.2, .12, 0, .6, 0, cross); bx(ironM, .65, .12, .12, 0, .82, 0, cross);
  church.L.position.set(CH.x, 11, CH.z + 4); scene.add(church.L);
  rects.push({ x0: CH.x - 3.9, x1: CH.x + 3.9, z0: CH.z - 5.4, z1: CH.z + 5.3 }, { x0: CH.x - 5, x1: CH.x - 1.8, z0: CH.z + 2.8, z1: CH.z + 6 });
  obstacles.push({ x: CH.x, z: CH.z - 5.2, r: 3.3 });
  // a dark cloud that never leaves
  const cloudM = M("#24262c"); cloudM.fog = false;
  const cloud = new THREE.Group(); cloud.position.set(CH.x, 15, CH.z + 1); scene.add(cloud); church.cloud = cloud;
  for (let i = 0; i < 9; i++) { const c = mesh(G.sphere, cloudM, rr(-6, 6), rr(-.6, .6), rr(-4, 4), cloud, false); c.scale.set(rr(2.2, 3.6), rr(.9, 1.4), rr(2, 3)); c.userData.noOutline = true; }
}
// ---------- graveyard: mossy stone tombs in rows, behind iron fences on both sides of the church ----------
{
  const mossC = ["#a8ac98", "#9aa088", "#b2ae9e", "#8e9480"], stoneCache = {}, stoneT = (c) => (stoneCache[c] ||= Mt(TX.stone, c)), ironM = M("#1c1a1a"), soilM = Mt(TX.dirt, "#8a7a68");
  const add = (p, m, w, h, d, x, y, z) => { const o = mesh(G.box, m, x, y, z, p); o.scale.set(w, h, d); return o; };
  const roundTop = (p, m, r, d, y) => { const c = mesh(G.cyl, m, 0, y, 0, p); c.scale.set(r, d, r); c.rotation.x = Math.PI / 2; };
  const prism = (p, m, w, h, d, y, z = 0) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), m, 0, y, z - d / 2, p); };
  const crossOn = (p, m, y, s = 1) => { add(p, m, .1 * s, .8 * s, .1 * s, 0, y + .4 * s, 0); add(p, m, .45 * s, .1 * s, .1 * s, 0, y + .55 * s, 0); };
  // each tomb faces +z; the grave itself (slab or mound) lies in front of the headstone
  const TOMBS = [
    (t, m) => { add(t, m, .95, .25, .5, 0, .12, 0); add(t, m, .8, 1.1, .32, 0, .8, 0); prism(t, m, 1, .45, .4, 1.35); add(t, M("#16120e"), .45, .6, .05, 0, .8, .17); },
    (t, m) => { add(t, m, .85, .22, .42, 0, .11, 0); add(t, m, .62, .75, .18, 0, .6, 0); roundTop(t, m, .31, .18, .98); },
    (t, m) => { add(t, m, .8, .35, .8, 0, .17, 0); add(t, m, .55, .4, .55, 0, .55, 0); const o = mesh(new THREE.CylinderGeometry(.11, .2, 1.9, 4), m, 0, 1.7, 0, t); o.rotation.y = Math.PI / 4; const c = mesh(new THREE.ConeGeometry(.15, .3, 4), m, 0, 2.8, 0, t); c.rotation.y = Math.PI / 4; },
    (t, m) => { add(t, m, 1, .2, 1, 0, .1, 0); add(t, m, .75, .25, .75, 0, .32, 0); add(t, m, .48, .7, .48, 0, .8, 0); prism(t, m, .55, .3, .5, 1.15); crossOn(t, m, 1.4); },
    (t, m) => { add(t, m, .45, .55, .14, 0, .27, 0); roundTop(t, m, .225, .14, .55); },
    (t, m) => { const s = mesh(RB(.95, .25, 1.9, .06), m, 0, .12, .75, t); add(t, m, .5, .6, .12, 0, .3, -.15); roundTop(t, m, .25, .12, .6); },
    (t, m) => { add(t, m, 1, .45, 1.9, 0, .22, .75); prism(t, m, 1, .35, 1.9, .45, .75); },
    (t, m) => { add(t, m, 1.1, .25, 2, 0, .12, .75); add(t, m, .95, .25, 1.8, 0, .37, .75); add(t, m, .8, .2, 1.6, 0, .6, .75); },
    (t, m) => { for (const [x, z, w, d] of [[-.45, .75, .1, 1.9], [.45, .75, .1, 1.9], [0, -.15, 1, .1], [0, 1.65, 1, .1]]) add(t, m, w, .22, d, x, .11, z); add(t, soilM, .8, .08, 1.7, 0, .05, .75); crossOn(t, m, .1, .8); },
  ];
  const fence = (pts) => {
    // stone posts with iron bars between them, merged so the whole fence is one mesh
    const bars = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx2, bz] = pts[i + 1], L = Math.hypot(bx2 - ax, bz - az), ang = -Math.atan2(bz - az, bx2 - ax);
      for (let k = 0; k <= Math.round(L / 2.2); k++) { const u = k / Math.round(L / 2.2), x = ax + (bx2 - ax) * u, z = az + (bz - az) * u; add(scene, stoneT("#a8a494"), .35, 1.3, .35, x, .65, z); mesh(G.box, stoneT("#a8a494"), x, 1.38, z).scale.set(.45, .12, .45); }
      for (let d = .2; d < L - .1; d += .22) { const x = ax + (bx2 - ax) * d / L, z = az + (bz - az) * d / L; bars.push(new THREE.BoxGeometry(.04, 1.05, .04).translate(x, .55, z)); bars.push(new THREE.ConeGeometry(.05, .14, 4).translate(x, 1.12, z)); }
      for (const y of [.25, .95]) bars.push(new THREE.BoxGeometry(L, .05, .05).rotateY(ang).translate((ax + bx2) / 2, y, (az + bz) / 2));
      walls.push({ ax, az, bx: bx2, bz, r: .2 });
    }
    mesh(mergeGeometries(bars), ironM, 0, 0, 0, scene);
  };
  for (const sd of [-1, 1]) {
    const x0 = CH.x + sd * 5.6, x1 = CH.x + sd * 10.6, z0 = CH.z - 6, z1 = CH.z + 3.6;
    fence([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      if (R() < .12) continue;
      const x = Math.min(x0, x1) + .9 + col * 1.6 + rr(-.12, .12), z = z0 + .5 + row * 3 + rr(-.1, .1);
      const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.set(rr(-.04, .04), rr(-.12, .12), rr(-.07, .07)); scene.add(t);
      const kind = Math.floor(R() * TOMBS.length); TOMBS[kind](t, stoneT(pick(mossC)));
      if (kind < 5) add(t, M("#3e3628"), .8, .04, 1.4, 0, .02, .95);
      obstacles.push({ x, z: z + .5, r: .7 });
    }
    deadTree(CH.x + sd * 9.8, CH.z - 7.6, rr(1.1, 1.3));
  }
}
// a jagged bolt from the cloud, rebuilt each strike
function strikeBolt() {
  if (church.bolt) { church.bolt.children.forEach((t) => t.geometry.dispose()); scene.remove(church.bolt); }
  // strikes the graveyard and the trees around the church, where the camera can see it land
  const a = rnd(0, TAU), r = rnd(4.5, 9), tgt = new THREE.Vector3(CH.x + Math.cos(a) * r * 1.1, 0, CH.z + 2 + Math.sin(a) * r);
  const pts = [new THREE.Vector3(tgt.x + rnd(-3, 3), 15, tgt.z + rnd(-2, 2))], n = 9;
  for (let i = 1; i < n; i++) { const k = i / n; pts.push(new THREE.Vector3(lerp(pts[0].x, tgt.x, k) + rnd(-.8, .8), lerp(15, tgt.y, k), lerp(pts[0].z, tgt.z, k) + rnd(-.8, .8))); }
  pts.push(tgt);
  const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  church.bolt = new THREE.Group(); church.bolt.userData.noOutline = true; scene.add(church.bolt);
  church.boltM ||= [new THREE.MeshBasicMaterial({ color: "#f4f6ff", fog: false }), new THREE.MeshBasicMaterial({ color: "#8aa4ff", fog: false, transparent: true, opacity: .35, depthWrite: false })];
  for (const [rad, m] of [[.13, church.boltM[0]], [.4, church.boltM[1]]]) { const t = new THREE.Mesh(new THREE.TubeGeometry(path, 40, rad, 6, false), m); t.userData.noOutline = true; church.bolt.add(t); }
  for (let i = 0; i < 14; i++) spawnAsh(tgt.x + rnd(-.3, .3), .2, tgt.z + rnd(-.3, .3), "spark");
  church.f = 1; church.tx = tgt.x; church.tz = tgt.z;
  const d = Math.hypot(P.x - CH.x, P.z - CH.z);
  setTimeout(() => snd("thunder", P.inside ? (curFloor === 2 ? .9 : .35) : Math.max(.25, 1.1 - d / 40)), 120 + d * 12);
}
function updateChurch(dt, time) {
  church.t -= dt;
  if (church.t <= 0 && !introOn) { strikeBolt(); church.t = rnd(5, 11); }
  church.f = Math.max(0, church.f - dt * 2.2);
  const f = church.f, flick = f > .55 ? 1 : f > .4 ? .15 : f > .25 ? .8 : f;
  if (church.bolt) church.bolt.visible = flick > .5;
  church.L.intensity = flick * 140;
  church.winM.emissiveIntensity = .5 + lampK * 1.1 + flick * 2;
  church.cloud.rotation.y = time * .03;
  if (!P.inside && boltT < 0) flashEl.style.opacity = flick * Math.max(0, .22 - Math.hypot(P.x - CH.x, P.z - CH.z) / 140);
}

export { church, updateChurch };

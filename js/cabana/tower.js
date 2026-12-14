import "./church.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, TAU, TX, canvasTex, mesh, rr, scene } from "./core.js";
import { TDOOR, TOWER, obstacles } from "./layout.js";
import { flickers } from "./cabin.js";
import { P } from "./hero.js";
import { sndAt } from "./sound.js";

// ---------- the ranger's lookout tower: tall, leaning, crows on the rail and a lantern that won't die ----------
const tower = { crows: [] };
{
  const g = new THREE.Group(); g.position.set(TOWER.x, 0, TOWER.z); g.rotation.set(.02, .12, -.035); scene.add(g);
  const timM = Mt(TX.wood, "#9a8470"), boardM = Mt(TX.plank, "#9a8a78"), darkB = Mt(TX.plank, "#6a5a4a"), roofM = Mt(TX.plank, "#5a4a42"), conM = Mt(TX.stone, "#a8a298"), UPv = new THREE.Vector3(0, 1, 0);
  const beam = (a, b, r = .1, m = timM, p = g) => { const d = new THREE.Vector3().subVectors(b, a), o = mesh(G.cyl, m, 0, 0, 0, p); o.scale.set(r, d.length(), r); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UPv, d.normalize()); return o; };
  const bx = (m, w, h, d, x, y, z, p = g) => { const o = mesh(G.box, m, x, y, z, p); o.scale.set(w, h, d); return o; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), H = 7, B = 2.3, T = 1.55;
  // legs, levels and X braces
  const corner = (sx, sz, y) => { const k = y / H, r = B + (T - B) * k; return V(sx * r, y, sz * r); };
  const C4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of C4) { bx(conM, .7, .4, .7, sx * B, .2, sz * B); beam(corner(sx, sz, 0), corner(sx, sz, H), .14); obstacles.push({ x: TOWER.x + sx * B, z: TOWER.z + sz * B, r: .5 }); }
  for (let i = 0; i < 4; i++) {
    const [ax, az] = C4[i], [bx2, bz] = C4[(i + 1) % 4];
    for (const y of [2.4, 4.7]) beam(corner(ax, az, y), corner(bx2, bz, y), .07);
    for (const [y0, y1] of [[.3, 2.4], [2.4, 4.7], [4.7, H]]) { if (i === 2 && y0 === .3) continue; beam(corner(ax, az, y0), corner(bx2, bz, y1), .05); beam(corner(bx2, bz, y0), corner(ax, az, y1), .05); }
  }
  // zigzag stairs up the south face: two flights and a landing
  const flight = (x0, y0, x1, y1, z) => {
    const n = Math.round((y1 - y0) / .32);
    for (let i = 0; i < n; i++) { const k = (i + .5) / n; bx(boardM, .32, .06, .9, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z); }
    for (const dz of [-.47, .47]) beam(V(x0, y0, z + dz), V(x1, y1, z + dz), .05);
    beam(V(x0, y0 + 1, z + .5), V(x1, y1 + 1, z + .5), .03, darkB);
  };
  flight(3.2, 0, -.6, 3.5, 3.15); bx(boardM, 1.3, .1, 1.2, -1.3, 3.5, 3.1); beam(V(-1.9, 0, 3.6), V(-1.9, 3.5, 3.6), .07);
  flight(-.6, 3.5, 1.2, 7, 2.35); bx(boardM, 1.2, .1, 1.1, 1.8, 7, 2.35);
  // lookout deck and the cabin on top
  bx(boardM, 4.9, .25, 4.9, 0, H, 0);
  for (let i = 0; i < 4; i++) { const [ax, az] = C4[i], [bx2, bz] = C4[(i + 1) % 4], a = V(ax * 2.4, H + 1, az * 2.4), b = V(bx2 * 2.4, H + 1, bz * 2.4); beam(a, b, .04, darkB); for (let k = 0; k <= 6; k++) { const q = a.clone().lerp(b, k / 6); if (i === 2 && k > 3) continue; beam(V(q.x, H, q.z), q, .035, darkB); } }
  const cab = new THREE.Group(); cab.position.y = H + .12; g.add(cab);
  bx(boardM, 3.4, 2.6, 3.4, 0, 1.3, 0, cab);
  const glassM = M("#ffc070", { emissive: "#e08a30", emissiveIntensity: .8 });
  for (const [x, z, ry] of [[0, 1.71, 0], [0, -1.71, 0], [1.71, 0, Math.PI / 2], [-1.71, 0, Math.PI / 2]]) {
    const w = new THREE.Group(); w.position.set(x, 1.55, z); w.rotation.y = ry; cab.add(w);
    bx(darkB, 2.7, 1.15, .1, 0, 0, 0, w); bx(glassM, 2.5, .95, .12, 0, 0, 0, w);
    for (const u of [-.42, .42]) bx(darkB, .07, .95, .16, u * 2.5 / .84 * .28, 0, 0, w);
  }
  // one window boarded shut, a few boards missing
  for (const a of [.5, -.45]) bx(boardM, 2.4, .16, .08, 0, 1.55 + (a > 0 ? .15 : -.2), 1.8, cab).rotation.z = a * .4;
  bx(M("#1a1410"), .5, .9, .08, -1.25, .5, 1.72, cab);
  const roof = mesh(new THREE.ConeGeometry(3.3, 1.7, 4), roofM, 0, 3.45, 0, cab); roof.rotation.y = Math.PI / 4; roof.rotation.z = .05;
  beam(V(.6, H + 3.6, .2), V(.75, H + 5.2, .3), .03, M("#2a2622"));
  // a lantern hanging off the deck, flickering
  const lanM = M("#ffb050", { emissive: "#ff9030", emissiveIntensity: 2 });
  beam(V(2.4, H + 1, 2.4), V(2.75, H + 1.1, 2.75), .03, darkB);
  bx(M("#1c1a1a"), .24, .34, .24, 2.75, H + .75, 2.75); bx(lanM, .17, .26, .17, 2.75, H + .75, 2.75);
  const L = new THREE.PointLight("#ffa050", 4, 10, 2); L.position.set(TOWER.x + 2.8, H + .7, TOWER.z + 2.8); scene.add(L); flickers.push({ L, base: 4, m: lanM });
  // crows on the rail
  const crowM = M("#141216"), beakM = M("#4a4440");
  for (const [x, z, ry] of [[-1.2, 2.4, .3], [.9, 2.4, -.5], [2.4, -1.4, 1.4]]) {
    const c = new THREE.Group(); c.position.set(x, H + 1.05, z); c.rotation.y = ry; g.add(c);
    mesh(G.sphere, crowM, 0, .12, 0, c).scale.set(.13, .13, .22);
    const head = new THREE.Group(); head.position.set(0, .27, .14); c.add(head);
    mesh(G.sphere, crowM, 0, 0, 0, head).scale.setScalar(.09); mesh(G.cone, beakM, 0, -.01, .12, head).scale.set(.035, .12, .035); head.children[1].rotation.x = Math.PI / 2;
    mesh(G.box, crowM, 0, .1, -.24, c).scale.set(.12, .03, .18);
    tower.crows.push({ head, o: rr(0, TAU) });
  }
  // the old sign at the foot of the stairs
  const sg = new THREE.Group(); sg.position.set(TDOOR.x + 1.1, 0, TDOOR.z - .2); sg.rotation.y = -.5; sg.rotation.z = -.08; scene.add(sg);
  mesh(G.cyl, timM, 0, .7, 0, sg).scale.set(.08, 1.4, .08);
  const stx = canvasTex(256, 96, (c, w, h) => { c.fillStyle = "#7a5e44"; c.fillRect(0, 0, w, h); c.strokeStyle = "#4a3424"; c.lineWidth = 3; for (let y = 24; y < h; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 2); c.stroke(); } c.fillStyle = "#1c120a"; c.textAlign = "center"; c.font = "700 26px Georgia, serif"; c.fillText("TORRE DE", w / 2, 42); c.fillText("VIGILANCIA", w / 2, 76); });
  const sside = Mt(TX.wood, "#a08870"); mesh(G.box, [sside, sside, sside, sside, Mt(stx), sside], 0, 1.3, .06, sg).scale.set(1.5, .56, .08);
  obstacles.push({ x: sg.position.x, z: sg.position.z, r: .3 });
}
function updateTower(dt, time) {
  for (const c of tower.crows) { const k = Math.sin(time * 1.3 + c.o); c.head.rotation.y = k > .7 ? .8 : k < -.7 ? -.8 : 0; c.head.rotation.x = Math.sin(time * 7 + c.o) > .96 ? .5 : 0; }
  if (!P.inside && Math.hypot(P.x - TOWER.x, P.z - TOWER.z) < 9 && Math.random() < dt * .12) sndAt("caw", TOWER.x, TOWER.z);
}

export { tower, updateTower };

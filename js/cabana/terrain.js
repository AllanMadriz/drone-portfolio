import "./layout.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, TAU, TX, mesh, pick, rng, roundRectShape, rr, scene, softTex } from "./core.js";
import { BOAT_HOME, BRANCH, CPATH, DOCK, ID, IW, LAKE, PATH, TPATH } from "./layout.js";
import { P } from "./hero.js";

// ---------- island ----------
const grassTop = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(IW, ID, 6), { depth: 0.6, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.45, bevelSegments: 4, curveSegments: 24 }), Mt(TX.grass));
grassTop.rotation.x = Math.PI / 2; grassTop.position.y = -0.35; grassTop.receiveShadow = true; scene.add(grassTop);
const dirt = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRectShape(IW - 0.4, ID - 0.4, 5.8), { depth: 3.2, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 3, curveSegments: 24 }), Mt(TX.dirt));
dirt.rotation.x = Math.PI / 2; dirt.position.y = -1.0; dirt.receiveShadow = true; scene.add(dirt);
const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 64), M("#16252b"));
sea.rotation.x = -Math.PI / 2; sea.position.y = -3.6; sea.receiveShadow = true; sea.userData.noOutline = true; scene.add(sea);

// path stones
const stoneMat = Mt(TX.stone, "#cfc6b0");
for (const P of [PATH, BRANCH]) for (let i = 0; i < P.length - 1; i++) {
  const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az);
  for (let t = 0; t < L; t += 0.95) { const k = t / L, s = mesh(G.cyl, stoneMat, ax + (bx - ax) * k + rr(-.3, .3), 0.03, az + (bz - az) * k + rr(-.2, .2), scene, false); s.scale.set(rr(.38, .55), 0.08, rr(.34, .5)); s.rotation.y = rr(0, TAU); }
}
// the church walk draws from its own seed, so the forest keeps its original layout
{ const Rc = rng(11), rc = (a, b) => a + Rc() * (b - a); for (const P of [CPATH, TPATH]) for (let i = 0; i < P.length - 1; i++) {
  const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az);
  for (let t = 0; t < L; t += 0.95) { const k = t / L, s = mesh(G.cyl, stoneMat, ax + (bx - ax) * k + rc(-.3, .3), 0.03, az + (bz - az) * k + rc(-.2, .2), scene, false); s.scale.set(rc(.38, .55), 0.08, rc(.34, .5)); s.rotation.y = rc(0, TAU); }
} }

// ---------- lake ----------
mesh(G.cyl, M("#5c5038"), LAKE.x, 0.0, LAKE.z, scene, false).scale.set(LAKE.rx + 1.0, 0.06, LAKE.rz + 0.9);
const water = mesh(new THREE.CylinderGeometry(1, 1, 1, 72), M("#294952", { transparent: true, opacity: 0.95 }), LAKE.x, 0.03, LAKE.z, scene, false);
water.scale.set(LAKE.rx, 0.06, LAKE.rz);
const deep = mesh(new THREE.CylinderGeometry(1, 1, 1, 60), M("#1d3840"), LAKE.x + 0.5, 0.035, LAKE.z + 0.3, scene, false);
deep.scale.set(LAKE.rx * 0.55, 0.06, LAKE.rz * 0.5); deep.userData.noOutline = true;
const moonGlint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, color: "#b9cce6", transparent: true, opacity: 0.22, depthWrite: false }));
moonGlint.position.set(LAKE.x - 2, 0.08, LAKE.z - 1.5); moonGlint.scale.set(6, 1, 2.2); scene.add(moonGlint);
for (let i = 0; i < 46; i++) {
  const a = i / 46 * TAU + rr(-.05, .05); const x = LAKE.x + Math.cos(a) * (LAKE.rx + 0.5), z = LAKE.z + Math.sin(a) * (LAKE.rz + 0.45);
  if (x < DOCK.x1 + 0.5 && z > DOCK.z0 - 1 && z < DOCK.z1 + 1) continue;
  const r = mesh(G.rock, Mt(TX.stone, pick(["#ffffff", "#d8d2c4", "#c4beb0"])), x, 0.1, z); r.scale.set(rr(.3, .6), rr(.2, .35), rr(.3, .5)); r.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
}
for (let i = 0; i < 9; i++) {
  const a = rr(0, TAU), k = rr(.45, .9), x = LAKE.x + Math.cos(a) * LAKE.rx * k, z = LAKE.z + Math.sin(a) * LAKE.rz * k, s = rr(.35, .65);
  if (x < DOCK.x1 + 2 && Math.abs(z - BOAT_HOME.z) < 2) continue;
  const p = mesh(new THREE.CylinderGeometry(1, 1, 0.04, 20, 1, false, 0.4, TAU - 0.4), M("#4a5e34"), x, 0.08, z, scene, false); p.scale.set(s, 1, s); p.rotation.y = rr(0, TAU);
  if (s > .55) mesh(G.sphere, M("#b98a9a"), x, 0.16, z, scene, false).scale.set(.12, .1, .12);
}
for (let i = 0; i < 22; i++) {
  const a = rr(-1.6, 1.9), x = LAKE.x + Math.cos(a) * (LAKE.rx + 0.15), z = LAKE.z + Math.sin(a) * (LAKE.rz + 0.1), h = rr(.9, 1.6);
  mesh(G.cyl, M("#5a6234"), x, h / 2, z).scale.set(.03, h, .03);
  if (i % 2) mesh(new THREE.CapsuleGeometry(1, 2, 4, 8), M("#4a2e18"), x, h - 0.1, z).scale.set(.07, .1, .07);
}
// dock with a lantern at the end
{
  const pm = [Mt(TX.wood, "#d8c0a8"), Mt(TX.wood, "#c4aa90")], post = Mt(TX.wood, "#8a7060");
  for (let x = DOCK.x0, k = 0; x < DOCK.x1; x += 0.42, k++) { const p = mesh(G.box, pm[k % 2], x + 0.2, 0.3, (DOCK.z0 + DOCK.z1) / 2 + rr(-.03, .03)); p.scale.set(0.38, 0.1, DOCK.z1 - DOCK.z0); p.rotation.y = rr(-.02, .02); }
  for (const x of [DOCK.x0 + 1.8, DOCK.x0 + 4, DOCK.x1]) for (const z of [DOCK.z0, DOCK.z1]) mesh(G.cyl, post, x, 0.35, z).scale.set(.1, .85, .1);
  for (const z of [DOCK.z0, DOCK.z1]) mesh(G.box, post, (DOCK.x0 + DOCK.x1) / 2, 0.22, z).scale.set(DOCK.x1 - DOCK.x0, 0.08, 0.08);
  mesh(G.cyl, post, DOCK.x1 - 0.2, 0.9, DOCK.z0 + 0.15).scale.set(.06, 1.2, .06);
  mesh(G.box, M("#ffd890", { emissive: "#ffa040", emissiveIntensity: 1.4 }), DOCK.x1 - 0.2, 1.55, DOCK.z0 + 0.15, scene, false).scale.set(.18, .24, .18);
}

export { dirt, moonGlint, sea, water };

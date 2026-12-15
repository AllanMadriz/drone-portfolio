import "./tower.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, RB, mesh, scene } from "./core.js";
import { START } from "./layout.js";

// ---------- you, as a vinyl figure: big head, beard, round shades, purple tee ----------
function makeHero() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M("#efc3a0"), tee = M("#5d4f66"), shorts = M("#1e1c20"), sock = M("#18161a"), shoe = M("#8c9099"), sole = M("#e6e4de"), hair = M("#4a3020"), beard = M("#563a26");
  const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.5, 0); body.add(p); mesh(new THREE.CapsuleGeometry(0.09, 0.18, 4, 10), skin, 0, -0.16, 0, p); mesh(G.cyl, sock, 0, -0.33, 0, p).scale.set(0.095, 0.14, 0.095); mesh(RB(0.2, 0.12, 0.32, 0.05), shoe, 0, -0.44, 0.05, p); mesh(RB(0.21, 0.04, 0.33, 0.02), sole, 0, -0.5, 0.05, p); return p; };
  const legL = leg(-0.14), legR = leg(0.14);
  mesh(RB(0.6, 0.3, 0.42, 0.1), shorts, 0, 0.58, 0, body);
  mesh(RB(0.72, 0.58, 0.46, 0.14), tee, 0, 0.98, 0, body);
  mesh(G.box, M("#d8d0e0"), 0, 1.1, 0.235, body, false).scale.set(0.12, 0.025, 0.01);
  const arm = (x) => {
    const p = new THREE.Group(); p.position.set(x, 1.18, 0); body.add(p);
    mesh(RB(0.24, 0.28, 0.27, 0.09), tee, x > 0 ? 0.04 : -0.04, -0.08, 0, p);
    const fa = mesh(new THREE.CapsuleGeometry(0.075, 0.2, 4, 10), skin, x > 0 ? 0.05 : -0.05, -0.32, 0, p); fa.rotation.z = x > 0 ? 0.1 : -0.1;
    mesh(G.sphere, skin, x > 0 ? 0.07 : -0.07, -0.48, 0, p).scale.setScalar(0.09);
    if (x < 0) { const b = mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 16), M("#c84a4a"), -0.065, -0.4, 0, p); b.rotation.x = Math.PI / 2; }
    return p;
  };
  const armL = arm(-0.42), armR = arm(0.42);
  mesh(G.cyl, skin, 0, 1.31, 0, body).scale.set(0.12, 0.1, 0.12);
  const head = new THREE.Group(); head.position.set(0, 1.86, 0); body.add(head);
  mesh(RB(1.04, 0.96, 0.92, 0.3, 4), skin, 0, 0, 0, head);
  for (const x of [-0.53, 0.53]) mesh(G.sphere, skin, x, -0.02, -0.02, head).scale.set(0.07, 0.13, 0.1);
  // short hair: a cap that follows the head, a soft fringe at the front
  mesh(RB(1.07, 0.3, 0.95, 0.15), hair, 0, 0.36, -0.015, head);
  mesh(RB(1.06, 0.62, 0.2, 0.1), hair, 0, 0.08, -0.385, head);
  const fringe = mesh(RB(0.86, 0.12, 0.2, 0.06), hair, 0.03, 0.45, 0.34, head); fringe.rotation.x = -0.25;
  // full beard, moustache and a big smile; the beard stops behind the jaw so the nape stays bare
  mesh(RB(1.08, 0.5, 0.62, 0.22), beard, 0, -0.27, 0.19, head);
  mesh(RB(0.5, 0.11, 0.1, 0.05), beard, 0, -0.1, 0.46, head);
  mesh(RB(0.32, 0.09, 0.06, 0.04), M("#f4f0e6"), 0, -0.21, 0.495, head, false);
  mesh(G.sphere, skin, 0, 0.0, 0.48, head, false).scale.set(0.07, 0.06, 0.05);
  // eyes behind lightly tinted round glasses, with eyebrows
  const frameM = M("#2a1e16"), lensM = M("#24303e", { transparent: true, opacity: 0.5 });
  for (const x of [-0.21, 0.21]) {
    mesh(G.sphere, M("#1a120c"), x, 0.1, 0.455, head, false).scale.set(0.055, 0.075, 0.03);
    mesh(G.sphere, M("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.6 }), x + 0.02, 0.13, 0.48, head, false).scale.setScalar(0.018);
    const ln = mesh(G.cyl, lensM, x, 0.1, 0.5, head, false); ln.scale.set(0.15, 0.012, 0.15); ln.rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 28), frameM, x, 0.1, 0.5, head, false);
    const brow = mesh(RB(0.2, 0.045, 0.04, 0.02), hair, x, 0.3, 0.47, head, false); brow.rotation.z = x > 0 ? -0.12 : 0.12;
  }
  mesh(G.box, frameM, 0, 0.12, 0.505, head, false).scale.set(0.12, 0.018, 0.02);
  for (const x of [-0.5, 0.5]) mesh(G.box, frameM, x, 0.1, 0.25, head, false).scale.set(0.016, 0.018, 0.5);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, legL, legR, armL, armR, head };
}
const hero = makeHero(); scene.add(hero.root);
const humanOnly = [], skelOnly = [];
{
  const bone = M("#e9e1c9"), hole = M("#120c0a");
  const sk = (geo, mat, x, y, z, parent) => { const m = mesh(geo, mat, x, y, z, parent); skelOnly.push(m); return m; };
  for (const c of hero.legR.children) humanOnly.push(c);
  sk(G.cyl, bone, 0, -0.2, 0, hero.legR).scale.set(0.035, 0.36, 0.035);
  sk(G.sphere, bone, 0, -0.38, 0, hero.legR).scale.setScalar(0.05);
  sk(RB(0.12, 0.05, 0.26, 0.02), bone, 0, -0.47, 0.06, hero.legR);
  for (const c of hero.armR.children.slice(1)) humanOnly.push(c);
  for (const dz of [-.03, .03]) sk(G.cyl, bone, 0.05, -0.32, dz, hero.armR).scale.set(0.022, 0.3, 0.022);
  sk(RB(0.1, 0.07, 0.08, 0.02), bone, 0.06, -0.49, 0, hero.armR);
  for (const dz of [-.03, 0, .03]) sk(G.cyl, bone, 0.06, -0.57, dz, hero.armR).scale.set(0.012, 0.1, 0.012);
  sk(RB(0.32, 0.46, 0.05, 0.02), hole, 0.17, 0.98, 0.215, hero.body);
  for (const y of [0.84, 0.95, 1.06]) sk(RB(0.26, 0.035, 0.035, 0.015), bone, 0.17, y, 0.245, hero.body).rotation.z = -0.12;
  sk(RB(0.04, 0.44, 0.04, 0.015), bone, 0.03, 0.98, 0.245, hero.body);
  for (const c of hero.head.children) if ((c.position.x > 0.1 && c.position.z > 0.15) || c.position.y > 0.5) humanOnly.push(c);
  sk(RB(0.58, 1.1, 1.08, 0.26, 4), bone, 0.285, 0.03, 0.01, hero.head);
  sk(G.sphere, hole, 0.22, 0.1, 0.53, hero.head).scale.set(0.13, 0.15, 0.04);
  sk(G.sphere, M("#ffb030", { emissive: "#ff8a10", emissiveIntensity: 2.5 }), 0.22, 0.1, 0.565, hero.head).scale.setScalar(0.035);
  sk(G.cone, hole, 0.06, -0.06, 0.545, hero.head).scale.set(0.05, 0.1, 0.02);
  sk(RB(0.3, 0.05, 0.03, 0.01), hole, 0.16, -0.21, 0.555, hero.head);
  for (let i = 0; i < 4; i++) sk(RB(0.055, 0.08, 0.03, 0.01), bone, 0.04 + i * 0.07, -0.2, 0.57, hero.head);
  for (const [x, y, r] of [[0.3, 0.45, .5], [0.42, 0.3, -.4]]) { const c = sk(G.box, hole, x, y, 0.42, hero.head); c.scale.set(0.12, 0.015, 0.02); c.rotation.z = r; }
  for (const m of skelOnly) m.visible = false;
}
function setForm(night) { for (const m of humanOnly) m.visible = !night; for (const m of skelOnly) m.visible = night; }
const P = { x: START.x, z: START.z, face: 0, faceT: 0, moving: false, ph: 0, mode: "walk", chair: null };
// soft light around you so the figure reads at night
const heroLight = new THREE.PointLight("#ffd8a8", 2.2, 6, 2); scene.add(heroLight);

// drone companion with a blinking light
const drone = new THREE.Group(); scene.add(drone);
const props = [];
let droneLed;
{
  mesh(RB(0.42, 0.14, 0.32, 0.05), M("#c9ced6"), 0, 0, 0, drone);
  mesh(G.sphere, M("#1b1e24"), 0, -0.1, 0.14, drone).scale.setScalar(0.07);
  droneLed = mesh(G.sphere, M("#ff3a2a", { emissive: "#ff3a2a", emissiveIntensity: 3 }), 0, 0.08, -0.16, drone, false); droneLed.scale.setScalar(0.03);
  for (const [x, z] of [[-.32, -.26], [.32, -.26], [-.32, .26], [.32, .26]]) {
    const a = mesh(G.box, M("#9ea4ac"), x / 2, 0, z / 2, drone); a.scale.set(Math.abs(x) + .02, 0.04, 0.05); a.rotation.y = Math.atan2(-z, x);
    mesh(G.cyl, M("#2a2e34"), x, 0.04, z, drone).scale.set(0.04, 0.06, 0.04);
    const p = mesh(G.box, M("#dfe4ea", { transparent: true, opacity: .7 }), x, 0.08, z, drone, false); p.scale.set(0.34, 0.01, 0.04); props.push(p);
  }
}
const droneLamp = new THREE.PointLight("#bcd4ff", 1.4, 5, 2); drone.add(droneLamp);
const droneFlashL = new THREE.PointLight("#eef4ff", 0, 16, 1.5); drone.add(droneFlashL);

export { P, drone, droneFlashL, droneLamp, droneLed, hero, heroLight, makeHero, props, setForm };

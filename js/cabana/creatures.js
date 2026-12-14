import "./effects.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, RB, TAU, mesh, rnd, scene } from "./core.js";
import { CAB, lakeN } from "./layout.js";
import { P } from "./hero.js";
import { blocked } from "./collision.js";

// ---------- night creatures: zombies and a red-eyed beast ----------
function makeZombie(i) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(["#7d8f6a", "#8a8a6e", "#6f8270", "#86906a"][i % 4]), shirt = M(["#5a4838", "#4a4e5a", "#5e3a34", "#3e4a3a"][i % 4]), pants = M("#2e2c36"), dark = M("#0e0a08");
  const legs = [-0.14, 0.14].map((x) => { const p = new THREE.Group(); p.position.set(x, .5, 0); body.add(p); mesh(new THREE.CapsuleGeometry(.1, .2, 4, 8), pants, 0, -.18, 0, p); mesh(RB(.18, .1, .28, .04), M("#2a2018"), 0, -.44, .04, p); return p; });
  mesh(RB(.62, .3, .4, .1), pants, 0, .58, 0, body);
  mesh(RB(.7, .56, .44, .12), shirt, 0, .96, 0, body);
  mesh(RB(.2, .28, .05, .02), dark, .14, .95, .215, body, false);
  const arms = [-0.42, 0.42].map((x) => { const p = new THREE.Group(); p.position.set(x, 1.16, 0); body.add(p); mesh(RB(.22, .26, .26, .08), shirt, 0, -.08, 0, p); mesh(new THREE.CapsuleGeometry(.075, .3, 4, 8), skin, 0, -.34, 0, p); mesh(G.sphere, skin, 0, -.55, 0, p).scale.setScalar(.09); p.rotation.x = -1.35; return p; });
  const head = new THREE.Group(); head.position.set(0, 1.8, 0); body.add(head);
  mesh(RB(.92, .86, .84, .26, 4), skin, 0, 0, 0, head);
  mesh(RB(.5, .16, .5, .08), M("#2a2420"), -.15, .42, -.1, head);
  for (const x of [-.2, .2]) { mesh(G.sphere, dark, x, .08, .42, head, false).scale.set(.11, .12, .04); mesh(G.sphere, M("#d8ff9a", { emissive: "#c8ff6a", emissiveIntensity: 2 }), x, .08, .45, head, false).scale.setScalar(.03); }
  mesh(RB(.36, .08, .04, .02), dark, 0, -.2, .43, head, false);
  for (let k = 0; k < 4; k++) mesh(G.box, M("#c8c0a8"), -.12 + k * .08, -.2, .45, head, false).scale.set(.015, .12, .01);
  mesh(G.box, dark, .25, .25, .43, head, false).scale.set(.15, .02, .01);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, legs, arms, head, type: "zombie" };
}
function makeBeast() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hide = M("#2a2228"), hide2 = M("#3a2e36"), claw = M("#cfc6b0");
  const legs = [-.25, .25].map((x) => { const p = new THREE.Group(); p.position.set(x, .8, 0); body.add(p); mesh(new THREE.CapsuleGeometry(.14, .5, 4, 8), hide, 0, -.4, 0, p); mesh(RB(.24, .12, .36, .05), hide2, 0, -.78, .08, p); return p; });
  mesh(new THREE.CapsuleGeometry(.5, .8, 6, 12), hide, 0, 1.55, 0, body).rotation.x = .35;
  mesh(new THREE.CapsuleGeometry(.36, .4, 6, 10), hide2, 0, 1.5, .25, body).rotation.x = .35;
  const arms = [-.62, .62].map((x) => { const p = new THREE.Group(); p.position.set(x, 2.0, .15); body.add(p); mesh(new THREE.CapsuleGeometry(.12, .9, 4, 8), hide, 0, -.6, 0, p); for (const dz of [-.06, .06]) { const c = mesh(G.cone, claw, dz, -1.2, .05, p); c.scale.set(.04, .2, .04); c.rotation.x = Math.PI; } p.rotation.z = x > 0 ? -.15 : .15; return p; });
  const head = new THREE.Group(); head.position.set(0, 2.45, .45); body.add(head);
  mesh(G.sphere, hide, 0, 0, 0, head).scale.set(.42, .38, .42);
  for (const s of [-1, 1]) { const h = mesh(G.cone, claw, s * .25, .38, -.05, head); h.scale.set(.08, .42, .08); h.rotation.z = -s * .5; }
  for (const x of [-.14, .14]) mesh(G.sphere, M("#ff3020", { emissive: "#ff2010", emissiveIntensity: 3 }), x, .06, .38, head, false).scale.set(.07, .045, .03);
  mesh(RB(.3, .08, .05, .02), M("#0a0606"), 0, -.15, .38, head, false);
  for (let k = 0; k < 5; k++) { const t = mesh(G.cone, claw, -.12 + k * .06, -.13, .4, head, false); t.scale.set(.02, .06, .02); t.rotation.x = Math.PI; }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, legs, arms, head, type: "beast" };
}
const monsters = [makeZombie(0), makeZombie(1), makeZombie(2), makeZombie(3), makeBeast()].map((m) => { m.root.visible = false; scene.add(m.root); return Object.assign(m, { x: 0, z: 0, rot: 0, state: "gone", t: 0, respawn: 1e9, ph: rnd(0, TAU), tx: CAB.x, tz: CAB.z + 8, lunge: 0, how: "ground" }); });
const beastGlow = new THREE.PointLight("#ff2a1a", 0, 5, 2); scene.add(beastGlow);

// ---------- birds by day, bats by night ----------
function makeBird(col, bat) {
  const g = new THREE.Group(), body = M(col);
  mesh(G.sphere, body, 0, 0, 0, g).scale.set(.12, .11, .18);
  if (!bat) { mesh(G.sphere, body, 0, .08, .14, g).scale.setScalar(.08); const b = mesh(G.cone, M("#d8a040"), 0, .07, .24, g); b.scale.set(.025, .06, .025); b.rotation.x = Math.PI / 2; mesh(G.box, body, 0, .02, -.2, g).scale.set(.1, .02, .12); }
  else { for (const s of [-1, 1]) mesh(G.cone, body, s * .05, .12, .08, g).scale.set(.03, .08, .03); for (const s of [-1, 1]) mesh(G.sphere, M("#ff4030", { emissive: "#ff3020", emissiveIntensity: 3 }), s * .045, .04, .16, g, false).scale.setScalar(.025); }
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * .08, .03, 0); g.add(w); mesh(G.box, body, s * .16, 0, 0, w).scale.set(bat ? .36 : .3, .02, bat ? .2 : .14); return w; });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g);
  return { g, wings };
}
const flock = Array.from({ length: 8 }, (_, i) => Object.assign(makeBird(["#7a5a3a", "#5a6a8a", "#a84a2a", "#6a6a5a"][i % 4]), { o: i / 8 * TAU + rnd(-.2, .2), r: rnd(11, 16), h: rnd(6, 9), sp: rnd(.18, .26) }));
const groundBirds = Array.from({ length: 6 }, (_, i) => Object.assign(makeBird(["#7a5a3a", "#a84a2a", "#5a6a8a"][i % 3]), { x: 0, z: 0, rot: 0, state: "ground", t: 0, vx: 0, vy: 0, vz: 0 }));
function placeGroundBird(b) { let x, z, n = 0; do { x = rnd(-14, 10); z = rnd(-4, 16); } while ((blocked(x, z, .3) || Math.hypot(x - P.x, z - P.z) < 6 || lakeN(x, z) < 1.2) && ++n < 60); b.x = x; b.z = z; b.state = "ground"; b.t = 0; b.rot = rnd(0, TAU); }
groundBirds.forEach(placeGroundBird);
const bats = Array.from({ length: 6 }, (_, i) => { const b = Object.assign(makeBird("#2a2228", true), { o: rnd(0, TAU), r: rnd(3, 7), h: rnd(4, 6.5), sp: rnd(.5, .9), flyby: i === 5, ft: rnd(10, 20), fk: -1, fx0: 0, fz0: 0, fx1: 0, fz1: 0 }); b.g.scale.setScalar(1.9); return b; });

export { bats, beastGlow, flock, groundBirds, monsters, placeGroundBird };

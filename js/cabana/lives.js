import "./birds.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, RB, game, mesh, rnd, scene } from "./core.js";
import { DOOR } from "./layout.js";
import { P, hero, setForm } from "./hero.js";
import { cat } from "./cat.js";
import { spawnAsh } from "./effects.js";
import { float } from "./speech.js";
import { fish, stopFishing } from "./fishing.js";
import { snd } from "./sound.js";
import { isNight } from "./daynight.js";

// ---------- three lives at night; then you become a ghost ----------
const heartsEl = document.getElementById("hearts"), deadEl = document.getElementById("dead");
function drawHearts() { heartsEl.textContent = "❤️".repeat(game.hearts) + "🖤".repeat(3 - game.hearts); }
drawHearts();
const ghost = (() => {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const mat = M("#dfeaf5", { transparent: true, opacity: .75, emissive: "#9fc0e0", emissiveIntensity: .6, side: THREE.DoubleSide });
  // round head and body that taper into a wispy tail
  const prof = [[0.001, 1.95], [0.3, 1.9], [0.5, 1.72], [0.58, 1.42], [0.6, 1.1], [0.56, .8], [0.45, .5], [0.3, .25], [0.16, .05], [0.06, -.15], [0.001, -.3]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(prof, 32), base = geo.attributes.position.array.slice();
  mesh(geo, mat, 0, 0, 0, g, false);
  const dark = M("#2a3a50", { transparent: true, opacity: .85 });
  for (const x of [-.2, .2]) { mesh(G.sphere, dark, x, 1.45, .55, g, false).scale.set(.06, .09, .03); mesh(new THREE.TorusGeometry(.15, .018, 8, 24), dark, x, 1.45, .58, g, false); }
  mesh(G.box, dark, 0, 1.47, .59, g, false).scale.set(.12, .02, .02);
  mesh(RB(.7, .34, .22, .1), M("#b8c8d8", { transparent: true, opacity: .75 }), 0, 1.1, .46, g, false);
  mesh(RB(.3, .07, .05, .03), dark, 0, 1.12, .58, g, false);
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * .58, 1.05, 0); g.add(p); mesh(new THREE.CapsuleGeometry(.09, .3, 4, 8), mat, 0, -.2, 0, p, false); p.rotation.z = sd * .6; return p; });
  const L = new THREE.PointLight("#9fc8ff", 0, 7, 2); L.position.y = 1.2; g.add(L);
  // the tail sways like smoke; the lower the vertex, the more it moves
  const wave = (time) => {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const y = base[i + 1], k = Math.max(0, 1.0 - y); a[i] = base[i] + Math.sin(time * 3 + y * 4) * k * k * .22; a[i + 2] = base[i + 2] + Math.cos(time * 2.4 + y * 3) * k * k * .12 - k * k * .18; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return { g, arms, L, mat, wave };
})();
function die() { snd("death"); P.dead = { phase: "fall", t: 0 }; P.kb = null; if (fish.state !== "idle") stopFishing(); float(cat, 1.1, "Miau…", "pop", 2); }
function revive() {
  snd("revive");
  P.dead = null; P.ghost = false; ghost.g.visible = false; ghost.L.intensity = 0; deadEl.classList.remove("on");
  game.hearts = 3; drawHearts();
  hero.root.rotation.x = 0; hero.root.visible = false; setForm(isNight);
  P.mode = "walk"; P.x = DOOR.x; P.z = DOOR.z + 0.6; P.face = P.faceT = 0;
  P.trans = { phase: "gap", t: 0, night: isNight, revived: true };
}
function updateDeath(time, dt, baseY) {
  const D = P.dead; if (!D) return;
  D.t += dt;
  if (D.phase === "fall") {
    const k = Math.min(1, D.t / .6); hero.root.rotation.x = -k * Math.PI / 2; hero.root.position.y = baseY + .15 * k;
    if (D.t > 1) { D.phase = "rise"; D.t = 0; ghost.g.visible = true; }
  } else if (D.phase === "rise") {
    hero.root.rotation.x = -Math.PI / 2; hero.root.position.y = baseY + .15;
    const k = Math.min(1, D.t / 1.6);
    ghost.g.position.set(P.x, -0.4 + k * 1.4, P.z); ghost.mat.opacity = .75 * k; ghost.L.intensity = 3 * k; ghost.wave(time);
    if (D.t > 1.2 && !D.ashed) { D.ashed = true; for (let i = 0; i < 40; i++) spawnAsh(P.x + rnd(-.8, .8), rnd(.1, .6), P.z + rnd(-.4, .4), Math.random() < .2 ? "spark" : "ash"); }
    if (k >= 1) { D.phase = "ghost"; P.ghost = true; deadEl.classList.add("on"); setTimeout(() => deadEl.classList.remove("on"), 4500); }
  } else {
    ghost.g.position.set(P.x, 1.0 + Math.sin(time * 2) * .15, P.z); ghost.g.rotation.y = P.face; ghost.L.intensity = 3; ghost.wave(time);
    ghost.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (.6 + Math.sin(time * 3 + i) * .3)));
  }
  if (D.ashed) hero.root.visible = false;
}

export { die, drawHearts, heartsEl, revive, updateDeath };

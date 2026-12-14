import "./speech.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, RB, game, mesh, rnd, scene } from "./core.js";
import { LAKE, lakeN, onDock } from "./layout.js";
import { P } from "./hero.js";
import { boat } from "./boat.js";
import { FISH_KINDS, bobber, fishLine, ripple, rod } from "./effects.js";
import { outline } from "./outline.js";
import { snd } from "./sound.js";

// ---------- fishing: cast, nibbles, hook, reel minigame ----------
const countEl = document.querySelector(".count");
const fish = { state: "idle", t: 0, x: 0, z: 0, obj: { x: 0, z: 0 }, target: null, nibbles: 0, n: 0, best: 0 };
const reelUI = { el: document.getElementById("reel"), zone: document.getElementById("zone"), icon: document.getElementById("ficon"), prog: document.getElementById("prog") };
const reel = { zone: .2, zv: 0, size: .3, fishY: .5, fishT: .5, fishTimer: 0, prog: .3, kind: "small", agility: 1 };
function castDir() {
  if (P.mode === "boat") return [Math.sin(boat.h), Math.cos(boat.h)];
  if (onDock(P.x, P.z)) return [1, 0];
  const vx = LAKE.x - P.x, vz = LAKE.z - P.z, L = Math.hypot(vx, vz) || 1; return [vx / L, vz / L];
}
function startCast() {
  setTimeout(() => snd("splash", .5), 450);
  const [vx, vz] = castDir();
  if (P.mode !== "boat") P.faceT = Math.atan2(vx, vz);
  fish.x = P.x + vx * 3.2; fish.z = P.z + vz * 3.2;
  for (let i = 0; i < 40 && lakeN(fish.x, fish.z) > .88; i++) { fish.x += vx * .25; fish.z += vz * .25; }
  for (let i = 0; i < 40 && lakeN(fish.x, fish.z) > .88; i++) { fish.x -= vx * .5; fish.z -= vz * .5; }
  fish.obj.x = fish.x; fish.obj.z = fish.z; fish.state = "cast"; fish.t = 0; fish.target = null;
}
function stopFishing() { fish.state = "idle"; rod.visible = fishLine.visible = bobber.visible = false; reelUI.el.classList.remove("on"); if (fish.target) { fish.target.flee = 1.2; fish.target = null; } }
function hook() {
  snd("reel");
  const junk = Math.random() < 0.08;
  reel.kind = junk ? "junk" : fish.target.kind;
  reel.size = { small: .32, medium: .25, big: .18, junk: .4 }[reel.kind];
  reel.agility = { small: .9, medium: 1.4, big: 2.1, junk: .3 }[reel.kind];
  reel.zone = .2; reel.zv = 0; reel.fishY = .4; reel.fishT = .5; reel.prog = .3; reel.fishTimer = 0;
  reelUI.icon.textContent = reel.kind === "junk" ? "🥾" : reel.kind === "big" ? "🐠" : "🐟";
  reelUI.zone.style.height = `${reel.size * 100}%`;
  reelUI.el.classList.add("on"); fish.state = "reel"; fish.t = 0;
}
function landCatch() {
  const kind = reel.kind;
  let name, col, kg;
  if (kind === "junk") { name = "una bota vieja"; col = "#3a2a1c"; kg = 0; }
  else { const [n, c, a, b] = FISH_KINDS[kind][Math.floor(Math.random() * FISH_KINDS[kind].length)]; name = n; col = c; kg = +rnd(a, b).toFixed(1); }
  let record = false;
  if (kg) { document.getElementById("count").textContent = ++fish.n; if (kg > fish.best) { record = fish.best > 0; fish.best = kg; document.getElementById("best").textContent = `Récord: ${kg} kg`; } }
  if (kg) snd("catch");
  document.getElementById("catchT").textContent = kg ? `¡Pescaste ${name}!` : `Pescaste… ${name}`;
  document.getElementById("catchS").textContent = kg ? `${kg} kg${record ? " · ¡nuevo récord!" : ""}` : "Al menos no muerde.";
  document.getElementById("catch").classList.add("on"); game.catchTimer = 2.8;
  const g = new THREE.Group(); scene.add(g);
  if (kg) {
    const s = kind === "big" ? 1.5 : kind === "medium" ? 1.15 : .85, m = M(col);
    mesh(G.sphere, m, 0, 0, 0, g).scale.set(.14 * s, .2 * s, .42 * s);
    const tl = mesh(G.cone, m, 0, 0, -.5 * s, g); tl.scale.set(.05 * s, .25 * s, .22 * s); tl.rotation.x = -Math.PI / 2;
    mesh(G.cone, m, 0, .2 * s, 0, g).scale.set(.03 * s, .14 * s, .18 * s);
    for (const x of [-.11, .11]) mesh(G.sphere, M("#0c0806"), x * s, .05 * s, .3 * s, g, false).scale.setScalar(.035 * s);
  } else { mesh(RB(.3, .5, .25, .06), M(col), 0, .1, 0, g); mesh(RB(.3, .2, .55, .06), M(col), 0, -.15, .15, g); }
  outline(g);
  game.caughtFx = { g, t: 0, from: new THREE.Vector3(fish.x, .1, fish.z) };
  ripple(fish.x, fish.z, 1.6); ripple(fish.x, fish.z, 1);
  stopFishing();
}

export { countEl, fish, hook, landCatch, reel, reelUI, startCast, stopFishing };

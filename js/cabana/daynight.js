import "./sound.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { game, hemi, moon, rnd, scene } from "./core.js";
import { PEN } from "./layout.js";
import { moonGlint, sea, water } from "./terrain.js";
import { P, droneLamp, heroLight, setForm } from "./hero.js";
import { hens } from "./hens.js";
import { mist } from "./effects.js";
import { monsters } from "./creatures.js";
import { fish, stopFishing } from "./fishing.js";
import { snd } from "./sound.js";
import { startTransform } from "./transform.js";
import { drawHearts, heartsEl, revive } from "./lives.js";
import { introOn } from "./main.js";

// ---------- day & night ----------
const DAY_LEN = 75, NIGHT_LEN = 75;
const DAYC = { bg: new THREE.Color("#c9c2a4"), fog: new THREE.Color("#c9c2a4"), fogN: 42, fogF: 100, sky: new THREE.Color("#fff0d0"), gnd: new THREE.Color("#5a5030"), hemiI: 1.6, sun: new THREE.Color("#ffe2b8"), sunI: 2.6, pos: new THREE.Vector3(14, 24, 10), water: new THREE.Color("#3d7480"), sea: new THREE.Color("#2e5560") };
const NIGHTC = { bg: new THREE.Color("#0e1317"), fog: new THREE.Color("#141b20"), fogN: 20, fogF: 58, sky: new THREE.Color("#5f7390"), gnd: new THREE.Color("#1a140e"), hemiI: .75, sun: new THREE.Color("#a9bde0"), sunI: 1.0, pos: new THREE.Vector3(-14, 24, 10), water: new THREE.Color("#294952"), sea: new THREE.Color("#16252b") };
let isNight = false, nightK = 0, lampK = 0.12;
game.phaseLeft = DAY_LEN;
const vigEl = document.getElementById("vig"), scareEl = document.getElementById("scare");
const clockUI = { i: document.getElementById("clockI"), l: document.getElementById("clockL"), bar: document.getElementById("clockBar"), skip: document.getElementById("skip") };
clockUI.skip.addEventListener("click", () => { game.phaseLeft = 0; });
const lerp = THREE.MathUtils.lerp;
function applyTime(k) {
  scene.background.lerpColors(DAYC.bg, NIGHTC.bg, k); scene.fog.color.lerpColors(DAYC.fog, NIGHTC.fog, k);
  scene.fog.near = lerp(DAYC.fogN, NIGHTC.fogN, k); scene.fog.far = lerp(DAYC.fogF, NIGHTC.fogF, k);
  hemi.color.lerpColors(DAYC.sky, NIGHTC.sky, k); hemi.groundColor.lerpColors(DAYC.gnd, NIGHTC.gnd, k); hemi.intensity = lerp(DAYC.hemiI, NIGHTC.hemiI, k) + game.boltF * 2.2;
  moon.color.lerpColors(DAYC.sun, NIGHTC.sun, k); moon.intensity = lerp(DAYC.sunI, NIGHTC.sunI, k); moon.position.lerpVectors(DAYC.pos, NIGHTC.pos, k);
  water.material.color.lerpColors(DAYC.water, NIGHTC.water, k); sea.material.color.lerpColors(DAYC.sea, NIGHTC.sea, k);
  lampK = 0.12 + 0.88 * k; heroLight.intensity = 2.2 * k; droneLamp.intensity = 1.4 * k;
  for (const m of mist) m.m.material.opacity = m.o * k;
  moonGlint.material.opacity = .22 * k; vigEl.style.opacity = .35 + .65 * k;
}
function updateCycle(dt) {
  if (!introOn) game.phaseLeft -= dt;
  if (game.phaseLeft <= 0) { isNight = !isNight; game.phaseLeft = isNight ? NIGHT_LEN : DAY_LEN; onPhase(isNight); }
  nightK += ((isNight ? 1 : 0) - nightK) * Math.min(1, dt * 0.9);
  applyTime(nightK);
  clockUI.i.textContent = isNight ? "🌙" : "☀️"; clockUI.l.textContent = isNight ? "Noche" : "Día";
  clockUI.bar.style.width = `${(1 - game.phaseLeft / (isNight ? NIGHT_LEN : DAY_LEN)) * 100}%`;
  clockUI.skip.textContent = isNight ? "Hacer de día" : "Hacer de noche";
  heartsEl.style.opacity = isNight ? 1 : 0;
}
function onPhase(night) {
  if (night) snd("rumble");
  if (fish.state !== "idle") stopFishing();
  if (P.dead) revive(); else if (P.inside) setForm(night); else startTransform(night);
  game.hearts = 3; drawHearts();
  if (night) monsters.forEach((m, i) => { m.state = "gone"; m.respawn = 3 + i * 2.5; });
  else {
    for (const m of monsters) if (m.state !== "gone") { m.state = "sink"; m.t = 0; }
    for (const h of hens) { h.x = PEN.x0 + 1.8 + rnd(-.3, .3); h.z = PEN.z0 + 3.6; h.mode = "walk"; h.t = 4; h.tx = rnd(PEN.x0 + 3, PEN.x1 - 1); h.tz = rnd(PEN.z0 + 2, PEN.z1 - 1); }
  }
}

export { isNight, lampK, lerp, nightK, scareEl, updateCycle };

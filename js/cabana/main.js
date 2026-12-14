// The cabin world, split into one file per part. Each file imports the one before it first,
// so they run in the same order as when it was a single script (layout before trees, trees
// before the church, …) even though later files also import things from earlier ones and back.
import "./cat-follow.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { TAU, camera, game, renderer, rnd, scene } from "./core.js";
import { CAB, CHAIRS, FIRE, ID, IW, LAKE, PORCH, groundY, lakeN } from "./layout.js";
import { water } from "./terrain.js";
import { flickers, porchRoof } from "./cabin.js";
import { flames, swayers } from "./forest.js";
import { updateChurch } from "./church.js";
import { updateTower } from "./tower.js";
import { P, drone, droneLed, hero, heroLight, props } from "./hero.js";
import { boat } from "./boat.js";
import { hens } from "./hens.js";
import { bobber, fishLine, fishZone, lineGeo, mist, puffs, ripple, ripples, rod, shadows, spawnAsh, updateAsh } from "./effects.js";
import { outline } from "./outline.js";
import { blockedIn, interior, setFloor, updateInterior } from "./interior.js";
import { blocked, boatBlocked } from "./collision.js";
import { actBtn, actLabel, camT, fwd, held, keys, right } from "./controls.js";
import { float, say, texts, v3 } from "./speech.js";
import { countEl, fish, landCatch, reel, reelUI, stopFishing } from "./fishing.js";
import { nearest, standUp } from "./interactions.js";
import { audioStart, audioTick, snd } from "./sound.js";
import { lampK, nightK, updateCycle } from "./daynight.js";
import { updateTransform } from "./transform.js";
import { updateMonsters } from "./monsters.js";
import { updateBirds } from "./birds.js";
import { updateDeath } from "./lives.js";
import { pcOn } from "./pc.js";
import { gameOn } from "./minigame.js";
import { vitOn } from "./cards.js";
import { updateCat } from "./cat-follow.js";

// ---------- loop ----------
// every room is built by now: outline them all and start on the ground floor
outline(interior);
setFloor(0);
const clock = new THREE.Clock(), SPEED = 4.2, hand = new THREE.Vector3(), tip = new THREE.Vector3(), catchTo = new THREE.Vector3();
const lerpAng = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const flashEl = document.getElementById("flash");
let nextBolt = 12, boltT = -1;
function step(dt, time) {
  audioTick(dt);
  game.yaw += (game.yawT - game.yaw) * Math.min(1, dt * 6);
  fwd.set(-Math.sin(game.yaw), -Math.cos(game.yaw)); right.set(Math.cos(game.yaw), -Math.sin(game.yaw));
  let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const input = !introOn && !pcOn && !vitOn && !gameOn && !P.trans && !P.fading && !(P.dead && !P.ghost) && !!(mx || my);
  let wx = 0, wz = 0;
  if (input) { const L = Math.hypot(mx, my); mx /= L; my /= L; wx = right.x * mx - fwd.x * my; wz = right.y * mx - fwd.y * my; }
  if (input && fish.state !== "idle" && fish.state !== "reel") { stopFishing(); say("Mejor después…", 1.2); }
  P.moving = false;
  if (P.mode === "sit" && input) standUp();
  if (P.mode === "walk" && input && fish.state === "idle") {
    P.faceT = Math.atan2(wx, wz);
    const nx = P.x + wx * SPEED * dt, nz = P.z + wz * SPEED * dt;
    if (P.ghost) { P.x = THREE.MathUtils.clamp(nx, -IW / 2 + 1, IW / 2 - 1); P.z = THREE.MathUtils.clamp(nz, -ID / 2 + 1, ID / 2 - 1); }
    else { const B = P.inside ? blockedIn : blocked; if (!B(nx, P.z)) P.x = nx; if (!B(P.x, nz)) P.z = nz; }
    P.moving = true; P.ph += dt * 11;
  }
  if (P.kb) { P.kb.t -= dt; const nx = P.x + P.kb.x * dt, nz = P.z + P.kb.z * dt; if (!blocked(nx, P.z)) P.x = nx; if (!blocked(P.x, nz)) P.z = nz; if (P.kb.t <= 0) P.kb = null; }
  if (P.mode === "boat") {
    if (input && fish.state === "idle") { boat.h = lerpAng(boat.h, Math.atan2(wx, wz), Math.min(1, dt * 2.5)); boat.v = Math.min(3, boat.v + dt * 4); boat.row += dt * 7; }
    else boat.v = Math.max(0, boat.v - dt * 3);
    const nx = boat.x + Math.sin(boat.h) * boat.v * dt, nz = boat.z + Math.cos(boat.h) * boat.v * dt;
    if (!boatBlocked(nx, nz) || boatBlocked(boat.x, boat.z) && Math.hypot(nx - LAKE.x, nz - LAKE.z) < Math.hypot(boat.x - LAKE.x, boat.z - LAKE.z)) { boat.x = nx; boat.z = nz; } else boat.v = 0;
    if (boat.v > .5 && Math.random() < dt * 4) ripple(boat.x - Math.sin(boat.h) * 1.4, boat.z - Math.cos(boat.h) * 1.4, .8);
    P.x = boat.x; P.z = boat.z; P.faceT = boat.h;
  }
  boat.g.position.set(boat.x, Math.sin(time * 1.6) * 0.04, boat.z); boat.g.rotation.set(Math.sin(time * 1.3) * 0.025, boat.h, Math.sin(time * 1.1) * 0.035);
  const rowing = P.mode === "boat" && boat.v > 0.3;
  // fish tally only matters while out on the lake or fishing; linger a bit after a catch
  if (P.mode === "boat" || fish.state !== "idle") game.fishSeen = time;
  countEl.classList.toggle("on", time - game.fishSeen < 4);
  boat.oarL.rotation.y = rowing ? Math.sin(boat.row) * 0.6 : 0; boat.oarR.rotation.y = rowing ? -Math.sin(boat.row) * 0.6 : 0;
  // pose
  P.face = lerpAng(P.face, P.faceT, Math.min(1, dt * 12));
  const sitting = P.mode === "sit" || P.mode === "boat";
  const baseY = P.mode === "boat" ? boat.g.position.y + 0.02 : P.mode === "sit" ? P.chair.y : P.inside ? 0 : groundY(P.x, P.z);
  hero.root.position.set(P.x, baseY, P.z); hero.root.rotation.y = P.face;
  hero.root.rotation.z = P.mode === "boat" ? boat.g.rotation.z : 0;
  const sw = P.moving ? Math.sin(P.ph) : 0, fishing = fish.state !== "idle";
  hero.legL.rotation.x = sitting ? -1.45 : sw * 0.7; hero.legR.rotation.x = sitting ? -1.45 : -sw * 0.7;
  hero.body.position.y = sitting ? -0.02 : P.moving ? Math.abs(Math.cos(P.ph)) * 0.07 : Math.sin(time * 2.2) * 0.012;
  hero.body.position.z = P.mode === "sit" ? -0.05 : 0;
  hero.head.rotation.z = P.moving ? sw * 0.05 : Math.sin(time * 1.3) * 0.04;
  hero.head.rotation.y = P.mode === "sit" ? Math.sin(time * .5) * 0.35 : 0;
  const rowA = rowing ? -0.9 + Math.sin(boat.row) * 0.5 : null;
  hero.armL.rotation.x = rowA ?? (sitting ? -0.3 : -sw * 0.7);
  hero.armR.rotation.x = THREE.MathUtils.lerp(hero.armR.rotation.x, fishing ? -1.25 : rowA ?? (sitting ? -0.3 : sw * 0.7), Math.min(1, dt * 12));
  heroLight.position.set(P.x + Math.sin(game.yaw) * 1.6, baseY + 1.6, P.z + Math.cos(game.yaw) * 1.6);
  updateTransform(dt, baseY);
  if (!P.trans && !P.dead) hero.root.visible = true;
  updateDeath(time, dt, baseY);
  // drone over the shoulder
  const dx = P.x - Math.sin(P.face) * 0.9 + Math.cos(P.face) * 0.9, dz = P.z - Math.cos(P.face) * 0.9 - Math.sin(P.face) * 0.9;
  drone.position.x += (dx - drone.position.x) * Math.min(1, dt * 2.5); drone.position.z += (dz - drone.position.z) * Math.min(1, dt * 2.5);
  drone.position.y = (P.inside ? 2.5 : 3.2) + Math.sin(time * 2.6) * 0.12; drone.rotation.y = lerpAng(drone.rotation.y, P.face, dt * 2); drone.rotation.z = Math.sin(time * 1.7) * 0.06;
  props.forEach((p, i) => (p.rotation.y = time * 40 + i)); droneLed.visible = (time % 1.2) < 0.15;
  // fish shadows wander; the target swims to the bobber
  for (const s of shadows) {
    s.t -= dt; s.flee = Math.max(0, s.flee - dt);
    let tx = s.tx, tz = s.tz, spd = s.spd * (s.flee ? 3 : 1);
    const chasing = s === fish.target && fish.state === "wait";
    if (chasing) { tx = fish.x; tz = fish.z; spd = s.spd * .8; }
    else if (s.t < 0 || Math.hypot(s.tx - s.x, s.tz - s.z) < .3) { const a = rnd(0, TAU), k = rnd(0, fishZone(s)); s.tx = LAKE.x + Math.cos(a) * LAKE.rx * k; s.tz = LAKE.z + Math.sin(a) * LAKE.rz * k; s.t = rnd(3, 7); tx = s.tx; tz = s.tz; }
    const ddx = tx - s.x, ddz = tz - s.z, d = Math.hypot(ddx, ddz);
    const parked = s === fish.target && fish.state !== "wait";
    if (d > .05 && !parked && !(chasing && d < .35)) { const nx = s.x + ddx / d * spd * dt, nz = s.z + ddz / d * spd * dt; if (lakeN(nx, nz) < .9) { s.x = nx; s.z = nz; } s.h = lerpAng(s.h, Math.atan2(ddx, ddz), Math.min(1, dt * 4)); }
    s.m.position.x = s.x; s.m.position.z = s.z; s.m.rotation.y = s.h + Math.sin(time * 6 + s.x) * .15;
    s.m.material.opacity = (fish.state === "reel" && s === fish.target) ? 0 : .45;
  }
  // fishing state machine
  fish.t += dt;
  if (fish.state !== "idle") {
    hero.armR.updateWorldMatrix(true, false); hand.set(0, -0.46, 0); hero.armR.localToWorld(hand);
    const cast = fish.state === "cast" ? Math.min(1, fish.t / .45) : 1, fx = Math.sin(P.face), fz = Math.cos(P.face);
    const bend = fish.state === "reel" ? .45 + Math.sin(time * 18) * .08 : 0;
    tip.set(hand.x + fx * 1.6, hand.y + 1.0 - bend + (1 - cast) * .6, hand.z + fz * 1.6);
    rod.visible = true; rod.position.copy(hand); rod.lookAt(tip); rod.scale.set(1, 1, hand.distanceTo(tip));
    let jx = 0, jz = 0, dip = Math.sin(time * 3) * .015;
    if (fish.state === "bite") dip = -.07 + Math.sin(time * 40) * .04;
    if (fish.state === "nib") dip = -.05 * Math.max(0, 1 - fish.t * 4);
    if (fish.state === "reel") { dip = -.05; jx = Math.sin(time * 9) * .25; jz = Math.cos(time * 7) * .25; }
    const bx = THREE.MathUtils.lerp(tip.x, fish.x + jx, cast), bz = THREE.MathUtils.lerp(tip.z, fish.z + jz, cast), by = THREE.MathUtils.lerp(tip.y, .1 + dip, cast);
    bobber.visible = true; bobber.position.set(bx, by, bz);
    const pos = lineGeo.attributes.position, sag = fish.state === "reel" ? .05 : .4;
    for (let i = 0; i < 16; i++) { const t = i / 15; pos.setXYZ(i, THREE.MathUtils.lerp(tip.x, bx, t), THREE.MathUtils.lerp(tip.y, by + .1, t) - Math.sin(t * Math.PI) * sag * cast, THREE.MathUtils.lerp(tip.z, bz, t)); }
    pos.needsUpdate = true; fishLine.visible = true;
    if (fish.state === "cast" && fish.t > .45) {
      fish.state = "wait"; fish.t = 0; ripple(fish.x, fish.z); float(fish.obj, .5, "plip", "pop", .7);
      let best = null, bd = 5;
      for (const s of shadows) { if (s.flee || (s.kind === "big" && P.mode !== "boat")) continue; const d = Math.hypot(s.x - fish.x, s.z - fish.z); if (d < bd) { bd = d; best = s; } }
      fish.target = best;
    } else if (fish.state === "wait") {
      if (!fish.target && fish.t > 4) { let bd = 1e9; for (const s of shadows) { if (s.kind === "big" && P.mode !== "boat") continue; const d = Math.hypot(s.x - fish.x, s.z - fish.z); if (d < bd) { bd = d; fish.target = s; } } }
      if (fish.target && Math.hypot(fish.target.x - fish.x, fish.target.z - fish.z) < .4) { fish.state = "nib"; fish.t = 0; fish.nibbles = 1 + Math.floor(Math.random() * 3); ripple(fish.x, fish.z, .5); }
      if (fish.t > 16) { say("No pican… probemos en otro lado.", 2); stopFishing(); }
    } else if (fish.state === "nib") {
      if (fish.t > .7) { fish.nibbles--; fish.t = 0; snd("plop", fish.nibbles <= 1 ? 1 : .4); if (fish.nibbles <= 0) { fish.state = "bite"; float(fish.obj, .9, "!", "alert", .9); ripple(fish.x, fish.z, 1.2); } else ripple(fish.x, fish.z, .5); }
    } else if (fish.state === "bite") {
      if (Math.random() < dt * 8) ripple(fish.x, fish.z, .8);
      if (fish.t > .9) { say("¡Se escapó!", 1.6); stopFishing(); }
    } else if (fish.state === "reel") {
      reel.zv = THREE.MathUtils.clamp(reel.zv + (held ? 2.4 : -2.0) * dt, -1.4, 1.4);
      reel.zone += reel.zv * dt;
      if (reel.zone < 0) { reel.zone = 0; reel.zv = Math.abs(reel.zv) * 0.3; }
      if (reel.zone > 1 - reel.size) { reel.zone = 1 - reel.size; reel.zv = 0; }
      reel.fishTimer -= dt;
      if (reel.fishTimer <= 0) { reel.fishT = Math.random(); reel.fishTimer = rnd(.35, 1.2) / reel.agility; }
      reel.fishY += (reel.fishT - reel.fishY) * Math.min(1, dt * 1.6 * reel.agility);
      const inZone = reel.fishY > reel.zone && reel.fishY < reel.zone + reel.size;
      reel.prog += (inZone ? .32 : -.22) * dt;
      reelUI.zone.style.bottom = `${reel.zone * 100}%`; reelUI.zone.classList.toggle("in", inZone);
      reelUI.icon.style.bottom = `${reel.fishY * 100}%`; reelUI.prog.style.height = `${Math.max(0, reel.prog) * 100}%`;
      if (Math.random() < dt * 6) ripple(fish.x + jx, fish.z + jz, .7);
      if (reel.prog >= 1) landCatch();
      else if (reel.prog <= 0) { say(reel.kind === "big" ? "¡Era enorme! Se soltó…" : "Se soltó…", 1.8); stopFishing(); }
    }
  }
  if (game.caughtFx) {
    const c = game.caughtFx; c.t += dt; const k = Math.min(1, c.t / .7);
    catchTo.set(P.x, baseY + 3.1, P.z);
    c.g.position.lerpVectors(c.from, catchTo, k); c.g.position.y += Math.sin(k * Math.PI) * 2.2;
    c.g.rotation.set(k < 1 ? c.t * 9 : Math.sin(c.t * 10) * .25, P.face + Math.PI / 2, 0);
    if (c.t > 2.4) { scene.remove(c.g); game.caughtFx = null; }
  }
  if (game.catchTimer > 0 && (game.catchTimer -= dt) <= 0) document.getElementById("catch").classList.remove("on");
  for (const r of ripples) { r.t += dt; const k = Math.min(1, r.t / 1.5); r.m.scale.set((.12 + k * .8) * r.s, 1, (.12 + k * .8) * r.s); r.m.material.opacity = (1 - k) * .75; }
  if (Math.random() < dt * .8) { const a = rnd(0, TAU), k = rnd(0, .8); ripple(LAKE.x + Math.cos(a) * LAKE.rx * k, LAKE.z + Math.sin(a) * LAKE.rz * k, .6); }
  // hens
  for (const h of hens) {
    h.root.visible = nightK < .5; if (!h.root.visible) continue;
    h.t -= dt; h.ph += dt * 14; let moving = false, peck = false;
    if (h.mode === "flee") { h.flee -= dt; const nx = h.x + h.fx * 4 * dt, nz = h.z + h.fz * 4 * dt; if (!blocked(nx, nz, .25)) { h.x = nx; h.z = nz; } h.rot = Math.atan2(h.fx, h.fz); moving = true; if (h.flee <= 0) { h.mode = "idle"; h.t = 1; } }
    else if (h.mode === "walk") {
      const ddx = h.tx - h.x, ddz = h.tz - h.z, d = Math.hypot(ddx, ddz);
      if (d < .1 || h.t < 0) { h.mode = Math.random() < .6 ? "peck" : "idle"; h.t = rnd(.8, 2.4); }
      else { const nx = h.x + ddx / d * 1.1 * dt, nz = h.z + ddz / d * 1.1 * dt; if (blocked(nx, nz, .25)) h.t = -1; else { h.x = nx; h.z = nz; } h.rot = lerpAng(h.rot, Math.atan2(ddx, ddz), Math.min(1, dt * 8)); moving = true; }
    } else if (h.mode === "peck") { peck = Math.sin(h.t * 10) > 0; if (h.t < 0) h.mode = "idle"; }
    else if (h.t < 0) { h.mode = "walk"; h.t = 4; h.tx = h.x + rnd(-3, 3); h.tz = h.z + rnd(-3, 3); }
    h.root.position.set(h.x, 0, h.z); h.root.rotation.y = h.rot;
    h.body.position.y = moving ? Math.abs(Math.sin(h.ph)) * .07 : 0; h.body.rotation.z = moving ? Math.sin(h.ph) * .1 : 0;
    h.neck.rotation.x = THREE.MathUtils.lerp(h.neck.rotation.x, peck ? 1.0 : Math.sin(time * 3 + h.ph) * .08, Math.min(1, dt * 18));
  }
  // atmosphere
  for (const p of puffs) { p.t += dt; const life = 5, k = (p.t % life) / life; p.m.position.set(CAB.x + CAB.W / 2 + 0.55 + k * 1.6 + Math.sin(p.t * 1.5) * .2, 9.9 + k * 3.5, CAB.z - 1 + k * .5); p.m.scale.setScalar(.3 + k * .9); p.m.material.opacity = Math.sin(k * Math.PI) * .5; }
  for (const m of mist) { m.m.position.x += m.v * dt; if (m.m.position.x > 34) m.m.position.x = -34; }
  for (const f of flickers) { const n = .82 + Math.sin(time * 9 + f.base) * .06 + Math.sin(time * 23 + f.base * 3) * .05 + (Math.random() - .5) * .08; f.L.intensity = f.base * n * lampK; if (f.m) f.m.emissiveIntensity = n * (.35 + .65 * lampK); if (f.flame) f.flame.scale.y = .07 * n; }
  for (const s of swayers) s.t.rotation.z = Math.sin(time * .9 + s.o) * .015;
  for (const f of flames) { const k = 1 + Math.sin(time * 13 + f.o) * .18 + Math.sin(time * 7.3 + f.o * 2) * .1; f.fl.scale.y = f.h * k; f.fl.position.y = f.y0 * k; f.fl.rotation.y += dt * 2; f.fl.rotation.z = Math.sin(time * 5 + f.o) * .08; }
  if (Math.random() < dt * 3) spawnAsh(FIRE.x + rnd(-.2, .2), .7, FIRE.z + rnd(-.2, .2), "spark");
  water.position.y = 0.03 + Math.sin(time * 1.2) * 0.006;
  // fade the porch roof when you are under or near it, so the chairs stay visible
  const near = P.x > PORCH.x0 - 1 && P.x < PORCH.x1 + 1 && P.z > PORCH.z0 - 0.5 && P.z < PORCH.z1 + 2.5;
  porchRoof.o += ((near ? 0.12 : 1) - porchRoof.o) * Math.min(1, dt * 6);
  for (const m of porchRoof.mats) { m.opacity = porchRoof.o; m.depthWrite = porchRoof.o > 0.9; }
  // occasional lightning
  nextBolt -= dt;
  if (nextBolt <= 0 && nightK > .8) { boltT = 0; nextBolt = rnd(14, 28); }
  if (boltT >= 0) { boltT += dt; const f = boltT < .08 ? 1 : boltT < .16 ? .2 : boltT < .24 ? .8 : Math.max(0, 1 - (boltT - .24) * 3); flashEl.style.opacity = f * .35; game.boltF = f; if (boltT > .6) { boltT = -1; flashEl.style.opacity = 0; game.boltF = 0; } }
  updateChurch(dt, time); updateTower(dt, time);
  updateCycle(dt); updateMonsters(dt, time); updateBirds(dt, time); updateAsh(dt); updateCat(dt, time);
  // camera
  camT.x += (P.x - camT.x) * Math.min(1, dt * 4); camT.z += (P.z - camT.z) * Math.min(1, dt * 4);
  const shk = game.shakeT * .5; game.shakeT = Math.max(0, game.shakeT - dt);
  // rooms are wider than a phone held upright, so the camera steps back a little there
  const far = P.inside && camera.aspect < .75 ? 1.3 : 1, cd = (P.inside ? 12.5 : 21) * far, chh = (P.inside ? 11 : 16.5) * far;
  camera.position.set(camT.x + Math.sin(game.yaw) * cd + rnd(-shk, shk), chh + rnd(-shk, shk), camT.z + Math.cos(game.yaw) * cd);
  camera.lookAt(camT.x, P.inside ? 1 : 0.8, camT.z);
  updateInterior(dt, time);
  // UI
  const n = nearest(); actLabel.textContent = n ? n.label : "Interactuar"; actBtn.classList.toggle("ready", !!n);
  for (let i = texts.length - 1; i >= 0; i--) {
    const f = texts[i]; f.t += dt;
    if (f.t > f.life) { f.el.remove(); texts.splice(i, 1); continue; }
    v3.set(f.obj.x, f.h + (f.cls ? f.t * .4 : 0), f.obj.z).project(camera);
    f.el.style.left = `${(v3.x * .5 + .5) * innerWidth}px`; f.el.style.top = `${(-v3.y * .5 + .5) * innerHeight}px`;
    f.el.style.opacity = Math.min(1, f.t / .12, (f.life - f.t) / .25);
  }
}
// you start sitting on the porch while the welcome note is open; time stands still until it closes
let introOn = true;
// opened on its own (not inside the portfolio entry), so offer the way to the portfolio here
if (window.top === window) document.getElementById("back").classList.add("on");
const introEl = document.getElementById("intro");
P.mode = "sit"; P.chair = CHAIRS[0]; P.x = CHAIRS[0].x; P.z = CHAIRS[0].z; P.face = P.faceT = CHAIRS[0].rot;
function closeIntro() { if (!introOn) return; introOn = false; audioStart(); introEl.classList.remove("on"); say("¡Buenos días! Explorá el bosque… antes de que anochezca.", 4); }
document.getElementById("introGo").addEventListener("click", closeIntro);
addEventListener("keydown", (e) => { if (introOn && (e.key === "Enter" || e.key === "Escape")) closeIntro(); });
renderer.setAnimationLoop(() => { const dt = Math.min(.05, clock.getDelta()); step(dt, clock.elapsedTime); renderer.render(P.inside ? interior : scene, camera); });

export { boltT, flashEl, introOn, lerpAng };

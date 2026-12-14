import "./transform.js"; // runs the files before this one first (see main.js)
import { game, pick, rnd } from "./core.js";
import { CAB, DOOR, FIRE, PORCH, groundY, lakeN } from "./layout.js";
import { doorGlow, doorPivot } from "./cabin.js";
import { P, droneFlashL } from "./hero.js";
import { spawnAsh } from "./effects.js";
import { beastGlow, monsters } from "./creatures.js";
import { blocked } from "./collision.js";
import { say } from "./speech.js";
import { standUp } from "./interactions.js";
import { snd } from "./sound.js";
import { isNight, scareEl } from "./daynight.js";
import { die, drawHearts } from "./lives.js";
import { lerpAng } from "./main.js";

// ---------- monsters ----------
function spawnMonster(m, how) {
  m.root.visible = true; m.state = "emerge"; m.t = 0; m.how = how; m.lunge = 0;
  if (how === "door") { m.x = DOOR.x + rnd(-.3, .3); m.z = PORCH.z0 + 0.4; m.rot = 0; game.doorOpenT = 3.2; }
  else { let x, z, n = 0; do { x = rnd(-22, 22); z = rnd(-16, 16); } while ((blocked(x, z, .6) || Math.hypot(x - P.x, z - P.z) < 7 || lakeN(x, z) < 1.3 || Math.hypot(x - FIRE.x, z - FIRE.z) < 4.5) && ++n < 80); m.x = x; m.z = z; m.rot = Math.atan2(P.x - x, P.z - z); }
}
function scarePlayer(m) {
  m.state = "pause"; m.t = 0;
  if (P.mode === "sit") standUp();
  const a = Math.atan2(P.x - m.x, P.z - m.z);
  P.kb = { x: Math.sin(a) * 7, z: Math.cos(a) * 7, t: .35 };
  game.shakeT = .5; snd("hit"); scareEl.classList.add("on"); setTimeout(() => scareEl.classList.remove("on"), 60);
  game.hearts = Math.max(0, game.hearts - 1); drawHearts();
  if (game.hearts === 0) die(); else say(pick(["¡Aaaah!", "¡Aléjate!", "¡Usa el dron! (A)"]), 1.8);
}
function droneFlash() {
  if (game.scareCD > 0) return;
  game.scareCD = 2.5; game.flashT = .35; snd("flash");
  for (const m of monsters) if (m.state !== "gone" && m.state !== "sink" && Math.hypot(m.x - P.x, m.z - P.z) < 7) { m.state = "sink"; m.t = 0; }
  say(pick(["¡Fuera de aquí!", "¡Toma flash!", "¡Al suelo!"]), 1.4);
}
function updateMonsters(dt, time) {
  game.doorOpenT = Math.max(0, game.doorOpenT - dt); game.scareCD = Math.max(0, game.scareCD - dt);
  doorPivot.rotation.y += ((game.doorOpenT > 0 ? -1.3 : 0) - doorPivot.rotation.y) * Math.min(1, dt * 4);
  doorGlow.intensity = -doorPivot.rotation.y / 1.3 * 7;
  game.flashT = Math.max(0, game.flashT - dt); droneFlashL.intensity = game.flashT / .35 * 70;
  beastGlow.intensity = 0;
  for (const m of monsters) {
    if (m.state === "gone") { if (isNight && (m.respawn -= dt) <= 0) spawnMonster(m, "ground"); continue; }
    m.t += dt; m.ph += dt * (m.type === "beast" ? 7 : 5);
    let speed = 0, yOff = 0;
    const dP = Math.hypot(P.x - m.x, P.z - m.z), emergingDoor = m.state === "emerge" && m.how === "door";
    if (m.state === "emerge") {
      if (m.how === "door") { speed = 1.0; m.rot = 0; if (m.t > 3) m.state = "roam"; }
      else { const k = Math.min(1, m.t / 2); yOff = -2.8 * (1 - k); if (k < .8 && Math.random() < dt * 30) spawnAsh(m.x + rnd(-.5, .5), .1, m.z + rnd(-.5, .5), "dirt"); if (k >= 1) m.state = "roam"; }
    } else if (m.state === "roam" || m.state === "chase") {
      const canChase = P.mode !== "boat" && !P.trans && !P.inside && !P.dead && Math.hypot(P.x - FIRE.x, P.z - FIRE.z) > 3 && dP < 9;
      m.state = canChase ? "chase" : "roam";
      let tx = m.tx, tz = m.tz;
      if (canChase) { tx = P.x; tz = P.z; }
      else if (m.t > 5 || Math.hypot(m.tx - m.x, m.tz - m.z) < .6) { m.tx = CAB.x + rnd(-10, 12); m.tz = CAB.z + 7 + rnd(-4, 10); m.t = 0; }
      m.rot = lerpAng(m.rot, Math.atan2(tx - m.x, tz - m.z), Math.min(1, dt * 3));
      if (m.type === "beast") { m.lunge -= dt; if (canChase && m.lunge < -2.5) m.lunge = .7; speed = m.lunge > 0 ? 3.4 : 1.3; } else speed = .95;
      if (canChase && dP < 0.95) scarePlayer(m);
    } else if (m.state === "pause") { if (m.t > 2) { m.state = "roam"; m.t = 0; } }
    else if (m.state === "sink") {
      const k = Math.min(1, m.t / 1.6); yOff = -2.8 * k;
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) spawnAsh(m.x + rnd(-.5, .5), rnd(.2, 2.2) * (1 - k), m.z + rnd(-.5, .5), Math.random() < .3 ? "spark" : "ash");
      if (k >= 1) { m.state = "gone"; m.root.visible = false; m.respawn = rnd(9, 15); continue; }
    }
    if (speed) {
      const nx = m.x + Math.sin(m.rot) * speed * dt, nz = m.z + Math.cos(m.rot) * speed * dt;
      if (emergingDoor || (!blocked(nx, m.z, .4) && Math.hypot(nx - FIRE.x, m.z - FIRE.z) > 3.2)) m.x = nx;
      if (emergingDoor || (!blocked(m.x, nz, .4) && Math.hypot(m.x - FIRE.x, nz - FIRE.z) > 3.2)) m.z = nz;
    }
    m.root.position.set(m.x, groundY(m.x, m.z) + yOff, m.z); m.root.rotation.y = m.rot;
    const sw = speed ? Math.sin(m.ph) : 0;
    m.legs[0].rotation.x = sw * .6; m.legs[1].rotation.x = -sw * .6;
    if (m.type === "zombie") { m.body.rotation.z = Math.sin(m.ph * .5) * .12; m.head.rotation.z = .25 + Math.sin(m.ph * .7) * .1; m.arms.forEach((a, i) => (a.rotation.x = -1.35 + Math.sin(m.ph + i) * .15)); }
    else { m.arms.forEach((a, i) => (a.rotation.x = sw * .5 * (i ? 1 : -1) + (m.lunge > 0 ? -1.2 : 0))); m.head.rotation.x = Math.sin(time * 2) * .1; beastGlow.intensity = 1.8; beastGlow.position.set(m.x, m.root.position.y + 2.5, m.z + .6); }
    m.body.rotation.x = m.state === "pause" ? -.25 : 0;
  }
}

export { droneFlash, updateMonsters };

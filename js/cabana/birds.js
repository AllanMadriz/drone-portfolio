import "./monsters.js"; // runs the files before this one first (see main.js)
import { TAU, rnd } from "./core.js";
import { CAB, groundY } from "./layout.js";
import { P } from "./hero.js";
import { bats, flock, groundBirds, placeGroundBird } from "./creatures.js";
import { blocked } from "./collision.js";
import { lerp, nightK } from "./daynight.js";

// ---------- birds and bats ----------
function updateBirds(dt, time) {
  const day = nightK < .5;
  for (const b of flock) {
    b.g.visible = day; if (!day) continue;
    const a = time * b.sp + b.o;
    b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(time * 1.3 + b.o) * .6, Math.sin(a) * b.r * .75);
    b.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * .75);
    b.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * Math.sin(time * 16 + b.o) * .8));
  }
  for (const b of groundBirds) {
    if (!day) { b.g.visible = false; continue; }
    b.t += dt;
    if (b.state === "ground") {
      b.g.visible = true;
      if (Math.hypot(P.x - b.x, P.z - b.z) < 3.5) { b.state = "fly"; b.t = 0; const a = Math.atan2(b.x - P.x, b.z - P.z) + rnd(-.5, .5); b.vx = Math.sin(a) * 5; b.vz = Math.cos(a) * 5; b.vy = 4; b.rot = a; }
      const walk = Math.sin(b.t * .8 + b.o) > .3;
      if (walk) { const nx = b.x + Math.sin(b.rot) * .5 * dt, nz = b.z + Math.cos(b.rot) * .5 * dt; if (!blocked(nx, nz, .2)) { b.x = nx; b.z = nz; } else b.rot += 2; }
      if (Math.random() < dt * .4) b.rot += rnd(-1.2, 1.2);
      b.g.position.set(b.x, groundY(b.x, b.z) + .12 + (walk ? Math.abs(Math.sin(b.t * 12)) * .06 : 0), b.z);
      b.g.rotation.set(walk ? 0 : Math.max(0, Math.sin(b.t * 7)) * .5, b.rot, 0);
      b.wings.forEach((w, i) => { w.rotation.z = 0; w.rotation.y = (i ? 1 : -1) * 1.35; });
    } else if (b.state === "fly") {
      b.vy = Math.max(1, b.vy - dt * 1.5); b.x += b.vx * dt; b.z += b.vz * dt;
      b.g.position.set(b.x, b.g.position.y + b.vy * dt, b.z); b.g.rotation.set(-.3, b.rot, 0);
      b.wings.forEach((w, i) => { w.rotation.y = 0; w.rotation.z = (i ? -1 : 1) * Math.sin(time * 20) * .9; });
      if (b.t > 3.5) { b.state = "away"; b.t = 0; b.g.visible = false; }
    } else if (b.t > 8) placeGroundBird(b);
  }
  for (const b of bats) {
    b.g.visible = !day; if (day) continue;
    const a = time * b.sp + b.o;
    let x, z, y;
    if (b.flyby) {
      if (b.fk < 0) { b.g.visible = false; if ((b.ft -= dt) <= 0) { const d = rnd(0, TAU); b.fx0 = P.x + Math.cos(d) * 16; b.fz0 = P.z + Math.sin(d) * 16; b.fx1 = P.x - Math.cos(d) * 16 + rnd(-3, 3); b.fz1 = P.z - Math.sin(d) * 16 + rnd(-3, 3); b.fk = 0; } continue; }
      b.fk += dt / 3.2; if (b.fk >= 1) { b.fk = -1; b.ft = rnd(12, 25); b.g.visible = false; continue; }
      x = lerp(b.fx0, b.fx1, b.fk); z = lerp(b.fz0, b.fz1, b.fk); y = 3 + Math.sin(b.fk * Math.PI) * 1.5 + Math.sin(time * 8) * .2;
    } else { x = CAB.x + Math.cos(a) * b.r + Math.sin(time * 2.3 + b.o) * 1.2; z = CAB.z + Math.sin(a) * b.r + Math.cos(time * 1.7 + b.o); y = b.h + Math.sin(time * 3 + b.o) * .8; }
    b.g.rotation.y = Math.atan2(x - b.g.position.x, z - b.g.position.z); b.g.position.set(x, y, z);
    b.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * Math.sin(time * 26 + b.o) * 1.0));
  }
}

export { updateBirds };

import "./doors.js"; // runs the files before this one first (see main.js)
import { pick, rnd } from "./core.js";
import { groundY } from "./layout.js";
import { P } from "./hero.js";
import { cat, catEye } from "./cat.js";
import { boat } from "./boat.js";
import { monsters } from "./creatures.js";
import { blockedIn } from "./interior.js";
import { blocked } from "./collision.js";
import { float } from "./speech.js";
import { sndAt } from "./sound.js";
import { isNight, nightK } from "./daynight.js";
import { lerpAng } from "./main.js";

// ---------- Lily follows you, rides the boat, sits by your chair ----------
function updateCat(dt, time) {
  cat.ph += dt * 10; cat.meowT -= dt; cat.purr = Math.max(0, cat.purr - dt); cat.hiss = Math.max(0, cat.hiss - dt);
  let moving = false, sit = false, y = 0;
  if (P.mode === "boat") {
    cat.x = boat.x + Math.sin(boat.h) * 0.85; cat.z = boat.z + Math.cos(boat.h) * 0.85; cat.rot = boat.h; y = boat.g.position.y + .2; sit = true;
  } else {
    let tx, tz;
    if (P.mode === "sit") { tx = P.chair.x + Math.cos(P.chair.rot) * 0.9; tz = P.chair.z - Math.sin(P.chair.rot) * 0.9; }
    else { const side = 0.9, back = 1.0; tx = P.x - Math.sin(P.face) * back + Math.cos(P.face) * side; tz = P.z - Math.cos(P.face) * back - Math.sin(P.face) * side; }
    const dx = tx - cat.x, dz = tz - cat.z, d = Math.hypot(dx, dz);
    if (d > 12 || Math.hypot(P.x - cat.x, P.z - cat.z) > 12) { cat.x = tx; cat.z = tz; }
    else if (d > 0.5 && cat.purr <= 0) {
      const sp = Math.min(5.5, d * 2.4), nx = cat.x + dx / d * sp * dt, nz = cat.z + dz / d * sp * dt;
      const B = P.inside ? blockedIn : blocked; if (!B(nx, cat.z, .2)) cat.x = nx; if (!B(cat.x, nz, .2)) cat.z = nz;
      cat.rot = lerpAng(cat.rot, Math.atan2(dx, dz), Math.min(1, dt * 8)); moving = true; cat.idle = 0;
    } else { cat.idle += dt; cat.rot = lerpAng(cat.rot, Math.atan2(P.x - cat.x, P.z - cat.z), Math.min(1, dt * 3)); sit = cat.idle > 1.2 || P.mode === "sit"; }
    y = P.inside ? 0 : groundY(cat.x, cat.z);
  }
  if (isNight && !P.inside) for (const m of monsters) if (m.state !== "gone" && m.state !== "sink" && Math.hypot(m.x - cat.x, m.z - cat.z) < 4 && cat.hiss <= 0) { cat.hiss = 3; sndAt("hiss", cat.x, cat.z); float(cat, 1.1, "¡Fsss!", "pop", 1.2); }
  if (P.trans && P.trans.phase === "crumble" && P.trans.t < dt * 1.5) float(cat, 1.1, "¿¡Miau!?", "pop", 1.4);
  if (cat.meowT <= 0 && !moving) { cat.meowT = rnd(10, 20); float(cat, 1.1, pick(["Miau", "Mrrp?", "Miaaau"]), "pop", 1.2); sndAt("meow", cat.x, cat.z); }
  cat.root.position.set(cat.x, y + (moving ? Math.abs(Math.sin(cat.ph)) * .04 : 0), cat.z); cat.root.rotation.y = cat.rot;
  const sw = moving ? Math.sin(cat.ph) : 0;
  cat.legs.forEach((l, i) => (l.rotation.x = sit && i > 1 ? -1.3 : sw * .7 * (i % 2 ? 1 : -1) * (i > 1 ? -1 : 1)));
  cat.body.rotation.x = sit ? -.35 : 0; cat.body.position.y = sit ? -.06 : 0;
  cat.head.rotation.x = sit ? .3 : 0; cat.head.rotation.z = cat.purr > 0 ? Math.sin(time * 6) * .2 : Math.sin(time * .7) * .08;
  const arch = cat.hiss > 2 ? .35 : 0;
  cat.tail.forEach((t, i) => { t.rotation.x = (cat.purr > 0 || arch ? -.25 : -.55 + i * .2) - arch; t.rotation.z = Math.sin(time * (cat.purr > 0 ? 6 : 2) + i * .6) * .25; });
  catEye.emissiveIntensity = .3 + nightK * 2.2;
}

export { updateCat };

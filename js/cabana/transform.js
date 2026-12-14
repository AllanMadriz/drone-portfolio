import "./daynight.js"; // runs the files before this one first (see main.js)
import { rnd } from "./core.js";
import { P, hero, setForm } from "./hero.js";
import { mound, spawnAsh } from "./effects.js";
import { say } from "./speech.js";
import { snd } from "./sound.js";

// ---------- turning to ash and rising from the ground ----------
function startTransform(night) { P.trans = { phase: "crumble", t: 0, night }; snd("ash"); }
function updateTransform(dt, baseY) {
  const T = P.trans; if (!T) return;
  T.t += dt;
  if (T.phase === "crumble") {
    const k = Math.min(1, T.t / 1.2);
    hero.root.scale.set(1 + k * .2, Math.max(.05, 1 - k), 1 + k * .2);
    for (let i = 0; i < 3; i++) if (Math.random() < dt * 30) spawnAsh(P.x + rnd(-.45, .45), baseY + rnd(0, 2.4 * (1 - k) + .2), P.z + rnd(-.45, .45), Math.random() < .15 ? "spark" : "ash");
    if (k >= 1) { T.phase = "gap"; T.t = 0; hero.root.visible = false; setForm(T.night); }
  } else if (T.phase === "gap") {
    if (T.t > .7) { T.phase = "rise"; T.t = 0; hero.root.visible = true; mound.visible = P.mode === "walk"; }
  } else if (T.phase === "rise") {
    const k = Math.min(1, T.t / 1.6), e = 1 - Math.pow(1 - k, 3), inPlace = P.mode !== "walk";
    hero.root.scale.setScalar(inPlace ? Math.max(.01, e) : 1);
    if (!inPlace) hero.root.position.y = baseY - 2.6 * (1 - e);
    hero.root.rotation.z = Math.sin(T.t * 22) * .06 * (1 - k);
    mound.position.set(P.x, baseY, P.z); mound.scale.set(.9, .28 * Math.sin(Math.min(1, k * 1.3) * Math.PI) + .02, .9);
    if (k < .75 && Math.random() < dt * 40) spawnAsh(P.x + rnd(-.5, .5), baseY + .1, P.z + rnd(-.5, .5), "dirt");
    if (k >= 1) { P.trans = null; hero.root.scale.setScalar(1); mound.visible = false; say(T.revived ? "¡Volví a la vida!" : T.night ? "¿Qué… me pasó?" : "Otra vez humano. Qué alivio.", 2.4); }
  }
}

export { startTransform, updateTransform };

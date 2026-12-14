import "./fishing.js"; // runs the files before this one first (see main.js)
import { game, pick } from "./core.js";
import { BOAT_HOME, CDOOR, CHAIRS, DOCK, DOOR, SIGN, TDOOR, lakeN, onDock } from "./layout.js";
import { P } from "./hero.js";
import { cat } from "./cat.js";
import { boat } from "./boat.js";
import { hens } from "./hens.js";
import { monsters } from "./creatures.js";
import { nearestInside } from "./interior.js";
import { float, say } from "./speech.js";
import { fish, hook, startCast, stopFishing } from "./fishing.js";
import { SPOT_SND, snd } from "./sound.js";
import { isNight, nightK } from "./daynight.js";
import { droneFlash } from "./monsters.js";
import { revive } from "./lives.js";
import { hidePC, pcOn } from "./pc.js";
import { gameOn } from "./minigame.js";
import { openLog, openVit, vitOn } from "./cards.js";
import { changeFloor, enterChurch, enterHouse, enterTower, exitHouse, sleep } from "./doors.js";
import { introOn } from "./main.js";

// ---------- interactions ----------
const boatHome = () => Math.hypot(boat.x - BOAT_HOME.x, boat.z - BOAT_HOME.z);
function nearest() {
  if (fish.state === "reel") return { type: "none", label: "¡Mantén A!" };
  if (P.inside) return nearestInside();
  if (P.dead) return P.ghost && Math.hypot(P.x - DOOR.x, P.z - DOOR.z) < 2 ? { type: "revive", label: "Revivir" } : { type: "none", label: P.ghost ? "👻 Ve a la puerta" : "…" };
  if (P.trans) return { type: "none", label: "…" };
  if (fish.state !== "idle") return { type: "fish", label: fish.state === "bite" ? "¡Jalar!" : "Recoger" };
  if (isNight && P.mode !== "boat") for (const m of monsters) if (m.state !== "gone" && m.state !== "sink" && Math.hypot(m.x - P.x, m.z - P.z) < 3.4) return { type: "scare", label: game.scareCD > 0 ? "Recargando…" : "Espantar" };
  if (P.mode === "sit") return { type: "stand", label: "Levantarse" };
  if (P.mode === "boat") return boatHome() < 2.2 ? { type: "unboard", label: "Bajar del bote" } : { type: "lake", label: "Pescar" };
  if (onDock(P.x, P.z) && P.x > DOCK.x1 - 1.6 && boatHome() < 0.5) return { type: "board", label: "Subir al bote" };
  if (onDock(P.x, P.z) || lakeN(P.x, P.z) < 1.12) return { type: "lake", label: "Pescar" };
  for (const c of CHAIRS) if (Math.hypot(P.x - c.x, P.z - c.z) < 1.4) return { type: "sit", c, label: "Sentarse" };
  if (Math.hypot(P.x - DOOR.x, P.z - DOOR.z) < 1.5) return { type: "door", label: "Entrar" };
  if (Math.hypot(P.x - CDOOR.x, P.z - CDOOR.z) < 1.6) return { type: "church", label: "Entrar a la iglesia" };
  if (Math.hypot(P.x - TDOOR.x, P.z - TDOOR.z) < 1.6) return { type: "tower", label: "Subir a la torre" };
  let best = null, bd = 1.5;
  for (const h of hens) { if (nightK >= .5) break; const d = Math.hypot(h.x - P.x, h.z - P.z); if (d < bd) { bd = d; best = h; } }
  if (best) return { type: "hen", h: best, label: "Saludar" };
  if (Math.hypot(P.x - SIGN.x, P.z - SIGN.z) < 1.6) return { type: "sign", label: "Leer" };
  if (P.mode === "walk" && Math.hypot(P.x - cat.x, P.z - cat.z) < 1.5) return { type: "pet", label: "Acariciar a Lily" };
  return null;
}
function act() {
  if (introOn || pcOn || vitOn || gameOn) return;
  const n = nearest();
  if (!n) { say(pick(["¿Escuchaste eso?", "El bosque está muy callado…", "¿Dónde quedó mi dron?"]), 1.8); return; }
  if (n.type === "none") return;
  if (n.type === "scare") droneFlash();
  else if (n.type === "lake") startCast();
  else if (n.type === "fish") {
    if (fish.state === "bite") hook();
    else if (fish.state === "nib") { say("¡Muy pronto! Se asustó.", 1.6); stopFishing(); }
    else { say("Nada todavía…", 1.4); stopFishing(); }
  } else if (n.type === "board") { snd("splash", .4); P.mode = "boat"; boat.h = Math.PI / 2; say("¡A remar!", 1.4); }
  else if (n.type === "unboard") { P.mode = "walk"; boat.x = BOAT_HOME.x; boat.z = BOAT_HOME.z; boat.h = Math.PI / 2; boat.v = 0; P.x = DOCK.x1 - 0.6; P.z = (DOCK.z0 + DOCK.z1) / 2; P.faceT = -Math.PI / 2; }
  else if (n.type === "sit") { snd("sit"); P.mode = "sit"; P.chair = n.c; P.x = n.c.x; P.z = n.c.z; P.face = P.faceT = n.c.rot; say(pick(n.c.lines || ["Qué noche más tranquila… demasiado tranquila.", "Desde aquí se escucha todo el bosque.", "Buen lugar para editar vuelos."]), 3); if (n.c.onSit) n.c.onSit(); }
  else if (n.type === "stand") standUp();
  else if (n.type === "hen") {
    const h = n.h; float(h, 1.1, "¡Cloc!", "pop", 1); snd("cluck");
    h.mode = "flee"; h.flee = 0.9; const a = Math.atan2(h.z - P.z, h.x - P.x); h.fx = Math.cos(a); h.fz = Math.sin(a);
    say(pick(["Hola, gallina.", "Tranquila, solo saludo.", "¿Tú también escuchaste algo?"]), 1.8);
  } else if (n.type === "door") enterHouse();
  else if (n.type === "church") enterChurch();
  else if (n.type === "tower") enterTower();
  else if (n.type === "mirar") openLog(n.s.i, 0);
  else if (n.type === "vitrina") openVit(n.s.i);
  else if (n.type === "exit") exitHouse();
  else if (n.type === "stairs") changeFloor();
  else if (n.type === "say") { say(pick(n.s.lines), 2.6); snd(SPOT_SND[n.s.label] || "tap"); }
  else if (n.type === "sleep") sleep();
  else if (n.type === "revive") revive();
  else if (n.type === "pet") { cat.purr = 2.5; snd("purr"); float(cat, 1.2, "♥ Purrr…", "pop", 1.8); }
  else if (n.type === "sign") { snd("page"); say("«Cabaña Madriz. Se pesca, se graba y se toma café.»", 3); }
}
function standUp() { hidePC(); P.mode = "walk"; P.x = P.chair.x + P.chair.ox; P.z = P.chair.z + P.chair.oz; }

export { act, nearest, standUp };

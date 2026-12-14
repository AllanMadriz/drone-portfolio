import "./cards.js"; // runs the files before this one first (see main.js)
import { game, pick, scene } from "./core.js";
import { CDOOR, DOOR, TDOOR } from "./layout.js";
import { church } from "./church.js";
import { tower } from "./tower.js";
import { P, drone, hero } from "./hero.js";
import { cat } from "./cat.js";
import { IB, curFloor, interior, setFloor } from "./interior.js";
import { camT } from "./controls.js";
import { say } from "./speech.js";
import { snd } from "./sound.js";
import { isNight } from "./daynight.js";
import { fadeEl, hidePC } from "./pc.js";
import { chNoteEl, openNote, twNoteEl } from "./cards.js";

function fade(cb, hold = 80) { if (P.fading) return; P.fading = true; fadeEl.classList.add("on"); setTimeout(() => { cb(); setTimeout(() => { fadeEl.classList.remove("on"); P.fading = false; }, hold); }, 450); }
function enterHouse() { if (P.inside) return; game.doorOpenT = 1.4; snd("door"); fade(() => { P.inside = true; setFloor(0); interior.add(hero.root, cat.root, drone); P.mode = "walk"; P.x = 0; P.z = IB[0][1] - 1.2; P.face = P.faceT = Math.PI; cat.x = 1; cat.z = P.z + .1; drone.position.set(0, 2.5, P.z - .3); camT.set(P.x, 0, P.z); }); }
function enterChurch() { if (P.inside) return; snd("door"); fade(() => { P.inside = true; setFloor(2); interior.add(hero.root, cat.root, drone); P.mode = "walk"; P.x = 0; P.z = IB[2][1] - 1.3; P.face = P.faceT = Math.PI; cat.x = 1; cat.z = P.z + .1; drone.position.set(0, 2.5, P.z - .3); camT.set(P.x, 0, P.z); if (!church.noted) { church.noted = true; setTimeout(() => openNote(chNoteEl), 500); } else setTimeout(() => say(pick(["…Huele a cera y a humedad.", "Cada vitrina guarda una iglesia.", "Las puertas se cerraron solas."]), 2.6), 600); }); }
function enterTower() { if (P.inside) return; snd("stairs"); fade(() => { P.inside = true; setFloor(3); interior.add(hero.root, cat.root, drone); P.mode = "walk"; P.x = 0; P.z = IB[3][1] - 1.2; P.face = P.faceT = Math.PI; cat.x = .9; cat.z = P.z + .1; drone.position.set(0, 2.3, P.z - .3); camT.set(P.x, 0, P.z); if (!tower.noted) { tower.noted = true; setTimeout(() => openNote(twNoteEl), 500); } else setTimeout(() => say(pick(["Desde aquí se ve todo el bosque.", "Los cuervos no dejan de mirarme.", "El viento mueve toda la torre…"]), 2.4), 600); }); }
function exitHouse() { const fromChurch = curFloor === 2, fromTower = curFloor === 3; snd(fromTower ? "stairs" : "door"); fade(() => { P.inside = false; hidePC(); scene.add(hero.root, cat.root, drone); P.mode = "walk"; if (fromTower) { P.x = TDOOR.x; P.z = TDOOR.z + .4; P.face = P.faceT = 0; cat.x = P.x + 1; cat.z = P.z + .4; camT.set(P.x, 0, P.z); setFloor(0); return; } if (fromChurch) { P.x = CDOOR.x; P.z = CDOOR.z + .5; P.face = P.faceT = 0; cat.x = P.x + 1; cat.z = P.z + .4; camT.set(P.x, 0, P.z); setFloor(0); return; } P.x = DOOR.x; P.z = DOOR.z + 0.6; P.face = P.faceT = 0; game.doorOpenT = 1.0; cat.x = P.x + 1; cat.z = P.z + .4; camT.set(P.x, 0, P.z); }); }
function changeFloor() { snd("stairs"); fade(() => { setFloor(1 - curFloor); if (curFloor) { P.x = 3.5; P.z = 3.6; P.face = P.faceT = Math.PI; } else { P.x = IB[0][0] - 1.05; P.z = -0.6; P.face = P.faceT = Math.PI; } cat.x = P.x - .8; cat.z = P.z + .2; camT.set(P.x, 0, P.z); }); }
function sleep() { say("Zzz…", 1.4); snd("sleep"); setTimeout(() => fade(() => { game.phaseLeft = 0; setTimeout(() => say(isNight ? "Ya anocheció…" : "¡Buenos días!", 2.4), 900); }, 1400), 700); }

export { changeFloor, enterChurch, enterHouse, enterTower, exitHouse, sleep };

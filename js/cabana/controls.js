import "./collision.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { camera, game, renderer } from "./core.js";
import { P } from "./hero.js";
import { act } from "./interactions.js";

// ---------- camera ----------
const camT = new THREE.Vector3(P.x, 0, P.z), fwd = new THREE.Vector2(), right = new THREE.Vector2();
// on a tall phone screen the view widens, so the sides of the world stay in frame
function resize() { const a = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = a; camera.fov = a < .75 ? Math.min(60, 2 * Math.atan(Math.tan(17 * Math.PI / 180) * .75 / a) * 180 / Math.PI) : 34; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();

// ---------- input ----------
const keys = {};
let held = false;
const KEYMAP = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
const isAct = (k) => k === " " || k === "f" || k === "F" || k === "Enter";
addEventListener("keydown", (e) => {
  if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = true; e.preventDefault(); }
  if (isAct(e.key)) { e.preventDefault(); held = true; if (!e.repeat) { act(); press(); } }
  if (e.repeat) return;
  if (e.key === "q" || e.key === "Q") game.yawT += Math.PI / 4;
  if (e.key === "e" || e.key === "E") game.yawT -= Math.PI / 4;
});
addEventListener("keyup", (e) => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = false; if (isAct(e.key)) held = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; held = false; });
document.querySelectorAll(".pad button").forEach((b) => {
  const k = b.dataset.k;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[k] = true; b.classList.add("on"); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => { keys[k] = false; b.classList.remove("on"); });
});
document.querySelectorAll(".rot button").forEach((b) => b.addEventListener("click", () => { game.yawT += Number(b.dataset.rot) * Math.PI / 4; }));
const actBtn = document.getElementById("act"), actLabel = document.getElementById("actlabel");
actBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); actBtn.setPointerCapture(e.pointerId); held = true; act(); actBtn.classList.add("on"); });
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) actBtn.addEventListener(ev, () => { held = false; actBtn.classList.remove("on"); });
function press() { actBtn.classList.add("on"); setTimeout(() => actBtn.classList.remove("on"), 120); }

export { actBtn, actLabel, camT, fwd, held, keys, right };

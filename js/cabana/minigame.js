import "./pc.js"; // runs the files before this one first (see main.js)
import { P } from "./hero.js";
import { standUp } from "./interactions.js";
import { snd } from "./sound.js";

// ---------- handheld console: a small side-scrolling platformer, "Rescatá a Lily" ----------
const swEl = document.getElementById("sw"), cv = document.getElementById("swC"), cx = cv.getContext("2d");
const VW = cv.width, VH = cv.height, TS = 16, ROWS = 14;
let gameOn = false, raf = 0, last = 0;

// level built from a few pieces so it stays easy to edit
const LW = 172, map = Array.from({ length: ROWS }, () => Array(LW).fill("."));
const put = (x, y, c) => { if (x >= 0 && x < LW && y >= 0 && y < ROWS) map[y][x] = c; };
const ground = (a, b) => { for (let x = a; x <= b; x++) { put(x, 12, "#"); put(x, 13, "#"); } };
const row = (a, b, y, c) => { for (let x = a; x <= b; x++) put(x, y, c); };
const stump = (x, h) => { for (let i = 0; i < h; i++) put(x, 11 - i, "T"); };
const stairs = (x, n, up = true) => { for (let i = 0; i < n; i++) for (let j = 0; j <= (up ? i : n - 1 - i); j++) put(x + i, 11 - j, "B"); };
const COINS = [], ZOMBIES = [];
const coins = (a, b, y) => { for (let x = a; x <= b; x++) COINS.push({ x: x * TS + 4, y: y * TS + 3 }); };
[[0, 38], [42, 70], [74, 96], [100, 130], [134, LW - 1]].forEach(([a, b]) => ground(a, b));
row(13, 15, 8, "B"); put(14, 8, "S"); put(22, 8, "S"); coins(26, 29, 9); stump(31, 2);
row(44, 48, 9, "="); coins(44, 48, 7); stump(57, 3); put(62, 8, "S"); stairs(65, 5);
row(79, 84, 8, "="); coins(88, 91, 10); row(90, 92, 8, "B"); put(91, 8, "S"); stump(108, 2);
row(114, 117, 9, "="); row(120, 123, 6, "="); coins(120, 123, 4); stairs(125, 5);
put(146, 8, "S"); row(145, 147, 8, "B"); coins(150, 154, 9); stump(160, 1);
[34, 52, 81, 104, 112, 139, 149, 155].forEach((x) => ZOMBIES.push({ x0: x * TS }));
const GOAL = { x: 160 * TS + 2, y: 10 * TS - 2 };
const solid = (tx, ty) => tx < 0 || (ty >= 0 && ty < ROWS && tx < LW && "#BSET=".includes(map[ty][tx]));

const S = { mode: "title", lives: 3, coins: 0, t: 0, msg: "", msgT: 0, check: 2 };
const pl = { x: 0, y: 0, vx: 0, vy: 0, w: 11, h: 14, on: false, face: 1, run: 0, inv: 0 };
let zs = [], cs = [], bumps = [];
const K = { left: false, right: false, jump: false };

function reset(full) {
  if (full) { S.lives = 3; S.coins = 0; S.check = 2; for (let y = 0; y < ROWS; y++) for (let x = 0; x < LW; x++) if (map[y][x] === "E") map[y][x] = "S"; cs = COINS.map((c) => ({ ...c, got: false })); }
  Object.assign(pl, { x: S.check * TS, y: 10 * TS, vx: 0, vy: 0, inv: 1 });
  zs = ZOMBIES.map((z) => ({ x: z.x0, y: 12 * TS - 14, vx: -22, dead: 0 }));
}
reset(true);

function hitTiles(axis) {
  const x0 = Math.floor(pl.x / TS), x1 = Math.floor((pl.x + pl.w - .01) / TS), y0 = Math.floor(pl.y / TS), y1 = Math.floor((pl.y + pl.h - .01) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solid(tx, ty)) continue;
    if (axis === "x") { if (pl.vx > 0) pl.x = tx * TS - pl.w; else if (pl.vx < 0) pl.x = (tx + 1) * TS; pl.vx = 0; }
    else if (pl.vy > 0) { pl.y = ty * TS - pl.h; pl.vy = 0; pl.on = true; }
    else if (pl.vy < 0) {
      pl.y = (ty + 1) * TS; pl.vy = 0;
      if (map[ty][tx] === "S") { map[ty][tx] = "E"; S.coins++; bumps.push({ x: tx * TS + 4, y: ty * TS - 10, t: 0 }); snd("coin"); } else snd("bump", .6);
    }
    return;
  }
}
function hurt() {
  if (pl.inv > 0) return;
  snd("hit", .5); S.lives--;
  if (S.lives <= 0) { S.mode = "over"; return; }
  S.msg = "¡Ay! Otra vez…"; S.msgT = 1.4; reset(false);
}
function update(dt) {
  S.t += dt; S.msgT = Math.max(0, S.msgT - dt);
  if (S.mode !== "play") return;
  const acc = pl.on ? 760 : 520, max = 112;
  if (K.left) { pl.vx = Math.max(-max, pl.vx - acc * dt); pl.face = -1; }
  else if (K.right) { pl.vx = Math.min(max, pl.vx + acc * dt); pl.face = 1; }
  else pl.vx -= Math.sign(pl.vx) * Math.min(Math.abs(pl.vx), (pl.on ? 900 : 200) * dt);
  if (K.jump && pl.on) { pl.vy = -335; pl.on = false; snd("jump", .5); }
  if (!K.jump && pl.vy < -130) pl.vy = -130; // a short tap gives a short hop
  pl.vy = Math.min(420, pl.vy + 920 * dt);
  pl.x += pl.vx * dt; hitTiles("x"); pl.on = false; pl.y += pl.vy * dt; hitTiles("y");
  pl.x = Math.max(0, pl.x); pl.run += Math.abs(pl.vx) * dt; pl.inv = Math.max(0, pl.inv - dt);
  if (pl.x > 84 * TS && S.check < 84) S.check = 84;
  if (pl.y > ROWS * TS) { pl.inv = 0; hurt(); return; }
  for (const c of cs) if (!c.got && Math.abs(pl.x + pl.w / 2 - c.x - 4) < 9 && Math.abs(pl.y + pl.h / 2 - c.y - 5) < 11) { c.got = true; S.coins++; snd("coin", .7); }
  for (const z of zs) {
    if (z.dead) { z.dead += dt; continue; }
    if (Math.abs(z.x - pl.x) > VW) continue;
    z.x += z.vx * dt;
    const ahead = Math.floor((z.x + (z.vx > 0 ? 13 : -1)) / TS), floor = Math.floor((z.y + 14) / TS);
    if (solid(ahead, floor - 1) || !solid(ahead, floor)) z.vx = -z.vx; // turn at walls and ledges
    if (pl.x < z.x + 12 && pl.x + pl.w > z.x && pl.y < z.y + 14 && pl.y + pl.h > z.y + 2) {
      if (pl.vy > 40 && pl.y + pl.h - z.y < 9) { z.dead = .01; pl.vy = -240; snd("stomp", .7); }
      else hurt();
    }
  }
  for (const b of bumps) b.t += dt; bumps = bumps.filter((b) => b.t < .6);
  if (Math.abs(pl.x - GOAL.x) < 14 && Math.abs(pl.y - GOAL.y) < 24) { S.mode = "win"; snd("catch"); }
}

// ---------- drawing: tiny pixel art, all painted here ----------
const R = (c, x, y, w, h) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, h); };
// you: brown hair and beard, round glasses, purple tee
function hero(x, y, face, run, air) {
  const step = air ? 1 : Math.floor(run / 6) % 2, eye = face < 0 ? 0 : 1;
  R("#2a2238", x + 2, y + 12, 3, step ? 2 : 3); R("#2a2238", x + 6, y + 12, 3, step ? 3 : 2);
  R("#6a46a0", x + 1, y + 7, 9, 5); R("#e8b890", face < 0 ? x - 1 : x + 10, y + 8, 2, 3);
  R("#e8b890", x + 2, y + 1, 7, 6); R("#5a3a22", x + 1, y, 9, 2); R("#5a3a22", x + 2, y + 5, 7, 3);
  R("#111", x + 2 + eye, y + 3, 2, 2); R("#111", x + 5 + eye, y + 3, 2, 2);
}
function zombie(x, y, t, dead) {
  if (dead) { R("#3f6a3a", x, y + 11, 13, 3); return; }
  const s = Math.floor(t * 6) % 2;
  R("#2a2a3a", x + 2 + s, y + 11, 3, 3); R("#2a2a3a", x + 8 - s, y + 11, 3, 3);
  R("#4a3a5a", x + 1, y + 6, 11, 6); R("#6a9a5a", x - 1, y + 7, 3, 2);
  R("#7aaa6a", x + 2, y, 9, 7); R("#ff3a2a", x + 3, y + 2, 2, 2); R("#ff3a2a", x + 7, y + 2, 2, 2); R("#2a3a20", x + 4, y + 5, 5, 1);
}
function lily(x, y, t) {
  R("#6a4a2a", x - 4, y + 14, 20, 4); R("#8a5a32", x + 1, y + 6, 10, 8); R("#f0ece0", x + 3, y + 10, 5, 4);
  R("#8a5a32", x + 2, y, 8, 7); R("#8a5a32", x + 2, y - 2, 2, 2); R("#8a5a32", x + 8, y - 2, 2, 2); R("#f0ece0", x + 4, y + 4, 4, 3);
  R("#d8a030", x + 3, y + 2, 2, 2); R("#d8a030", x + 7, y + 2, 2, 2); R("#5a3a20", x + 11, y + 8 + Math.round(Math.sin(t * 4) * 2), 3, 2);
  R("#d8c090", x - 2, y - 22, 2, 22); R("#f3e3b8", x, y - 22, 26, 10); cx.fillStyle = "#3a2614"; cx.font = "bold 8px monospace"; cx.fillText("LILY", x + 3, y - 14);
}
function tile(c, x, y, tx, ty) {
  if (c === "#") { R("#4a3020", x, y, TS, TS); R("#3a2418", x + 3, y + 6, 3, 3); R("#5a3a28", x + 10, y + 11, 3, 2); if (ty > 0 && map[ty - 1][tx] !== "#") { R("#4a7a3a", x, y, TS, 4); R("#5a9a46", x, y, TS, 2); } }
  else if (c === "B") { R("#8a5a30", x, y, TS, TS); R("#5a3a1e", x, y, TS, 1); R("#5a3a1e", x, y + 15, TS, 1); R("#5a3a1e", x, y, 1, TS); R("#5a3a1e", x + 15, y, 1, TS); R("#6a4424", x + 2, y + 7, 12, 2); }
  else if (c === "S") { R("#e0a030", x, y, TS, TS); R("#8a5a1e", x, y + 15, TS, 1); R("#8a5a1e", x + 15, y, 1, TS); R("#fff3c0", x + 1, y + 1, 14, 1); cx.fillStyle = "#7a3a10"; cx.font = "bold 12px monospace"; cx.fillText("★", x + 2, y + 12 + (Math.sin(S.t * 5) > .8 ? -1 : 0)); }
  else if (c === "E") { R("#5a4030", x, y, TS, TS); R("#3a2818", x + 1, y + 1, 14, 14); }
  else if (c === "T") { R("#6a4428", x + 1, y, 14, TS); R("#4a2c18", x + 5, y, 2, TS); R("#4a2c18", x + 10, y, 1, TS); if (map[ty - 1][tx] !== "T") { R("#a8804a", x + 1, y, 14, 3); R("#6a4428", x + 5, y + 1, 6, 1); } }
  else if (c === "=") { R("#7a5230", x, y + 2, TS, 6); R("#5a3a1e", x, y + 7, TS, 1); R("#5a3a1e", x + 7, y + 2, 1, 6); }
}
function draw() {
  const camX = Math.max(0, Math.min(LW * TS - VW, pl.x - VW * .4));
  const g = cx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, "#1a1430"); g.addColorStop(1, "#3a2a4a"); cx.fillStyle = g; cx.fillRect(0, 0, VW, VH);
  cx.fillStyle = "#f0e6c8"; cx.beginPath(); cx.arc(VW - 60 - camX * .05, 40, 18, 0, Math.PI * 2); cx.fill();
  for (const [k, col, base, amp] of [[.2, "#2a2040", 150, 26], [.45, "#1e1830", 170, 18]]) {
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 8) { const wx = x + camX * k; cx.lineTo(x, base - Math.abs(Math.sin(wx * .035)) * amp - (Math.floor(wx / 8) % 5 === 0 ? 12 : 0)); }
    cx.lineTo(VW, VH); cx.fill();
  }
  const t0 = Math.floor(camX / TS);
  for (let ty = 0; ty < ROWS; ty++) for (let tx = t0; tx < t0 + VW / TS + 2 && tx < LW; tx++) if (map[ty][tx] !== ".") tile(map[ty][tx], tx * TS - camX, ty * TS, tx, ty);
  for (const c of cs) if (!c.got) { const w = 2 + Math.abs(Math.sin(S.t * 4 + c.x)) * 6, mx = c.x - camX + 4; R("#f0c040", mx - w / 2, c.y, w, 10); R("#fff0a0", mx - w / 2 + 1, c.y + 1, Math.max(1, w - 3), 2); }
  for (const b of bumps) R("#f0c040", b.x - camX + 2, b.y - b.t * 30, 6, 8);
  for (const z of zs) if (z.dead < .5) zombie(z.x - camX, z.y, S.t + z.x0, z.dead > 0);
  lily(GOAL.x - camX, GOAL.y, S.t);
  if (!(pl.inv > 0 && Math.floor(S.t * 12) % 2)) hero(pl.x - camX, pl.y, pl.face, pl.run, !pl.on);
  cx.fillStyle = "#f3e3b8"; cx.font = "bold 10px monospace"; cx.fillText(`♥×${S.lives}   ●×${S.coins}`, 8, 14);
  const center = (txt, y, size = 14, col = "#f3e3b8") => { cx.font = `bold ${size}px monospace`; cx.fillStyle = "rgba(10,6,20,.6)"; const w = cx.measureText(txt).width; cx.fillRect(VW / 2 - w / 2 - 8, y - size, w + 16, size + 8); cx.fillStyle = col; cx.fillText(txt, VW / 2 - w / 2, y); };
  if (S.msgT > 0) center(S.msg, 60, 11);
  if (S.mode === "title") { center("RESCATÁ A LILY", 84, 20, "#f0c040"); center("Corré, saltá, aplastá zombies", 116, 10); if (Math.floor(S.t * 2) % 2) center("Presioná A para empezar", 150, 11); }
  if (S.mode === "over") { center("SE ACABARON LAS VIDAS", 90, 14, "#ff6a5a"); center("A: intentar de nuevo", 124, 10); }
  if (S.mode === "win") { center("¡RESCATASTE A LILY!", 84, 16, "#f0c040"); center(`Monedas: ${S.coins}`, 112, 10); center("A: jugar otra vez", 140, 10); }
}
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000 || 0); last = now;
  update(dt); draw();
  if (gameOn) raf = requestAnimationFrame(frame);
}
function pressA() {
  if (S.mode === "play") return;
  if (S.mode !== "title") reset(true);
  S.mode = "play"; snd("click");
}
function openGame() {
  if (gameOn || !(P.mode === "sit" && P.inside)) return;
  gameOn = true; swEl.classList.add("on"); snd("boot", .6); S.mode = "title";
  last = performance.now(); raf = requestAnimationFrame(frame);
}
function closeGame() { if (!gameOn) return; gameOn = false; cancelAnimationFrame(raf); swEl.classList.remove("on"); for (const k in K) K[k] = false; if (P.mode === "sit") standUp(); }

const KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", " ": "jump", ArrowUp: "jump", w: "jump", W: "jump", z: "jump", Z: "jump", k: "jump", K: "jump" };
addEventListener("keydown", (e) => {
  if (!gameOn) return;
  if (e.key === "Escape") { closeGame(); return; }
  if (e.key === "Enter" || ((e.key === " " || e.key === "z" || e.key === "Z") && S.mode !== "play")) { pressA(); e.preventDefault(); return; }
  if (KEYS[e.key]) { K[KEYS[e.key]] = true; e.preventDefault(); }
});
addEventListener("keyup", (e) => { if (KEYS[e.key]) K[KEYS[e.key]] = false; });
// the side controllers work as touch buttons on phones
swEl.querySelectorAll("[data-k]").forEach((b) => {
  const k = b.dataset.k;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); if (k === "jump" && S.mode !== "play") pressA(); else K[k] = true; b.classList.add("on"); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => { K[k] = false; b.classList.remove("on"); });
});
document.getElementById("swOff").addEventListener("click", closeGame);
document.getElementById("swHome").addEventListener("click", closeGame);

export { closeGame, gameOn, openGame };

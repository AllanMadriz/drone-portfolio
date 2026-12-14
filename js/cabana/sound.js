import "./interactions.js"; // runs the files before this one first (see main.js)
import { pick, rr } from "./core.js";
import { water } from "./terrain.js";
import { P } from "./hero.js";
import { ash } from "./effects.js";
import { curFloor } from "./interior.js";
import { reel } from "./fishing.js";
import { nightK } from "./daynight.js";
import { revive } from "./lives.js";
import { sleep } from "./doors.js";

// ---------- sound: all synthesized with Web Audio, so there are no files to load ----------
const AU = { ctx: null, out: null, on: true, amb: null, t: { creak: 7, howl: 14, bird: 3, crackle: 0 } };
try { AU.on = localStorage.getItem("cabana-sound") !== "off"; } catch (e) { /* storage blocked */ }
const sndBtn = document.getElementById("snd");
function drawSnd() { sndBtn.textContent = AU.on ? "🔊 Sonido" : "🔇 Sin sonido"; sndBtn.setAttribute("aria-pressed", String(!AU.on)); }
drawSnd();
sndBtn.addEventListener("click", () => {
  AU.on = !AU.on; drawSnd(); try { localStorage.setItem("cabana-sound", AU.on ? "on" : "off"); } catch (e) { /* storage blocked */ }
  audioStart(); if (AU.out) AU.out.gain.setTargetAtTime(AU.on ? 1 : 0, AU.ctx.currentTime, .15);
});
document.addEventListener("visibilitychange", () => { if (AU.ctx) document.hidden ? AU.ctx.suspend() : AU.ctx.resume(); });
function audioStart() {
  if (AU.ctx) { AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ctx = AU.ctx = new C(), gn = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  AU.out = gn(AU.on ? 1 : 0); AU.out.connect(ctx.destination);
  const buf = (brown) => { const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = brown ? l * 3.5 : w; } return b; };
  AU.white = buf(false); AU.brown = buf(true);
  const loop = (b) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  // wind: brown noise through a lowpass whose cutoff drifts slowly
  const wf = ctx.createBiquadFilter(); wf.type = "lowpass"; wf.frequency.value = 480; wf.Q.value = 3;
  const lfo = ctx.createOscillator(), lg = gn(260); lfo.frequency.value = .08; lfo.connect(lg).connect(wf.frequency); lfo.start();
  const windG = gn(0); loop(AU.brown).connect(wf).connect(windG).connect(AU.out);
  // dread: low detuned tones that beat against each other, louder at night
  const df = ctx.createBiquadFilter(); df.type = "lowpass"; df.frequency.value = 200; const droneG = gn(0);
  for (const f of [55, 55.6, 82.2]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(df); o.start(); }
  df.connect(droneG).connect(AU.out);
  // night only: a thin, dissonant pair high above
  const tenseG = gn(0); for (const f of [233, 246.9]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(tenseG); o.start(); } tenseG.connect(AU.out);
  AU.amb = { windG, wf, droneG, tenseG };
}
function tone(type, f0, f1, dur, vol, t0, filt) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.02, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  let n = o.connect(g); if (filt) { const f = c.createBiquadFilter(); f.type = filt[0]; f.frequency.value = filt[1]; f.Q.value = filt[2] || 1; n = g.connect(f); }
  n.connect(AU.out); o.start(t0); o.stop(t0 + dur + .05); return o;
}
function noise(dur, vol, t0, type = "lowpass", f0 = 800, f1 = f0, q = 1, brown = false) {
  const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = brown ? AU.brown : AU.white; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.02, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  s.connect(f).connect(g).connect(AU.out); s.start(t0, Math.random()); s.stop(t0 + dur + .05);
}
function creak(t, v, len = .8) { const o = tone("sawtooth", 120, 120, len, .09 * v, t, ["bandpass", 750, 7]); for (let i = 0; i < len / .06; i++) o.frequency.setValueAtTime(95 + Math.random() * 70, t + i * .06); }
const knock = (t, v) => { tone("sine", 130, 55, .14, .4 * v, t); noise(.05, .25 * v, t, "bandpass", 900, 900, 2); };
const SFX = {
  door: (t, v) => { creak(t, v, .9); noise(.3, .5 * v, t + .85, "lowpass", 220, 120); tone("sine", 75, 40, .3, .4 * v, t + .85); },
  creak: (t, v) => creak(t, v, rr(.4, .9)),
  stairs: (t, v) => { for (let i = 0; i < 5; i++) knock(t + i * .15, v * (.7 + Math.random() * .3)); creak(t + .3, v * .5, .4); },
  sit: (t, v) => { noise(.22, .35 * v, t, "lowpass", 500, 150); tone("sine", 90, 55, .16, .18 * v, t); },
  meow: (t, v) => { const o = tone("sawtooth", 480, 480, .6, .1 * v, t, ["bandpass", 1400, 2.5]); o.frequency.linearRampToValueAtTime(800, t + .16); o.frequency.linearRampToValueAtTime(430, t + .58); },
  purr: (t, v) => {
    const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), am = c.createOscillator(), amg = c.createGain();
    s.buffer = AU.brown; f.type = "lowpass"; f.frequency.value = 180; am.type = "square"; am.frequency.value = 24; amg.gain.value = .25 * v;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3 * v, t + .2); g.gain.linearRampToValueAtTime(0, t + 1.8);
    am.connect(amg).connect(g.gain); s.connect(f).connect(g).connect(AU.out); s.start(t); am.start(t); s.stop(t + 1.9); am.stop(t + 1.9);
  },
  hiss: (t, v) => noise(.7, .22 * v, t, "highpass", 2800, 4500),
  cluck: (t, v) => { for (let i = 0; i < 2; i++) tone("square", 620, 380, .07, .06 * v, t + i * .12, ["lowpass", 1800]); },
  splash: (t, v) => noise(.6, .4 * v, t, "lowpass", 2400, 250),
  plop: (t, v) => tone("sine", 700, 180, .14, .2 * v, t),
  reel: (t, v) => { for (let i = 0; i < 8; i++) noise(.02, .2 * v, t + i * .05, "bandpass", 3000, 3000, 6); },
  catch: (t, v) => [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, .25, .12 * v, t + i * .09)),
  hit: (t, v) => { tone("sawtooth", 70, 28, .9, .35 * v, t, ["lowpass", 400]); noise(.5, .4 * v, t, "lowpass", 600, 100); tone("square", 311, 300, .45, .05 * v, t, ["lowpass", 1400]); tone("square", 330, 318, .45, .05 * v, t, ["lowpass", 1400]); },
  flash: (t, v) => { tone("square", 1400, 160, .3, .07 * v, t, ["lowpass", 3000]); noise(.25, .2 * v, t, "highpass", 3000, 800); },
  growl: (t, v) => { const o = tone("sawtooth", 72, 50, 1.6, .22 * v, t, ["lowpass", 320, 4]); for (let i = 0; i < 26; i++) o.frequency.setValueAtTime(58 + Math.random() * 22, t + i * .06); creak(t + .1, v * .6, .5); },
  rattle: (t, v) => { for (let i = 0; i < 6; i++) noise(.04, .18 * v, t + i * .07 + Math.random() * .03, "bandpass", 3800, 3800, 9); knock(t + .5, v * .6); },
  howl: (t, v) => { const o = tone("sine", 380, 380, 2.4, .05 * v, t, ["lowpass", 1200]); o.frequency.linearRampToValueAtTime(640, t + .7); o.frequency.linearRampToValueAtTime(290, t + 2.3); },
  whisper: (t, v) => { for (let i = 0; i < 4; i++) { const f = rr(1800, 3600); noise(rr(.15, .35), .05 * v, t + i * .28, "bandpass", f, f * .8, 3); } },
  knock: (t, v) => { for (let i = 0; i < 3; i++) knock(t + i * .28, .8 * v); },
  bird: (t, v) => { for (let i = 0, n = 2 + (Math.random() * 3 | 0); i < n; i++) tone("sine", 2600, 3800, .08, .035 * v, t + i * .11); },
  crackle: (t, v) => noise(.025, rr(.02, .07) * v, t, "bandpass", rr(1500, 4000), 2000, 1),
  fire: (t, v) => { for (let i = 0; i < 8; i++) SFX.crackle(t + Math.random() * .8, v * 2); noise(1, .12 * v, t, "lowpass", 400, 300, 1, true); },
  fridge: (t, v) => { noise(.08, .3 * v, t, "lowpass", 900, 300); tone("sine", 60, 60, 1.2, .08 * v, t + .05); tone("sine", 120, 120, 1.2, .03 * v, t + .05); },
  cook: (t, v) => { noise(1.4, .1 * v, t, "highpass", 4500, 3500); for (let i = 0; i < 10; i++) SFX.crackle(t + Math.random() * 1.3, v * 1.5); },
  flush: (t, v) => { noise(.6, .3 * v, t, "lowpass", 300, 1500); noise(1.4, .3 * v, t + .5, "lowpass", 1500, 200); },
  water: (t, v) => noise(1.4, .18 * v, t, "bandpass", 900, 600, 1.5),
  ding: (t, v) => tone("sine", 1760, 1760, 1, .05 * v, t),
  page: (t, v) => { noise(.1, .2 * v, t, "highpass", 2500, 1500); noise(.12, .15 * v, t + .18, "highpass", 2200, 1200); },
  beep: (t, v) => { tone("sine", 1200, 1200, .08, .06 * v, t); tone("sine", 1600, 1600, .1, .06 * v, t + .12); },
  tap: (t, v) => noise(.05, .2 * v, t, "bandpass", 1200, 1200, 2),
  boot: (t, v) => { noise(1.6, .03 * v, t, "lowpass", 400, 400, 1, true); [392, 523, 659, 784].forEach((f, i) => tone("triangle", f, f, .5, .06 * v, t + .6 + i * .16)); },
  click: (t, v) => { noise(.015, .3 * v, t, "highpass", 3000, 3000); tone("sine", 1800, 1800, .02, .04 * v, t); },
  open: (t, v) => tone("sine", 600, 1100, .12, .05 * v, t),
  ash: (t, v) => { noise(1.6, .3 * v, t, "lowpass", 1800, 150); tone("sine", 110, 45, 1.4, .2 * v, t); },
  death: (t, v) => tone("sawtooth", 220, 50, 2.2, .14 * v, t, ["lowpass", 900]),
  revive: (t, v) => [330, 440, 554, 660].forEach((f, i) => tone("sine", f, f, .4, .08 * v, t + i * .12)),
  sleep: (t, v) => { tone("sine", 660, 660, 1.2, .05 * v, t); tone("sine", 990, 990, 1.2, .03 * v, t + .2); },
  thunder: (t, v) => { noise(.18, .5 * v, t, "highpass", 2500, 900); noise(3.4, .55 * v, t + .08, "lowpass", 500, 50, 1, true); tone("sine", 52, 30, 2.8, .3 * v, t + .1); for (let i = 0; i < 4; i++) noise(.5, .25 * v, t + .4 + i * .45 + Math.random() * .2, "lowpass", 300, 90, 1, true); },
  caw: (t, v) => { for (let i = 0, n = 2 + (Math.random() * 2 | 0); i < n; i++) { const o = tone("sawtooth", 720, 520, .22, .07 * v, t + i * .32, ["bandpass", 1300, 3]); o.frequency.setValueAtTime(820, t + i * .32 + .03); } },
  jump: (t, v) => tone("square", 330, 660, .12, .05 * v, t, ["lowpass", 2400]),
  coin: (t, v) => { tone("square", 988, 988, .06, .05 * v, t); tone("square", 1319, 1319, .2, .05 * v, t + .06); },
  stomp: (t, v) => { tone("square", 220, 80, .12, .08 * v, t, ["lowpass", 1200]); noise(.06, .2 * v, t, "lowpass", 900, 300); },
  bump: (t, v) => tone("triangle", 140, 90, .08, .15 * v, t),
  rumble: (t, v) => { noise(2.5, .35 * v, t, "lowpass", 140, 60, 1, true); tone("sine", 48, 36, 2.5, .25 * v, t); },
};
function snd(name, v = 1) { if (!AU.ctx || !AU.on || !SFX[name] || v <= 0) return; SFX[name](AU.ctx.currentTime + .01, Math.min(1.5, v)); }
// quieter the further it happens from you
const sndAt = (name, x, z) => snd(name, 1 - Math.hypot(x - P.x, z - P.z) / 12);
const SPOT_SND = { "Abrir la refri": "fridge", "Cocinar": "cook", "Usar el baño": "flush", "Darse un baño": "water", "Mirarse al espejo": "ding", "Buscar un cómic": "page", "Calentarse": "fire", "Abrir el ropero": "creak", "Revisar el dron": "beep", "Ver la colección": "tap", "Abrir el sótano": "rattle" };
function audioTick(dt) {
  if (!AU.amb || !AU.on) return;
  const t = AU.ctx.currentTime, a = AU.amb, inside = P.inside;
  a.windG.gain.setTargetAtTime((inside ? .22 : .5) * (.7 + nightK * .6), t, .6);
  a.wf.frequency.setTargetAtTime(inside ? 260 : 480, t, .6);
  a.droneG.gain.setTargetAtTime(.02 + nightK * .06, t, 1.2);
  a.tenseG.gain.setTargetAtTime(nightK * .011, t, 1.2);
  for (const k in AU.t) AU.t[k] -= dt;
  if (!inside && nightK < .4 && AU.t.bird < 0) { AU.t.bird = rr(3, 8); snd("bird"); }
  if (nightK > .5 && AU.t.howl < 0) { AU.t.howl = rr(15, 32); snd(pick(["howl", "whisper", "knock"]), inside ? .6 : 1); }
  if (AU.t.creak < 0) { AU.t.creak = rr(8, 20); if (inside || nightK > .3) snd("creak", .45); }
  if (inside && curFloor === 0 && AU.t.crackle < 0) { AU.t.crackle = rr(.05, .3); sndAt("crackle", -0.5, -6); }
}

export { SPOT_SND, audioStart, audioTick, snd, sndAt };

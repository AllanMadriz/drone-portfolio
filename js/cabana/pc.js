import "./lives.js"; // runs the files before this one first (see main.js)
import { P } from "./hero.js";
import { standUp } from "./interactions.js";
import { snd } from "./sound.js";

// ---------- the cabin interior (a safe place, day or night) ----------
const pcEl = document.getElementById("inside"), fadeEl = document.getElementById("fade");
// ---------- the computer: an old desktop where the cursor opens the browser on my videos ----------
const winEl = document.getElementById("win"), curEl = document.getElementById("cursor"), webIco = document.getElementById("icoWeb"), pageEl = document.getElementById("page"), deskEl = document.getElementById("desk");
let pcOn = false, pcTimers = [];
function openPC() {
  if (!(P.mode === "sit" && P.inside) || pcOn) return;
  pcOn = true; if (!pageEl.src) pageEl.src = "videos.html"; pcEl.classList.add("on"); snd("boot");
  document.getElementById("pcClock").textContent = new Date().toLocaleTimeString("es-CR", { hour: "numeric", minute: "2-digit" });
  winEl.classList.remove("open"); webIco.classList.remove("sel");
  curEl.style.transition = "none"; curEl.style.opacity = 1; curEl.style.left = "62%"; curEl.style.top = "58%"; void curEl.offsetWidth; curEl.style.transition = "";
  // the cursor glides to the browser icon, double-clicks it and the window opens
  const at = (ms, f) => pcTimers.push(setTimeout(f, ms));
  at(1200, () => { const d = deskEl.getBoundingClientRect(), r = webIco.getBoundingClientRect(); curEl.style.left = `${r.left - d.left + r.width / 2}px`; curEl.style.top = `${r.top - d.top + 18}px`; });
  at(2250, () => { webIco.classList.add("sel"); snd("click"); });
  at(2420, () => snd("click"));
  at(2700, () => { winEl.classList.add("open"); snd("open"); });
  at(3200, () => { curEl.style.left = "70%"; curEl.style.top = "70%"; });
  at(4200, () => { curEl.style.opacity = 0; });
}
function hidePC() { pcOn = false; pcTimers.forEach(clearTimeout); pcTimers = []; pcEl.classList.remove("on"); try { pageEl.contentDocument?.querySelectorAll("video").forEach((v) => v.pause()); } catch (e) { /* page not loaded yet */ } }
function closePC() { if (!pcOn) return; hidePC(); if (P.mode === "sit") standUp(); }
document.getElementById("exit").addEventListener("click", closePC);
document.getElementById("pcX").addEventListener("click", closePC);
addEventListener("keydown", (e) => { if (pcOn && e.key === "Escape") closePC(); });

export { fadeEl, hidePC, openPC, pcOn };

import "./minigame.js"; // runs the files before this one first (see main.js)
import { IGLESIAS, ROMAN } from "./interior-church.js";
import { STATIONS } from "./interior-tower.js";
import { snd } from "./sound.js";

// ---------- church cases: each one opens the video and notes of one church ----------
const vitEl = document.getElementById("vit"), vitMedia = document.getElementById("vitM");
let vitOn = false, vitI = 0;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let vitNav = (d) => openVit(vitI + d), logSt = 0, logJ = 0;
function mediaHTML(it, fotos, none) {
  if (it.youtube) return `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(it.youtube)}?rel=0" title="${esc(it.titulo || it.nombre || "Video")}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  if (it.video) return `<video src="${esc(it.video)}" ${fotos[0] ? `poster="${esc(fotos[0])}"` : ""} controls playsinline preload="metadata"></video>`;
  if (fotos[0]) return `<img src="${esc(fotos[0])}" alt="">`;
  return `<span>${none}</span>`;
}
// the ranger's logbook: one station (volcanes, playas…) and one place in it, with its videos
function openLog(si, j, k = 0) {
  const st = STATIONS[si], n = st.items.length; logSt = si;
  vitOn = true; vitEl.classList.add("on"); snd("page");
  vitNav = (d) => n ? openLog(si, logJ + d) : openLog((si + d + STATIONS.length) % STATIONS.length, 0);
  document.getElementById("vitN").textContent = `Bitácora del guardabosques · ${st.tool} hacia ${st.nombre.toLowerCase()}`;
  const F = document.getElementById("vitF");
  if (!n) {
    document.getElementById("vitT").textContent = st.nombre;
    document.getElementById("vitL").textContent = "Todavía no hay lugares anotados aquí.";
    document.getElementById("vitR").textContent = `Pronto voy a subir los videos de ${st.nombre.toLowerCase()} que grabé con el dron.`;
    document.getElementById("vitX2").textContent = "";
    vitMedia.innerHTML = "<span>🔭 Solo se ve niebla… por ahora.</span>"; F.innerHTML = ""; return;
  }
  logJ = (j + n) % n; const it = st.items[logJ], vids = it.videos || [], v = vids[k] || {};
  document.getElementById("vitT").textContent = it.nombre;
  document.getElementById("vitL").textContent = [it.lugar, it.provincia, it.altura].filter(Boolean).join(" · ");
  document.getElementById("vitR").textContent = it.resumen || "";
  document.getElementById("vitX2").textContent = [v.titulo, it.texto].filter(Boolean).join(" — ");
  vitMedia.innerHTML = mediaHTML(v, [it.portada, ...(it.fotos || [])].filter(Boolean), "🎥 El video de este lugar viene en camino…");
  F.innerHTML = st.items.map((p, q) => `<button class="chip${q === logJ ? " on" : ""}" data-j="${q}">${esc(p.nombre)}</button>`).join("")
    + (vids.length > 1 ? `<span class="chips-sep"></span>` + vids.map((x, q) => `<button class="chip vid${q === k ? " on" : ""}" data-k="${q}">▶ ${esc(x.titulo || `Video ${q + 1}`)}</button>`).join("") : "");
}
function openVit(i) {
  const n = IGLESIAS.length; if (!n) return;
  vitNav = (d) => openVit(vitI + d);
  vitI = (i + n) % n; const it = IGLESIAS[vitI];
  vitOn = true; vitEl.classList.add("on"); snd("creak", .6);
  document.getElementById("vitN").textContent = `Vitrina ${ROMAN(vitI + 1)} de ${ROMAN(n)}`;
  document.getElementById("vitT").textContent = it.nombre;
  document.getElementById("vitL").textContent = [it.lugar, it.provincia].filter((v, k, a) => v && a.indexOf(v) === k).join(" · ");
  document.getElementById("vitR").textContent = it.resumen || "";
  document.getElementById("vitX2").textContent = it.texto || "";
  const fotos = [it.portada, ...(it.fotos || [])].filter(Boolean);
  vitMedia.innerHTML = mediaHTML(it, fotos, "🎥 El video de esta iglesia viene en camino…");
  document.getElementById("vitF").innerHTML = fotos.length > 1 ? fotos.map((f) => `<img src="${esc(f)}" alt="">`).join("") : "";
}
function closeVit() { if (!vitOn) return; vitOn = false; vitEl.classList.remove("on"); chNoteEl.classList.remove("on"); twNoteEl.classList.remove("on"); vitMedia.innerHTML = ""; }
// the first time you walk in, a note explains what the cases hold
const chNoteEl = document.getElementById("chNote"), twNoteEl = document.getElementById("twNote");
function openNote(el) { vitOn = true; el.classList.add("on"); snd("page"); }
document.getElementById("chNoteGo").addEventListener("click", closeVit);
document.getElementById("twNoteGo").addEventListener("click", closeVit);
document.getElementById("vitF").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) { snd("page"); if (b.dataset.k) openLog(logSt, logJ, +b.dataset.k); else openLog(logSt, +b.dataset.j); return; }
  if (e.target.tagName === "IMG" && !IGLESIAS[vitI].youtube && !IGLESIAS[vitI].video) vitMedia.innerHTML = `<img src="${esc(e.target.getAttribute("src"))}" alt="">`;
});
document.getElementById("vitX").addEventListener("click", closeVit);
document.getElementById("vitP").addEventListener("click", () => { snd("page"); vitNav(-1); });
document.getElementById("vitS").addEventListener("click", () => { snd("page"); vitNav(1); });
vitEl.addEventListener("click", (e) => { if (e.target === vitEl) closeVit(); });
addEventListener("keydown", (e) => { if (vitOn && e.key === "Escape") closeVit(); });

export { chNoteEl, openLog, openNote, openVit, twNoteEl, vitOn };

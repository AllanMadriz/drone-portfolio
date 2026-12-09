// Naturaleza hub: destination index, the Volcanes / Playas / Bosque y montaña lists (same layout as the
// Iglesias index) and the side panel with a place's videos. Works without 3D; js/mirador3d.js hooks into NT.
window.NT = (() => {
  const { S, $, $$, esc, pad, reveal } = window.AM;
  const KEYS = { volcanes: "Volcán", playas: "Playa", bosque: "Lugar" };
  const list = (key) => S[key] || [];
  const videosOf = (it) => (it.videos && it.videos.length ? it.videos
    : it.youtube || it.video ? [{ titulo: it.nombre, youtube: it.youtube, video: it.video }] : []);
  const metaOf = (it) => [it.provincia, it.altura].filter(Boolean).join(" · ");

  // ---------- Destination index: rows drive the truck (wired in ruta3d.js through data-dest) ----------
  const DESTS = [
    { id: "volcanes", name: "Volcanes", sub: "Mirador", sum: "Un mirador frente a la cordillera: elegí un volcán y mirá sus vuelos." },
    { id: "playas", name: "Playas", sub: "Pacífico y Caribe", sum: "Arena, oleaje y manglares vistos desde arriba." },
    { id: "bosque", name: "Bosque y montaña", sub: "Centro del país", sum: "Bosque nuboso, cataratas y cerros." }
  ];
  $("[data-dest-index]").innerHTML = DESTS.map((d, i) => {
    const n = list(d.id).length;
    return `<li class="reveal"><a href="#${d.id}" data-dest="${d.id}">
      <span class="index__no">${pad(i + 1)}</span>
      <span class="index__name">${esc(d.name)}<small>${esc(d.sub)} · ${n ? `${n} en ruta` : "Próximamente"}</small></span>
      <span class="index__sum">${esc(d.sum)}</span>
      <span class="index__go" aria-hidden="true">Ir en carro →</span>
    </a></li>`;
  }).join("");

  // ---------- Place lists ----------
  $$("[data-place-index]").forEach((ol) => {
    const key = ol.dataset.placeIndex;
    const items = list(key);
    ol.innerHTML = items.length ? items.map((it, i) => {
      const n = videosOf(it).length;
      return `<li class="reveal"><button type="button" data-place="${key}" data-i="${i}">
        <span class="index__no">${pad(i + 1)}</span>
        <span class="index__name">${esc(it.nombre)}<small>${esc(metaOf(it))}</small></span>
        <span class="index__sum">${esc(it.resumen || "")}</span>
        <span class="index__go" aria-hidden="true">${n ? `${n} ${n === 1 ? "video" : "videos"} →` : "Ver →"}</span>
      </button></li>`;
    }).join("")
      : `<li class="reveal nt-soon-row"><span class="index__no">—</span><span class="index__name">Próximamente<small>Este destino todavía está en ruta</small></span><span class="index__sum">Los primeros vuelos llegan pronto.</span></li>`;
  });
  reveal();

  // ---------- Panel ----------
  const panel = $("[data-case]");
  let cur = null; // { key, i, v }
  const media = (vid, it) => {
    if (vid?.youtube) return `<iframe src="https://www.youtube-nocookie.com/embed/${esc(vid.youtube)}?rel=0&playsinline=1" title="${esc(vid.titulo || it.nombre)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    if (vid?.video) return `<video class="bw" src="${esc(vid.video)}" controls playsinline preload="metadata"></video>`;
    return `<div class="case__soon"><span>[ Video en edición ]</span><b>${esc(it.nombre)}</b></div>`;
  };
  const fill = () => {
    const items = list(cur.key), it = items[cur.i], vids = videosOf(it);
    $("[data-c-no]").textContent = `${KEYS[cur.key] || "Lugar"} ${pad(cur.i + 1)}`;
    $("[data-c-count]").textContent = `${pad(cur.i + 1)} / ${pad(items.length)}`;
    $("[data-c-meta]").textContent = [it.lugar, it.provincia, it.altura].filter(Boolean).join(" · ");
    $("[data-c-title]").textContent = it.nombre;
    $("[data-c-lead]").textContent = it.resumen || "";
    $("[data-c-media]").innerHTML = media(vids[cur.v], it);
    $("[data-c-videos]").innerHTML = vids.length > 1 ? vids.map((v, k) => `
      <button type="button" data-v="${k}" aria-pressed="${k === cur.v}"><span>${pad(k + 1)}</span>${esc(v.titulo || `Video ${k + 1}`)}</button>`).join("") : "";
    $("[data-c-text]").textContent = it.texto || "";
    $("[data-c-prev]").disabled = $("[data-c-next]").disabled = items.length < 2;
  };
  const show = (on) => {
    panel.classList.toggle("is-open", on);
    panel.setAttribute("aria-hidden", String(!on));
    panel.inert = !on;
    if (!on) $("[data-c-media]").innerHTML = ""; // stops any playing video
  };
  const api = {
    onOpen: null, onClose: null, // set by the mirador: camera follows the open volcano
    open(key, i) {
      const n = list(key).length;
      if (!n) return;
      cur = { key, i: (i + n) % n, v: 0 };
      fill();
      show(true);
      api.onOpen?.(cur.key, cur.i);
    },
    close() {
      if (!cur) return;
      const was = cur;
      cur = null;
      show(false);
      api.onClose?.(was.key, was.i);
    },
    get current() { return cur; },
    videosOf,
  };
  $("[data-c-close]").addEventListener("click", api.close);
  $("[data-c-prev]").addEventListener("click", () => api.open(cur.key, cur.i - 1));
  $("[data-c-next]").addEventListener("click", () => api.open(cur.key, cur.i + 1));
  $("[data-c-videos]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (!b) return;
    cur.v = Number(b.dataset.v);
    fill();
  });
  addEventListener("keydown", (e) => {
    if (!cur) return;
    if (e.key === "Escape") api.close();
    else if (e.key === "ArrowRight") api.open(cur.key, cur.i + 1);
    else if (e.key === "ArrowLeft") api.open(cur.key, cur.i - 1);
  });
  // Rows of the volcano list scroll back up to the mirador first (when it is there), like the Iglesias index
  $$("[data-place]").forEach((b) => b.addEventListener("click", () => {
    const key = b.dataset.place, i = Number(b.dataset.i);
    const stage = key === "volcanes" && document.querySelector("[data-mirador]:not(.no-3d)");
    if (!stage) return api.open(key, i);
    stage.scrollIntoView({ behavior: "instant" });
    setTimeout(() => api.open(key, i), 60);
  }));
  return api;
})();

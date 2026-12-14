// Portfolio page: reel, videos, photos, blog and contact, all read from js/data.js (no 3D here).
(() => {
  const S = window.SITE || {};
  const $ = (q) => document.querySelector(q);
  const esc = (t = "") => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const ytThumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
  const items = {};

  document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = S.nombre || "Allan Madriz"));
  document.querySelectorAll("[data-roll]").forEach((el) => (el.textContent = S.rollo || ""));
  $("[data-year]").textContent = new Date().getFullYear();
  // inside the cabin's computer the page is already in the cabin, so drop the way back to it
  if (window.parent !== window) document.querySelectorAll('a[href="index.html"]').forEach((a) => a.remove());

  // Reel: the opening video, muted and looping, with a toggle to pause it
  const reel = S.reel;
  if (reel) {
    $("[data-reel]").innerHTML = `<video src="${esc(reel.src)}" poster="${esc(reel.poster)}" autoplay muted loop playsinline></video>
      <div class="reel__bar label"><span><i class="rec"></i>${esc(reel.titulo)}</span><button type="button" data-reel-toggle>Pausar</button></div>`;
    const v = $("[data-reel] video"), b = $("[data-reel-toggle]");
    b.addEventListener("click", () => { if (v.paused) { v.play(); b.textContent = "Pausar"; } else { v.pause(); b.textContent = "Reproducir"; } });
  } else $("[data-reel]").remove();

  // A cell plays a local clip or a YouTube video; without either it says "Próximamente"
  function cell(list, it, n) {
    const media = it.video || it.youtube;
    const poster = it.portada || it.poster || (it.youtube ? ytThumb(it.youtube) : "");
    const i = items[list].push(it) - 1;
    const pic = poster ? `<img src="${esc(poster)}" alt="" loading="lazy">` : `<span class="initial display">${esc(it.titulo.slice(0, 1))}</span>`;
    const preview = it.video ? `<video data-src="${esc(it.video)}" muted loop playsinline preload="none"></video>` : "";
    const tag = media ? "" : '<span class="tag label">Próximamente</span>';
    const body = `<span class="cell__top label"><span>${esc(it.cat)}</span><span>${pad(n + 1)}</span></span>
      <span class="cell__media">${pic}${preview}${tag}</span><h3>${esc(it.titulo)}</h3>${it.sub ? `<p>${esc(it.sub)}</p>` : ""}`;
    return media ? `<button class="cell" data-open="${list}:${i}">${body}</button>` : `<div class="cell">${body}</div>`;
  }
  const quote = (t) => `<div class="cell cell--quote"><p class="display">${t}</p></div>`;
  function fill(list, arr, empty, q) {
    items[list] = [];
    const cells = arr.map((it, n) => cell(list, it, n));
    if (q && cells.length > 3) cells.splice(4, 0, quote(q));
    $(`[data-list="${list}"]`).innerHTML = cells.length ? cells.join("") : `<div class="cell"><p>${empty}</p></div>`;
  }

  fill("iglesias", (S.iglesias || []).map((g) => ({
    cat: g.provincia || "Iglesia", titulo: g.nombre, sub: g.resumen, video: g.video, youtube: g.youtube, portada: g.portada,
  })), "Pronto: el primer video de iglesias.", "Cada templo cuenta la historia de su pueblo.");

  const places = [...(S.volcanes || []), ...(S.playas || []), ...(S.bosque || [])];
  fill("naturaleza", [
    ...(S.proyeccion || []).map((v) => ({ cat: "Clip", titulo: v.titulo, video: v.src, poster: v.poster })),
    ...places.flatMap((p) => (p.videos || []).map((v) => ({ cat: p.nombre, titulo: v.titulo, sub: p.lugar, video: v.video, youtube: v.youtube, portada: v.portada }))),
  ], "Pronto: videos de naturaleza.", "Lugares que vale la pena mirar con calma.");

  items.fotos = S.galeria || [];
  $('[data-list="fotos"]').innerHTML = items.fotos.map((f, i) =>
    `<button class="cell" data-open="fotos:${i}"><span class="cell__top label"><span>${esc(f.lugar || "Foto")}</span><span>${pad(i + 1)}</span></span><span class="cell__media"><img src="${esc(f.src)}" alt="${esc(f.titulo)}" loading="lazy"></span><h3>${esc(f.titulo)}</h3></button>`).join("");

  // Blog: add posts to "blog" in js/data.js ({ titulo, fecha, resumen, texto })
  items.blog = S.blog || [];
  $('[data-list="blog"]').innerHTML = items.blog.length
    ? items.blog.map((p, i) => `<button class="row" data-open="blog:${i}"><span class="label">${esc(p.fecha || "")}</span><strong>${esc(p.titulo)}</strong><i aria-hidden="true">↗</i>${p.resumen ? `<small>${esc(p.resumen)}</small>` : ""}</button>`).join("")
    : `<div class="row"><span class="label">Próximamente</span><strong>La primera entrada está en camino.</strong><i aria-hidden="true"></i><small>Notas, historias y cosas que encuentro en el camino.</small></div>`;

  const redes = S.redes || [], main = redes[0];
  $('[data-list="contacto"]').innerHTML = `<p>¿Tenés una idea, un lugar o un proyecto en mente? Proponé un lugar, colaboremos o simplemente saludá.</p>
    ${main ? `<a class="btn" href="${esc(main.url)}" target="_blank" rel="noopener">Escribime por ${esc(main.nombre)}</a>` : ""}`;
  $('[data-list="redes"]').innerHTML = redes.map((r, i) =>
    `<a class="row" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="label">${pad(i + 1)}</span><strong>${esc(r.nombre)}</strong><i aria-hidden="true">↗</i><small>${esc(r.usuario)}</small></a>`).join("");

  // Hovering a clip plays a silent preview in place
  document.querySelectorAll(".cell").forEach((c) => {
    const v = c.querySelector("video[data-src]"); if (!v) return;
    c.addEventListener("mouseenter", () => { if (!v.src) v.src = v.dataset.src; v.play().then(() => c.classList.add("is-playing")).catch(() => {}); });
    c.addEventListener("mouseleave", () => { v.pause(); c.classList.remove("is-playing"); });
  });

  // Viewer: one overlay for clips, YouTube, photos and blog posts
  const viewer = $("[data-viewer]"), vbody = $("[data-viewer-body]");
  const cap = (a, b = "") => `<div class="viewer__cap label"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;
  function open(list, i) {
    const it = items[list][i];
    if (list === "fotos") vbody.innerHTML = `<img src="${esc(it.src)}" alt="${esc(it.titulo)}">${cap(it.titulo, it.lugar)}`;
    else if (list === "blog") vbody.innerHTML = `<article><span class="label">${esc(it.fecha || "")}</span><h3 class="display">${esc(it.titulo)}</h3>${String(it.texto || it.resumen || "").split(/\n\n+/).map((t) => `<p>${esc(t)}</p>`).join("")}</article>`;
    else if (it.youtube) vbody.innerHTML = `<div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(it.youtube)}?autoplay=1&rel=0" title="${esc(it.titulo)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>${cap(it.titulo, it.cat)}`;
    else vbody.innerHTML = `<video src="${esc(it.video)}" ${it.poster ? `poster="${esc(it.poster)}"` : ""} controls autoplay playsinline></video>${cap(it.titulo, it.cat)}`;
    viewer.hidden = false; document.body.classList.add("lock");
  }
  function close() { viewer.hidden = true; vbody.innerHTML = ""; document.body.classList.remove("lock"); }
  document.addEventListener("click", (e) => {
    const o = e.target.closest("[data-open]");
    if (o) { const [l, i] = o.dataset.open.split(":"); open(l, +i); }
    else if (e.target.closest("[data-close]") || e.target === viewer) close();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !viewer.hidden) close(); });
})();

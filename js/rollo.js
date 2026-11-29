// Shared engine for every project ("rollo") page. Each page sets window.ROLLO before loading this:
// { key, numero, titulo, numeros: "romano"|"altura", labels: {...}, regionTotal, campoRegion,
//   frameExtra }
(() => {
  const { S, $, esc, pad, reduced, reveal, prepGlitch } = window.AM;
  const { drone } = window.FILM;
  const cfg = window.ROLLO;
  const items = S[cfg.key] || [];
  const regionOf = (it) => it[cfg.campoRegion || "provincia"];
  const hasVideo = (it) => Boolean(it.youtube || it.video);

  const roman = (n) => [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]
    .reduce((acc, [v, r]) => { while (n >= v) { acc += r; n -= v; } return acc; }, "");
  const label = (it, i) => cfg.numeros === "altura" ? `${esc(it.altura || "")}`
    : roman(i + 1);
  const metaNo = (it, i) => cfg.numeros === "romano" ? `Nº ${roman(i + 1)}` : `Nº ${pad(i + 1)}`;

  // ---------- Opening animation: the drone flies a route across a topo map and lands on the roll ----------
  // Mirror of the home page takeoff. The camera follows the drone while the route is drawn behind it,
  // then zooms in on the destination marker as altitude drops to 0.
  const reveal_ = () => document.documentElement.classList.remove("ri-pending");
  const ROUTE = "M140 860 C 250 720, 170 600, 330 560 S 430 420, 500 500";
  const DEST = [500, 500];
  const topoMap = () => {
    // Contour rings around a few peaks, wobbled with sines so they read as terrain
    const ring = (cx, cy, r, seed) => {
      const pts = Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        const rr = r * (1 + 0.14 * Math.sin(3 * a + seed) + 0.08 * Math.sin(5 * a + seed * 2));
        return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
      });
      return `<path d="M${pts.join(" L")}Z"/>`;
    };
    const peaks = [[290, 280, 1.1], [720, 660, 2.3], [780, 220, 3.7], [200, 620, 4.4]];
    const contours = peaks.map(([x, y, s]) => Array.from({ length: 6 }, (_, k) => ring(x, y, 28 + k * 34, s + k * 0.35)).join("")).join("");
    let grid = "";
    for (let v = 100; v < 1000; v += 100) grid += `<line x1="${v}" y1="0" x2="${v}" y2="1000"/><line x1="0" y1="${v}" x2="1000" y2="${v}"/>`;
    return `<svg class="ri__svg" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
      <g class="ri__grid">${grid}</g>
      <g class="ri__contours">${contours}</g>
      <path class="ri__river" d="M0 430 C 140 380, 240 470, 380 440 S 600 360, 700 470 S 880 600, 1000 560"/>
      <path class="ri__route-plan" d="${ROUTE}"/>
      <path class="ri__route" d="${ROUTE}" data-ri-route/>
      <g class="ri__origin"><circle cx="140" cy="860" r="9"/><text x="160" y="866">INICIO · ${esc(S.rollo)}</text></g>
      <g class="ri__dest">
        <circle class="ri__ping" cx="${DEST[0]}" cy="${DEST[1]}" r="30"/>
        <circle cx="${DEST[0]}" cy="${DEST[1]}" r="30"/>
        <text class="ri__h" x="${DEST[0]}" y="${DEST[1] + 11}" text-anchor="middle">H</text>
        <text x="${DEST[0] + 44}" y="${DEST[1] - 8}">${esc(cfg.titulo.toUpperCase())}</text>
        <text class="ri__coords" x="${DEST[0] + 44}" y="${DEST[1] + 10}">${esc(cfg.coords || "")}</text>
      </g>
      <text class="ri__north" x="940" y="70" text-anchor="middle">N ↑</text>
    </svg>`;
  };
  const playIntro = () => {
    if (reduced) return reveal_();
    document.body.insertAdjacentHTML("afterbegin", `
      <div class="ri" aria-hidden="true">
        <div class="ri__map" data-ri-map>${topoMap()}</div>
        <i class="ri__shadow"></i>
        <div class="ri__clouds"><i></i><i></i><i></i><i></i></div>
        <div class="drone ri__drone">${drone()}</div>
        <div class="ri__dust"></div>
        <div class="ri__hud">
          <span class="ri__c ri__c--tl"></span><span class="ri__c ri__c--tr"></span>
          <span class="ri__c ri__c--bl"></span><span class="ri__c ri__c--br"></span>
          <p class="ri__top"><span>Vuelo ${esc(cfg.numero)} · ${esc(cfg.titulo)}</span><span>GPS ● 14 SAT</span></p>
          <p class="ri__alt"><small>ALT</small><b data-ri-alt>120</b><small>M</small></p>
          <p class="ri__status" data-ri-status>En ruta</p>
        </div>
      </div>`);
    const el = $(".ri");
    reveal_(); // the overlay now covers the page
    const map = $("[data-ri-map]", el);
    const route = $("[data-ri-route]", el);
    const droneSvg = $(".drone__svg", el);
    const altEl = $("[data-ri-alt]", el);
    const statusEl = $("[data-ri-status]", el);
    const len = route.getTotalLength();
    route.style.strokeDasharray = len;
    const FLY = 1300, DESC = 500;
    const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
    const t0 = performance.now();
    const tick = (t) => {
      const e = t - t0;
      const k = ease(Math.min(1, e / FLY));             // progress along the route
      const d = Math.max(0, Math.min(1, (e - FLY) / DESC)); // descent progress at the destination
      const at = route.getPointAtLength(len * k);
      const ahead = route.getPointAtLength(Math.min(len, len * k + 3));
      route.style.strokeDashoffset = len * (1 - k);
      // Camera: keep the drone's map point under the screen centre, zooming in while descending
      const scale = 0.9 + 0.35 * k + 1.1 * d * d;
      const unit = map.offsetWidth / 1000;
      map.style.transform = `translate(${innerWidth / 2 - at.x * unit * scale}px, ${innerHeight * 0.48 - at.y * unit * scale}px) scale(${scale})`;
      if (k < 1) droneSvg.style.rotate = `${Math.atan2(ahead.y - at.y, ahead.x - at.x) * 180 / Math.PI + 90}deg`;
      altEl.textContent = Math.round(120 * (1 - d) * (1 - d));
      if (e >= FLY && statusEl.textContent === "En ruta") statusEl.textContent = "Descendiendo";
      if (e < FLY + DESC) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const timers = [
      setTimeout(() => { el.classList.add("ri--landed"); statusEl.textContent = "Aterrizaje completo"; }, FLY + DESC),
      setTimeout(() => close(), FLY + DESC + 550)
    ];
    const close = () => { el.classList.add("ri--out"); setTimeout(() => el.remove(), 600); };
    el.addEventListener("click", () => { timers.forEach(clearTimeout); close(); });
  };
  playIntro();

  // ---------- Stats ----------
  const regions = [...new Set(items.map(regionOf))].sort();
  const filmed = items.filter(hasVideo).length;
  const L = cfg.labels;
  const statsEl = $("[data-stats]");
  if (statsEl) {
    statsEl.innerHTML = [
      [L.total, items.length],
      ["Revelados", filmed],
      [L.region, cfg.regionTotal ? `${regions.length}/${cfg.regionTotal}` : regions.length]
    ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  }

  // ---------- Registry ----------
  const grid = $("[data-items]");
  const render = (region) => {
    grid.innerHTML = items.map((it, i) => {
      if (region && regionOf(it) !== region) return "";
      const img = it.portada || (it.youtube ? `https://img.youtube.com/vi/${it.youtube}/hqdefault.jpg` : "");
      const cover = img
        ? `<img class="bw" src="${esc(img)}" alt="" loading="lazy">`
        : `<div class="r-poster"><span>${label(it, i)}</span></div>`;
      return `<button class="r-card reveal" data-index="${i}">
        <div class="r-frame">
          <div class="r-inner">${cover}</div>
          ${cfg.frameExtra || ""}
          <span class="r-status${hasVideo(it) ? " is-live" : ""}">${hasVideo(it) ? "▶ Ver video" : "Próximamente"}</span>
        </div>
        <p class="r-meta"><span>${metaNo(it, i)}</span><span>${esc(it.lugar)}</span></p>
        <h3>${esc(it.nombre)}</h3>
        <p class="r-sum">${esc(it.resumen)}</p>
      </button>`;
    }).join("");
    reveal(grid);
  };
  const filters = $("[data-filters]");
  filters.innerHTML = [cfg.todos || "Todos", ...regions]
    .map((p, i) => `<button class="r-chip" aria-pressed="${i === 0}" data-region="${i === 0 ? "" : esc(p)}">${esc(p)}</button>`)
    .join("");
  filters.addEventListener("click", (e) => {
    const chip = e.target.closest(".r-chip");
    if (!chip) return;
    filters.querySelectorAll(".r-chip").forEach((b) => b.setAttribute("aria-pressed", b === chip));
    render(chip.dataset.region);
  });
  render("");

  // ---------- Viewer ----------
  const modal = $("[data-modal]");
  const player = $("[data-player]");
  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".r-card");
    if (!card) return;
    const i = +card.dataset.index;
    const it = items[i];
    player.innerHTML = it.youtube
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${esc(it.youtube)}?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="${esc(it.nombre)}"></iframe>`
      : it.video
        ? `<video class="bw" src="${esc(it.video)}" controls autoplay playsinline></video>`
        : `<p class="modal__empty">Video en edición · Muy pronto</p>`;
    $("[data-m-meta]").textContent = `${metaNo(it, i)} · ${it.lugar}, ${regionOf(it)}`;
    $("[data-m-title]").textContent = it.nombre;
    $("[data-m-text]").textContent = it.texto || it.resumen;
    modal.showModal();
  });
  $("[data-close]").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
  modal.addEventListener("close", () => (player.innerHTML = ""));

  // Suggestions: a short dialog that sends the visitor to one of the social networks
  const suggest = $("[data-suggest]");
  if (suggest) {
    document.body.insertAdjacentHTML("beforeend", `
      <dialog class="modal suggest" data-suggest-modal aria-labelledby="suggest-title">
        <button class="modal__close" aria-label="Cerrar" data-suggest-close>✕</button>
        <div class="modal__body">
          <p class="eyebrow">Vuelo ${esc(cfg.numero)} · ${esc(cfg.titulo)}</p>
          <h3 id="suggest-title">${esc(suggest.textContent.trim())}</h3>
          <p>Mandame el nombre y el lugar por mensaje en cualquiera de mis redes y lo sumo a la ruta.</p>
          <ul class="suggest__list">${S.redes.map((r) => `
            <li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nombre)} <span>${esc(r.usuario)} ↗</span></a></li>`).join("")}
          </ul>
        </div>
      </dialog>`);
    const dlg = $("[data-suggest-modal]");
    suggest.addEventListener("click", () => dlg.showModal());
    $("[data-suggest-close]").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".suggest__list a")) dlg.close(); });
  }

  prepGlitch();
})();

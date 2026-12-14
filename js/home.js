(() => {
  const { S, $, $$, esc, pad, reduced, reveal, prepGlitch, glitch } = window.AM;
  const { canister, strip } = window.FILM;

  // ---------- Entry: the cabin world fills the screen until "Ver portfolio" (once per session) ----------
  const gate = $("[data-gate]");
  if (document.documentElement.classList.contains("gate-seen")) {
    gate.remove();
  } else {
    document.documentElement.classList.add("gate-open");
    try { sessionStorage.setItem("am-gate", "1"); } catch (e) { /* storage blocked */ }
    const world = $("[data-world]");
    world.addEventListener("load", () => world.focus()); // so the keyboard drives the character right away
    world.src = "cabana.html";
    $("[data-skip]").addEventListener("click", () => {
      gate.classList.add("is-out");
      document.documentElement.classList.remove("gate-open");
      $$(".hero .glitch").forEach(glitch);
      setTimeout(() => gate.remove(), 800);
    }, { once: true });
  }

  const G = S.galeria || [];
  $$("[data-canister]").forEach((el) => {
    const [a, b] = el.dataset.canister.split("|");
    el.innerHTML = canister(a, b);
  });

  // Loose prints scattered around sections
  [G[4], G[5]].forEach((g, i) => {
    if (!g) return;
    $(`[data-loose="${i}"]`).src = g.src;
    $(`[data-loose-cap="${i}"]`).textContent = g.titulo.toLowerCase();
  });

  // ---------- Hero stage (the 3D drone itself lives in drone3d.js) ----------
  const timecode = (sec) => {
    const f = Math.floor(sec * 24);
    return [Math.floor(f / 86400), Math.floor(f / 1440) % 60, Math.floor(f / 24) % 60, f % 24].map((n) => pad(n)).join(":");
  };
  const stage = $("[data-stage]");
  const steps = $$("[data-step]");
  const stageAlt = $("[data-stage-alt]");
  const stageWord = $("[data-stage-word]");
  const altTape = $("[data-alt-tape]");
  const routeFill = $("[data-route-fill]");
  const routeItems = $$("[data-route]");
  const scrollHint = $("[data-scroll-hint]");
  const stageTc = $("[data-tc]");
  const sectionProgress = (el) => {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  };
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  const onScroll = () => {
    // Stage: everything here is tied to scroll so it reads as movement, not a frozen screen
    const p = sectionProgress(stage);
    const idx = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
    // Touch scrolling runs off the main thread, so scroll-linked text trails the finger behind the
    // WebGL frame; on touch each phrase just switches state and animates on its own
    if (touch) steps.forEach((s, i) => {
      s.classList.toggle("is-on", i === idx);
      s.classList.toggle("is-past", i < idx);
    });
    // Each phrase rides up through its third of the track: enters from below, holds, leaves upward
    else steps.forEach((s, i) => {
      // Each phrase is centred in the middle of its third and hands over at ⅓ and ⅔,
      // the same moments the drone's callouts switch (drone3d.js)
      let t = p * 3 - i;                  // 0.5 = centred / fully shown
      if (i === 0) t = Math.max(t, 0.5);  // the first phrase is already in place on arrival
      if (i === steps.length - 1) t = Math.min(t, 0.5);
      // Rock-steady and fully shown through the middle of its third, then a quick eased exit,
      // so a phrase is never left half-faded while the finger is still
      const d = t - 0.5;
      const k = Math.min(1, Math.max(0, (Math.abs(d) - 0.22) / 0.26));
      const e = k * k * (3 - 2 * k);
      const op = 1 - e;
      s.style.opacity = op.toFixed(3);
      s.style.transform = `translateY(${(-Math.sign(d) * e * 90).toFixed(1)}px)`;
      s.style.pointerEvents = op > 0.5 ? "auto" : "none";
    });
    stageWord.style.transform = `translateX(${(-p * 38).toFixed(2)}vw)`;
    altTape.style.backgroundPositionY = `${(p * 1200).toFixed(1)}px`;
    routeFill.style.transform = `scaleX(${p.toFixed(3)})`;
    routeItems.forEach((li, i) => li.classList.toggle("is-on", i <= idx));
    scrollHint.style.opacity = Math.max(0, 1 - p * 12);
    stageAlt.textContent = Math.round(p * 120);
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();
  const t0 = performance.now();
  setInterval(() => {
    stageTc.textContent = timecode((performance.now() - t0) / 1000);
  }, 1000 / 24);
  // Projector: pick a reel, it plays on the screen while the section is in view
  const P = S.proyeccion || [];
  const screen = $("[data-screen]");
  const reels = $("[data-reels]");
  const project = (i, withInterference) => {
    const clip = P[i];
    screen.src = clip.src;
    screen.poster = clip.poster;
    $("[data-screen-label]").textContent = `Bobina ${pad(i + 1)} · ${clip.titulo}`;
    reels.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", j === i));
    if (withInterference) window.AM.interfere();
    if (screenVisible) screen.play().catch(() => {});
  };
  let screenVisible = false;
  if (P.length) {
    reels.innerHTML = P.map((c, i) => `
      <button role="tab" aria-selected="false" data-reel-i="${i}">
        <img class="bw" src="${esc(c.poster)}" alt="" loading="lazy">
        <span>${pad(i + 1)} · ${esc(c.titulo)}</span>
      </button>`).join("");
    reels.addEventListener("click", (e) => {
      const b = e.target.closest("[data-reel-i]");
      if (b) project(+b.dataset.reelI, true);
    });
    new IntersectionObserver(([en]) => {
      screenVisible = en.isIntersecting;
      if (screenVisible) screen.play().catch(() => {}); else screen.pause();
    }, { threshold: 0.3 }).observe(screen);
    project(0, false);
  } else {
    $("#proyeccion").remove();
  }

  // Contact sheet + lightbox
  const lb = $("[data-lightbox]");
  $("[data-sheet]").innerHTML = G.map((g, i) => `
    <button class="sheet__frame${g.marcada ? " is-marked" : ""}" data-g="${i}" aria-label="${esc(g.titulo)}">
      <img class="bw" src="${esc(g.src)}" alt="" loading="lazy">
      <span class="sheet__no">${i + 1}<i>▸</i>${i + 1}A</span>
    </button>`).join("");
  $("[data-sheet]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]");
    if (!b) return;
    const g = G[b.dataset.g];
    const img = $("[data-lb-img]");
    img.src = g.src;
    // Restart the black-and-white → colour "developing" animation on every open
    img.classList.remove("developing");
    void img.offsetWidth;
    img.classList.add("developing");
    $("[data-lb-meta]").textContent = `Frame ${pad(+b.dataset.g + 1)} · ${g.titulo}${g.lugar ? ` · ${g.lugar}` : ""}`;
    lb.showModal();
  });
  $("[data-lb-close]").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });

  // Rolls (projects)
  $("[data-rolls]").innerHTML = S.proyectos.map((p, i) => {
    const open = Boolean(p.pagina);
    const exp = open && S[p.clave] ? `${S[p.clave].length} EXP` : "— EXP";
    const tag = open ? "a" : "div";
    return `<${tag} class="roll reveal${open ? "" : " roll--sealed"}"${open ? ` href="${esc(p.pagina)}"` : ""}>
      <div class="roll__gear">
        ${canister(open ? `Nº ${pad(i + 1)}` : "???", open ? exp : "SIN REVELAR")}
        <div class="roll__film">${strip([null, null, null, null, null], (i + 1) * 10, S.rollo)}</div>
      </div>
      <div class="roll__text">
        <p class="eyebrow">Vuelo Nº ${pad(i + 1)} · <b>${esc(p.estado)}</b></p>
        <h3>${esc(p.titulo)}</h3>
        <p>${esc(p.descripcion)}</p>
        ${open ? `<span class="roll__cta">Ver vuelo →</span>` : ""}
      </div>
    </${tag}>`;
  }).join("");

  // Opening a roll: flash out, the roll page plays its own unrolling intro
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href$=".html"]');
    if (!a || reduced || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    document.body.classList.add("page-out");
    setTimeout(() => { location.href = a.href; }, 280);
  });
  // Coming back with the browser's back button restores the page from cache
  addEventListener("pageshow", () => document.body.classList.remove("page-out"));

  // About
  $("[data-photo]").src = S.fotoSobreMi || S.foto;
  $(".print--negative img").src = S.fotoSobreMi || S.foto;
  $("[data-photo-caption]").textContent = S.pieFoto;
  $("[data-about]").innerHTML = S.sobreMi.map((t) => `<p>${esc(t)}</p>`).join("");

  // Contact: social networks only
  $("[data-socials]").innerHTML = S.redes
    .map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nombre)} <span>${esc(r.usuario)} ↗</span></a></li>`)
    .join("");

  prepGlitch();
  reveal();
})();

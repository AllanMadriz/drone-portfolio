(() => {
  const { S, $, $$, esc, pad, reduced, reveal, prepGlitch, glitch } = window.AM;
  const { canister, strip } = window.FILM;

  // ---------- Takeoff gate: hold the button to spin up the props, the drone climbs and the page opens ----------
  const gate = $("[data-gate]");
  if (document.documentElement.classList.contains("gate-seen")) {
    gate.remove();
  } else {
    document.documentElement.classList.add("gate-open");
    $("[data-ground-img]").src = S.fotoDespegue || S.fotoInicio;
    $("[data-drone]").innerHTML = window.FILM.drone();
    const hold = $("[data-hold]");
    const ring = $("[data-ring]");
    const status = $("[data-status]");
    const altEl = $("[data-alt]");
    const velEl = $("[data-vel]");
    const props = [...$$("[data-prop]")].map((g) => ({ g, c: g.dataset.prop, a: Math.random() * 180 }));
    const RING = 2 * Math.PI * 44;
    const HOLD_MS = 1100;
    ring.style.strokeDasharray = RING;

    let p = 0, holding = false, launched = false, spin = 0, last = performance.now();
    const statusFor = (v) => launched ? "Despegando" : v === 0 ? "Listo para despegar" : v < 0.5 ? "Armando motores…" : "Motores encendidos";
    const frame = (t) => {
      const dt = Math.min(50, t - last);
      last = t;
      if (!launched) {
        p = Math.max(0, Math.min(1, p + (holding ? dt / HOLD_MS : -dt / (HOLD_MS * 0.6))));
        if (p >= 1) launch();
      }
      ring.style.strokeDashoffset = RING * (1 - p);
      // Props: stopped at rest, up to ~10 turns/s at full throttle
      spin = launched ? 3.6 : p * 3.6;
      props.forEach((pr) => {
        pr.a = (pr.a + spin * dt) % 360;
        pr.g.querySelector(".prop__blades").setAttribute("transform", `rotate(${pr.a.toFixed(1)} ${pr.c.replace(",", " ")})`);
      });
      gate.style.setProperty("--p", launched ? 1 : p.toFixed(3));
      status.textContent = statusFor(p);
      if (holding || p > 0 || launched) requestAnimationFrame(frame);
      else running = false;
    };
    let running = false;
    const run = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const start = (e) => {
      if (launched) return;
      holding = true;
      // Keep receiving pointerup even if the finger slides off the button
      try { if (e) hold.setPointerCapture(e.pointerId); } catch (err) { /* not an active pointer */ }
      run();
    };
    const stop = () => { holding = false; };
    hold.addEventListener("pointerdown", start);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => hold.addEventListener(ev, stop));
    hold.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } });
    hold.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); });
    hold.addEventListener("contextmenu", (e) => e.preventDefault());

    // Climb: ground falls away, clouds pass, altitude counts up, then the page appears
    function launch() {
      launched = true;
      holding = false;
      try { sessionStorage.setItem("am-gate", "1"); } catch (e) { /* storage blocked */ }
      hold.disabled = true;
      gate.classList.add("is-launch");
      const t0 = performance.now(), CLIMB = reduced ? 1 : 1900;
      const count = (t) => {
        const k = Math.min(1, (t - t0) / CLIMB);
        altEl.textContent = Math.round(120 * k * k);
        velEl.textContent = Math.round(36 * Math.sin(Math.PI * Math.min(1, k * 1.2)));
        if (k < 1) requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
      setTimeout(() => {
        gate.classList.add("is-out");
        document.documentElement.classList.remove("gate-open");
        $$(".hero .glitch").forEach(glitch);
      }, reduced ? 0 : 1700);
      setTimeout(() => gate.remove(), reduced ? 50 : 2500);
    }
    run();
  }

  // Hero
  $("[data-lema]").textContent = S.lema;
  $("[data-intro]").textContent = S.intro;
  const G = S.galeria || [];
  const heroMedia = $("[data-hero-media]");
  if (S.videoInicio) {
    heroMedia.innerHTML = `<video class="bw" src="${esc(S.videoInicio)}" poster="${esc(S.fotoInicio || "")}" autoplay muted loop playsinline></video>`;
  } else if (S.fotoInicio) {
    heroMedia.innerHTML = `<img class="bw" src="${esc(S.fotoInicio)}" alt="">`;
  }
  $$("[data-canister]").forEach((el) => {
    const [a, b] = el.dataset.canister.split("|");
    el.innerHTML = canister(a, b);
  });
  $("[data-strip]").innerHTML = strip([G[0]?.src, S.foto, G[2]?.src], 6, S.rollo);

  // Loose prints scattered around sections
  [G[4], G[5]].forEach((g, i) => {
    if (!g) return;
    $(`[data-loose="${i}"]`).src = g.src;
    $(`[data-loose-cap="${i}"]`).textContent = g.titulo.toLowerCase();
  });

  // Exposure counter ticks up slowly while on the page
  let exp = 1;
  const expEl = $("[data-exp]");
  setInterval(() => { exp = exp % 36 + 1; expEl.textContent = `EXP ${pad(exp)}`; }, 2600);

  // Moving reel between hero and projects
  const reelSrc = [...G.map((g) => g.src), S.foto];
  const reelFrames = reelSrc.map((src, i) =>
    `<div class="reel__frame" style="background-image:url('${esc(src)}')"><span>${pad(i + 1)} ▸ ${pad(i + 1)}A</span></div>`).join("");
  $("[data-reel]").innerHTML = reelFrames + reelFrames;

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

  // Light parallax on the scattered hero objects
  if (!reduced) {
    const items = $$("[data-depth]");
    addEventListener("scroll", () => {
      const y = scrollY;
      if (y > innerHeight * 1.2) return;
      items.forEach((el) => el.style.setProperty("--py", `${-y * el.dataset.depth}px`));
    }, { passive: true });
  }

  prepGlitch();
  reveal();
})();

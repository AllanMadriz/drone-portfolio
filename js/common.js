// Shared by every page: film overlays, nav, footer, glitch/interference, reveal.
window.AM = (() => {
  const S = window.SITE;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => root.querySelectorAll(sel);
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n, l = 2) => String(n).padStart(l, "0");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Overlays
  document.body.insertAdjacentHTML("afterbegin", `
    <div class="grain" aria-hidden="true"></div>
    <div class="vignette" aria-hidden="true"></div>
    <div class="scratches" aria-hidden="true"><i></i><i></i></div>
    <div class="tracking" aria-hidden="true"></div>`);

  // Nav
  const nav = $(".nav");
  $$("[data-name]").forEach((el) => (el.textContent = S.nombre));
  $$("[data-roll]").forEach((el) => (el.textContent = S.rollo));
  const toggle = $(".nav__toggle");
  toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", nav.classList.toggle("is-open")));
  $$(".nav__links a").forEach((a) => a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }));

  // Opaque nav once content starts sliding under it
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Footer
  const foot = $("[data-footer]");
  if (foot) {
    foot.innerHTML = `
      <span>${esc(S.nombre)} · ${esc(S.rollo)} · ${new Date().getFullYear()}</span>
      <nav>${S.redes.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nombre)}</a>`).join("")}</nav>
      <span>Revelado en Costa Rica</span>`;
  }

  // Frame counter in the nav advances with each section, like a film camera
  const frameEl = $("[data-frame]");
  const frames = $$("[data-frame-section]");
  if (frameEl && frames.length) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) frameEl.innerHTML = `FR <b>${pad([...frames].indexOf(en.target) + 1)}</b>/36`;
    }), { rootMargin: "-45% 0px -50% 0px" });
    frames.forEach((s) => io.observe(s));
  }

  // Glitch
  const glitch = (el) => {
    if (reduced || !el) return;
    el.classList.remove("is-glitching");
    void el.offsetWidth;
    el.classList.add("is-glitching");
    setTimeout(() => el.classList.remove("is-glitching"), 420);
  };
  const prepGlitch = (root = document) => $$(".glitch", root).forEach((el) => {
    if (!el.dataset.text) el.dataset.text = el.textContent.trim();
  });
  prepGlitch();

  // Random interference: tracking band + glitch on whatever headline is on screen
  const tracking = $(".tracking");
  const interfere = () => {
    tracking.classList.remove("run");
    void tracking.offsetWidth;
    tracking.classList.add("run");
    document.body.classList.add("jolt");
    setTimeout(() => document.body.classList.remove("jolt"), 260);
    [...$$(".glitch")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    }).forEach(glitch);
  };
  if (!reduced) {
    const loop = () => setTimeout(() => { if (!document.hidden) interfere(); loop(); }, 7000 + Math.random() * 9000);
    loop();
  }

  // Reveal on scroll; headings glitch as they "develop"
  const revealIO = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("is-visible");
    glitch($(".glitch", en.target) || (en.target.classList.contains("glitch") ? en.target : null));
    revealIO.unobserve(en.target);
  }), { threshold: 0.15 });
  const reveal = (root = document) => $$(".reveal:not(.is-visible)", root).forEach((el) => revealIO.observe(el));
  reveal();

  return { S, $, $$, esc, pad, reduced, glitch, prepGlitch, reveal, interfere };
})();

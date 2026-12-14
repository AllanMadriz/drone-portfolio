// Loader: writes "Allan Madriz" on the sheet, then fades out once the page has loaded
// (never before the name is fully written, never longer than a few seconds).
(() => {
  const el = document.getElementById("loader");
  if (!el) return;
  // inside the cabin's computer the page opens with its own animation
  if (window.parent !== window) { el.remove(); return; }
  const name = el.querySelector(".loader__name");
  let started = 0, loaded = document.readyState === "complete";
  const done = () => { el.classList.add("is-done"); setTimeout(() => el.remove(), 700); };
  const tryDone = () => { if (loaded && started && performance.now() - started > 1900) done(); };
  const start = () => {
    if (started) return;
    el.style.setProperty("--w", `${name.offsetWidth}px`);
    el.classList.add("is-writing"); started = performance.now();
    setTimeout(tryDone, 1950);
  };
  // wait (briefly) for the handwriting font so the pen follows the real letters
  Promise.race([document.fonts ? document.fonts.load("700 60px Caveat") : null, new Promise((r) => setTimeout(r, 900))]).then(start, start);
  addEventListener("load", () => { loaded = true; tryDone(); });
  setTimeout(done, 7000);
})();

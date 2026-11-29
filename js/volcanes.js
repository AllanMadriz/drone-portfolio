// Volcanes roll decoration: volcano scene, rising embers and swaying jungle fronds
(() => {
  const { $, reduced } = window.AM;

  // Smoke plume puffs rising from the crater
  const puffs = Array.from({ length: 7 }, (_, i) =>
    `<circle class="puff" cx="1060" cy="320" r="${38 + i * 6}" style="animation-delay:${-i * 1.3}s"/>`).join("");
  // Lava flows down the slopes
  const flows = [
    "M1048 336 q-22 90 -70 170 t-60 190 t-40 200",
    "M1072 336 q30 110 90 190 t70 170 t60 210",
    "M1060 338 q-4 120 18 230 t-10 330"
  ].map((d, i) => `<path class="flow" d="${d}" style="animation-delay:${-i * 0.7}s"/>`).join("");
  // Jungle canopy bumps along the foot of the volcano
  let canopy = "M0 900 V820";
  for (let x = 0; x <= 1600; x += 40) canopy += ` Q${x + 20} ${790 - ((x * 7) % 50)} ${x + 40} ${815 - ((x * 3) % 22)}`;
  canopy += " V900 Z";

  $("[data-scene]").innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0b1714"/><stop offset=".45" stop-color="#1a3229"/>
        <stop offset=".72" stop-color="#6a3523"/><stop offset=".86" stop-color="#b9532c"/>
      </linearGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="#ffd27a"/><stop offset=".35" stop-color="#ff8a3d"/><stop offset="1" stop-color="#e4572e" stop-opacity="0"/></radialGradient>
      <linearGradient id="lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".4" stop-color="#ff8a3d"/><stop offset="1" stop-color="#e4572e" stop-opacity=".2"/></linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <path d="M-40 800 L280 540 Q330 512 380 536 L760 800 Z" fill="#203328" opacity=".85"/>
    <ellipse class="halo" cx="1060" cy="330" rx="260" ry="150" fill="url(#glow)" opacity=".45"/>
    <g class="plume" fill="#5d5853">${puffs}</g>
    <path d="M440 900 L1010 330 Q1060 314 1110 330 L1640 860 V900 Z" fill="#111814"/>
    <g stroke="#1c261f" stroke-width="3" fill="none" opacity=".9">
      <path d="M1030 340 L860 560 L760 700"/><path d="M1090 340 L1240 560 L1360 690"/><path d="M1060 345 L1040 520 L1000 700"/>
    </g>
    <g fill="none" stroke="url(#lava)" stroke-width="7" stroke-linecap="round" filter="url(#blur)" opacity=".8">${flows}</g>
    <g fill="none" stroke="url(#lava)" stroke-width="3" stroke-linecap="round">${flows}</g>
    <ellipse class="crater" cx="1060" cy="330" rx="54" ry="12" fill="url(#glow)"/>
    <path d="${canopy}" fill="#0d2318"/>
  </svg>`;

  // Embers drifting up from the crater area
  if (!reduced) {
    $("[data-embers]").innerHTML = Array.from({ length: 26 }, (_, i) =>
      `<i style="left:${52 + ((i * 37) % 26)}%;animation-delay:${-(i * 0.47) % 6}s;animation-duration:${4 + (i % 5)}s;--dx:${(i % 2 ? 1 : -1) * (10 + (i * 13) % 50)}px"></i>`).join("");
  }

  // Palm frond: curved rachis with drooping leaflets on both sides
  const frond = (rot, scale, delay) => {
    const P = (t) => [20 + 2 * (1 - t) * t * 130 + t * t * 360, 380 + 2 * (1 - t) * t * -260 + t * t * -250];
    let leaflets = "";
    for (let t = 0.08; t < 0.97; t += 0.04) {
      const [x, y] = P(t), [x2, y2] = P(t + 0.01);
      const ang = Math.atan2(y2 - y, x2 - x), L = 120 * (1 - t * 0.55);
      [1, -1].forEach((side) => {
        const a = ang + side * 1.05 + 0.35;
        const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
        const mx = (x + ex) / 2 + Math.cos(a + side * 1.57) * 9, my = (y + ey) / 2 + Math.sin(a + side * 1.57) * 9;
        leaflets += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} Q${((x + ex) / 2).toFixed(1)} ${((y + ey) / 2).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z"/>`;
      });
    }
    return `<g class="frond" style="--r:${rot}deg;--s:${scale};animation-delay:${delay}s">
      <path d="M20 380 Q150 120 380 130" fill="none" stroke="#08150e" stroke-width="5"/>${leaflets}</g>`;
  };
  const cluster = (cls, fronds) => `<svg class="leaves ${cls}" viewBox="0 0 500 420" xmlns="http://www.w3.org/2000/svg" fill="#08150e">${fronds}</svg>`;
  $("[data-leaves]").innerHTML =
    cluster("leaves--l", frond(-6, 1, 0) + frond(18, 0.85, -1.2) + frond(-30, 0.7, -2.1)) +
    cluster("leaves--r", frond(-6, 1, -0.6) + frond(20, 0.8, -1.8));
})();

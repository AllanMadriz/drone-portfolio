// SVG kit for analog decoration: 35mm canisters and loose film strips.
window.FILM = (() => {
  const { esc } = window.AM;
  let uid = 0;

  const canister = (label = "AM 400", sub = "36 EXP") => {
    const id = `cg${uid++}`;
    return `<svg class="canister" viewBox="0 0 120 170" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${id}" x1="0" x2="1">
          <stop offset="0" stop-color="#3a3935"/><stop offset=".35" stop-color="#8d8a83"/>
          <stop offset=".55" stop-color="#c9c5bd"/><stop offset="1" stop-color="#2c2b28"/>
        </linearGradient>
      </defs>
      <rect x="48" y="0" width="24" height="12" rx="2" fill="#2c2b28"/>
      <rect x="16" y="10" width="88" height="16" rx="4" fill="url(#${id})"/>
      <rect x="20" y="24" width="80" height="122" fill="url(#${id})"/>
      <rect x="20" y="44" width="80" height="82" fill="#e8e4dc"/>
      <rect x="20" y="44" width="80" height="14" fill="#141413"/>
      <text x="60" y="54.5" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8" fill="#e8e4dc" letter-spacing="1.5">FILM · 35MM</text>
      <text x="60" y="88" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="22" fill="#141413">${esc(label)}</text>
      <rect x="28" y="96" width="64" height="2" fill="#b3352a"/>
      <text x="60" y="114" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9" fill="#141413" letter-spacing="1">${esc(sub)}</text>
      <rect x="98" y="34" width="8" height="102" rx="2" fill="#0c0c0b"/>
      <rect x="16" y="144" width="88" height="16" rx="4" fill="url(#${id})"/>
    </svg>`;
  };

  // frames: array of image urls or null (empty grey frame)
  const strip = (frames = [null, null, null, null], startNo = 12, roll = "AM 400") => {
    const fw = 120, gap = 14, h = 110, w = frames.length * (fw + gap) + gap;
    const holes = [];
    for (let x = 6; x < w - 6; x += 16) {
      holes.push(`<rect x="${x}" y="6" width="9" height="11" rx="2"/>`, `<rect x="${x}" y="${h - 17}" width="9" height="11" rx="2"/>`);
    }
    const cells = frames.map((src, i) => {
      const x = gap + i * (fw + gap);
      const shade = ["#4a4844", "#77736c", "#5c5a55", "#8f8b84"][i % 4];
      return `<rect x="${x}" y="24" width="${fw}" height="62" fill="${shade}"/>
        ${src ? `<image href="${esc(src)}" x="${x}" y="24" width="${fw}" height="62" preserveAspectRatio="xMidYMin slice" filter="url(#bw)"/>` : ""}
        <text x="${x + 4}" y="${h - 22}" font-family="IBM Plex Mono, monospace" font-size="7" fill="#c9a56a" opacity=".8">${startNo + i} ▸ ${startNo + i}A</text>`;
    }).join("");
    return `<svg class="strip" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      <filter id="bw"><feColorMatrix type="saturate" values="0"/></filter>
      <rect width="${w}" height="${h}" rx="3" fill="#161513"/>
      <g fill="#e8e4dc" opacity=".85">${holes.join("")}</g>
      ${cells}
      <text x="${w - 8}" y="20" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="7" fill="#c9a56a" opacity=".8" letter-spacing="2">${esc(roll)} SAFETY FILM</text>
    </svg>`;
  };

  // Top-down quadcopter. Each [data-prop] holds a .prop__blades group to rotate and a .prop__disc blur.
  const drone = () => {
    const motors = [[62, 62], [238, 62], [62, 238], [238, 238]];
    return `<svg class="drone__svg" viewBox="0 0 300 300" aria-hidden="true">
      <g stroke="#d9d5cd" stroke-width="12" stroke-linecap="round">
        ${motors.map(([x, y]) => `<line x1="150" y1="150" x2="${x}" y2="${y}"/>`).join("")}
      </g>
      <g fill="#2b2a27" stroke="#d9d5cd" stroke-width="3">
        ${motors.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17"/>`).join("")}
      </g>
      <rect x="112" y="98" width="76" height="104" rx="26" fill="#ebe7df" stroke="#9b978f" stroke-width="2"/>
      <rect x="128" y="112" width="44" height="30" rx="8" fill="#2b2a27"/>
      <circle cx="150" cy="127" r="9" fill="#0c0c0b" stroke="#6d6a64" stroke-width="2"/>
      <circle cx="126" cy="190" r="3.5" fill="#b3352a" class="drone__led"/><circle cx="174" cy="190" r="3.5" fill="#b3352a" class="drone__led"/>
      <g class="props">${motors.map(([x, y]) => `
        <g data-prop="${x},${y}"><circle class="prop__disc" cx="${x}" cy="${y}" r="50"/><g class="prop__blades"><ellipse cx="${x}" cy="${y}" rx="50" ry="5"/></g></g>`).join("")}
      </g>
    </svg>`;
  };

  return { canister, strip, drone };
})();

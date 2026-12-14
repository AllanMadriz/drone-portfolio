import "./interior-cabin.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, TAU, TX, canvasTex, mesh, rr } from "./core.js";
import { IB, ISEATS, SIT_Y, box, floors, inLights, lamp, seat, solid, spots, wall, woodM } from "./interior.js";

// ===== church nave: one glass case per church in data.js =====
const ROMAN = (n) => [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");
const IGLESIAS = (window.SITE && window.SITE.iglesias) || [];
const stainM = M("#a8302a", { emissive: "#8a2018", emissiveIntensity: 1.1 });
// a small model of each church, built from its "maqueta" in data.js
function miniChurch(m = {}) {
  const g = new THREE.Group(), tipo = m.tipo || "colonial", wallC = M(m.color || "#f1ede4"), roof = M(tipo === "dos-torres" ? "#6c7174" : "#7a3a26"), dark = M("#1c1410"), gold = M("#d8b048");
  const add = (w, h, d, mat, x, y, z) => { const o = mesh(G.box, mat, x, y, z, g); o.scale.set(w, h, d); return o; };
  const cross = (x, y, z) => { add(.025, .16, .025, gold, x, y + .08, z); add(.09, .025, .025, gold, x, y + .11, z); };
  if (tipo === "ruinas") {
    add(.96, .02, 1.76, M("#6f8d4c"), 0, .01, 0);
    [[-.48, [.62, .48, .7, .4]], [.48, [.55, .7, .36, .6]]].forEach(([x, hs]) => hs.forEach((h, k) => add(.08, h, .45, wallC, x, h / 2, -.67 + k * .45)));
    add(.32, .86, .08, wallC, -.32, .43, .88); add(.32, .86, .08, wallC, .32, .43, .88); add(.96, .18, .08, wallC, 0, .92, .88); add(.96, .5, .08, wallC, 0, .25, -.88);
    return g;
  }
  add(1, .8, 1.8, wallC, 0, .4, 0);
  [-1, 1].forEach((s) => { add(.68, .05, 1.9, roof, s * .275, .99, 0).rotation.z = -s * .58; });
  const ped = new THREE.Shape(); ped.moveTo(-.5, 0); ped.lineTo(.5, 0); ped.lineTo(0, .36); ped.closePath();
  mesh(new THREE.ExtrudeGeometry(ped, { depth: .04, bevelEnabled: false }), wallC, 0, .8, .88, g);
  add(.24, .38, .02, dark, 0, .19, .91);
  const tw = (x, h, cap) => {
    add(.3, h, .3, wallC, x, h / 2, .75); add(.12, .16, .01, dark, x, h - .14, .905);
    if (cap === "spire") { mesh(new THREE.ConeGeometry(.19, .55, 8), roof, x, h + .27, .75, g); cross(x, h + .54, .75); }
    else if (cap === "dome") { mesh(new THREE.SphereGeometry(.15, 14, 8, 0, TAU, 0, Math.PI / 2), wallC, x, h, .75, g); cross(x, h + .15, .75); }
    else { mesh(new THREE.ConeGeometry(.24, .3, 4), roof, x, h + .15, .75, g).rotation.y = Math.PI / 4; cross(x, h + .3, .75); }
  };
  if (tipo === "dos-torres") { tw(-.42, 1.3, "spire"); tw(.42, 1.3, "spire"); }
  else if (tipo === "cupula") {
    tw(-.42, 1.05, "dome"); tw(.42, 1.05, "dome");
    mesh(new THREE.CylinderGeometry(.3, .3, .22, 20), wallC, 0, 1.2, -.25, g);
    mesh(new THREE.SphereGeometry(.31, 20, 10, 0, TAU, 0, Math.PI / 2), wallC, 0, 1.31, -.25, g); cross(0, 1.62, -.25);
  } else tw(-.62, 1.2, "pyramid");
  return g;
}
{
  const F = 2, [CW, CD] = IB[2], CH_H = 4.2, F2 = floors[2];
  const navWallM = Mt(TX.stoneWall, "#c8c0b8");
  const tileTex = TX.stone.clone(); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(4, 7); tileTex.needsUpdate = true;
  box(F2, CW * 2, .1, CD * 2, 0, -.05, 0, Mt(tileTex, "#b0a898"), 0, 0);
  box(F2, 1.7, .03, CD * 2 - 3, 0, .015, .6, M("#4e1612"), 0, 0);
  const wins = [-6, -2, 2, 6].map((u) => [u, 2.2, .8, 1.8]);
  wall(F, -CW, -CD, CW, -CD, false, [], navWallM, stainM, CH_H);
  wall(F, -CW, -CD, -CW, CD, false, wins, navWallM, stainM, CH_H);
  wall(F, CW, -CD, CW, CD, false, wins, navWallM, stainM, CH_H);
  wall(F, -CW, CD, -1.2, CD, true, [], navWallM, stainM, CH_H); wall(F, 1.2, CD, CW, CD, true, [], navWallM, stainM, CH_H);
  // altar: steps, a cloth-covered table, a cross hanging askew and candles that never go out
  box(F2, 6, .3, 2.6, 0, .15, -CD + 1.4, Mt(TX.stone, "#8a8378"), 0, .02);
  box(F2, 2.4, .95, .9, 0, .78, -CD + 1.2, woodM("#5a3a28"), 0, .03);
  box(F2, 2.5, .04, 1, 0, 1.27, -CD + 1.2, M("#d8cfc0"), 0, 0);
  box(F2, .8, .5, .04, 0, 1.0, -CD + 1.68, M("#7a1c16"), 0, 0);
  solid(F, 0, -CD + 1.2, 2.6, 1.1);
  const cr = new THREE.Group(); cr.position.set(.2, 2.9, -CD + .2); cr.rotation.z = .28; F2.add(cr);
  box(cr, .26, 2.6, .16, 0, 0, 0, woodM("#3a2418")); box(cr, 1.5, .24, .16, 0, .6, 0, woodM("#3a2418"));
  for (const x of [-1.6, -.9, .9, 1.6]) {
    const h = x * x > 1 ? 1.1 : .6; mesh(G.cyl, M("#2a2420"), x, .3 + h / 2, -CD + .9, F2).scale.set(.06, h, .06);
    mesh(G.cyl, M("#e8dcc0"), x, .3 + h + .12, -CD + .9, F2).scale.set(.07, .24, .07);
    mesh(G.sphere, M("#ffb050", { emissive: "#ff9030", emissiveIntensity: 2 }), x, .3 + h + .3, -CD + .9, F2, false).scale.set(.05, .09, .05);
  }
  lamp(F, 0, -CD + 1.6, "#ff9a50", 5, 9); inLights[inLights.length - 1].flick = true;
  for (const [x, z] of [[-3.4, -6.9], [3.4, -6.9], [-3.6, 8.4], [3.6, 8.4]]) {
    lamp(F, x, z, "#ffa060", 3.2, 7); inLights[inLights.length - 1].flick = true;
    // iron candle stand
    mesh(G.cyl, M("#1c1a1a"), x, .05, z, F2).scale.set(.3, .1, .3); mesh(G.cyl, M("#1c1a1a"), x, .8, z, F2).scale.set(.05, 1.5, .05);
    for (const dx of [-.22, 0, .22]) { mesh(G.cyl, M("#e8dcc0"), x + dx, 1.66, z, F2).scale.set(.05, .22 + Math.abs(dx), .05); mesh(G.sphere, M("#ffb050", { emissive: "#ff9030", emissiveIntensity: 2 }), x + dx, 1.86 + Math.abs(dx) / 2, z, F2, false).scale.set(.04, .08, .04); }
    mesh(G.box, M("#1c1a1a"), x, 1.55, z, F2).scale.set(.5, .04, .04);
    solid(F, x, z, .5, .5);
  }
  // four pews on each side, spread down the nave with room to walk between them; one knocked over
  const pewM = woodM("#4a3020");
  for (let row = 0; row < 4; row++) for (const sd of [-1, 1]) {
    const z = -CD + 4.4 + row * 3.3, x = sd * 2.05, p = new THREE.Group(); p.position.set(x, 0, z); F2.add(p);
    const fallen = row === 2 && sd > 0;
    if (fallen) { p.rotation.set(-1.35, rr(-.3, .3), 0); p.position.y = .15; }
    box(p, 2.5, .1, .55, 0, .47, 0, pewM, 0, .03);
    box(p, 2.5, .62, .08, 0, .8, .26, pewM, 0, .02);
    box(p, 2.5, .08, .1, 0, 1.12, .26, pewM, 0, .02);
    for (const e of [-1.22, 1.22]) { box(p, .1, 1.05, .62, e, .52, .03, pewM, 0, .02); }
    solid(F, x, z + .05, 2.6, .7);
    if (!fallen) { seat(F, x, z, SIT_Y, Math.PI, "Sentarse en la banca", ["Siento que alguien me mira desde atrás.", "Hace años nadie reza aquí.", "La banca cruje… o eso espero."]); Object.assign(ISEATS[ISEATS.length - 1], { ox: -sd * 1.75, oz: 0 }); }
  }
  spots.push({ f: F, x: 0, z: -CD + 2.4, r: 1.3, type: "say", label: "Acercarse al altar", lines: ["Las velas siguen encendidas… ¿quién las prende?", "Juraría que esa cruz estaba derecha.", "Aquí adentro hace más frío que afuera."] });
  // two rows of glass cases along the walls
  const plaqueTex = (i, it) => canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = "#b8925a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#6e5430"; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#2a2116"; g.textAlign = "center"; g.font = "700 32px Georgia, serif"; g.fillText(ROMAN(i + 1), w / 2, 42);
    g.font = "600 19px Georgia, serif"; g.fillText((it.lugar || it.provincia || "").toUpperCase().slice(0, 22), w / 2, 74);
  });
  const glassM = M("#cfe4f0", { transparent: true, opacity: .16, depthWrite: false }), trimM = M("#8a6a32"), pedM = woodM("#3e2a1e");
  const per = Math.ceil(IGLESIAS.length / 2), step = Math.min(3.4, (CD * 2 - 5.5) / Math.max(1, per - 1));
  IGLESIAS.forEach((it, i) => {
    const sd = i < per ? -1 : 1, k = i < per ? i : i - per, x = sd * (CW - 1.15), z = -CD + 3.6 + k * step;
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = -sd * Math.PI / 2; F2.add(c);
    box(c, 1, .95, 1, 0, .475, 0, pedM, 0, .03);
    const pl = mesh(G.box, Mt(plaqueTex(i, it)), 0, .55, .51, c, false); pl.scale.set(.7, .26, .02);
    const gl = mesh(G.box, glassM, 0, 1.55, 0, c, false); gl.scale.set(.96, 1.2, .96); gl.userData.noOutline = true;
    for (const [px, pz] of [[-.48, -.48], [.48, -.48], [-.48, .48], [.48, .48]]) mesh(G.box, trimM, px, 1.55, pz, c, false).scale.set(.04, 1.2, .04);
    // only the rim on top, so the camera looking down still sees the model
    for (const [px, pz, w, d] of [[0, -.48, 1, .05], [0, .48, 1, .05], [-.48, 0, .05, 1], [.48, 0, .05, 1]]) mesh(G.box, trimM, px, 2.17, pz, c, false).scale.set(w, .05, d);
    const mini = miniChurch(it.maqueta); mini.scale.setScalar(.42); mini.position.y = .96; c.add(mini);
    solid(F, x, z, 1.1, 1.1);
    spots.push({ f: F, x: x - sd * 1.15, z, r: 1.05, type: "vitrina", i, label: `Ver ${ROMAN(i + 1)} · ${it.lugar || it.nombre}` });
  });
  spots.push({ f: F, x: 0, z: CD - .6, r: 1.3, type: "exit", label: "Salir de la iglesia" });
}

export { IGLESIAS, ROMAN, stainM };

import "./interior-church.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, TAU, TX, canvasTex, mesh } from "./core.js";
import { IB, box, floors, inLights, lamp, solid, spots, wall, windowM, woodM } from "./interior.js";

// ===== lookout cabin: binoculars toward each kind of place, a telescope with the loose drone clips =====
const SITE = window.SITE || {};
const STATIONS = [
  { tool: "Binoculares", nombre: "Volcanes", items: SITE.volcanes || [] },
  { tool: "Binoculares", nombre: "Playas", items: SITE.playas || [] },
  { tool: "Binoculares", nombre: "Bosque", items: SITE.bosque || [] },
  { tool: "Telescopio", nombre: "Clips del dron", items: (SITE.proyeccion || []).map((v) => ({ nombre: v.titulo, portada: v.poster, videos: [{ video: v.src }] })) },
];
{
  const F = 3, [TW2, TD2] = IB[3], F3 = floors[3], plankW = Mt(TX.plank, "#c0a888"), legM = M("#2a2622"), metalM = M("#3a3e44"), brassM = M("#a88a4a");
  const ft = TX.plank.clone(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(3, 3); ft.needsUpdate = true;
  box(F3, TW2 * 2, .1, TD2 * 2, 0, -.05, 0, Mt(ft, "#a89070"), 0, 0);
  const wins = [[-2, 1.7, 1.5, 1.2], [0, 1.7, 1.5, 1.2], [2, 1.7, 1.5, 1.2]];
  wall(F, -TW2, -TD2, TW2, -TD2, false, wins, plankW, windowM, 2.8);
  wall(F, -TW2, -TD2, -TW2, TD2, false, wins, plankW, windowM, 2.8);
  wall(F, TW2, -TD2, TW2, TD2, false, wins, plankW, windowM, 2.8);
  wall(F, -TW2, TD2, -.9, TD2, true, [[-1.5, 1.7, 1.4, 1.2]], plankW, windowM, 2.8); wall(F, .9, TD2, TW2, TD2, true, [[1.5, 1.7, 1.4, 1.2]], plankW, windowM, 2.8);
  // trap door you came up through
  box(F3, 1.1, .03, 1.1, 0, .02, TD2 - .9, M("#3a2a1e"), 0, 0);
  const tripod = (x, z, h) => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, l = mesh(G.cyl, legM, x + Math.cos(a) * .2, h / 2, z + Math.sin(a) * .2, F3); l.scale.set(.03, h + .05, .03); l.rotation.set(Math.sin(a) * .2, 0, -Math.cos(a) * .2); } mesh(G.cyl, legM, x, h, z, F3).scale.set(.06, .1, .06); };
  const binos = (x, z, ry) => {
    tripod(x, z, 1.15);
    const b = new THREE.Group(); b.position.set(x, 1.32, z); b.rotation.y = ry; b.rotation.x = -.08; F3.add(b);
    for (const dx of [-.09, .09]) { const t = mesh(G.cyl, metalM, dx, 0, 0, b); t.scale.set(.065, .34, .065); t.rotation.x = Math.PI / 2; const e = mesh(G.cyl, brassM, dx, 0, .19, b); e.scale.set(.07, .05, .07); e.rotation.x = Math.PI / 2; }
    mesh(G.box, metalM, 0, 0, -.05, b).scale.set(.2, .06, .1);
  };
  const scope = (x, z, ry) => {
    tripod(x, z, 1.05);
    const b = new THREE.Group(); b.position.set(x, 1.2, z); b.rotation.y = ry; b.rotation.x = .35; F3.add(b);
    const t = mesh(new THREE.CylinderGeometry(.07, .11, 1.3, 14), brassM, 0, 0, .25, b); t.rotation.x = Math.PI / 2;
    const e = mesh(G.cyl, metalM, 0, 0, -.45, b); e.scale.set(.04, .2, .04); e.rotation.x = Math.PI / 2;
  };
  // each station looks out a window; a small hand-written tag says where it points
  const tag = (txt) => canvasTex(192, 64, (c, w, h) => { c.fillStyle = "#e8d6b0"; c.fillRect(0, 0, w, h); c.fillStyle = "#3a2614"; c.textAlign = "center"; c.font = "700 30px Georgia, serif"; c.fillText(txt, w / 2, 42); });
  const SPOTS = [[-2, -3.2, Math.PI], [0, -3.2, Math.PI], [2, -3.2, Math.PI], [-3.2, .3, -Math.PI / 2]];
  STATIONS.forEach((st, i) => {
    const [x, z, ry] = SPOTS[i];
    (st.tool === "Telescopio" ? scope : binos)(x, z, ry);
    const tg = mesh(G.box, Mt(tag(st.nombre.split(" ")[0])), x, .55, z, F3, false); tg.scale.set(.42, .14, .01); tg.rotation.y = ry + Math.PI;
    const fx = x - Math.sin(ry) * .9, fz = z - Math.cos(ry) * .9;
    solid(F, x, z, .5, .5);
    spots.push({ f: F, x: fx, z: fz, r: .95, type: "mirar", i, label: st.tool === "Telescopio" ? "Usar el telescopio" : `Mirar: ${st.nombre}` });
  });
  // ranger's desk: map with red marks, radio, logbook, lantern
  box(F3, 1.6, .08, .8, 2.9, .8, 1.3, woodM("#6a4a32"), 0, .02);
  for (const [x, z] of [[2.2, .98], [3.6, .98], [2.2, 1.62], [3.6, 1.62]]) box(F3, .07, .78, .07, x, .39, z, woodM("#5a3a28"), 0, 0);
  const mapTex = canvasTex(256, 192, (c, w, h) => { c.fillStyle = "#d8c89a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#6a8a5a"; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(60 + i * 18, 90 + Math.sin(i) * 20, 30 + i * 6, 18 + i * 4, .3, 0, TAU); c.stroke(); } c.strokeStyle = "#b02a1a"; c.lineWidth = 5; for (const [x, y] of [[70, 60], [170, 120], [200, 50]]) { c.beginPath(); c.moveTo(x - 9, y - 9); c.lineTo(x + 9, y + 9); c.moveTo(x + 9, y - 9); c.lineTo(x - 9, y + 9); c.stroke(); } });
  const mp = mesh(G.box, Mt(mapTex), 2.75, .85, 1.3, F3, false); mp.scale.set(.9, .01, .62); mp.rotation.y = .1;
  box(F3, .34, .22, .18, 3.45, .95, 1.1, M("#4a5040"), 0, .02); mesh(G.cyl, M("#2a2a2a"), 3.55, 1.2, 1.1, F3).scale.set(.012, .3, .012);
  box(F3, .3, .06, .4, 3.4, .87, 1.55, M("#5a2a1e"), 0, .01);
  mesh(G.sphere, M("#ffc070", { emissive: "#ff9a30", emissiveIntensity: 2 }), 2.15, 1.0, 1.55, F3, false).scale.set(.07, .1, .07);
  box(F3, .55, .9, .5, 2.9, .45, 2.35, woodM("#5a3a28"), 0, .03);
  solid(F, 2.9, 1.5, 1.7, 1.6);
  lamp(F, 2.2, 1.6, "#ffb060", 3, 7); inLights[inLights.length - 1].flick = true;
  lamp(F, -1, -1, "#ffd8a0", 2, 7);
  // the ranger's coat still on its hook, and scratches by the door
  box(F3, .5, 1, .16, -3.75, 1.5, 2.2, M("#4a5a3a"), 0, .06);
  for (let i = 0; i < 4; i++) { const sc = box(F3, .03, .5, .02, -.6 + i * .09, 1.2 + (i % 2) * .05, -TD2 + .14, M("#1a1410"), 0, 0); sc.rotation.z = .25; }
  spots.push({ f: F, x: 3, z: .4, r: 1.1, type: "say", label: "Encender la radio", lines: ["…kssh… ¿alguien me escucha? …kssh…", "Solo estática. Y algo que respira.", "La última entrada del guardabosques dice: «No bajes de noche.»"] });
  spots.push({ f: F, x: 0, z: TD2 - .7, r: 1.2, type: "exit", label: "Bajar de la torre" });
}

export { STATIONS };

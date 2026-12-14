import "./interior.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, R, TAU, TX, game, gradMap, mesh, pick, rr } from "./core.js";
import { flames } from "./forest.js";
import { makeHero } from "./hero.js";
import { makeCat } from "./cat.js";
import { COVERS, IB, SIT_Y, WALL_H, armchair, box, codeTex, comicCols, editTex, floorM, floorTex, floors, frame, gameTex, inLights, inSegs, interior, lamp, plaidTex, plant, rgbM, rugTex, seat, sofa, solid, spots, tileTex, wall, woodM } from "./interior.js";
import { openPC } from "./pc.js";
import { openGame } from "./minigame.js";

// ===== ground floor: living room with fireplace, kitchen, bathroom, comic library, stairs, basement hatch =====
{
  const f = 0, F = floors[0], [GW, GD] = IB[0];
  const floor0Tex = floorTex.clone(); floor0Tex.repeat.set(7.5, 5.4); floor0Tex.needsUpdate = true;
  box(F, GW * 2 + .4, .2, GD * 2 + .4, 0, -.1, 0, Mt(floor0Tex, "#e8d0b4"), 0, 0);
  wall(f, -GW, -GD, GW, -GD, true, [[-8, 2.2, .9, .6], [2.6, 1.9, 1.0, .9], [6, 1.9, 1.4, .9]]);
  wall(f, -GW, -GD, -GW, GD, true, [[4.8, 1.8, 1.0, 1.0], [-1.0, 1.8, .9, .9]]);
  wall(f, GW, -GD, GW, GD, true, [[-1.9, 1.8, .9, .9]]);
  wall(f, -GW, GD, -0.85, GD, true, [[-1.1, 1.7, 1.1, 1.0], [1.9, 1.7, 1.1, 1.0]]);
  wall(f, 0.85, GD, GW, GD, true, [[-1.9, 1.7, 1.1, 1.0], [1.6, 1.7, 1.1, 1.0]]);
  // bathroom walls, door gap at x -7.4..-6.2
  wall(f, -4, -GD, -4, -2, false);
  wall(f, -GW, -2, -7.4, -2, false); wall(f, -6.2, -2, -4, -2, false);

  // entrance: doormat, coat rack, shoe bench
  box(F, 1.5, .03, .9, 0, .015, 5.95, M("#7a3a2a"), 0, 0);
  mesh(G.cyl, woodM("#a07850"), 1.8, .9, 6.0, F).scale.set(.04, 1.8, .04); mesh(G.cyl, woodM("#a07850"), 1.8, .03, 6.0, F).scale.set(.25, .05, .25);
  for (const a of [0, 2.1, 4.2]) mesh(G.box, woodM("#a07850"), 1.8 + Math.cos(a) * .12, 1.7, 6.0 + Math.sin(a) * .12, F, false).scale.set(.2, .03, .03);
  box(F, .5, .3, .5, 1.8, 1.95, 6.0, M("#7a4a2a"), 0, .12);
  solid(f, 1.8, 6.0, .5, .5);
  box(F, 1.1, .4, .4, -1.9, .2, 6.1, woodM("#8a6040"), 0, .03);
  for (const [x, c] of [[-2.2, "#8c9099"], [-1.7, "#3a3a40"]]) box(F, .2, .12, .32, x, .46, 6.1, M(c), 0, .04);
  solid(f, -1.9, 6.1, 1.1, .4);
  lamp(0, 0, 4.6, "#ffd8a0", 2.5, 8);

  // bathroom (x -9..-4, z -6.5..-2)
  box(F, 4.9, .02, 4.4, -6.5, .012, -4.25, Mt(tileTex), 0, 0);
  const white = M("#f2efe8");
  box(F, 1.9, .55, .95, -7.95, .275, -5.9, white, 0, .15); box(F, 1.7, .04, .75, -7.95, .53, -5.9, M("#7ac0d8", { emissive: "#4a90b0", emissiveIntensity: .3 }), 0, 0);
  mesh(G.cyl, M("#b0b4ba"), -8.75, .75, -5.9, F).scale.set(.03, .5, .03);
  box(F, .42, .4, .55, -4.65, .2, -5.95, white, 0, .12); box(F, .48, .5, .2, -4.65, .55, -6.28, white, 0, .06); box(F, .44, .05, .5, -4.65, .42, -5.9, M("#e0dcd2"), 0, .02);
  box(F, .6, .18, .42, -6.1, .85, -6.2, white, 0, .08); mesh(G.cyl, white, -6.1, .4, -6.25, F).scale.set(.09, .8, .09);
  box(F, .65, .8, .05, -6.1, 1.65, -6.37, M("#bcd8e8", { emissive: "#9cc0d8", emissiveIntensity: .4 }), 0, 0);
  box(F, .05, .7, .5, -4.14, 1.3, -3.6, M("#c8584a"), 0, 0); const bar = mesh(G.cyl, M("#b0b4ba"), -4.16, 1.68, -3.6, F); bar.scale.set(.02, .6, .02); bar.rotation.x = Math.PI / 2;
  box(F, 1.0, .02, .6, -7.95, .03, -4.95, M("#5a9aa0"), 0, .01);
  plant(F, -8.5, -2.5, .7);
  solid(f, -7.95, -5.9, 1.95, 1.0); solid(f, -4.65, -6.05, .55, .85); solid(f, -6.1, -6.2, .65, .5);
  spots.push({ f: 0, x: -4.65, z: -4.9, r: .9, type: "say", label: "Usar el baño", lines: ["Ocupado… 🚽"] });
  spots.push({ f: 0, x: -7.95, z: -4.8, r: 1.0, type: "say", label: "Darse un baño", lines: ["El agua sale fría… otra vez.", "Mejor más tarde."] });
  spots.push({ f: 0, x: -6.1, z: -5.3, r: .8, type: "say", label: "Mirarse al espejo", lines: ["Esa barba está en su punto.", "Lentes limpios. Listo para volar."] });
  lamp(0, -6.5, -4.2, "#e8f0ff", 2.5, 7);

  // living room (x -4..3): fireplace on the back wall, big sofa facing it, two armchairs, coffee table
  const LX = -0.5;
  mesh(G.cyl, Mt(rugTex), LX, .015, -3.4, F, false).scale.set(2.9, .02, 1.9);
  const fp = new THREE.Group(); fp.position.set(LX, 0, -GD + .35); F.add(fp);
  box(fp, 2.2, 2.4, .7, 0, 1.2, 0, Mt(TX.stoneWall), 0, .06);
  box(fp, 1.2, .9, .3, 0, .55, .25, M("#140c08"), 0, .05);
  box(fp, 2.5, .14, .5, 0, 1.72, .15, woodM("#c8a080"), 0, .03);
  box(fp, 1.0, WALL_H - 2.4, .5, 0, 2.4 + (WALL_H - 2.4) / 2, -.05, Mt(TX.stoneWall), 0, .04);
  for (const r of [.4, -.4]) { const l = mesh(G.cyl, woodM("#6a4a30"), 0, .2, .3, fp); l.scale.set(.08, .7, .08); l.rotation.set(0, r, Math.PI / 2); }
  const fo = M("#ff9a30", { emissive: "#ff7a10", emissiveIntensity: 2.2, transparent: true, opacity: .85 }), fi = M("#ffe08a", { emissive: "#ffd060", emissiveIntensity: 2.4, transparent: true, opacity: .9 });
  for (const [x, h, m] of [[0, .55, fo], [.18, .4, fo], [-.17, .45, fo], [.02, .3, fi]]) { const fl = mesh(G.cone, m, x, .25 + h / 2, .3, fp, false); fl.scale.set(.12 + h * .15, h, .12 + h * .15); flames.push({ fl, h, o: rr(0, TAU), y0: .25 + h / 2 }); }
  for (const x of [-.9, .9]) { mesh(G.cyl, M("#efe6d0"), x, 1.92, .15, fp).scale.set(.05, .26, .05); mesh(G.sphere, M("#ffd070", { emissive: "#ffb040", emissiveIntensity: 2 }), x, 2.1, .15, fp, false).scale.set(.03, .06, .03); }
  frame(fp, .35, 2.05, .3, 0, .5, .38, COVERS[0]);
  const md = new THREE.Group(); md.position.set(-.35, 1.86, .2); fp.add(md);
  box(md, .3, .08, .22, 0, 0, 0, M("#c9ced6"), 0, .03); for (const [x, z] of [[-.17, -.12], [.17, -.12], [-.17, .12], [.17, .12]]) mesh(G.cyl, M("#2a2e34"), x, .04, z, md).scale.set(.07, .01, .07);
  const fireL = new THREE.PointLight("#ff8a30", 7, 10, 2); fireL.position.set(LX, .9, -GD + 1.1); interior.add(fireL); inLights.push({ L: fireL, base: 7, f: 0, flick: true, always: true });
  solid(f, LX, -GD + .35, 2.6, .9);
  // a woodpile beside the fireplace
  for (let i = 0; i < 7; i++) { const l = mesh(G.cyl, woodM(i % 2 ? "#7a5232" : "#8a6040"), LX + 1.75 + (i % 3) * .24 - (i > 2 ? .12 : 0), .12 + Math.floor(i / 3) * .2, -GD + .55, F); l.scale.set(.1, .7, .1); l.rotation.x = Math.PI / 2; }
  solid(f, LX + 1.95, -GD + .55, .8, .8);
  spots.push({ f: 0, x: LX, z: -GD + 1.5, r: 1.1, type: "say", label: "Calentarse", lines: ["Nada como una chimenea en el bosque.", "Lily ama este lugar."] });
  sofa(0, LX, -1.9, Math.PI, "#4a6a58", "Sentarse en el sofá", ["Qué rico el fuego…", "Lily, ven al sofá.", "Aquí se edita mejor que en ningún lado."], 3.4, true);
  box(F, 1.5, .07, .75, LX, .42, -3.55, woodM("#b08860"), 0, .03); for (const [x, z] of [[-.62, -.28], [.62, -.28], [-.62, .28], [.62, .28]]) box(F, .07, .4, .07, LX + x, .2, -3.55 + z, woodM("#8a6a4a"), 0, 0);
  mesh(G.cyl, M("#e8e0d0"), LX + .3, .5, -3.5, F).scale.set(.06, .12, .06); box(F, .3, .04, .22, LX - .3, .47, -3.6, M("#2a6ad8"), .3, 0);
  solid(f, LX, -3.55, 1.6, .85);
  armchair(0, -3.0, -3.6, Math.PI / 2 + .4, "#8a4a3a", "Sentarse", ["Buen sillón para pensar en el próximo vuelo."]);
  armchair(0, 2.0, -3.6, -Math.PI / 2 - .4, "#a8783a", "Sentarse", ["Desde aquí se ve todo el fuego.", "Cinco minutos y sigo trabajando."]);
  plant(F, -3.5, -6.0, .9); plant(F, 2.6, -1.4, .8);
  lamp(0, LX, -3.0, "#ffc880", 3.5, 10);

  // kitchen (x 3.5..9): counter along the back wall, fridge in the corner, round table with stools
  const cab = M("#6a8a7a"), top = M("#d8ccb4"), dark = M("#1e1a18"), KX = 5.6;
  box(F, 4.2, .9, .7, KX, .45, -GD + .45, cab, 0, .04); box(F, 4.3, .07, .76, KX, .93, -GD + .45, top, 0, .02);
  for (let i = 0; i < 5; i++) box(F, .02, .7, .02, KX - 1.75 + i * .875, .45, -GD + .81, dark, 0, 0);
  box(F, 1.4, .7, .4, 4.3, 2.2, -GD + .3, cab, 0, .04); box(F, .9, .7, .4, 7.3, 2.2, -GD + .3, cab, 0, .04);
  box(F, .8, .03, .6, 4.3, .98, -GD + .45, dark, 0, 0);
  for (const [dx, dz] of [[-.18, -.13], [.18, -.13], [-.18, .13], [.18, .13]]) mesh(G.cyl, M("#3a3634"), 4.3 + dx, 1.0, -GD + .45 + dz, F, false).scale.set(.1, .02, .1);
  mesh(G.cyl, M("#5a5e66"), 4.12, 1.13, -GD + .55, F).scale.set(.18, .26, .18);
  box(F, .7, .04, .5, 6, .97, -GD + .45, M("#9aa0a6"), 0, 0); mesh(G.cyl, M("#b0b4ba"), 6, 1.12, -GD + .19, F).scale.set(.03, .32, .03);
  box(F, .3, .4, .28, 7.3, 1.17, -GD + .4, dark, 0, .04); mesh(G.cyl, M("#e8e0d0"), 7.3, 1.05, -GD + .6, F).scale.set(.06, .1, .06);
  for (const [x, c] of [[5.0, "#d8402a"], [5.25, "#e8c040"], [5.5, "#6a9a4a"]]) mesh(G.sphere, M(c), x, 1.05, -GD + .55, F).scale.setScalar(.09);
  box(F, .9, 1.95, .75, 8.4, .975, -GD + .5, M("#e8dcc0"), 0, .1); box(F, .05, .5, .06, 8.0, 1.35, -GD + .89, M("#a0a4a8"), 0, .02); box(F, .91, .02, .76, 8.4, 1.3, -GD + .5, M("#b8ac90"), 0, 0);
  solid(f, KX + .2, -GD + .45, 4.6, .8); solid(f, 8.4, -GD + .5, .95, .85);
  mesh(G.cyl, woodM("#e0c0a0"), KX, .75, -3.0, F).scale.set(.75, .06, .75); mesh(G.cyl, woodM("#a08060"), KX, .37, -3.0, F).scale.set(.08, .74, .08);
  for (const a of [0, 2.1, 4.2]) { const x = KX + Math.cos(a) * 1.15, z = -3.0 + Math.sin(a) * 1.15; mesh(G.cyl, woodM("#c8a888"), x, .48, z, F).scale.set(.22, .06, .22); mesh(G.cyl, woodM("#a08060"), x, .24, z, F).scale.set(.04, .48, .04); }
  mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), M("#c8a070"), KX, .86, -3.0, F).scale.set(.22, .1, .22);
  for (const [dx, c] of [[-.07, "#d8402a"], [.08, "#e8c040"], [0, "#7aa83a"]]) mesh(G.sphere, M(c), KX + dx, .86, -3.0 + (dx ? 0 : .08), F).scale.setScalar(.075);
  solid(f, KX, -3.0, 1.6, 1.6);
  spots.push({ f: 0, x: 8.0, z: -4.9, r: 1.0, type: "say", label: "Abrir la refri", lines: ["Pizza fría de ayer… perfecto.", "Leche para Lily, café para mí."] });
  spots.push({ f: 0, x: 4.3, z: -5.0, r: 1.0, type: "say", label: "Cocinar", lines: ["Gallo pinto en camino.", "Huele a café chorreado."] });
  lamp(0, KX, -3.4, "#ffe0b0", 3.5, 10);

  // comic library (x -9..-3, z 0..6.5): bookcases, a divider shelf, display rack, reading chair, bean bag
  const comicGeo = new THREE.BoxGeometry(1, 1, 1), comicMat = new THREE.MeshToonMaterial({ gradientMap: gradMap });
  function bookcase(x, z, rot, w = 1.7) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; F.add(g);
    const wd = woodM("#9a7048");
    box(g, w, 2.3, .05, 0, 1.15, -.2, wd, 0, 0);
    for (const sx of [-w / 2, w / 2]) box(g, .06, 2.3, .45, sx, 1.15, 0, wd, 0, 0);
    for (const y of [.05, .6, 1.15, 1.7, 2.27]) box(g, w, .05, .45, 0, y, 0, wd, 0, 0);
    const n = 4 * Math.floor((w - .1) / .058), im = new THREE.InstancedMesh(comicGeo, comicMat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    let i = 0;
    for (const y of [.08, .63, 1.18, 1.73]) for (let cx = -w / 2 + .07; cx < w / 2 - .06 && i < n; cx += .058, i++) {
      const hgt = rr(.32, .42), tilt = R() < .06 ? .25 : 0;
      m4.compose(new THREE.Vector3(cx, y + hgt / 2, .02), q.setFromEuler(new THREE.Euler(0, 0, tilt)), new THREE.Vector3(.045, hgt, .32)); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(pick(comicCols)));
    }
    im.count = i; im.castShadow = true; g.add(im);
  }
  bookcase(-GW + .3, 1.0, Math.PI / 2); bookcase(-GW + .3, 2.85, Math.PI / 2);
  solid(f, -GW + .3, 1.92, .55, 3.6);
  bookcase(-3.3, 2.6, -Math.PI / 2, 2.0); solid(f, -3.3, 2.6, .55, 2.1);
  const rack = new THREE.Group(); rack.position.set(-5.6, 0, GD - .35); rack.rotation.y = Math.PI; F.add(rack);
  box(rack, 1.0, .9, .3, 0, .45, 0, woodM("#9a7048"), 0, .03);
  COVERS.slice(0, 3).forEach((t, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.28, .39), Mt(t)); p.position.set(-.32 + i * .32, 1.12, .02); p.rotation.x = -.15; rack.add(p); box(rack, .3, .42, .03, -.32 + i * .32, 1.11, -.02, woodM("#7a5838"), 0, 0); });
  solid(f, -5.6, GD - .35, 1.1, .45);
  frame(F, -8.3, 1.75, -1.84, 0, .62, .86, COVERS[1]); frame(F, -4.9, 1.75, -1.84, 0, .62, .86, COVERS[2]);
  armchair(0, -7.5, 4.7, Math.PI / 2 + .5, "#a8783a", "Leer un cómic", ["Dron-Man #1… un clásico.", "«¡Lily al rescate!» Este es mi favorito.", "Shh… estoy en la mejor parte."]);
  mesh(G.cyl, M("#3a2a1e"), -8.5, .8, 5.9, F).scale.set(.03, 1.6, .03); const shade = mesh(G.cone, M("#d8b878", { emissive: "#c89040", emissiveIntensity: .5 }), -8.5, 1.7, 5.9, F); shade.scale.set(.25, .3, .25);
  const bean = mesh(G.sphere, M("#d8582a"), -5.4, .22, 3.0, F); bean.scale.set(.9, .36, .9); solid(f, -5.4, 3.0, 1.1, 1.1);
  seat(0, -5.4, 3.0, SIT_Y, Math.PI / 2, "Echarse en el puf", ["Perfecto para una siesta… o diez cómics más."]);
  mesh(G.cyl, Mt(rugTex, "#9ab0c8"), -6.0, .015, 3.4, F, false).scale.set(2.1, .02, 2.1);
  spots.push({ f: 0, x: -7.7, z: 1.9, r: 1.1, type: "say", label: "Buscar un cómic", lines: ["Tengo toda la saga de Dron-Man.", "¿Dónde dejé el #12…?", "Estos los ordené por color, no por número."] });
  lamp(0, -6.2, 3.4, "#ffd8a0", 3.5, 10);

  // stairs up to the office, along the right wall
  const SX = GW - 1.05, SZ = 0.3, st = Mt(TX.plank, "#c8a888");
  for (let i = 0; i < 10; i++) { const z = SZ + i * .38, hgt = .3 * (i + 1); box(F, 1.6, hgt, .38, SX, hgt / 2, z, st, 0, 0); }
  // posts stand on steps 0,3,6,9 and the rail runs through their tops, rising with the stairs
  const railM = woodM("#7a5838"), RX = SX - .74, posts = [0, 3, 6, 9].map((k) => [SZ + k * .38, .3 * (k + 1) + .9]);
  for (const [z, y] of posts) mesh(G.box, railM, RX, y - .45, z, F).scale.set(.06, .9, .06);
  const [z0, y0] = posts[0], [z1, y1] = posts[3], hr = mesh(G.box, railM, RX, (y0 + y1) / 2, (z0 + z1) / 2, F);
  hr.scale.set(.08, .07, Math.hypot(z1 - z0, y1 - y0) + .1); hr.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
  solid(f, SX, SZ + 1.8, 1.7, 3.95);
  spots.push({ f: 0, x: SX, z: SZ - .75, r: 1.1, type: "stairs", label: "Subir a la oficina" });

  // the basement: a padlocked trapdoor, built now so the basement can open later
  const HX = 5.2, HZ = 4.4, hatch = new THREE.Group(); hatch.position.set(HX, 0, HZ); F.add(hatch);
  box(hatch, 1.6, .04, 1.3, 0, .02, 0, M("#050302"), 0, 0);
  // the lid hinges on its back edge so its front can lift a crack toward the camera
  const lid = new THREE.Group(); lid.position.z = -.6; hatch.add(lid);
  for (let i = 0; i < 5; i++) box(lid, .27, .05, 1.2, -.56 + i * .28, .04, .6, woodM(i % 2 ? "#5a3a22" : "#4a2e1a"), 0, .01);
  const glow = M("#ff3a1a", { emissive: "#ff2a0a", emissiveIntensity: 1.6 });
  for (let i = 0; i < 4; i++) box(lid, .012, .045, 1.18, -.42 + i * .28, .03, .6, glow, 0, 0);
  for (const z of [.2, 1.0]) box(lid, 1.45, .06, .1, 0, .07, z, M("#3a3634"), 0, .01);
  const ring = mesh(new THREE.TorusGeometry(.1, .02, 6, 16), M("#5a5654"), .45, .08, .6, lid); ring.rotation.x = Math.PI / 2;
  box(lid, .16, .2, .08, .2, .14, .7, M("#8a7a4a"), 0, .02); mesh(new THREE.TorusGeometry(.06, .015, 6, 12, Math.PI), M("#7a7a80"), .2, .25, .7, lid);
  for (let i = 0; i < 7; i++) { const l = mesh(new THREE.TorusGeometry(.05, .014, 5, 10), M("#5a5654"), -.5 + i * .12, .08, .72 + Math.sin(i) * .05, lid, false); l.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); }
  // something down there: two eyes that peek out of the crack now and then
  const eyes = new THREE.Group(); eyes.position.set(0, .07, .5); eyes.visible = false; hatch.add(eyes);
  const eyeM = M("#ffe04a", { emissive: "#ffc020", emissiveIntensity: 3 });
  for (const x of [-.1, .1]) { mesh(G.sphere, eyeM, x, 0, 0, eyes, false).scale.set(.055, .035, .03); mesh(G.sphere, M("#120604"), x, 0, .02, eyes, false).scale.set(.012, .03, .012); }
  game.hatchFx = { lid, eyes, glow, x: HX, z: HZ, t: 8, on: 0 };
  mesh(G.cyl, M("#2a2420"), HX + 1.05, .2, HZ - .6, F).scale.set(.12, .4, .12);
  mesh(G.sphere, M("#ffb050", { emissive: "#ff9030", emissiveIntensity: 1.8 }), HX + 1.05, .42, HZ - .6, F, false).scale.setScalar(.07);
  spots.push({ f: 0, x: HX, z: HZ, r: 1.2, type: "say", label: "Abrir el sótano", lines: ["Cerrado con candado… ¿y ese ruido abajo?", "Algún día bajaré. Hoy no.", "Lily no quiere ni acercarse."] });

  spots.push({ f: 0, x: 0, z: GD - .6, r: 1.2, type: "exit", label: "Salir" });
}

// ===== upper floor: bedroom, office with the computer and a gaming corner =====
{
  const f = 1, F = floors[1];
  box(F, 10.5, .2, 9.4, -0.95, -.1, 0, floorM, 0, 0);
  box(F, 1.95, .2, 5.3, 5.2, -.1, -2.0, floorM, 0, 0);
  box(F, 1.75, .05, 3.85, 5.15, -.5, 2.55, M("#0a0604"), 0, 0);
  for (let i = 0; i < 3; i++) box(F, 1.6, .2, .38, 5.15, -.25 - i * .3, 4.25 - i * .38, Mt(TX.plank, "#a08868"), 0, 0);
  wall(f, -6, -4.5, 6, -4.5, true, [[-4.5, 1.8, 1.2, .9], [3.0, 2.25, 1.1, .55]]);
  wall(f, -6, -4.5, -6, 4.5, true, [[-1.8, 1.8, .9, .9]]);
  wall(f, 6, -4.5, 6, 4.5, true, [[-2.4, 1.8, .9, .9]]);
  wall(f, -6, 4.5, 6, 4.5, true, [[-3.0, 1.8, 1.0, .9], [1.2, 1.8, 1.0, .9]]);
  wall(f, 0, -4.5, 0, -2.4, false);
  // railing around the stair opening
  const rm = woodM("#7a5838");
  for (const [ax, az, bx, bz] of [[4.25, 0.6, 4.25, 3.3], [4.25, 0.6, 6, 0.6]]) {
    const L = Math.hypot(bx - ax, bz - az), r = mesh(G.box, rm, (ax + bx) / 2, 1.0, (az + bz) / 2, F); r.scale.set(L, .07, .07); r.rotation.y = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i <= Math.round(L / .4); i++) { const t = i / Math.round(L / .4); mesh(G.box, rm, ax + (bx - ax) * t, .5, az + (bz - az) * t, F).scale.set(.05, 1.0, .05); }
    inSegs[f].push({ ax, az, bx, bz, r: .12 });
  }
  solid(f, 5.15, 2.55, 1.75, 3.9);
  spots.push({ f: 1, x: 3.6, z: 3.9, r: 1.1, type: "stairs", label: "Bajar" });

  // bedroom
  const bed = new THREE.Group(); bed.position.set(-4.5, 0, -3.1); F.add(bed);
  const bw = woodM("#8a6040");
  box(bed, 2.1, .4, 2.7, 0, .2, 0, bw, 0, .05); box(bed, 2.2, 1.3, .14, 0, .65, -1.33, bw, 0, .05);
  box(bed, 2.0, .28, 2.55, 0, .54, .05, M("#f2ede2"), 0, .1);
  box(bed, 2.05, .14, 1.75, 0, .7, .42, Mt(plaidTex), 0, .06);
  for (const x of [-.48, .48]) box(bed, .75, .18, .42, x, .76, -.92, M("#efe8dc"), 0, .09);
  for (const x of [-1.42, 1.42]) box(bed, .5, .55, .45, x, .275, -1.05, bw, 0, .04);
  mesh(G.cyl, M("#c8b8a0"), -1.42, .68, -1.05, bed).scale.set(.08, .25, .08);
  const bl = mesh(G.cone, M("#e8d0a0", { emissive: "#d8a050", emissiveIntensity: .7 }), -1.42, .9, -1.05, bed); bl.scale.set(.18, .2, .18);
  const bedL = new THREE.PointLight("#ffc880", 1.6, 4, 2); bedL.position.set(-5.9, 1.1, -4.15); interior.add(bedL); inLights.push({ L: bedL, base: 1.6, f: 1 });
  solid(f, -4.5, -3.1, 3.3, 2.9);
  spots.push({ f: 1, x: -4.5, z: -1.25, r: 1.2, type: "sleep", label: "Dormir" });
  mesh(G.cyl, Mt(rugTex, "#c8b0a0"), -3.6, .015, -1.0, F, false).scale.set(1.6, .02, 1.0);
  box(F, 1.5, 2.3, .65, -1.0, 1.15, -4.1, woodM("#9a7050"), 0, .04); box(F, .02, 2.1, .02, -1.0, 1.15, -3.77, M("#3a2818"), 0, 0);
  for (const x of [-1.1, -.9]) mesh(G.sphere, M("#c8a050"), x, 1.2, -3.76, F).scale.setScalar(.04);
  solid(f, -1.0, -4.1, 1.55, .7);
  spots.push({ f: 1, x: -1.0, z: -3.25, r: .9, type: "say", label: "Abrir el ropero", lines: ["Todo morado y negro, como siempre.", "Mi chaqueta de piloto."] });
  frame(F, -2.3, 1.8, -4.33, 0, .6, .84, COVERS[3]);
  plant(F, -5.5, -0.9, .8);

  // office: L-desk with two monitors, PC tower with RGB, a drone and gear on a shelf
  const dw = woodM("#b08860"), blk = M("#1a1a1e");
  box(F, 3.3, .08, .85, 2.9, .78, -4.0, dw, 0, .02);
  for (const [x, z] of [[1.35, -4.35], [4.45, -4.35], [1.35, -3.65], [4.45, -3.65]]) box(F, .07, .78, .07, x, .39, z, blk, 0, 0);
  box(F, .5, .7, .75, 1.6, .35, -4.0, dw, 0, .03);
  for (const [x, ry, tex] of [[2.4, .18, editTex], [3.45, -.18, codeTex]]) {
    const mg = new THREE.Group(); mg.position.set(x, 1.32, -4.18); mg.rotation.y = ry; F.add(mg);
    box(mg, 1.0, .6, .05, 0, 0, 0, blk, 0, .02);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.92, .52), new THREE.MeshBasicMaterial({ map: tex })); sc.position.z = .03; mg.add(sc);
    box(mg, .06, .4, .06, 0, -.45, -.03, blk, 0, 0); box(mg, .3, .03, .2, 0, -.53, 0, blk, 0, 0);
  }
  box(F, .8, .03, .26, 2.9, .835, -3.72, M("#2a2a30"), 0, .01); box(F, .09, .03, .13, 3.55, .835, -3.72, M("#2a2a30"), 0, .015);
  box(F, .3, .62, .6, 4.25, 1.13, -4.05, blk, 0, .03); box(F, .02, .5, .5, 4.09, 1.13, -4.05, rgbM, 0, 0);
  const rgbL = new THREE.PointLight("#ff00aa", 2, 4, 2); rgbL.position.set(4.0, 1.3, -3.7); interior.add(rgbL); inLights.push({ L: rgbL, base: 2, f: 1, rgb: true, always: true });
  mesh(G.cyl, M("#e8e0d0"), 1.8, .88, -3.75, F).scale.set(.06, .13, .06);
  for (const x of [1.75, 4.0]) box(F, .14, .24, .14, x, .94, -4.25, M("#2a2a30"), 0, .03);
  const dd = new THREE.Group(); dd.position.set(5.2, 1.55, -4.32); F.add(dd);
  box(F, 1.2, .05, .3, 5.2, 1.5, -4.3, dw, 0, 0);
  box(dd, .34, .1, .26, 0, .1, 0, M("#c9ced6"), 0, .03); for (const [x, z] of [[-.2, -.14], [.2, -.14], [-.2, .14], [.2, .14]]) mesh(G.cyl, M("#2a2e34"), x, .14, z, dd).scale.set(.09, .01, .09);
  box(F, .2, .14, .14, 4.8, 1.6, -4.3, blk, 0, .03); mesh(G.cyl, M("#3a3a40"), 4.8, 1.6, -4.2, F).scale.set(.05, .06, .05);
  const chair = new THREE.Group(); chair.position.set(2.9, 0, -3.1); chair.rotation.y = Math.PI; F.add(chair);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, l = mesh(G.box, blk, Math.cos(a) * .2, .06, Math.sin(a) * .2, chair); l.scale.set(.4, .04, .05); l.rotation.y = -a; }
  mesh(G.cyl, M("#5a5a60"), 0, .28, 0, chair).scale.set(.04, .4, .04);
  box(chair, .6, .12, .58, 0, .5, 0, M("#3a3a4a"), 0, .05); box(chair, .55, .75, .1, 0, .92, -.28, M("#3a3a4a"), 0, .05);
  seat(1, 2.9, -3.1, .15, Math.PI, "Usar la computadora", ["A editar el vuelo de hoy.", "Renderizando… 87%."], () => setTimeout(openPC, 500), true);
  solid(f, 2.9, -4.0, 3.35, .95);
  spots.push({ f: 1, x: 5.0, z: -3.5, r: .8, type: "say", label: "Revisar el dron", lines: ["Baterías cargadas. Mañana volamos.", "Hélices nuevas, listo para despegar."] });
  lamp(1, 2.8, -2.4, "#fff0d8", 3.5);

  // gaming corner: TV on the left wall, the handheld console in its dock, a couch, a shelf with tiny figures of you and Lily
  box(F, .5, .5, 2.0, -5.6, .25, 1.8, woodM("#6a4a30"), 0, .03);
  box(F, .08, .95, 1.65, -5.78, 1.3, 1.8, blk, 0, .02);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.55, .86), new THREE.MeshBasicMaterial({ map: gameTex })); tv.position.set(-5.73, 1.3, 1.8); tv.rotation.y = Math.PI / 2; F.add(tv);
  const tvL = new THREE.PointLight("#8ac8ff", 2.2, 5, 2); tvL.position.set(-5.2, 1.3, 1.8); interior.add(tvL); inLights.push({ L: tvL, base: 2.2, f: 1, always: true });
  // dock with a glowing stripe, and the handheld itself lying on the stand: dark body, screen on, a controller on each side
  box(F, .22, .3, .5, -5.55, .65, 1.2, M("#232327"), 0, .04); box(F, .01, .02, .3, -5.435, .58, 1.2, M("#38d8e8", { emissive: "#38d8e8", emissiveIntensity: 2 }), 0, 0);
  const hh = new THREE.Group(); hh.position.set(-5.56, .52, 2.3); hh.rotation.y = Math.PI / 2 + .25; F.add(hh);
  box(hh, .5, .035, .22, 0, 0, 0, M("#1c1c20"), 0, .01);
  box(hh, .4, .005, .17, 0, .02, 0, M("#2a3a5a", { emissive: "#3a5a8a", emissiveIntensity: .7 }), 0, 0);
  for (const [sx, accent] of [[-1, "#38c8e8"], [1, "#e8483a"]]) {
    box(hh, .09, .04, .22, sx * .3, 0, 0, M("#26262a"), 0, .03); box(hh, .006, .042, .18, sx * .253, 0, 0, M(accent, { emissive: accent, emissiveIntensity: .8 }), 0, 0);
    mesh(G.cyl, M("#101012"), sx * .3, .03, sx * -.04, hh).scale.set(.025, .02, .025);
  }
  solid(f, -5.6, 1.8, .6, 2.1);
  sofa(1, -3.4, 1.8, -Math.PI / 2, "#5a4a7a", "Jugar en la consola", ["¡Una partida más y me duermo!", "Esta vez sí rescato a Lily.", "Lily, no pises la consola."], 2.9, false, () => setTimeout(openGame, 500));
  const sh = new THREE.Group(); sh.position.set(-5.75, 0, 3.75); sh.rotation.y = Math.PI / 2; F.add(sh);
  box(sh, 1.1, 1.5, .35, 0, .75, 0, woodM("#8a6040"), 0, .03);
  for (const y of [.5, 1.0]) for (let i = 0; i < 7; i++) box(sh, .1, .36, .16, -.4 + i * .13, y + .02, .06, M(pick(comicCols)), 0, .01);
  const mini = makeHero(); mini.root.scale.setScalar(.2); mini.root.position.set(-5.6, 1.52, 3.55); mini.root.rotation.y = Math.PI / 2; F.add(mini.root);
  const miniCat = makeCat(); miniCat.root.scale.setScalar(.35); miniCat.root.position.set(-5.6, 1.52, 3.95); miniCat.root.rotation.y = Math.PI / 2; F.add(miniCat.root);
  solid(f, -5.75, 3.75, .45, 1.15);
  spots.push({ f: 1, x: -5.0, z: 3.75, r: .9, type: "say", label: "Ver la colección", lines: ["¡Un Funko de mí y otro de Lily!", "Mis juegos favoritos están aquí."] });
  mesh(G.cyl, Mt(rugTex, "#a8a0d8"), -3.9, .015, 1.8, F, false).scale.set(1.5, .02, 1.5);
  plant(F, -1.4, 4.0, .9);
  lamp(1, -3.6, -1.2, "#ffd8a0", 3.5); lamp(1, -3.4, 2.4, "#ffd8a0", 2.5);
}

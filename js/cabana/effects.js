import "./hens.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, TAU, TX, mesh, rnd, scene, softTex } from "./core.js";
import { LAKE } from "./layout.js";
import { dirt } from "./terrain.js";

// ---------- atmosphere: chimney smoke, ground mist, ripples ----------
const puffs = Array.from({ length: 12 }, (_, i) => ({ m: mesh(new THREE.IcosahedronGeometry(1, 1), M("#8a8e92", { transparent: true, opacity: .6 }).clone(), 0, 0, 0, scene, false), t: i * 0.42 }));
const mist = Array.from({ length: 34 }, () => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, color: "#93a4ae", transparent: true, opacity: rnd(.08, .17), depthWrite: false }));
  m.position.set(rnd(-30, 30), rnd(.2, 1.1), rnd(-22, 22)); const s = rnd(7, 15); m.scale.set(s, 1, s * rnd(.5, .8)); m.renderOrder = 2; scene.add(m);
  return { m, v: rnd(.2, .6), o: m.material.opacity };
});
const ripples = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#a8c0c8", transparent: true, opacity: 0, depthWrite: false })); m.position.y = 0.075; scene.add(m); return { m, t: 9, s: 1 }; });
const ripple = (x, z, s = 1) => { const r = ripples.reduce((a, b) => (b.t > a.t ? b : a)); r.t = 0; r.s = s; r.m.position.x = x; r.m.position.z = z; };

// fish under the surface: dark shapes you can aim the bobber at
const FISH_KINDS = {
  small: [["una mojarra", "#a89050", .2, .6], ["una tilapia", "#7a8a90", .3, 1.2]],
  medium: [["un guapote", "#4f6a42", 1, 3.5], ["un bagre", "#5a5248", 1.5, 4]],
  big: [["un guapote dorado", "#c8962e", 4, 9]],
};
const shadowGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const shadows = [];
for (const [kind, n, s] of [["small", 5, .32], ["medium", 3, .48], ["big", 1, .7]]) for (let i = 0; i < n; i++) {
  const m = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ color: "#05090b", transparent: true, opacity: .45, depthWrite: false })); m.scale.set(s * .45, 1, s); m.position.y = 0.072; scene.add(m);
  const a = rnd(0, TAU), k = kind === "big" ? rnd(0, .35) : rnd(.2, .75);
  shadows.push({ m, kind, x: LAKE.x + Math.cos(a) * LAKE.rx * k, z: LAKE.z + Math.sin(a) * LAKE.rz * k, tx: LAKE.x, tz: LAKE.z, t: 0, h: 0, spd: kind === "small" ? .9 : kind === "medium" ? .7 : .55, flee: 0 });
}
const fishZone = (s) => s.kind === "big" ? .45 : .82;

// fishing gear
const rod = mesh(new THREE.CylinderGeometry(.02, .035, 1, 8).translate(0, .5, 0).rotateX(Math.PI / 2), M("#4a3020"), 0, 0, 0, scene); rod.visible = false;
const lineGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 16 }, () => new THREE.Vector3()));
const fishLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: "#d8d8d0" })); fishLine.visible = false; fishLine.frustumCulled = false; scene.add(fishLine);
const bobber = new THREE.Group(); scene.add(bobber); bobber.visible = false;
mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), M("#c8322a", { emissive: "#c8322a", emissiveIntensity: .4 }), 0, 0, 0, bobber).scale.setScalar(.11);
mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), M("#e8e4d8"), 0, 0, 0, bobber).scale.setScalar(.11);

// ---------- ash, embers and dirt particles ----------
const ashGeo = new THREE.IcosahedronGeometry(1, 0);
const ashMats = { ash: [M("#3a3632"), M("#6a645c"), M("#2a2622")], dirt: [M("#4a3420"), M("#5e4430")], spark: [M("#ff8a3a", { emissive: "#ff6a1a", emissiveIntensity: 2 })] };
const ash = Array.from({ length: 160 }, () => { const m = new THREE.Mesh(ashGeo, ashMats.ash[0]); m.visible = false; m.userData.noOutline = true; scene.add(m); return { m, v: new THREE.Vector3(), t: 9, life: 1, s: .08, g: 1 }; });
let ashI = 0;
function spawnAsh(x, y, z, kind = "ash") {
  const a = ash[ashI++ % ash.length], list = ashMats[kind];
  a.m.material = list[Math.floor(Math.random() * list.length)]; a.m.position.set(x, y, z);
  a.v.set(rnd(-1, 1), kind === "dirt" ? rnd(2.5, 4.5) : rnd(.4, 1.8), rnd(-1, 1)); a.t = 0; a.life = rnd(.8, 1.6); a.s = rnd(.05, .11); a.g = kind === "dirt" ? 9 : kind === "ash" ? 1.2 : -0.5; a.m.visible = true;
}
function updateAsh(dt) {
  for (const a of ash) {
    if (!a.m.visible) continue; a.t += dt;
    if (a.t > a.life) { a.m.visible = false; continue; }
    a.v.y -= a.g * dt; a.m.position.addScaledVector(a.v, dt);
    if (a.m.position.y < 0.02) { a.m.position.y = 0.02; a.v.set(0, 0, 0); }
    a.m.scale.setScalar(a.s * (1 - a.t / a.life)); a.m.rotation.x += dt * 4; a.m.rotation.y += dt * 3;
  }
}
const mound = mesh(G.sphere, Mt(TX.dirt, "#c8a888"), 0, 0, 0, scene); mound.visible = false; mound.userData.noOutline = true;

export { FISH_KINDS, ash, bobber, fishLine, fishZone, lineGeo, mist, mound, puffs, ripple, ripples, rod, shadows, spawnAsh, updateAsh };

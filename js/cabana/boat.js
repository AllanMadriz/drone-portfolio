import "./cat.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, TAU, TX, mesh, scene } from "./core.js";
import { BOAT_HOME } from "./layout.js";

// ---------- rowboat ----------
const boat = { g: new THREE.Group(), x: BOAT_HOME.x, z: BOAT_HOME.z, h: Math.PI / 2, v: 0, oarL: null, oarR: null, row: 0 };
{
  const g = boat.g; scene.add(g);
  const hullMat = Mt(TX.plank, "#c8a888"); hullMat.side = THREE.DoubleSide;
  const hull = mesh(new THREE.SphereGeometry(1, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), hullMat, 0, 0.35, 0, g); hull.scale.set(0.75, 0.45, 1.55); hull.userData.noOutline = true;
  const rim = mesh(new THREE.TorusGeometry(1, 0.06, 8, 40), Mt(TX.wood, "#8a7060"), 0, 0.36, 0, g); rim.rotation.x = Math.PI / 2; rim.scale.set(0.75, 1.55, 1);
  mesh(G.box, Mt(TX.wood, "#d0b8a0"), 0, 0.22, 0, g).scale.set(1.3, 0.06, 2.4);
  for (const z of [-0.6, 0.15]) mesh(G.box, Mt(TX.wood, "#b89a80"), 0, 0.32, z, g).scale.set(1.35, 0.06, 0.3);
  const oar = (s) => {
    const o = new THREE.Group(); o.position.set(s * 0.72, 0.42, 0.05); g.add(o);
    const shaft = mesh(G.cyl, Mt(TX.wood, "#b89a80"), s * 0.6, 0, 0, o); shaft.scale.set(0.03, 1.3, 0.03); shaft.rotation.z = Math.PI / 2;
    mesh(G.box, Mt(TX.wood, "#a08670"), s * 1.2, 0, 0, o).scale.set(0.35, 0.03, 0.16);
    o.rotation.z = -s * 0.35; return o;
  };
  boat.oarL = oar(-1); boat.oarR = oar(1);
  mesh(G.cyl, M("#cfc2a0"), 0.2, 0.45, -1.05, g).scale.set(0.12, 0.16, 0.12);
}

export { boat };

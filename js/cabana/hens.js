import "./boat.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, TAU, mesh, rr, scene } from "./core.js";
import { PEN } from "./layout.js";

// ---------- chickens ----------
function makeHen(brown) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const feather = M(brown ? "#9a6a3e" : "#e0d6c4"), red = M("#a8322a"), orange = M("#c8862e");
  mesh(G.sphere, feather, 0, 0.36, 0, body).scale.set(0.27, 0.25, 0.33);
  const tail = mesh(G.cone, M(brown ? "#6a4224" : "#c8bca8"), 0, 0.5, -0.3, body); tail.scale.set(0.14, 0.32, 0.1); tail.rotation.x = -0.7;
  for (const x of [-0.25, 0.25]) mesh(G.sphere, M(brown ? "#8a5a32" : "#d0c6b2"), x, 0.38, -0.02, body).scale.set(0.05, 0.14, 0.22);
  for (const x of [-0.09, 0.09]) { mesh(G.cyl, orange, x, 0.08, 0, body).scale.set(0.025, 0.18, 0.025); mesh(G.box, orange, x, 0.01, 0.05, body).scale.set(0.08, 0.02, 0.12); }
  const neck = new THREE.Group(); neck.position.set(0, 0.5, 0.2); body.add(neck);
  mesh(G.sphere, feather, 0, 0.12, 0.06, neck).scale.setScalar(0.16);
  const beak = mesh(G.cone, orange, 0, 0.1, 0.24, neck); beak.scale.set(0.05, 0.1, 0.05); beak.rotation.x = Math.PI / 2;
  for (const [y, z, s] of [[0.3, 0.06, .06], [0.29, -0.02, .05], [0.28, 0.13, .05]]) mesh(G.sphere, red, 0, y, z, neck).scale.setScalar(s);
  for (const x of [-0.1, 0.1]) mesh(G.sphere, M("#0c0806"), x, 0.15, 0.16, neck, false).scale.setScalar(0.025);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, neck };
}
const hens = Array.from({ length: 6 }, (_, i) => {
  const h = makeHen(i % 3 === 0), x = rr(PEN.x0 + 3.5, PEN.x1 - 1), z = rr(PEN.z0 + 1, PEN.z1 - 1);
  h.root.position.set(x, 0, z); scene.add(h.root);
  return Object.assign(h, { x, z, rot: rr(0, TAU), mode: "idle", t: rr(0, 2), tx: x, tz: z, ph: 0, flee: 0, fx: 0, fz: 0 });
});

export { hens };

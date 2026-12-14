import "./creatures.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { scene } from "./core.js";

// ---------- ink outlines (inverted hull, constant width in view space) ----------
const outlineMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: 0.03 } },
  vertexShader: "uniform float t; void main(){ vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xyz += n * t * (1.0 + 0.012 * -mv.z); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "void main(){ gl_FragColor = vec4(0.07, 0.05, 0.035, 1.0); }" });
function outline(root) {
  root.updateMatrixWorld(true);
  const list = [], ws = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.noOutline || o.material === outlineMat) return;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mt.isMeshToonMaterial || mt.transparent || mt.alphaTest > 0 || mt.side === THREE.DoubleSide) return;
    o.geometry.computeBoundingSphere(); o.getWorldScale(ws);
    if (o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z) < 0.09) return;
    list.push(o);
  });
  for (const o of list) { const ol = new THREE.Mesh(o.geometry, outlineMat); ol.castShadow = false; o.add(ol); }
}
outline(scene);

export { outline };

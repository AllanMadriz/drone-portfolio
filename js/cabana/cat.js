import "./hero.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { G, M, Mt, RB, canvasTex, mesh, rnd, scene, strokes } from "./core.js";
import { START } from "./layout.js";

// ---------- Lily, the calico cat ----------
const catEye = M("#d8a030", { emissive: "#c88a20", emissiveIntensity: .3 });
// brown tabby: dark stripes ringing the back, painted once and shared by every cat built
const tabbyTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#8a7660"; g.fillRect(0, 0, w, h);
  strokes(g, w, h, 260, ["#9c8a72", "#6e5c48", "#a8957c"], 18, 1.5, 0, .25, .5);
  g.fillStyle = "#231c16";
  for (let i = 0; i < 9; i++) { const y = 10 + i * 28; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 22 + i) * 5 + Math.sin(x / 7) * 1.5); for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + 9 + Math.sin(x / 19 + i * 1.7) * 4); g.closePath(); g.fill(); }
});
function makeCat() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const white = M("#f2ede4"), tabby = Mt(tabbyTex), dark = M("#2a221b"), pink = M("#e8a0a4");
  mesh(G.sphere, white, 0, .3, 0, body).scale.set(.19, .18, .33);
  // the striped coat: a sphere turned so its rings run across the spine
  const coat = mesh(G.sphere, tabby, 0, .365, -.03, body); coat.rotation.x = Math.PI / 2; coat.scale.set(.2, .32, .16);
  const legs = [[-.1, .2], [.1, .2], [-.1, -.2], [.1, -.2]].map(([x, z], i) => {
    const p = new THREE.Group(); p.position.set(x, .26, z); body.add(p);
    mesh(new THREE.CapsuleGeometry(.05, .14, 4, 8), i < 2 ? white : tabby, 0, -.13, 0, p);
    mesh(G.sphere, white, 0, -.22, .02, p).scale.set(.055, .04, .065);
    return p;
  });
  const head = new THREE.Group(); head.position.set(0, .56, .3); body.add(head);
  mesh(RB(.42, .36, .36, .14), tabby, 0, 0, 0, head);
  // white muzzle and chin, with a white blaze up between the eyes
  mesh(G.sphere, white, 0, -.07, .13, head).scale.set(.15, .1, .07);
  mesh(RB(.07, .16, .04, .02), white, 0, .05, .171, head);
  for (const s of [-1, 1]) {
    const e = mesh(G.cone, tabby, s * .13, .24, -.02, head); e.scale.set(.08, .14, .06); e.rotation.z = -s * .25;
    const ein = mesh(G.cone, pink, s * .13, .225, .012, head, false); ein.scale.set(.045, .09, .01); ein.rotation.z = -s * .25;
    mesh(G.sphere, catEye, s * .09, .03, .18, head, false).scale.set(.045, .055, .02);
    mesh(G.box, M("#0c0806"), s * .09, .03, .197, head, false).scale.set(.012, .045, .006);
    for (const r of [-.12, .12]) { const w = mesh(G.box, M("#f4f0e8"), s * .19, -.06 + r * .2, .16, head, false); w.scale.set(.17, .006, .006); w.rotation.z = s * r; }
  }
  mesh(G.sphere, pink, 0, -.03, .19, head, false).scale.set(.03, .02, .02);
  const collar = mesh(new THREE.TorusGeometry(.13, .025, 6, 18), M("#d84a7a"), 0, .45, .26, body); collar.rotation.x = Math.PI / 2 - .5;
  mesh(G.sphere, M("#e8c04a", { emissive: "#806010", emissiveIntensity: .3 }), 0, .36, .37, body, false).scale.setScalar(.035);
  const tail = []; let parent = body;
  for (let i = 0; i < 5; i++) { const seg = new THREE.Group(); seg.position.set(0, i ? .1 : .38, i ? 0 : -.32); parent.add(seg); mesh(new THREE.CapsuleGeometry(.04, .07, 4, 8), i === 4 || i % 2 ? dark : tabby, 0, .05, 0, seg); tail.push(seg); parent = seg; }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, legs, head, tail };
}
const cat = Object.assign(makeCat(), { x: START.x - 1.2, z: START.z + .6, rot: 0, ph: 0, idle: 0, meowT: rnd(8, 14), purr: 0, hiss: 0 });
scene.add(cat.root);

export { cat, catEye, makeCat };

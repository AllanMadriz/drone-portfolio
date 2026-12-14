import "./controls.js"; // runs the files before this one first (see main.js)
import * as THREE from "three";
import { P } from "./hero.js";

// ---------- speech ----------
const texts = [], v3 = new THREE.Vector3();
function float(obj, h, text, cls = "", life = 2.4) {
  for (let i = texts.length - 1; i >= 0; i--) if (texts[i].obj === obj && texts[i].cls === cls) { texts[i].el.remove(); texts.splice(i, 1); }
  const el = document.createElement("div"); el.className = `say pill ${cls}`; el.textContent = text; document.body.appendChild(el);
  texts.push({ obj, h, el, cls, t: 0, life });
}
const say = (text, life) => float(P, 3.0, text, "", life);

export { float, say, texts, v3 };

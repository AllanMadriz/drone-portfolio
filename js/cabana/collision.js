import "./interior-tower.js"; // runs the files before this one first (see main.js)
import { DOCK, ID, IW, LAKE, obstacles, onDock, rects, segDist, walls } from "./layout.js";

// ---------- collision ----------
function blocked(x, z, r = 0.35) {
  if (Math.abs(x) > IW / 2 - 1 || Math.abs(z) > ID / 2 - 1) return true;
  for (const o of obstacles) if (Math.abs(o.x - x) < 2 && Math.abs(o.z - z) < 2 && Math.hypot(o.x - x, o.z - z) < o.r + r) return true;
  for (const w of walls) if (segDist(x, z, w.ax, w.az, w.bx, w.bz) < w.r + r) return true;
  for (const q of rects) if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return true;
  if (!onDock(x, z) && Math.hypot((x - LAKE.x) / (LAKE.rx + r - 0.1), (z - LAKE.z) / (LAKE.rz + r - 0.1)) < 1) return true;
  return false;
}
const boatBlocked = (x, z) => Math.hypot((x - LAKE.x) / (LAKE.rx - 1.2), (z - LAKE.z) / (LAKE.rz - 1.2)) > 1 || (x < DOCK.x1 + 0.7 && z > DOCK.z0 - 1 && z < DOCK.z1 + 1);

export { blocked, boatBlocked };

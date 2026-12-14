import "./core.js"; // runs the files before this one first (see main.js)
import { P } from "./hero.js";

// ---------- world layout ----------
const IW = 58, ID = 44;
const CAB = { x: -6, z: -12, W: 8, D: 6 };
const PORCH = { x0: CAB.x - CAB.W / 2 - 0.6, x1: CAB.x + CAB.W / 2 + 0.6, z0: CAB.z + CAB.D / 2, z1: CAB.z + CAB.D / 2 + 2.7 };
const DOOR = { x: CAB.x, z: PORCH.z0 + 0.7 };
const FIRE = { x: -11.8, z: -2.6 };
const CHAIRS = [
  { x: CAB.x - 3.3, z: PORCH.z0 + 1.2, y: 0.56, rot: 0, ox: 0, oz: 0.8 },
  { x: CAB.x + 3.3, z: PORCH.z0 + 1.2, y: 0.56, rot: 0, ox: 0, oz: 0.8 },
  ...[1.45, -1.7].map((a) => { const x = FIRE.x + Math.sin(a) * 1.9, z = FIRE.z + Math.cos(a) * 1.9, rot = Math.atan2(FIRE.x - x, FIRE.z - z); return { x, z, y: 0.02, rot, ox: -Math.sin(rot) * 0.85, oz: -Math.cos(rot) * 0.85 }; }),
];
const LAKE = { x: 13, z: 5, rx: 10.5, rz: 7.5 };
const DOCK = { x0: 0.6, x1: 6.8, z0: 4.2, z1: 5.6 };
const BOAT_HOME = { x: DOCK.x1 + 1.0, z: (DOCK.z0 + DOCK.z1) / 2 };
const SIGN = { x: -2.6, z: -3.2 };
const PEN = { x0: -26, x1: -16.5, z0: 1, z1: 10.5 };
const START = { x: -6, z: -3 };
// the crooked church up in the north-east; its door faces the lake
const CH = { x: 16, z: -12.5 };
const CDOOR = { x: CH.x, z: CH.z + 6.5 };
// the ranger's lookout tower out west, past the campfire
const TOWER = { x: -21, z: -11.5 };
const TDOOR = { x: TOWER.x + 3.1, z: TOWER.z + 3.6 };
const lakeN = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
const onDock = (x, z) => x > DOCK.x0 - 0.3 && x < DOCK.x1 && z > DOCK.z0 - 0.35 && z < DOCK.z1 + 0.15;
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
const PATH = [[CAB.x, PORCH.z1 + 0.9], [-6.3, 1], [-7, 9], [-7.6, 15], [-8, 21]];
const BRANCH = [[-6.3, 1.5], [-2.5, 3.3], [DOCK.x0, (DOCK.z0 + DOCK.z1) / 2]];
const TPATH = [[-7.6, -4.9], [-11.8, -6.6], [-15.8, -8.2], [TDOOR.x + .2, TDOOR.z + .5]];
const CPATH = [[-5.1, -4.6], [-0.5, -6.1], [4.8, -6.6], [10.2, -6.2], [CH.x - 0.4, CDOOR.z + 0.9], [CH.x, CDOOR.z + 0.1]];
const pathDist = (x, z) => { let d = 1e9; for (const P of [PATH, BRANCH, CPATH, TPATH]) for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segDist(x, z, ...P[i], ...P[i + 1])); return d; };
const groundY = (x, z) => onDock(x, z) ? 0.36 : (x > PORCH.x0 && x < PORCH.x1 && z > PORCH.z0 && z < PORCH.z1) ? 0.55 : (Math.abs(x - CAB.x) < 1 && z >= PORCH.z1 && z < PORCH.z1 + 0.9) ? 0.28 : 0;
const obstacles = [], walls = [], rects = [];

export { BOAT_HOME, BRANCH, CAB, CDOOR, CH, CHAIRS, CPATH, DOCK, DOOR, FIRE, ID, IW, LAKE, PATH, PEN, PORCH, SIGN, START, TDOOR, TOWER, TPATH, groundY, lakeN, obstacles, onDock, rects, segDist, walls };

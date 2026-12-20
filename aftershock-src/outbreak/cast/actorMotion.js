import {sharedBytes} from "./wardrobe/atlas.js";
import {actorView,beginEyes,lightEyes,finishEyes} from "./actorView.js";
import {betweenPoses} from "./betweenPoses.js";
import {canineParts} from "./canineParts.js";
import {lerp,smoothstep,normalize,MathUtils,Quaternion,Vector3,Vector4,Matrix4,Euler,Color,Box3,Sphere} from "./joints.js";

// Outbreak hitResponse. The 54 ms travel peak catches the first drawn
// frame even when the following bank arrives before the planted recoil.
export function hitTravel(age) {
  if (!(age >= 0 && age < .27)) return 0;
  const u = age / .27;
  return (3125 / 256) * u * (1 - u) ** 4;
}
// town-kit/joints.js
var right = new Vector3(1, 0, 0);
var up = new Vector3(0, 1, 0);
var front = new Vector3(0, 0, 1);
var Joint = class {
  constructor() {
    this.position = new Vector3();
    this.scale = new Vector3(1, 1, 1);
    this.rotation = new Euler();
    this.quaternion = new Quaternion();
    this.matrix = new Matrix4();
    this.rotation._onChange(() => this.quaternion.setFromEuler(this.rotation, false));
    this.quaternion._onChange(() => this.rotation.setFromQuaternion(this.quaternion, void 0, false));
    this.delta = new Quaternion();
    this.slide = new Vector3();
  }
  updateMatrix() {
    this.matrix.compose(this.position, this.quaternion, this.scale);
  }
  translate(axis5, distance) {
    this.position.add(this.slide.copy(axis5).applyQuaternion(this.quaternion).multiplyScalar(distance));
    return this;
  }
  translateX(d) {
    return this.translate(right, d);
  }
  translateY(d) {
    return this.translate(up, d);
  }
  translateZ(d) {
    return this.translate(front, d);
  }
  rotateX(a) {
    this.quaternion.multiply(this.delta.setFromAxisAngle(right, a));
    return this;
  }
  rotateY(a) {
    this.quaternion.multiply(this.delta.setFromAxisAngle(up, a));
    return this;
  }
  rotateZ(a) {
    this.quaternion.multiply(this.delta.setFromAxisAngle(front, a));
    return this;
  }
};

// base/src/fingers.js
var { PI, abs, min, max, sin, cos, exp, sqrt } = Math;
var fit = (x) => max(0, min(1, x));
var mix = (a, b, t) => a + (b - a) * t;
var carriage = [
  [-0.21, -0.24, -0.12, -0.03, 0.36, -0.15],
  [-0.37, -0.04, 0.07, 0.11, 0.46, 0.016],
  [0.12, -0.34, 0.19, 0.51, -0.25, 0.07],
  [0.32, -0.34, -0.28, -0.22, 0.54, 0.36],
  [-0.13, -0.16, 0.31, 0.37, -0.27, -0.12],
  [-0.54, -0.33, 0.12, 0.21, -0.18, 0.59],
  [-0.46, 0.11, 0.21, 0.32, 0.33, 0.21],
  [-0.46, 0.22, 0.45, 0.54, -0.12, -0.11]
];
var word = new Uint32Array(1);
var curl = new Float32Array(word.buffer);
var joint = (x, n) => n + Math.round(n * max(-1, min(1, x)));
function fingerPose(m, side3, pressure2, reach2, follow, beat, lag, wrist2, settle, fade, travel = 0) {
  const id = m ? Math.imul(m.key + (side3 > 0 ? 23 : 0), 1779033703) >>> 29 : 0;
  const rest2 = carriage[id], live2 = (1 - settle) * fade;
  const contact2 = reach2 * fit(0.5 + rest2[5]);
  const slack = 0.348 - 0.31 * contact2 + rest2[5] * (1 - reach2) * fit(0.5 + 0.8 * pressure2);
  const pull = pressure2 + 0.12 * (m ? m.tension - 0.5 : 0) - 0.16 * wrist2 - slack * (1 - pressure2 * pressure2);
  const weight = mix(1 - 0.79 * min(1, pull * pull), 0.68, contact2);
  const tail = 0.145 * beat + 0.11 * side3 * lag;
  const stretch = reach2 * (1 - follow) * (1 - fit(pressure2 + 0.06));
  const leads = rest2[0] < rest2[1];
  const i = pull + weight * (rest2[0] + (leads ? -0.26 : 0.17) * stretch - 0.17 * follow - 0.62 * tail);
  const j = pull + weight * (rest2[1] + (leads ? 0.06 : -0.24) * stretch + 0.08 * tail);
  const r = pull + weight * (rest2[2] + 0.32 * stretch + 0.14 * follow + 0.62 * tail);
  const u = pull + weight * (rest2[3] + 0.39 * stretch + 0.21 * follow + tail);
  const thumb = 0.86 * pull + weight * (rest2[4] - 0.37 * stretch - 0.28 * follow - 0.28 * tail + 0.19 * side3 * lag);
  const ease6 = travel * (1 - reach2) * 0.69;
  const shared = -0.215 + 0.44 * (3 * i + 3 * j + 2 * r + u) / 9;
  const index = joint(mix(i, shared - 0.087 - 0.18 * tail, ease6) * live2, 63);
  const middle = joint(mix(j, shared - 0.021, ease6) * live2, 63);
  const little = joint(mix(u, shared + 0.147 + 0.21 * tail, ease6) * live2, 31);
  const line2 = 0.4 * (middle / 63 - 1) + 0.6 * (little / 31 - 1);
  const ring = joint((min(1, max(-1, mix(r, shared + 0.074 + 0.12 * tail, ease6) * live2)) - line2) / 0.315, 15);
  const bits = index >> 1 | middle << 6 | little << 13 | ring << 19 | joint(mix(thumb, 0.59 * shared + 0.036, 0.88 * ease6) * live2, 31) << 24;
  word[0] = index << 31 | 8388608 + bits;
  return curl[0];
}

// base/src/footLight.js
function footLight(shades, H, heights2) {
  const n = 121, receiver = shades.geometry, ground = {};
  const contacts = ["leftPrint", "rightPrint", "leftGrade", "rightGrade", "streetFrame"];
  const prints = contacts.map((key) => receiver.attributes[key]);
  function shoe(i, x, y, z, angle2, pitch2, roll) {
    const sp = Math.sin(pitch2), cp = Math.cos(pitch2), sr = Math.sin(roll), cr = Math.cos(roll);
    prints[i].setXYZW(shades.count, x, z, angle2, y);
    prints[2 + i].setXYZW(shades.count, sp, cp, sr, cr);
  }
  const patches = /* @__PURE__ */ new WeakMap();
  function drape(root, a, level2, distance) {
    if (!shades.count) ground.needsUpdate = true;
    const offset2 = shades.count * n * 2;
    if (distance >= 16 ** 2 || level2 === void 0 || level2 === 0) {
      prints[4].setXYZW(shades.count, 1, 0, 0, 0);
      heights2.fill(139, offset2, offset2 + 2 * n);
      return 0;
    }
    const { x, y, z } = root.position, scale = root.scale.y, inv = 1 / scale, step = 0.19 * scale;
    const ix = Math.round(x / step), iz = Math.round(z / step);
    prints[4].setXYZW(
      shades.count,
      Math.cos(root.rotation.y),
      Math.sin(root.rotation.y),
      (ix * step - x) * inv,
      (iz * step - z) * inv
    );
    let patch = patches.get(a);
    if (!patch) {
      patch = { row: new Uint8Array(2 * n) };
      patches.set(a, patch);
    }
    const row = patch.row;
    let dx = ix - patch.x, dz = iz - patch.z;
    if (patch.level !== level2 || patch.scale !== scale || Math.abs(patch.y - y) > 0.084 || Math.abs(dx) > 2 || Math.abs(dz) > 2 || patch.cold && level2.cached(patch.u, patch.v) !== void 0) {
      patch.level = level2;
      patch.scale = scale;
      patch.y = y;
      patch.cold = false;
      dx = dz = 11;
    } else if (!dx && !dz) {
      heights2.set(row, offset2);
      return (patch.y - y) * inv;
    } else {
      const shift2 = 2 * (dx + dz * 11);
      if (shift2 >= 0) row.copyWithin(0, shift2);
      else row.copyWithin(-shift2, 0);
    }
    patch.x = ix;
    patch.z = iz;
    const outdoor = level2 !== null, sample = level2?.cached || level2;
    for (let j = 0, k = 0; j < 11; j++) for (let i = 0; i < 11; i++, k += 2) {
      if (i + dx >= 0 && i + dx < 11 && j + dz >= 0 && j + dz < 11) continue;
      const tx = (ix + i - 5) * step, tz = (iz + j - 5) * step;
      let h = outdoor ? sample(tx, tz) : H(tx, tz, a.p) + 4e-3;
      if (h === void 0) {
        patch.cold = true;
        patch.u = tx;
        patch.v = tz;
        h = H(tx, tz, a.p) + 0.078;
      }
      row[k] = Math.min(255, Math.max(0, Math.round((h - patch.y) * inv * 500 + 160)));
    }
    for (let j = 0, k = 0; j < 11; j++) for (let i = 0; i < 11; i++, k += 2) {
      const h = row[k], x2 = i && i < 10, z2 = j && j < 10;
      const lip = Math.max(
        x2 ? row[k - 2] + row[k + 2] : 2 * h,
        z2 ? row[k - 22] + row[k + 22] : 2 * h,
        x2 && z2 ? row[k - 20] + row[k + 20] : 2 * h
      ) - 2 * h;
      row[k + 1] = Math.min(255, h + Math.min(68, Math.max(0, lip - 1)));
    }
    heights2.set(row, offset2);
    return (patch.y - y) * inv;
  }
  return { shades, shoe, drape };
}

// base/src/headwear.js
function headwear(parts) {
  const fitted = new Matrix4(), rotation = new Euler(), scale = new Vector3();
  const widths = [1.008, 0.991, 1.064, 1.019], depths = [1.012, 0.994, 1.047, 1.004];
  const cotton = [6056055, 10108979, 5723207, 5267835, 7173473, 10781017, 6709862, 5454137];
  const wool = [8688805, 10122340, 5662053, 4739945, 5855825, 12365452, 5263441, 9068388];
  const dyes = [cotton, wool].map((list2, i) => list2.map((c) => new Color(c).multiplyScalar(i ? 3.15 : 2.45)));
  return {
    parts,
    fit(set, head2, matrix) {
      const k = set.hat - 1, mesh = parts[k];
      const fit2 = Math.round(set.style * 1e3) * 1e-3 - 0.5, tilt = set.capTilt;
      rotation.set(
        k ? 0.072 * fit2 : 0.042 * fit2 + 0.051 * tilt,
        k ? 0.368 * fit2 : 0.146 * fit2 + 0.315 * tilt,
        k ? 0.11 * tilt : 0.129 * tilt,
        "YXZ"
      );
      const rise = k ? 1 + 0.038 * fit2 : (head2 === 1 ? 1.045 : 0.992) + 0.054 * tilt;
      const width = k ? head2 === 1 ? 0.948 : head2 === 2 ? 1.039 : head2 === 3 ? 0.96 : 1 : widths[head2];
      const depth = k ? head2 === 1 ? 0.965 : 1 : depths[head2];
      fitted.makeRotationFromEuler(rotation).scale(scale.set(width, rise, depth));
      if (!k) {
        const m = fitted.elements;
        m[12] = -0.03 * m[4] + 0.012 * m[8];
        m[13] = 0.03 - 0.03 * m[5] + 0.012 * m[9];
        m[14] = -0.012 - 0.03 * m[6] + 0.012 * m[10];
      }
      fitted.premultiply(matrix);
      mesh.setMatrixAt(mesh.count, fitted);
      mesh.setColorAt(mesh.count++, dyes[k][set.thread]);
    }
  };
}

// base/src/physique.js
var measurements = [
  [5, 1, 2, -4, -15, -13, 5, -7, -7, -10],
  [1, 4, 8, 4, 13, 40, 2, 5, 5, -5],
  [-9, -6, -6, -15, -10, 1, 18, 10, 12, -2],
  [8, 7, 10, 19, -13, -5, 10, -6, 5, -2],
  [-7, -7, -4, -18, -18, -9, -5, -7, -12, -12],
  [3, 4, 5, 6, 10, 17, 7, 8, 12, 7],
  [-5, 1, -1, -6, 4, 23, 16, 7, 4, -8],
  [0, -4, 0, -9, -10, -6, 3, 3, 7, -9]
];
var standard = { slope: 0, span: 1, ribs: 1, neck: 1, arm: 0, contour: 0, hip: 1, thigh: 1, knee: 1, calf: 1 };
function physique(a, cut) {
  let key = Math.imul(Math.round(1e3 * a.style) + 1024 * Math.round(1e3 * a.build), 1779033703);
  key = Math.imul(key ^ key >>> 15, 668265261) >>> 0;
  const [span, ribs, neck, arm, waist, belly, chest2, hip, thigh, calf] = measurements[key & 7];
  const bone = (key >>> 3 & 63) / 31.5 - 1, tissue = (key >>> 9 & 63) / 31.5 - 1;
  const lower = (key >>> 15 & 63) / 31.5 - 1, tone = (key >>> 21 & 63) / 31.5 - 1;
  const mass = Math.max(0, 2 * a.build - 1), room2 = 1 - 0.48 * mass;
  const girth = (v, d) => 1 + 0.01 * (v - 0.48 * mass * Math.max(0, v) + d);
  const upper2 = girth(thigh, 3 * lower), shin = girth(calf, 4 * tone);
  const w = Math.round(Math.max(-21 - 36 * Math.min(0, cut - 0.46), waist + 4 * tissue + 2 * mass));
  const b = Math.round(belly + 5 * tissue), c = Math.round(chest2 + 4 * bone);
  const shoulder = Math.round(0.87 * span + 6 * tone + 2 * mass);
  return {
    span: girth(span, 2 * bone),
    ribs: girth(ribs, 2 * tissue),
    neck: girth(neck, 2 * bone),
    arm: Math.round(arm * room2 + 3 * tone),
    slope: 1e-3 * shoulder,
    contour: w + 32 + 64 * (b + 18) + 4096 * (c + 16) + 262144 * (shoulder + 32),
    hip: girth(hip, 2 * lower),
    thigh: upper2,
    knee: 0.5 * (upper2 + shin) - 0.02,
    calf: shin
  };
}

// base/src/costume.js
var swatches = [
  // Jersey, faded blue, wine, spruce, sunflower, coal and pool blue.
  [
    [1, 0.98, 0.93],
    [0.27, 0.56, 1.01],
    [0.73, 0.083, 0.119],
    [0.061, 0.309, 0.237],
    [1.05, 0.47, 0.115],
    [0.083, 0.104, 0.142],
    [0.143, 0.524, 0.717],
    [1.29, 1.32, 1.26]
  ],
  // Indigo, waxed canvas, navy, faded chambray, cordovan and field green.
  [
    [1, 1, 1],
    [2.01, 0.86, 0.27],
    [0.23, 0.42, 0.69],
    [1.31, 1.88, 2.64],
    [1.34, 0.291, 0.192],
    [0.656, 0.961, 0.597],
    [0.7, 0.52, 0.39],
    [2.21, 1.84, 1.21]
  ],
  // The flannel includes a red warp. The paler checks are piece dyed
  // after washing back the original red and leaving the weft visible.
  [
    [1, 1, 1],
    [0.33, 0.86, 1.26],
    [0.82, 0.97, 0.75],
    [1.38, 1.03, 0.67],
    [1.34, 1.29, 1.19],
    [0.33, 0.42, 0.54],
    [0.97, 0.42, 0.5],
    [0.43, 0.81, 0.76]
  ],
  // Heavy rib knit, from grey marl to bottle green and faded brick.
  [
    [1, 1, 1],
    [0.39, 0.56, 1.19],
    [1.61, 1.78, 2.04],
    [1.08, 0.31, 0.34],
    [0.46, 0.48, 0.54],
    [1.6, 1.1, 0.64],
    [0.37, 0.62, 0.72],
    [0.75, 0.55, 0.85]
  ]
].map((row) => row.map((rgb) => new Color(...rgb)));
var trousers = [
  [1.87, 1.04, 0.48],
  [0.96, 1.04, 1.14],
  [0.254, 0.324, 0.484],
  [3.02, 2.19, 1.04],
  [0.223, 0.196, 0.181],
  [1.54, 1.73, 1.81],
  [0.7, 0.87, 0.34],
  [0.83, 0.49, 0.295]
].map((rgb) => new Color(...rgb));
var shoes = [6902597, 9865074, 12564385, 4801604, 8152404, 7106674, 4668210, 9268304];
var footwear = [
  [8806727, 6833970, 9859154, 6574914, 5258802, 10647374, 6639166, 10449227],
  [5858926, 8095620, 12039593, 7108746, 5592409, 6977398, 9663858, 4938086],
  [5856336, 5593441, 9471608, 8804436, 4214114, 5589316, 6643290, 5527388],
  [5785659, 4800578, 6571830, 6109233, 7491389, 5785923, 4472380, 7755849]
];
var gloveDyes = [
  [1.04, 1.19, 1.43],
  [0.66, 1.27, 2.58],
  [1.1, 1.24, 1.41],
  [0.36, 0.93, 1.97],
  [1.01, 0.74, 0.62],
  [1.51, 1.98, 2.3],
  [0.43, 0.79, 0.89],
  [0.91, 1.44, 1.65]
].map((rgb) => new Color(...rgb));
var ochre = [[1.12, 0.384, 0.123], [2.6, 0.733, 0.213], [1, 0.648, 0.169], [2.22, 0.69, 0.176]].map((rgb) => new Color(...rgb));
var contrast = [
  [[0.089, 0.146, 0.246], [0.966, 1.025, 0.949], [0.091, 0.288, 0.231], [0.382, 0.58, 0.784]],
  [[0.39, 0.515, 0.726], [2.08, 2.09, 1.98], [0.538, 0.983, 0.811], [1.145, 1.586, 1.9]],
  [[0.26, 0.44, 0.737], [2.07, 1.89, 1.57], [0.434, 0.809, 0.721], [0.848, 1.185, 1.46]],
  [[0.241, 0.389, 0.698], [1.27, 1.77, 2.41], [0.257, 0.873, 0.648], [2.67, 2.42, 2.06]]
].map((row) => row.map((rgb) => new Color(...rgb)));
var looks = /* @__PURE__ */ new WeakMap();
function costume(a, previous = null) {
  const runner = a.kind === "sprinter";
  if (a.kind !== "walker" && !runner || a.boss) return null;
  const old = looks.get(a);
  if (old && old.runner === runner && old.outfit === a.outfit && old.style === a.style && old.build === a.build && old.coat === a.coat) return old;
  let h = Math.imul((a.style * 4294967296 | 0) ^ a.coat, 2146121005) ^ (a.build * 16777216 | 0);
  h = Math.imul(h ^ h >>> 16, 2221713035);
  h ^= h >>> 16;
  const outfit = a.outfit, original = a.coat === 16777215;
  const amber = runner && a.coat === 16758348 && outfit === 2;
  let id = amber ? h >>> 11 & 3 : outfit;
  if (amber && previous) {
    const step = h & 4096 ? 1 : 3;
    while (id === previous.id || id === previous.lastId) id = id + step & 3;
  }
  const dye = original ? 0 : h & 7, cut = (h >>> 3 & 255) / 255, wear = 0.04 + 0.95 * (h >>> 11 & 255) / 255;
  const trim = Math.imul(h ^ h >>> 15, 668265261) >>> 0;
  let panel = amber ? trim % 5 : !runner && !original ? [0, 0, 0, 0, 5, 5, 6, 7][trim & 7] : 0;
  if (amber && previous) {
    const step = 1 + (trim >>> 5 & 3);
    while (panel === previous.panel || panel === previous.lastPanel) panel = (panel + step) % 5;
  }
  const intact = amber ? panel !== 0 || id !== 2 && (h >>> 19 & 3) !== 0 : !runner && !original && dye !== 0 && (h >>> 19 & 3) !== 0;
  let shade = runner ? a.coat : swatches[id][dye];
  if (amber) {
    const fade = (h >>> 16 & 31) / 31;
    const sun = (h >>> 14 & 3) / 3;
    shade = ochre[id].clone().multiplyScalar(0.67 + 0.48 * fade + 0.12 * sun);
    shade.g *= 0.64 + 0.48 * sun + 0.11 * fade;
    shade.b *= 0.72 + 1.22 * sun + 0.54 * fade;
    if (panel === 1 || panel === 2 || panel === 4) shade = contrast[id][trim >>> 28 & 3];
  }
  const shorts = !original && (trim >>> 11 & 15) < [6, 1, 4, 2][id] ? h >>> 30 & 1 ? 1 : -1 : 0;
  const skinSeed = Math.imul(Math.round(1e3 * a.style) + 1024 * Math.round(1e3 * a.build), 1974149543);
  const hat = skinSeed >>> 19 & 15;
  const cap = Math.imul(skinSeed ^ skinSeed >>> 16, 73244475) >>> 0;
  const pick2 = skinSeed >>> 13 & 7;
  const pair = runner ? [1, 1, 2, 1, 0, 1, 2, 2][pick2] : [0, 1, 0, 3, 1, 1, 2, 3][pick2];
  const last = original ? 0 : -(1 + pair + (shorts ? 0 : 4) + ((skinSeed >>> 5 & 7) + 0.5) / 8);
  const fitCut = original ? 0.46 : panel === 3 ? 0.55 + 0.43 * cut : panel === 2 ? 0.04 + 0.4 * cut : cut;
  const set = {
    id,
    outfit,
    runner,
    shorts,
    figure: physique(a, fitCut),
    canvas: last,
    panel,
    style: a.style,
    build: a.build,
    coat: a.coat,
    shade,
    lastPanel: previous?.panel,
    lastId: previous?.id,
    pigment: original ? 1 : 0.86 + 0.239 * (skinSeed >>> 24) / 255,
    hat: original ? 0 : hat === 3 || hat === 14 ? 1 : hat === 9 ? 2 : 0,
    thread: cap >>> 29,
    capTilt: (cap >>> 21 & 255) / 255 - 0.5,
    pants: original ? a.pants : trousers[h >>> 21 & 7],
    shoes: original ? shoes[h >>> 24 & 7] : footwear[pair][skinSeed >>> 8 & 7],
    gloves: gloveDyes[original ? 0 : h >>> 15 & 7],
    ease: original ? 0 : ((h >>> 27 & 7) - 3.5) * 0.019,
    cut: fitCut,
    wear: intact ? -wear : wear
  };
  set.wearer = a;
  looks.set(a, set);
  return set;
}
function pack(x, n) {
  return Math.round(Math.max(-1, Math.min(1, x)) * n) + n + 1;
}
function clothPose(set) {
  const a = set.wearer, g = a?.gait;
  let swing = 0, turn4 = 0, pull = 0;
  if (g && !a.entry && !a.ragdoll && !a.split) {
    const fade = Math.max(0, 1 - 6 * (a.dead || 0));
    const speed = (g.coast ?? g.walk ?? 0) * fade, run = g.effort ?? g.run ?? 0;
    if (set.id === 1) {
      swing = speed * (0.52 + 0.48 * run) * Math.sin((g.phase ?? 0) - 1.06 + 0.31 * set.wear);
      turn4 = fade * (0.93 * (g.trail ?? 0) + 0.34 * (g.bank ?? 0));
      pull = (0.36 + 0.64 * run) * speed - 3.1 * fade * (g.absorb ?? 0);
    } else {
      const phase = g.balance?.phase ?? g.stride?.phase ?? g.phase ?? 0;
      const drop = set.id === 0 ? 0.68 : set.id === 2 ? 0.84 : 1.12;
      swing = speed * (0.56 + 0.44 * run) * Math.sin(phase - drop - 0.26 * set.cut) - 0.62 * fade * (g.trail ?? 0);
    }
  }
  const age = Math.round((Math.abs(set.wear) - 0.04) * (255 / 0.95));
  const word2 = age * 65536 + (set.id === 1 ? pack(pull, 15) * 2048 + pack(turn4, 15) * 64 : 0) + pack(swing, 31);
  return Math.sign(set.wear) * word2 / 16777216;
}
function dress(mesh, set, arm = false, bend = 0) {
  const flex2 = mesh.geometry.attributes.elbowFlex;
  if (set) {
    const fit2 = arm ? 16 * (32 + set.figure.arm) : 0;
    const cut = arm ? set.cut : Math.round(set.cut * 1024) / 1024;
    flex2.setXYZW(
      mesh.count,
      arm ? bend : set.figure.contour,
      fit2 + cut + 2 * set.panel,
      (arm ? -1 : 1) * (1 + set.id),
      arm ? set.wear : clothPose(set)
    );
  } else flex2.setXYZW(mesh.count, bend, 0, 0, 0);
}

// base/src/likeness.js
var sat = (t) => Math.min(1, Math.max(0, t));
var ramp = (t) => {
  t = sat(t);
  return t * t * (3 - 2 * t);
};
function eligible(a) {
  return !a.boss && (a.kind === "walker" || a.kind === "sprinter" && a.build === 0.14 || a.kind === "crawler" && a.build === 0.31 || a.kind === "bloater" && a.build === 1);
}
var mm = (v) => Math.round(v * 1e3) / 1e3;
function traits(a, number) {
  const kind = a.kind, face = number - 1 & 3, trial = number - 1 >> 2;
  const style = mm(a.style), mass = mm(a.build);
  let bits = portraitSeed(mm(a.scale), style) ^ a.pants ^ Math.imul(trial, 2246822507);
  bits = Math.imul(bits ^ bits >>> 16, 2146121005) + 1663821227 | 0;
  const u = (bits >>> 0) / 4294967296;
  const build = kind === "walker" ? mass : kind === "sprinter" ? 0.012 + 0.454 * u : kind === "crawler" ? 0.16 + 0.32 * u : 0.81 + 0.19 * u;
  const fit2 = trial ? (Math.imul(bits ^ bits >>> 15, 2221713035) >>> 0) / 4294967296 : style;
  const h = portraitSeed(build, fit2), bite = jawSeed(h, face);
  return {
    number,
    kind,
    face,
    build,
    fit: fit2,
    hair: hairForm(h),
    grey: (h >>> 19 & 255) / 255,
    jaw: ramp(((bite >>> 24) / 255 - 0.216) / 0.596),
    wound: makeupKey(bite),
    beard: h >>> 27 & 3,
    frame: (h & 255) / 127.5 - 1,
    flesh: (h >>> 8 & 255) / 127.5 - 1,
    mass: kind === "walker" ? mass : u
  };
}
function choose(a, recent) {
  const seed = portraitSeed(mm(a.scale), mm(a.style)) ^ a.pants;
  let face = a.face, cost = Infinity;
  for (let f = 0; f < 4; f++) {
    let score = (seed >>> f * 6 & 63) / 64 - 0.55 * (f === a.face), rank = 0;
    for (let j = 0; j < recent.length; j++) {
      const b = recent[j], same = b.kind === a.kind;
      if (b.face === f) {
        score += j === 0 ? 16 : j === 1 ? 3.2 : j === 2 ? 1.48 : 0.52 * (1 - j / 13);
        if (same) score += rank < 2 ? 32 : rank === 2 ? 2.4 : 0.27;
      }
      if (same) rank++;
    }
    if (score < cost) {
      cost = score;
      face = f;
    }
  }
  let best;
  cost = Infinity;
  for (let t = 0; t < 32; t++) {
    const p = traits(a, 1 + face + 4 * t);
    let score = 0;
    for (let j = 0; j < recent.length; j++) {
      const b = recent[j], repeat = b.face === face;
      const cut = p.hair === b.hair, outline2 = p.hair < 2 === b.hair < 2;
      const mouth = Math.max(0, 1 - Math.abs(p.jaw - b.jaw) * 1.66);
      const jaw = Math.max(0, 1 - Math.abs(p.frame - b.frame));
      const cheek = Math.max(0, 1 - Math.abs(p.flesh - b.flesh));
      const marks = p.wound === b.wound;
      if (repeat) {
        score += (14 * cut + 5.8 * outline2 + 6 * marks + 3 * mouth + 2.8 * jaw + 2.4 * cheek + 1.6 * (p.beard === b.beard) + 1.7 * Math.max(0, 1 - Math.abs(p.grey - b.grey) * 2)) * (1 - 0.056 * j);
      }
      if (j < 3) {
        const mass = Math.max(0, 1 - Math.abs(p.mass - b.mass) * 3);
        score += (2.1 * cut + 0.86 * outline2 + 0.9 * mouth + 0.37 * jaw + 0.26 * cheek + 0.49 * marks + (a.kind === b.kind ? 1.23 * mass : 0)) * (1 - j * 0.31);
      }
    }
    if (score < cost) {
      cost = score;
      best = p;
    }
    if (!score) break;
  }
  return best;
}
function fitUniform(book, cast, i) {
  const a = cast[i], saved = book.get(a);
  if (!eligible(a) || a.coat === 16777215) {
    if (saved) book.delete(a);
    return;
  }
  if (saved && saved.number === a.portrait && saved.kind === a.kind && saved.source === a.face && saved.style === a.style && saved.original === a.build && saved.scale === a.scale && saved.pants === a.pants) return saved;
  let entry;
  if (a.portrait) entry = traits(a, a.portrait);
  else {
    const recent = [];
    for (let j = i - 1; j >= 0 && recent.length < 12; j--) {
      const p = book.get(cast[j]);
      if (p) recent.push(p);
    }
    entry = choose(a, recent);
  }
  entry.number = a.portrait;
  entry.source = a.face;
  entry.style = a.style;
  entry.original = a.build;
  entry.scale = a.scale;
  entry.pants = a.pants;
  book.set(a, entry);
  return entry;
}
function portraitSeed(build, style) {
  let h = Math.imul((build * 16777216 | 0) ^ (style * 4294967296 | 0), 2654435761);
  h = Math.imul(h ^ h >>> 16, 2246822507);
  return h ^ h >>> 13;
}
function hairForm(h) {
  const cut = h >>> 16 & 7;
  return cut < 3 ? 0 : cut < 5 ? 1 : cut < 7 ? 2 : 3;
}
function jawSeed(h, face) {
  return Math.imul(h ^ h >>> 16 ^ Math.imul(face - 2, 2654435761), 668265261);
}
function makeupKey(bite) {
  const mark = Math.imul(bite ^ bite >>> 16, 2146121005) >>> 28;
  return mark < 4 ? 0 : mark < 10 ? mark - 2 : mark < 14 ? 8 : mark - 4;
}
function fitPortrait(mesh, build, style, lag = 0, breath = 0, step = 0, press = 0, attack = 0, settle = 0, face = 0, follow = 0, hat = 0, reflex = 0, run = 0, time = 0, walk = 0, watch = 0, alert = 0) {
  const h = portraitSeed(build, style);
  const frame = (h & 255) / 127.5 - 1, mood = (h >>> 8 & 255) / 127.5 - 1;
  const cut = h >>> 16 & 7, form = hairForm(h);
  const length = cut < 3 ? 0.024 * cut : cut < 5 ? 0.72 : 0.92 + 0.04 * (cut - 5);
  const tone = (h >>> 19 & 255) / 256;
  const bite = jawSeed(h, face), mark = makeupKey(bite);
  const alt = mark ? 1 + (mark & 1) : 0, regionCode = mark >>> 1;
  const tension = Math.imul(h ^ h >>> 16, 3266489909) >>> 28;
  const pattern = (h >>> 27) + 32 * alt + 128 * tension + 2048 * regionCode;
  mesh.geometry.attributes.portraitFit.setXYZW(mesh.count, frame, mood, hat ? -hat : form * 2 + length, pattern + tone);
  const rest2 = (bite >>> 24) / 255, side3 = (bite >>> 16 & 255) / 127.5 - 1;
  const cover = (bite >>> 8 & 255) / 255;
  const voice = Math.imul(bite ^ bite >>> 12, 2246822507);
  const pace = (voice & 255) / 255, offset2 = (voice >>> 8 & 255) / 255;
  const lock = (voice >>> 16 & 255) / 255, startle = (voice >>> 24) / 255;
  const loose = ramp((rest2 - 0.19) / 0.65), grit = ramp((lock - 0.31) / 0.56);
  const sideBias = side3 / (0.26 + Math.abs(side3));
  const pull = side3 < 0 ? -1 : 1;
  const lead2 = attack + (0.21 + 0.65 * lock) * (press - attack);
  const release = follow * (0.32 + 0.68 * follow);
  const span = 1.34 + 0.78 * pace + 0.24 * cover;
  const at = time / span + offset2, beat = Math.floor(at);
  const accent = Math.imul(voice + beat, 2654435761) >>> 0;
  const age = (at - beat) * span - 0.113 - 0.169 * (accent >>> 7 & 255) / 255;
  const push = 0.144 + 0.129 * cover, hang = 0.091 + 0.297 * (accent >>> 15 & 255) / 255;
  const peak = push + hang, fade = 0.231 + 0.126 * rest2;
  const catchAir = ramp((age + 0.087) / push) * ramp((peak + 0.101 - age) / 0.277);
  const drawAir = ramp(age / push) * ramp((peak + fade - age) / fade);
  const trail = ramp((age - 0.094) / push) * ramp((peak + fade + 0.146 - age) / (fade + 0.046));
  const strength = 0.44 + 0.56 * (accent >>> 23 & 255) / 255;
  const hitch = accent & 1 ? ramp((age - peak + 0.032) / 0.109) * ramp((peak + 0.272 - age) / 0.184) : 0;
  const weight = 0.5 + 0.5 * lag;
  const effort = lead2 * (1 - (0.27 + 0.56 * grit) * release);
  const lift2 = catchAir * strength;
  const exhale = trail * strength;
  const intake = drawAir * strength;
  const slack = loose * (1 - grit) * (1 - 0.64 * pace) * (1 - 0.77 * loose ** 5);
  const catchLip = slack * lift2 * (1 - 0.969 * trail);
  const fall = ramp((age - 0.057) / (0.166 + 0.58 * push)) * ramp((peak + fade + 0.108 - age) / (fade + 0.134));
  const releaseJaw = slack * (0.474 * strength * fall - 0.119 * weight) - 0.282 * catchLip;
  const looseJaw = loose * (0.331 + 0.276 * weight + 0.143 * intake) + releaseJaw;
  const breathGap = (0.105 + 0.176 * pace) * intake + 0.041 * weight + 0.019 * (1 + step) * walk;
  const restGap = (0.012 + looseJaw + breathGap) * (1 - 0.47 * grit);
  const cry = 0.26 + 0.39 * loose + 0.21 * (1 - lock) + 0.114 * weight + 0.082 * intake;
  const brace2 = effort * grit;
  const voiceGap = restGap + effort * (cry * (1 - 0.957 * grit) - restGap) * (0.74 - 0.19 * startle);
  const carry = release * (0.035 + 0.235 * loose + 0.147 * (1 - grit) + 0.101 * exhale);
  const swing = voiceGap * (1 - 0.22 * release) + carry * (1 - voiceGap);
  const period = 1.38 + 0.61 * rest2 + 0.47 * cover;
  const clock = time + period * (0.5 + 0.5 * mood), cycle = Math.floor(clock / period);
  const bits = Math.imul(bite + cycle, 2654435761) >>> 0;
  const when = clock - cycle * period - 0.13 - 0.34 * (bits >>> 13 & 255) / 255;
  const duration = 0.18 + 0.339 * (bits >>> 5 & 255) / 255;
  const focus = watch * (0.52 + 0.48 * startle) * (1 - (0.23 + 0.54 * lock) * release);
  const track = watch * (1 - settle);
  const uncoil = track * follow * (0.31 + 0.69 * lock) * (0.52 + 0.48 * follow);
  const check = track * ramp(when / 0.061) * ramp((0.123 + 0.118 * cover - when) / 0.082);
  const response = Math.imul(voice, 668265261);
  const knit = ramp((0.86 - (response & 255) / 255) / 0.69);
  const recoilBrow = ramp(((response >>> 16 & 255) / 255 - 0.13) / 0.76);
  const beatAge = age + 0.087 - 0.16 * recoilBrow;
  const gather = ramp(beatAge / 0.212) * ramp((peak + 0.281 - beatAge) / 0.25);
  const bear = knit * (0.76 + 0.24 * grit);
  const survey = (1 - bear) * track;
  const frown = 0.148 + 0.095 * bear + 0.247 * gather + 0.24 * check + 0.17 * hitch + track * bear * (0.15 + 0.28 * effort) + alert * (0.46 * bear - 0.095) + 0.24 * lift2 * (0.52 - startle) - 0.172 * exhale - 0.266 * uncoil;
  const strain = sat(frown + survey * (0.17 * release + 0.21 * effort - 0.113) + 0.095 * breath) * (1 - settle);
  const scan = (1 - settle) * (1 - 0.89 * lead2) * (1 - 0.89 * focus);
  const look = (bits >>> 31 ? 1 : -1) * (0.49 + 0.51 * (bits >>> 21 & 127) / 127) * scan * ramp(when / 0.073) * ramp((duration + 0.12 - when) / 0.103) + pull * check * (0.24 + 0.21 * startle) * (1 - 0.73 * lead2);
  const pause = scan * (1 - 0.67 * follow) * ramp((when - 0.016) / 0.21) * ramp((duration + 0.245 - when) / 0.257);
  const returnTime = when - duration;
  const blinkBack = (bits & 3) < 2 ? walk * scan * ramp((returnTime + 0.065) / 0.076) * ramp((0.174 - returnTime) / 0.14) : 0;
  const recoil = (at - beat) * span - 0.13 - (span - 0.689) * (accent >>> 3 & 255) / 255;
  const flinch = ramp(recoil / 0.126) * ramp((0.381 - recoil) / 0.179) * (0.28 + 0.4 * lead2 + 0.32 * walk);
  const squint = 0.056 * brace2 + (0.082 + 0.15 * grit) * hitch + (0.137 + 0.087 * grit) * flinch;
  const squeeze = track * (0.21 + 0.41 * lock) * ramp((returnTime + 0.051) / 0.071) * ramp((0.171 - returnTime) / 0.143) * (1 - 0.86 * lead2) + 0.39 * uncoil * (1 - follow);
  const blink = Math.max(blinkBack, reflex, squeeze, squint * (1 - 0.37 * focus)) * (1 - settle);
  const draw = lift2 * (0.44 + 0.39 * lock) + hitch * (0.33 + 0.21 * startle);
  const hold = effort * (0.51 + 0.36 * cover) + release * (0.15 + 0.19 * grit);
  const tensionMouth = sat(0.056 + 0.154 * lock + 0.079 * run + 0.248 * draw + 0.56 * hold + 0.217 * brace2 + 0.22 * flinch + 0.079 * (breath - lag) - 0.17 * pause + 0.138 * strain + 0.147 * alert * grit - 0.083 * focus * (1 - grit) - 0.46 * uncoil) * (1 - settle);
  const cheekDrive = sat(0.059 + 0.28 * grit + 0.133 * run + (0.51 - 0.23 * startle) * lift2 + (0.44 + 0.105 * grit) * hold + 0.149 * hitch + 0.174 * flinch + 0.123 * blink + 0.14 * breath - 0.228 * pause - 0.178 * slack * exhale + 0.124 * strain + 0.155 * alert * (1 - startle) - 0.082 * focus * (1 - 0.6 * brace2) - 0.35 * uncoil) * (1 - settle);
  const pullSide = sideBias * (0.31 + 0.194 * cover + 0.23 * draw + 0.225 * effort + 0.158 * brace2);
  const curl2 = pull * ((0.07 + 0.224 * grit) * lift2 + 0.204 * hitch + 0.204 * flinch - 0.126 * exhale + 0.086 * (breath - lag));
  const hook = Math.max(-0.974, Math.min(0.974, pullSide + curl2 + 0.069 * step + 0.126 * look + pull * (0.18 * alert - 0.165 * check + 0.079 * strain - 0.12 * track * exhale - 0.33 * uncoil))) * (1 - settle);
  const roll = sat(0.137 + 0.51 * cover + 0.309 * (1 - swing) + 0.203 * brace2 - 0.22 * effort - 0.237 * lift2 - 0.176 * hitch - 0.19 * flinch + 0.093 * exhale - 0.102 * run + 0.861 * catchLip);
  let gap = sat(swing + 0.041 * (exhale - lift2) + 0.18 * pause * (0.36 - 0.31 * loose - swing));
  const biting = ramp((lead2 - 0.15) / 0.77);
  const clampLate = ramp((startle - 0.51) / 0.39);
  const catchLow = (1 - loose) * ramp((0.67 - weight) / 0.53);
  const holdTeeth = ramp((0.73 - pace) / 0.41) * clampLate;
  const shut = sat((1 - 0.78 * grit) * (0.97 * biting * catchLow + 0.73 * release * (1 - loose) + clampLate * (0.86 * release + 0.65 * lead2 * trail + 0.58 * lift2 * (1 - fall)) + holdTeeth * (0.79 * intake + 0.67 * biting)));
  gap = sat(gap * (1 - 0.96 * shut) + uncoil * (0.36 - 0.38 * gap) + alert * (0.285 * (1 - grit) - 0.37 * grit * gap) + track * (0.157 * fall * (1 - pace) - 0.203 * hitch * gap - 0.16 * lift2 * grit * gap));
  const active = (1 - settle) * ramp(time / 0.34);
  const coverTeeth = ramp((cover - 0.22) / 0.34);
  const clench = ramp((lock - 0.38) / 0.38);
  const braceJaw = ramp((lead2 - 0.21 - 0.34 * offset2) / 0.43) * (1 - release);
  const interrupt = ramp((age - 0.33 * push) / (0.13 + 0.2 * hang)) * ramp((peak + 0.25 - age) / 0.21);
  const quiet = ramp((0.61 - rest2) / 0.45) * (1 - 0.86 * lift2);
  const arrest = alert * (1 - 0.74 * startle) + check * (0.35 + 0.45 * grit);
  const biteThrough = ramp((startle - 0.59) / 0.34) * ramp((lead2 - 0.19) / 0.62);
  const ease6 = ramp((0.74 - 0.46 * startle - age) / 0.29) * ramp((age + 0.09) / 0.19);
  const close = sat(quiet * (0.48 + 0.32 * cover) * (0.57 + 0.43 * coverTeeth) * (1 - 0.64 * ease6) + 0.47 * interrupt * (1 - 0.7 * loose) + coverTeeth * (1.04 * clench * braceJaw + 0.48 * arrest + 0.37 * shut) + 0.49 * pause + 0.24 * release * (1 - startle) - 0.73 * lift2 - 0.56 * uncoil - 0.94 * biteThrough);
  const pant = (1 - grit) * (0.093 * loose + 0.905 * run * (0.46 + 0.54 * track));
  const parting = ramp((age + 0.039) / (0.12 + 0.087 * cover)) * ramp((peak + 0.487 - age) / 0.31);
  const seal = ramp((close - 0.163) / 0.693) * active * (1 - pant * parting);
  const holdBack = (0.26 + 0.74 * coverTeeth) * seal;
  const idle = (1 - 0.84 * gather) * (1 - 0.89 * lead2) * (1 - 0.73 * alert);
  const unseat = ramp((age - 0.032) / 0.184) * ramp((peak + 0.34 - age) / 0.236);
  const open = fall * (0.046 + 0.138 * loose) * (1 - grit) + release * (0.092 + 0.128 * startle) + unseat * (0.176 + 0.12 * recoilBrow) * (1 - 0.96 * braceJaw * coverTeeth) + 0.148 * effort * grit * grit * (1 - coverTeeth);
  const setJaw = active * (1 - loose) * braceJaw * (1 - biteThrough);
  gap = sat(gap * (1 - 0.39 * idle) + open * active - 0.157 * coverTeeth * setJaw);
  gap += active * (1 - gap) * pant * parting * (0.246 + 0.239 * effort + 0.197 * unseat) * (1 - 0.68 * shut);
  gap += active * (1 - gap) * loose * (1 - grit) * (0.14 + 0.22 * track + 0.18 * effort);
  gap += seal * (5e-3 + 0.021 * rest2 - gap);
  const tighten = tensionMouth * (1 - (0.88 - 0.51 * brace2) * holdBack) * (1 - 0.58 * idle);
  const cheek = cheekDrive * (1 - (0.71 - 0.391 * brace2) * holdBack - 0.25 * idle) + 0.081 * holdBack;
  const corner2 = hook * (1 - (0.67 - 0.34 * brace2) * seal) * (1 - 0.63 * idle);
  const lip = roll + seal * (0.63 - 0.19 * grit - roll);
  const tug = sat(0.08 + 0.166 * cover + 0.576 * lift2 + 0.376 * hitch + 0.34 * effort + 0.248 * shut + 0.24 * flinch - 0.42 * release - 0.17 * exhale);
  const returnPull = sat(0.083 + 0.11 * grit + 0.55 * release + 0.36 * exhale + 0.14 * weight - 0.17 * effort);
  const farSide = sat(returnPull + 0.14 * check + 0.18 * uncoil) * active * (1 - 0.91 * seal);
  const nearSide = sat(tug + 0.26 * alert + 0.15 * strain - 0.46 * uncoil) * active * (1 - 0.82 * seal - 0.16 * idle);
  if (time < 0.34) {
    const vent = ramp(0.38 + 0.37 * lag + 0.29 * breath + 0.075 * step);
    const restPose = 0.019 + 0.138 * loose + (0.23 + 0.067 * rest2) * vent;
    const opened = restPose + lead2 * (0.931 + 0.069 * loose - restPose);
    const direct = opened + release * (0.028 + 0.048 * rest2 - opened);
    gap += ramp(1 - time / 0.34) * (direct - gap);
  }
  const drop = gap + settle * (0.148 + 0.224 * rest2 - gap);
  const lids = Math.round(63 * blink) + 64 * Math.round(7 * settle);
  const free = face === 1 ? 1.81 : face === 3 ? 1.94 : face === 2 ? 1.01 : 1.23;
  const keys = Math.round(127 * cheek) + 128 * Math.round(63 + 63 * look);
  const left = pull < 0 ? nearSide : farSide, right3 = pull < 0 ? farSide : nearSide;
  const lips = (128 * Math.round(127 * left) + Math.round(127 * right3)) / 16384;
  const hinge2 = Math.max(-1024, Math.round(1024 * (-1 + free * drop + 0.12 * settle) - lips));
  const jaw = (hinge2 + lips) / 1024;
  const mouth = 16 * Math.round(15 * lip) + Math.round(15 * seal);
  const effortCode = (32 * Math.round(63 * tighten) + Math.round(31 * strain)) / 2048;
  mesh.geometry.attributes.jawPose.setXYZW(
    mesh.count,
    jaw,
    (Math.round(512 * corner2) + keys / 16384) / 512,
    mouth / 256,
    (bite & 15) + 16 * lids + effortCode
  );
}
function fixEyes(mesh, matrix, point2, height, offset2 = 0) {
  const e = matrix.elements, x = point2[0] - e[12], y = height - e[13], z = point2[1] - e[14];
  const { jawPose, portraitFit } = mesh.geometry.attributes, i = mesh.count - 1;
  const d = x * x + y * y + z * z;
  if (d >= 60) {
    jawPose.setZ(i, jawPose.getZ(i) + 1 / 16777216);
    return;
  }
  const inv = 1 / Math.sqrt(Math.max(1e-3, d));
  const facing = (x * e[8] + y * e[9] + z * e[10]) * inv;
  const focus = 0.73 * portraitFit.getX(i) + 0.27 * portraitFit.getY(i);
  const attention = ramp((facing - 0.32) / 0.52) * ramp((46 + 12 * focus - d) / 38);
  const horizontal = Math.round(63 * sat(0.5 + 1.02 * ((x * e[0] + y * e[1] + z * e[2]) * inv + offset2)));
  const vertical = Math.round(63 * sat(0.5 - 1.85 * (x * e[4] + y * e[5] + z * e[6]) * inv));
  const gaze = horizontal + 64 * vertical + 4096 * Math.round(15 * attention);
  jawPose.setZ(i, jawPose.getZ(i) + (gaze || 1) / 16777216);
}

// base/src/scene.js
var clamp2 = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v));
var mix2 = (a, b, t) => a + (b - a) * t;
var V = (...a) => new Vector3(...a);

// base/src/stride.js
var { sin: sin2, cos: cos2, abs: abs2, min: min2, max: max2, sqrt: sqrt2 } = Math;
function ease(t) {
  t = clamp2(t);
  return t * t * (3 - 2 * t);
}
function boot() {
  return {
    x: 0,
    z: 0,
    yaw: 0,
    lift: 0,
    pitch: 0,
    swing: 0,
    fromX: 0,
    fromZ: 0,
    toX: 0,
    toZ: 0,
    ox: 0,
    oz: 0,
    startX: 0,
    startZ: 0,
    px: 0,
    pz: 0,
    vx: 0,
    vz: 0,
    clearance: 0,
    roll: 0
  };
}
function recover(b, shoe, other, k, state, g, m, c, s, dt, tx, tz) {
  const q = shoe.swing;
  const prevX = b.px - tx, prevZ = b.pz - tz;
  if (!b.swing) {
    b.startX = b.ox;
    b.startZ = b.oz;
  }
  const last = b.clearance, angle2 = b.roll;
  b.lift = shoe.lift;
  b.pitch = shoe.pitch;
  b.yaw = shoe.yaw;
  const drive2 = (1 - g.effort) * (1 - g.plant) * (1 - g.cut) * (1 - state.slow);
  const push = drive2 * (0.06 + 0.27 * shoe.fold + 0.05 * m.tension);
  if (b.pitch > 0) b.pitch += push * b.pitch;
  let trail = 0;
  if (q && g.walk) {
    const drag = k === m.bad ? state.drag : 0;
    const run = g.effort, room2 = 1 - 0.68 * g.plant;
    const arc = 16 * q * q * (1 - q) * (1 - q) * g.walk;
    const early = (1 - q) * 2 * arc, late = 2 * q * arc;
    const tuck = run * state.drive * room2;
    const carry = early * (0.048 + 0.073 * tuck - 0.027 * drag);
    const flick = run * (0.021 + 0.101 * state.drive - 0.026 * drag);
    const lift2 = max2(0.32 * shoe.lift, shoe.lift * (1 - 0.32 * drag - 0.23 * run) + early * flick + late * (8e-3 + 0.012 * state.drive) - arc * 9e-3 * drag);
    const extra = max2(0, lift2 - 0.262);
    b.lift = lift2 - extra * extra / (0.101 + extra);
    const clear = drive2 * arc * (0.012 + 0.02 * shoe.fold - 6e-3 * drag);
    b.lift += clear;
    b.pitch += drive2 * early * (0.09 + 0.068 * m.hang - 0.047 * drag);
    b.pitch += early * (0.22 * tuck - 0.14 * drag) + late * (0.16 * drag - 0.089 * state.drive);
    let lag = 0;
    if (run < 1) {
      const hang = ease((0.66 * m.hang + 0.34 * m.rest + 0.13 * drag - 0.17) / 0.63);
      const straight = ease((state.ahead - 0.3) / 0.22) * (1 - ease(abs2(g.bank) * 2 + abs2(state.side) * 2.7));
      lag = hang * (1 - run * run) * straight * (1 - state.slow) * late * ease((0.95 - q) / 0.26);
      b.lift += lag * 0.018;
      b.pitch += lag * 0.154;
    }
    let retract = 0;
    if (q > 0.45) {
      const span = ease((g.length - 0.84) / 0.83);
      const sweep2 = g.walk * room2 * clamp2(1 - 1.5 * state.slow) * (0.25 + 0.48 * run + 0.27 * span);
      const push2 = state.long * (0.56 + 0.44 * run);
      const t = max2(0, (q - 0.48) / 0.52), drop = 9.48 * t * t * t * (1 - t);
      b.lift += drop * sweep2 * (0.034 + 0.019 * m.spring + 0.013 * span - 4e-3 * drag - 0.021 * push2);
      const gather = sweep2 * ease((q - 0.45) / 0.33) * ease((1 - q) / 0.22);
      retract = gather * (0.045 + 0.035 * span + 0.029 * state.drive) * (1 - 0.51 * push2);
    }
    trail = retract + 0.168 * lag;
    const along = -carry * room2 - clear * (1.6 + 2.14 * m.hang) + late * (0.042 * state.drive + 0.026 * run - 0.038 * drag) * room2 - trail;
    const wide = k * arc * (1e-3 + 0.033 * drag - 0.026 * run);
    const release = 1 - ease(q / 0.42);
    let ox = b.startX * release + c * wide + s * along;
    let oz = b.startZ * release - s * wide + c * along;
    const mark = k < 0 ? g.left : g.right;
    const follow = 0.67 * arc * (1 - g.cut);
    ox += (mark.x - shoe.x - ox) * follow;
    oz += (mark.z - shoe.z - oz) * follow;
    const dx = shoe.x + ox - other.x, dz = shoe.z + oz - other.z;
    const ahead = abs2(s * dx + c * dz);
    const gap = k * (c * dx - s * dz);
    const close = 1 - ease((ahead - 0.148) / 0.173);
    const near = (1 - ease((b.lift - 0.074) / 0.145)) * (1 - ease((other.clearance - 5e-3) / 0.08) * ease(q / 0.34));
    const lane = k * (c * (shoe.x + ox) - s * (shoe.z + oz));
    const cross = clamp2(0.059 - lane, 0, 0.128);
    const avoid = clamp2(0.194 - gap, 0, min2(0.366, max2(0, 0.353 - lane))) * close * near;
    const steer2 = k * max2(cross * ease(q / 0.43) * room2, avoid);
    const over = clamp2((0.205 - gap) * 5) * close * arc;
    b.lift += 0.149 * over * (1 - ease((b.lift - 0.112) / 0.151));
    if (b.swing) {
      const smooth2 = Math.exp(-dt * 55) * ease(q / 0.18) * (1 - ease((q - 0.54) / 0.34));
      b.lift += (last - b.lift) * smooth2;
      b.pitch += (angle2 - b.pitch) * smooth2;
    }
    ox += c * steer2;
    oz -= s * steer2;
    const ax = ox - b.ox, az = oz - b.oz;
    const free = 1 - ease((close * near - 0.09) / 0.67);
    const limit = dt * min2(
      2.6 + 0.71 * run + 1.74 * over + 1.18 * free,
      106 * b.lift + (1.31 + 2.73 * free) * ease((1 - q) * 6) * g.walk
    );
    const length = ax * ax + az * az;
    const reach2 = length > limit * limit ? limit / sqrt2(length) : 1;
    b.ox += ax * reach2;
    b.oz += az * reach2;
    if (b.swing && q > 0.21) {
      const x2 = shoe.x + b.ox - prevX, z2 = shoe.z + b.oz - prevZ;
      const vx = b.vx * dt, vz = b.vz * dt;
      const dx2 = x2 - vx, dz2 = z2 - vz;
      const delta2 = dx2 * dx2 + dz2 * dz2, limit2 = dt * dt * (49 + 42 * run);
      if (delta2 > limit2 * limit2) {
        const soften = (1 - limit2 / sqrt2(delta2)) * (0.49 + 0.22 * state.slow) * ease((q - 0.21) / 0.22);
        const damp2 = 0.31 * state.slow * ease((q - 0.42) / 0.28);
        b.ox -= soften * (dx2 + vx * damp2);
        b.oz -= soften * (dz2 + vz * damp2);
      }
    }
    const x = shoe.x + b.ox, z = shoe.z + b.oz, r = x * x + z * z;
    const range = 0.458 + 0.093 * arc;
    if (r > range * range) {
      const tighten = (1 - range / sqrt2(r)) * ease(q / 0.28) * ease(b.lift / 0.054);
      b.ox -= x * tighten;
      b.oz -= z * tighten;
    }
  }
  b.vx = q && b.swing ? (shoe.x + b.ox - prevX) / dt : 0;
  b.vz = q && b.swing ? (shoe.z + b.oz - prevZ) / dt : 0;
  b.clearance = b.lift;
  b.roll = b.pitch;
  b.swing = q;
  b.px = b.x = shoe.x + b.ox;
  b.pz = b.z = shoe.z + b.oz;
  b.fromX = shoe.fromX + b.startX;
  b.fromZ = shoe.fromZ + b.startZ;
  b.toX = shoe.toX + b.ox + s * trail;
  b.toZ = shoe.toZ + b.oz + c * trail;
}
function passAnkle(boot2, k, b, g, m, c, s) {
  const q = boot2.swing;
  const arc = ease((q - 0.15) / 0.33) * ease((0.91 - q) / 0.32) * ease((boot2.lift - 0.039) / 0.142);
  const free = arc * g.walk * (1 - g.plant) * (1 - 0.65 * g.cut) * (1 - ease((g.drive - 0.61) / 0.26));
  const x = k * (c * boot2.x - s * boot2.z);
  const out = k * free * clamp2(0.156 + 0.037 * m.twist - x, 0, 0.11);
  const back = free * (0.035 + 0.036 * b.drive + 0.016 * m.hang) * ease((s * boot2.x + c * boot2.z + 0.5) / 0.37);
  boot2.x += c * out - s * back;
  boot2.z -= s * out + c * back;
  const hurry = ease((g.coast - 0.61) / 0.35) * ease((b.ahead - 0.23) / 0.47) * g.walk;
  const drive2 = 0.32 + 0.19 * m.tension + 0.49 * g.drive;
  const take = hurry * ease((q - 0.11) / 0.35) * ease((0.86 - q) / 0.38) * (1 - 0.71 * g.plant) * drive2;
  if (take) {
    const rear = s * boot2.x + c * boot2.z;
    const heel = take * ease((rear + 0.53) / 0.39);
    const kick = heel * (0.166 + 0.044 * m.hang + 0.046 * g.drive);
    boot2.x -= s * kick;
    boot2.z -= c * kick;
    boot2.lift += take * (0.024 + 0.091 * ease((0.304 - boot2.lift) / 0.27));
    boot2.pitch += take * clamp2(0.815 - boot2.pitch, 0, 0.45);
  }
}
function transfer(g, m, dt, dx, dz, marks) {
  const b = g.balance ??= {
    left: boot(),
    right: boot(),
    steps: 0,
    phase: 0,
    drive: ease((m.stride + 0.22 * m.spring - 0.18) / 0.88),
    drag: ease((m.limp + 0.17 * m.hang - 0.19) / 0.86),
    load: 0,
    shock: 0,
    trunk: 0,
    slow: 0,
    side: 0,
    ahead: 0,
    long: 0,
    press: 0,
    collect: 0,
    settle: 0
  };
  b.steps = marks.steps;
  b.phase = marks.phase;
  const c = cos2(g.yaw), s = sin2(g.yaw);
  b.slow += (ease((g.coast - g.motion) / 0.31) - b.slow) * (1 - Math.exp(-dt * 21));
  const catchUp = 1 - Math.exp(-dt * 9);
  const across3 = clamp2((c * dx - s * dz) / (dt * 2.65), -1, 1);
  const forward4 = clamp2((s * dx + c * dz) / (dt * 4.6), -1, 1);
  b.side += (across3 - b.side) * catchUp;
  b.ahead += (forward4 - b.ahead) * catchUp;
  const attempt = 0.5 + 0.5 * sin2(marks.phase * (0.27 + 0.082 * m.tempo) + m.offset);
  b.long += (attempt * attempt - b.long) * catchUp;
  b.press += (b.long - b.press) * (1 - Math.exp(-dt * (4 + 3 * m.hang)));
  b.collect += (marks.gather - b.collect) * catchUp;
  b.settle += (b.collect - b.settle) * catchUp;
  const l = b.left, r = b.right;
  l.x = marks.left.x + l.ox;
  l.z = marks.left.z + l.oz;
  r.x = marks.right.x + r.ox;
  r.z = marks.right.z + r.oz;
  if (marks.left.swing >= marks.right.swing) {
    recover(l, marks.left, r, -1, b, g, m, c, s, dt, dx, dz);
    recover(r, marks.right, l, 1, b, g, m, c, s, dt, dx, dz);
  } else {
    recover(r, marks.right, l, 1, b, g, m, c, s, dt, dx, dz);
    recover(l, marks.left, r, -1, b, g, m, c, s, dt, dx, dz);
  }
  if (l.swing) passAnkle(l, -1, b, g, m, c, s);
  if (r.swing) passAnkle(r, 1, b, g, m, c, s);
  const phase = sin2(marks.phase), through = -cos2(marks.phase);
  const run = g.effort, weight = clamp2((0.27 + 0.28 * run) * phase + (0.97 - 0.12 * run) * through, -1, 1);
  const impact = (0.965 - 0.174 * run) * phase + (0.26 + 0.37 * run) * through;
  const load = weight * (1.37 - 0.37 * weight * weight);
  const pressure2 = impact * impact * (1 + 0.34 * m.bad * b.drag * phase);
  const response = 1 - Math.exp(-dt * (41 + 11 * run));
  b.load += (load - b.load) * response;
  b.shock += (pressure2 - b.shock) * response;
  b.trunk += (b.shock - b.trunk) * (1 - Math.exp(-dt * (16 + 9 * m.spring)));
}
function shift(out, g, m, figure, left, right3, width, depth, walk, run, step, support, compression, launch, bank, weight, frame) {
  const b = g.balance;
  const drive2 = b?.drive ?? ease((m.stride + 0.22 * m.spring - 0.18) / 0.88);
  const drag = b?.drag ?? ease((m.limp + 0.17 * m.hang - 0.19) / 0.86);
  const load = b ? b.load * walk : support;
  const shock = b ? b.shock * walk : compression;
  const after = b ? b.trunk * walk : compression;
  const planted = (1 - run) * walk;
  const weak = m.bad * drag;
  const limp = drag * max2(0, load * m.bad);
  const sound = drag * max2(0, -load * m.bad);
  const speed = run * weight;
  const surge = b ? (b.long - 0.4) * walk : 0;
  const trailing = b ? (b.press - 0.4) * walk : 0;
  const slip = b ? b.side : 0;
  const stop = b ? b.slow * clamp2(b.ahead) : 0;
  const press = step * walk;
  const driveOff = clamp2(walk - shock);
  const leg = 0.043 * (drive2 - 0.48) + 0.018 * (m.spring - 0.5) - 0.054 * (figure.hip - 1);
  out.socket = 0.088 + frame * (0.086 * (figure.hip - 1) + 9e-3 * (m.twist - 0.5));
  out.length = 0.858 + frame * leg;
  out.ratio = frame * (4e-3 + 0.034 * (m.hang - 0.5) + 8e-3 * (drive2 - 0.5));
  const side3 = 0.5 + 0.5 * load;
  const across3 = (left[0] + side3 * (right3[0] - left[0])) * width;
  const front3 = (left[2] + side3 * (right3[2] - left[2])) * depth;
  const place = clamp2(across3, -0.14, 0.14);
  out.x = weight * ((0.19 - 0.083 * run) * place * walk - 0.016 * support + 9e-3 * load * planted + 0.012 * m.bad * limp - 0.021 * weak * walk - 0.018 * bank + 0.025 * slip + 0.022 * m.lead * surge);
  out.z = weight * (clamp2(front3, -0.27, 0.27) * (0.069 - 0.037 * run) * walk + (6e-3 + 0.012 * drive2) * driveOff - 9e-3 * shock - 0.011 * limp - 0.027 * launch + 0.036 * stop + 0.046 * surge);
  out.turn = weight * ((0.085 - 0.159 * drive2) * press + 0.098 * bank + 0.093 * weak * driveOff - 0.083 * load * drag + 0.197 * slip - 0.097 * m.lead * surge);
  out.roll = weight * ((0.031 + 0.064 * drag) * load - 0.037 * support - 0.077 * m.bad * limp - 0.048 * bank);
  out.up = leg * frame + weight * (0.013 * (drive2 - 0.5) + (-9e-3 + 0.012 * drive2) * driveOff - 0.016 * limp + 6e-3 * sound + 0.047 * (compression - shock) - 0.043 * abs2(bank) - 0.028 * launch - 0.018 * abs2(slip) - 0.037 * surge);
  out.chest = weight * (0.28 * leg + 9e-3 * driveOff - 0.013 * limp + 0.023 * (shock - after) - 0.045 * abs2(bank) - 0.019 * launch - 0.023 * abs2(slip) - 0.059 * trailing - 0.027 * stop);
  out.lean = weight * (0.019 * limp - 0.013 * sound + 0.024 * (shock - after) + 0.021 * drag * shock - 0.023 * walk + 0.032 * launch - 0.019 * abs2(bank) + 0.089 * trailing + 0.012 * stop) - speed * (0.049 * drive2 * driveOff + 0.037 * m.crook);
  out.sway = weight * (0.011 * load * (1 + drag) - 0.023 * weak * driveOff + 0.029 * bank + 0.017 * planted * weak + 0.034 * slip - 0.047 * trailing * m.lead);
  out.twist = weight * (0.085 * load * drive2 + 0.116 * weak * shock + 0.086 * bank - 0.065 * m.bad * limp + 0.23 * slip + 0.114 * trailing * m.lead);
  out.tilt = weight * (0.043 * load * (1 + drag) + 0.059 * m.bad * limp + 0.072 * bank + 0.094 * slip);
  if (b && walk) {
    const free = weight * walk * (1 - g.plant) * (1 - stop) * (1 - g.cut);
    const slow = free * (1 - run), fast = free * run;
    const stand = slow * (0.024 + 0.02 * (0.5 - m.spring) + 0.013 * m.crook + 5e-3 * drive2);
    out.up += stand * (0.39 + 0.57 * shock - 0.21 * limp) - slow * driveOff * load * load * (0.012 + 0.016 * drive2 + 0.014 * m.spring);
    out.chest += stand * (0.23 + 0.57 * after - 0.14 * limp) + slow * (0.014 * after - 6e-3);
    const land = fast * clamp2(0.89 * m.spring + 0.35 * drive2 + 0.27 * sound - 0.67 * m.crook);
    const quick = fast * (0.78 + 0.27 * ease((g.length - 0.92) / 0.69));
    out.z += land * (0.012 + 0.011 * step * step);
    out.up += quick * (0.034 * shock - 0.015) - land * (9e-3 + 0.013 * step * step);
    out.chest += quick * (0.049 * after + 0.012 * shock - 0.025) - land * (9e-3 + 4e-3 * after);
    out.x -= free * ((0.014 - 0.012 * run) * support + 9e-3 * load);
    out.sway -= free * ((0.052 - 0.034 * run) * support + 0.014 * press + (4e-3 + 0.016 * drag) * load);
  }
  if (g.cut) {
    const curve = g.curve * weight, force = g.cut * weight;
    const catchLoad = clamp2(-g.curve * load);
    out.x += curve * (0.042 - 0.071 * catchLoad);
    out.up -= force * (0.024 + 0.039 * shock + 0.016 * catchLoad);
    out.chest -= force * (0.025 + 0.043 * after);
    out.sway += curve * (0.057 + 0.032 * catchLoad);
    out.roll -= 0.068 * curve;
    const pump = sin2((b?.phase ?? g.phase) + 0.42 * m.twist) * walk;
    out.turn += 0.064 * curve + 0.184 * force * press;
    out.twist += 0.074 * curve - force * (0.282 * pump + 0.156 * bank + 0.062 * load);
    out.lean -= 0.028 * force;
  }
  return out;
}
function carryWeight(out, g, m, walk, run, acting, timer, narrow, blocked) {
  const b = g.balance;
  const reach2 = timer > 1.17 ? ease((timer - 1.225) / 0.16) : ease((1.17 - timer) / 0.139);
  const motion = min2(1, walk + 0.83 * g.absorb + 0.22 * abs2(g.bank));
  const free = acting * reach2 * motion;
  const ahead = min2(blocked[0], blocked[1]);
  const sides2 = min2(blocked[2], blocked[3]);
  const thread = free * ease((sides2 - 0.12) / 0.78) * (1 - ahead);
  const diff = b.left.clearance - b.right.clearance;
  const planted = diff / sqrt2(9e-3 + diff * diff);
  const load = 0.53 * planted + 0.47 * b.load;
  const weak = clamp2(load * m.bad) * b.drag;
  const brake = clamp2(0.57 * b.slow + 1.45 * g.absorb);
  const arc = 0.72 * g.bank + 0.28 * b.side;
  const enter = g.bank - g.trail;
  const press = clamp2(-load * arc);
  const room2 = free * (1 - 0.58 * narrow);
  const cross = (0.025 + 0.019 * (1 - run) + 0.011 * m.limp) * load - 0.033 * enter;
  out.x += room2 * cross;
  out.z += free * ((9e-3 + 0.013 * m.stride) * (1 - b.trunk) - 0.019 * brake);
  out.roll += free * (0.063 * load * (1 - weak) - 0.068 * arc - 0.044 * m.bad * weak);
  out.turn += free * (0.093 * load - 0.168 * arc - 0.13 * enter);
  out.sway += room2 * (-0.74 * cross + 0.039 * g.trail + 0.029 * arc * press);
  out.twist += room2 * (0.195 * enter + 0.12 * g.trail - 0.084 * load * m.twist) - 0.29 * thread;
  out.sway += 0.016 * free * (blocked[0] * blocked[2] - blocked[1] * blocked[3]);
  out.tilt += room2 * (-0.13 * load - 0.23 * enter - 0.11 * g.trail);
  if (abs2(b.collect) + abs2(b.settle) > 1e-3) {
    const short = room2 * b.collect, follow = room2 * b.settle;
    out.z -= 0.015 * short;
    out.chest += 0.033 * follow;
    out.lean -= 0.088 * follow;
    out.turn += 0.083 * short * load;
    out.twist -= 0.211 * follow * m.lead;
    out.tilt += 0.103 * follow * m.lead;
    out.sway += 0.025 * follow * m.lead;
  }
  out.force = free;
  out.load = load;
  out.steer = arc;
  out.follow = g.trail;
  out.rise = out.length + 0.045 + 0.023 * m.spring - 0.023 * weak - 9e-3 * abs2(arc) - (0.01 + 0.013 * m.rest) * b.trunk - 0.012 * run - 0.025 * brake + 0.022 * max2(0, b.collect);
  const step = free * (1 - run) * (1 - g.cut) * (1 - g.plant) * (1 - b.slow);
  const strike = 1 - b.load * b.load;
  const sink = step * (6e-3 + 8e-3 * m.crook + (0.039 + 0.018 * m.hang) * strike + 6e-3 * weak);
  out.z += 0.031 * step * (b.shock - b.trunk);
  out.roll += 0.069 * step * load * (1 - 0.61 * weak);
  out.up -= sink;
  out.rise -= sink;
  out.chest -= 0.49 * sink;
  out.recoil = 0.21 * sink + 0.016 * (b.shock - b.trunk) - 8e-3 * weak - 0.016 * brake;
}

// base/src/gait.js
var { sin: sin3, cos: cos3, atan2, abs: abs3, PI: PI2, floor } = Math;
var ease2 = (x) => x * x * (3 - 2 * x);
var ramp2 = (x, start, end) => ease2(clamp2((x - start) / (end - start)));
var wrap = (x) => atan2(sin3(x), cos3(x));
var profiles = /* @__PURE__ */ new WeakMap();
function manner(a) {
  const key = Math.round(a.build * 1e3) * 1024 + Math.round(a.style * 1e3);
  const cached = profiles.get(a);
  if (cached?.key === key) return cached;
  let seed = key;
  const trait = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const style = {
    key,
    bad: trait() < 0.5 ? -1 : 1,
    limp: 0.15 + 0.85 * trait(),
    lead: trait() < 0.5 ? -1 : 1,
    guard: trait(),
    stride: trait(),
    carry: trait(),
    rest: trait(),
    tempo: 0.47 + 0.37 * trait(),
    crook: trait(),
    twist: trait(),
    hang: trait(),
    offset: trait() * 2 * PI2,
    spring: trait(),
    sweep: trait(),
    tension: trait(),
    pivot: trait(),
    focus: trait()
  };
  profiles.set(a, style);
  return style;
}
function strideAt(g, a, pace, stride) {
  const speed = pace / a.scale;
  g.pace = pace;
  g.run = ramp2(speed, 1.94, 4.12);
  g.length = clamp2(0.703 + 0.199 * (speed - 1.7) + 0.123 * (stride - 0.5), 0.58, 1.68 + 0.12 * stride);
  g.stance = clamp2((0.763 + 0.063 * g.run) / g.length, 0.45, 1.29);
}
function begin(a, moving, m) {
  const { bad, limp, twist: twist2, spring: spring2, hang, key } = m;
  const g = {
    pace: 0,
    run: 0,
    length: 0,
    stance: 0,
    steps: moving ? a.phase / PI2 + 1.5 : 2,
    yaw: a.yaw,
    bad,
    limp,
    left: null,
    right: null,
    walk: moving ? 1 : 0,
    drive: 0,
    reach: 0,
    follow: 0,
    brace: null,
    spin: 0,
    look: 0,
    curve: 0,
    cut: 0,
    travelYaw: 0,
    pivoting: false,
    plant: 0,
    bank: 0,
    trail: 0,
    absorb: 0,
    effort: 0,
    motion: 0,
    coast: 0,
    landing: 0,
    contact: 0,
    forward: 0,
    phase: 0
  };
  strideAt(g, a, a.speed, m.stride);
  const boot2 = (k) => {
    const weak = k === bad ? limp : 0;
    return {
      track: 0.093 + 0.032 * a.build + 0.027 * weak - 0.021 * g.run,
      splay: 0.047 + 0.062 * twist2 + 0.124 * weak,
      weak,
      clearance: 1.04 - 0.63 * weak,
      spring: spring2,
      late: hang + 0.24 * weak,
      seed: key + 117 * k,
      cycle: void 0,
      hold: 0,
      release: void 0,
      swing: void 0,
      fold: 0,
      x: void 0,
      z: 0,
      yaw: 0,
      fromX: 0,
      fromZ: 0,
      toX: 0,
      toZ: 0,
      pitch: 0,
      lift: 0
    };
  };
  const motion = moving ? 0.62 * ramp2(a.speed / a.scale, 0.08, 1.68) + 0.38 * g.run : 0;
  g.left = boot2(-1);
  g.right = boot2(1);
  if (!a.boss && (a.kind === "walker" || a.kind === "sprinter")) {
    const lead2 = (3 - 0.56 * g.run) * (0.5 - m.rest) + (1.5 + 0.8 * g.run) * (m.spring - 0.5) + 0.86 * (0.5 - m.hang);
    const beat = 3.94 * (m.tempo - 0.655) + 1.28 * (0.5 - m.hang);
    const offset2 = clamp2(beat + (lead2 - beat) * g.run, -1, 1) * Math.min(0.24, 0.175 / g.length);
    g.stride = {
      left: boot2(-1),
      right: boot2(1),
      brace: null,
      offset: offset2,
      steps: g.steps + (moving ? offset2 : 0),
      phase: 0,
      anchor: g.steps,
      cadence: 0,
      rate: 0,
      gather: 0,
      cycle: -1,
      adjust: 0
    };
  }
  g.effort = moving ? g.run : 0;
  g.motion = g.coast = motion;
  return g;
}
function stepFoot(g, boot2, k, dx, dz, advance, dt, clock = g) {
  const phase = clock.steps + (k < 0 ? 1 : 0), cycle = floor(phase / 2), u = phase - 2 * cycle;
  const run = g.run;
  if (boot2.cycle !== cycle || !boot2.swing) {
    boot2.hold = Math.max(0, 0.95 - g.contact) * g.cut;
    if (clock !== g) boot2.hold *= 1 - 0.8 * g.run;
  }
  let contact2 = Math.max(g.contact, Math.min(0.95, g.stance + boot2.hold));
  if (clock !== g) {
    if (cycle !== boot2.cycle) boot2.release = 2;
    else if (!boot2.swing && advance && boot2.x * dx + boot2.z * dz < 0) {
      const span = boot2.x * boot2.x + boot2.z * boot2.z;
      if (span > 0.46 * 0.46) {
        const room2 = Math.max(0, 0.56 - Math.sqrt(span));
        boot2.release = Math.min(boot2.release, Math.max(0.16, u - advance + room2 / g.length));
      }
    }
    contact2 = boot2.swing && cycle === boot2.cycle ? boot2.release : Math.min(contact2, boot2.release);
    if (u > contact2) boot2.release = contact2;
  }
  const air = 2 - contact2;
  if (clock.brace != null && boot2.swing === 0) {
    boot2.pitch = g.walk ? boot2.pitch * Math.exp(-dt * 10) : 0;
    return;
  }
  const q = clamp2((u - contact2) / air), start = boot2.x === void 0, crossed = cycle !== boot2.cycle;
  if (crossed) {
    boot2.cycle = cycle;
    const weight = (Math.imul(boot2.seed + cycle, 2654435761) >>> 0) / 4294967296;
    boot2.fold = clamp2(boot2.spring + 0.39 * (weight - 0.5) - 0.21 * boot2.weak);
  }
  if (!start) {
    boot2.x -= dx;
    boot2.z -= dz;
    boot2.fromX -= dx;
    boot2.fromZ -= dz;
    boot2.toX -= dx;
    boot2.toZ -= dz;
  }
  boot2.swing = q;
  const arc = q ? sin3(PI2 * q) : 0;
  if (start || advance && (crossed || q > 0)) {
    const turn4 = g.landing + k * boot2.splay;
    const toe = clock.brace ?? (0.329 - 0.024 * run - 0.037 * boot2.weak) * g.forward;
    const s = sin3(g.landing), c = cos3(g.landing);
    const bow = k * (0.029 + 0.072 * boot2.weak) * arc ** 2;
    const x = k * boot2.track + bow + k * (0.143 + 0.059 * run) * Math.max(0, -k * g.curve);
    if (start) {
      const travel = g.forward ? toe + ((q > 0 ? 2 * ease2(q) : 0) - u) * g.length : k * 0.103;
      boot2.x = c * x + s * travel;
      boot2.z = c * travel - s * x;
      boot2.yaw = turn4;
      const from = toe + (contact2 - u) * g.length, to = toe + (2 - u) * g.length;
      boot2.fromX = c * k * boot2.track + s * from;
      boot2.fromZ = c * from - s * k * boot2.track;
      boot2.toX = c * k * boot2.track + s * to;
      boot2.toZ = c * to - s * k * boot2.track;
    } else {
      const end = crossed ? 1 : q, before = clamp2((u + (crossed ? 2 : 0) - contact2 - advance) / air);
      const w = crossed ? 1 : 1 - ((1 - q) / (1 - before)) ** 2 * (1 + 2 * q) / (1 + 2 * before);
      const ticks = (crossed ? -u : 2 - u) / advance;
      const tx = c * x + s * toe + ticks * dx - boot2.x, tz = c * toe - s * x + ticks * dz - boot2.z;
      boot2.toX = boot2.x + tx - c * bow;
      boot2.toZ = boot2.z + tz + s * bow;
      const speed = clock.brace == null ? 7.4 + 15 * run : 0.026 + Math.min(9, 91 * boot2.lift);
      const limit = Math.min(dt * speed, (end - before) * (0.54 + 3.21 * g.length * sin3(PI2 * before)));
      const weight = clock.brace == null ? w : w * (1 + 0.73 * (1 - w));
      const norm2 = tx * tx + tz * tz;
      const blend = norm2 > 0 && weight >= 0 && limit >= 0 && weight * weight * norm2 < limit * limit - 1e-12 ? weight : Math.min(weight, limit / (Math.hypot(tx, tz) || 1));
      boot2.x += blend * tx;
      boot2.z += blend * tz;
      const swivel = limit + (1 - g.forward) * Math.min(dt * 13, 2 * limit);
      boot2.yaw += clamp2(w * wrap(turn4 - boot2.yaw), -swivel, swivel);
    }
  }
  const drive2 = g.effort, heel = 1 - ramp2(u, 0, 0.174);
  const roll = ramp2(u / contact2, 0.608 - 0.324 * drive2 + 0.047 * boot2.weak, 1.12 + 0.124 * drive2);
  const pitch2 = 0.57 + 0.544 * drive2 - 0.153 * boot2.weak;
  if (!q) {
    boot2.fromX = boot2.x;
    boot2.fromZ = boot2.z;
    boot2.pitch = (pitch2 * roll - (0.222 - 0.125 * run) * heel) * g.walk;
    boot2.lift = 0;
    return;
  }
  const tuck = drive2 * boot2.fold, toeOff = (1 - drive2) * (boot2.fold - 0.5);
  const point2 = roll * (1 - ramp2(q, 0.17 + 0.134 * tuck + 0.14 * toeOff, 0.68 + 0.091 * tuck - 0.08 * drive2 + 0.13 * toeOff));
  const scoop = arc * arc * (1.52 - 1.04 * q);
  boot2.pitch = (pitch2 * point2 - (0.222 - 0.125 * run) * (heel + ramp2(q, 0.63, 0.965))) * g.walk;
  const sweep2 = (0.072 + 0.079 * toeOff) * boot2.clearance + drive2 * (0.076 - 0.041 * boot2.weak) + 0.208 * tuck;
  boot2.lift = sweep2 * scoop * (1 + (0.73 + 0.27 * drive2) * (0.5 - q) * (1.57 - 2.31 * boot2.late)) * g.walk;
  if (run > 0.43 && advance > 0) {
    const clearance = (0.072 + 0.172 * run) * boot2.clearance * scoop * g.walk;
    const reach2 = 0.497 + 0.35 * clearance + 0.025 * run;
    if (boot2.x * boot2.x + boot2.z * boot2.z < reach2 * reach2 - 1e-12) return;
    const span = Math.hypot(boot2.x, boot2.z);
    if (span > reach2) {
      const free = clock.brace == null ? 1 : ramp2(boot2.lift, 5e-3, 0.035);
      const pull = 1 - (1 - reach2 / span) * ramp2(q, 0, 0.186) * ramp2(run, 0.43, 0.8) * free;
      boot2.x *= pull;
      boot2.z *= pull;
    }
  }
}
function approach(g, a, range, dt, { guard: guard2, rest: rest2, hang }) {
  const wind = ramp2(1.21 - range, -(0.43 + 0.42 * rest2) * a.speed, 0) * clamp2(1 - a.attack / 0.47);
  const surge = ramp2(a.attack, 0.49 + 0.17 * guard2, 0.94 + 0.085 * hang) * (1 - ramp2(a.attack, 1.345 + 0.072 * rest2, 1.51));
  const drive2 = Math.max(a.boss ? wind : 0.38 * wind, surge);
  g.drive += (drive2 - g.drive) * (1 - Math.exp(-dt * (17 + 6 * guard2)));
  const catchUp = ramp2(g.drive, 0.26 + 0.19 * hang, 0.78 + 0.1 * hang);
  g.reach += (catchUp - g.reach) * (1 - Math.exp(-dt * (14 + 7 * rest2)));
  const follow = ramp2(1.17 - a.attack, 0.022 + 0.137 * guard2, 0.22 + 0.215 * hang) * ramp2(a.attack, 0.245, 0.61);
  g.follow += (follow - g.follow) * (1 - Math.exp(-dt * (11 + 9 * rest2)));
}
function room(a, cast, blocked, positions) {
  blocked[0] = blocked[1] = blocked[2] = blocked[3] = 0;
  const walking = positions && a.kind === "walker";
  if (walking) blocked[4] = blocked[5] = 0;
  let space = 0;
  if (!cast) return space;
  const c = cos3(a.gait.yaw), s = sin3(a.gait.yaw);
  const ax = a.p[0], az = a.p[1];
  const swing = positions ? 1 - ramp2(a.gait.drive ?? 0, 0.08, 0.72) : 0;
  for (let j = 0; j < cast.length; j++) {
    const x = (positions ? positions[4 * j] : cast[j].p[0]) - ax;
    if (abs3(x) > 1.16) continue;
    const z = (positions ? positions[4 * j + 1] : cast[j].p[1]) - az;
    if (abs3(z) > 1.16 || a === cast[j] || !positions && (cast[j].dead || cast[j].low)) continue;
    const hold = positions ? positions[4 * j + 3] : 1;
    const across3 = x * c - z * s, along = x * s + z * c;
    const width = abs3(across3), depth = abs3(along);
    if (width < 0.595 && along > -0.255 && along < 1.085) {
      const ahead = hold * ramp2(along, -0.255, 0.345) * (1 - ramp2(along, 0.63, 1.085));
      blocked[0] = Math.max(blocked[0], ahead * (1 - ramp2(abs3(across3 + 0.122), 0.226, 0.473)));
      blocked[1] = Math.max(blocked[1], ahead * (1 - ramp2(abs3(across3 - 0.122), 0.226, 0.473)));
    }
    if (walking && width < 0.77 && along < 0.01 && along > -0.6) {
      const behind = hold * ramp2(-along, -0.01, 0.23) * (1 - ramp2(-along, 0.3, 0.6));
      blocked[4] = Math.max(blocked[4], behind * (1 - ramp2(abs3(across3 + 0.312), 0.144, 0.458)));
      blocked[5] = Math.max(blocked[5], behind * (1 - ramp2(abs3(across3 - 0.312), 0.144, 0.458)));
    }
    if (width >= 0.79 || depth >= 0.71) continue;
    const i = across3 < 0 ? 2 : 3;
    const overlap = 1 - ramp2(depth, 0.14 - 0.055 * swing, 0.67 + 0.04 * swing);
    const squeeze = ramp2(width, 0.11, 0.24) * (1 - ramp2(width, 0.545, 0.79)) * Math.min(overlap, hold);
    blocked[i] = Math.max(blocked[i], squeeze);
    const close = (positions ? positions[4 * j + 2] : 1) * (1 - ramp2(width, 0.26, 0.72));
    space -= close * (1 - ramp2(depth, 0.2, 0.71)) * clamp2(across3 * 9, -1, 1);
  }
  return clamp2(space, -1, 1);
}
function steer(g, a, m, speed, dt, beat) {
  const focus = wrap(a.yaw - g.yaw);
  let error = focus + 0.61 * g.travelYaw;
  if (abs3(error) > PI2 - 0.085) {
    const side3 = abs3(g.spin) > 0.25 ? Math.sign(g.spin) : m.lead;
    if (error * side3 < 0) error += side3 * 2 * PI2;
  }
  if (speed > 0.13 || abs3(error) > 0.17 + 0.12 * m.rest) g.pivoting = true;
  else if (abs3(error) < 0.021 && abs3(g.spin) < 0.31) g.pivoting = false;
  let turn4 = 0;
  if (g.pivoting) {
    const release = m.bad * beat * (1 - 0.6 * g.effort);
    const limit = 4.46 + 1.94 * m.pivot + 0.86 * g.effort + 0.64 * g.drive - 0.49 * release;
    const rate = clamp2((error - 0.5 * g.spin * dt) * (9 + 4 * m.pivot + 3 * g.drive), -limit, limit);
    const lag = 0.032 + 0.035 * m.hang - 9e-3 * g.effort;
    const take = 1 - Math.exp(-dt / lag);
    turn4 = rate * dt + (g.spin - rate) * lag * take;
    g.spin += (rate - g.spin) * take;
  } else g.spin = 0;
  const sweep2 = (7.6 + 3 * m.focus) * dt, neck = 0.56 + 0.19 * m.focus;
  const glance = (focus + (g.corner?.active ? 0.86 * g.corner.lead : 0) - g.look) * (1 - Math.exp(-dt * (21 + 9 * m.focus)));
  g.look = clamp2(g.look + clamp2(glance, -sweep2, sweep2) - turn4, -neck, neck);
  g.yaw += turn4;
  g.landing = g.yaw + clamp2(error - turn4, -0.53, 0.53) * (1 - ramp2(speed, 0.1, 1.6));
  if (g.corner?.active || g.travelYaw) g.landing += clamp2((error - turn4 + 0.29 * g.travelYaw + (g.corner?.active ? 0.33 * g.corner.lead : 0)) * ramp2(speed, 0.31, 1.74), -0.49, 0.49);
  return turn4;
}
function company(a, cast, b) {
  if (!cast) return 0;
  let early = 0, late = 0;
  for (let i = 0; i < cast.length; i++) {
    const other = cast[i], g = other.gait, c = g?.stride;
    if (!c || a === other || other.dead || other.entry || g.walk < 0.6) continue;
    const x = other.p[0] - a.p[0], z = other.p[1] - a.p[1], d = x * x + z * z;
    if (d > 6.25) continue;
    const at = other.chasedAt === a.chasedAt ? c.anchor : g.steps;
    const drift = clamp2((b.cadence - c.cadence) * 0.16, -0.25, 0.25);
    const delta2 = b.anchor - at + drift + b.offset - c.offset, lag = delta2 - 2 * Math.round(0.5 * delta2);
    const opposed = abs3(lag) > 0.5;
    const beat = opposed ? lag - Math.sign(lag) : lag;
    const room2 = (opposed ? 0.38 : 0.48) - abs3(beat);
    if (room2 <= 0) continue;
    const first = abs3(beat) > 0.043 ? beat > 0 : b.offset > c.offset || b.offset === c.offset && a.style > other.style;
    const clash = room2 * (1 - ramp2(d, 1.2, 6.25));
    if (first) early += clash;
    else late += clash;
  }
  return 0.69 * (early - late);
}
function walkBeat(a, g, m, cast, advance, dx, dz, dt) {
  const b = g.stride, cycle = floor(b.steps), u = b.steps - cycle;
  b.anchor = g.steps - advance;
  const follow = 1 - Math.exp(-dt * 13);
  b.cadence += (advance / dt - b.cadence) * follow;
  let step = 0;
  if (g.brace == null) {
    if (cycle !== b.cycle) {
      const grip = b.cycle < 0 ? 0 : company(a, cast, b);
      b.cycle = cycle;
      const push = g.balance?.long ?? 0.35;
      const room2 = (1 - g.cut) * (1 - 0.78 * g.drive);
      const lead2 = (b.offset + grip + (0.35 - push) * (0.08 + 0.023 * m.spring + 0.139 * (1 - g.run))) * room2;
      b.gather = clamp2(grip * 4.5, -1, 1) * room2;
      const limit = Math.min(0.27, 0.197 / g.length);
      const lag = clamp2(lead2, -limit, limit) - (b.steps - g.steps + advance);
      const hurry = abs3(b.gather) * g.run;
      b.adjust = clamp2(lag * (0.79 + 0.18 * hurry), -0.1 - 0.024 * hurry, 0.15);
    }
    b.rate += (b.adjust - b.rate) * follow;
    step = advance * (1 + b.rate);
    b.brace = null;
  } else {
    if (b.brace == null) b.brace = brace(g, b, cycle, u);
    if (u > Math.max(0, g.contact - 1)) step = Math.min(1 - u, dt * (3.25 + 0.94 * g.coast));
  }
  b.steps += step;
  b.phase = (b.steps - 1.5) * PI2;
  stepFoot(g, b.left, -1, dx, dz, step, dt, b);
  stepFoot(g, b.right, 1, dx, dz, step, dt, b);
  transfer(g, m, dt, dx, dz, b);
}
function brace(g, b, cycle, u) {
  const next = cycle % 2 ? b.right : b.left;
  const reach2 = next.x == null ? 0 : next.x * sin3(g.yaw) + next.z * cos3(g.yaw);
  const through = ramp2(u, 0.06, 0.5) * g.coast;
  return Math.max(
    clamp2(0.68 * (u - 0.36) + 0.25 * through, -0.105, 0.32),
    Math.min(0.42, reach2 + 0.056 * through * ramp2(next.lift ?? 0, 0, 0.046))
  );
}
function advanceGait(a, dx, dz, dt, range, pace = a.speed, cast) {
  if (dt <= 0 || a.crawl) return;
  dx /= a.scale;
  dz /= a.scale;
  const distance = Math.hypot(dx, dz), speed = distance / dt;
  const m = manner(a), g = a.gait ??= begin(a, distance > 0, m);
  if (g.pace !== pace) strideAt(g, a, pace, m.stride);
  let bearing2 = 0;
  if (g.corner && speed > 0.31 && !a.lunge && range > 1.38) {
    const x = sin3(a.yaw), z = cos3(a.yaw), across3 = dx * z - dz * x;
    if (abs3(across3) > 0.014 * distance) bearing2 = clamp2(atan2(across3, dx * x + dz * z), -0.89, 0.89) * ramp2(speed, 0.31, 2);
  }
  if (bearing2 || g.travelYaw) {
    g.travelYaw += (bearing2 - g.travelYaw) * (1 - Math.exp(-dt * 17));
    if (abs3(g.travelYaw) < 1e-3) g.travelYaw = 0;
  }
  const beat = sin3(g.steps * PI2), turn4 = steer(g, a, m, speed, dt, beat);
  const response = 1 - Math.exp(-dt * 14);
  g.bank += (clamp2(turn4 / (dt * 3.84), -1, 1) - g.bank) * response;
  g.trail += (g.bank - g.trail) * (1 - Math.exp(-dt * (5 + 4 * m.tension)));
  const arc = g.corner;
  const steerTo = arc?.active ? clamp2(arc.lead * 1.9 + g.bank * 0.74, -1, 1) : 0;
  g.curve += (steerTo - g.curve) * (1 - Math.exp(-dt * 17));
  g.cut += ((arc?.active ? arc.amount : 0) - g.cut) * response;
  if (g.cut < 1e-4 && !arc?.active) g.cut = g.curve = 0;
  const effort = ramp2(speed, 1.81, 3.93);
  g.effort += (effort - g.effort) * response;
  const target2 = 0.62 * ramp2(speed, 0.08, 1.68) + 0.38 * effort;
  const rate = 4.3 + 2.4 * m.spring, relax = 1 - Math.exp(-dt * rate);
  const braking = Math.max(0, g.coast - g.motion);
  g.coast += (target2 - g.coast) * relax + (g.motion - target2) * rate * (response - relax) / (14 - rate);
  g.motion += (target2 - g.motion) * response;
  g.absorb += (0.5 * (braking + Math.max(0, g.coast - g.motion)) - g.absorb) * response;
  const travel = Math.max(distance + 0.25 * abs3(turn4), Math.min(0.87 * abs3(turn4), 4.6 * dt) * g.length);
  if (speed > 0.13) g.plant = g.walk ? Math.max(0, g.plant - dt * 9) : 0;
  else if (turn4) g.plant = g.walk ? Math.min(1, g.plant + dt * 6) : 1;
  g.contact = g.stance + (1 - g.stance) * g.plant;
  const cycle = floor(g.steps), u = g.steps - cycle;
  let advance = 0;
  if (travel > 1e-6) {
    const support = cycle % 2 ? g.left : g.right;
    const remaining = (g.contact + (support.hold || 0) - u) * g.length;
    let stride = 1;
    if (support.x !== void 0 && distance > 0 && remaining > 0.01) {
      const along = (support.x * dx + support.z * dz) / distance;
      const across3 = (support.x * dz - support.z * dx) / distance;
      const room2 = along + Math.sqrt(Math.max(0.06, (0.49 + 0.046 * g.run) ** 2 - across3 * across3));
      stride = clamp2(room2 / remaining, 0.52, 1);
    }
    const hitch = 0.158 * g.limp * g.bad * beat * (1 - 0.61 * g.run);
    advance = Math.max(travel, distance / stride + 0.25 * abs3(turn4)) * (1 + hitch) / g.length;
    advance *= 1 + 0.24 * g.cut;
    g.forward = distance / travel * (1 - 0.14 * g.cut);
    g.brace = null;
  } else {
    if (g.brace == null) {
      g.brace = brace(g, g, cycle, u);
    }
    g.forward = 0;
    if (u > Math.max(0, g.contact - 1)) advance = Math.min(1 - u, dt * (3.25 + 0.94 * g.coast));
  }
  const moving = clamp2(travel / (dt * 0.55));
  g.walk += (moving - g.walk) * (1 - Math.exp(-dt * (moving ? 13 : 8)));
  if (g.walk < 1e-3) g.walk = 0;
  g.steps += advance;
  g.phase = (g.steps - 1.5) * PI2;
  stepFoot(g, g.left, -1, dx, dz, advance, dt);
  stepFoot(g, g.right, 1, dx, dz, advance, dt);
  if (g.stride) walkBeat(a, g, m, cast, advance, dx, dz, dt);
  approach(g, a, range, dt, m);
}

// base/src/armCarriage.js
var drive = 0;
var seek = 1;
var guard = 2;
var deadWeight = 3;
var castOut = 4;
var clutch = 5;
var rake = 6;
var retain = [0.31, 0, 0.49, 0.92, 0.22, 0.64, 0.37];
var leadArm = [drive, seek, clutch, rake, deadWeight, drive, castOut, guard];
var otherArm = [rake, drive, castOut, guard, seek, drive, deadWeight, deadWeight];
var inclination = [-0.037, 0.051, 0.014, 0.043, 0.021, -0.056, 0.026, -0.026];
var side = [6e-3, 0.024, 0.034, -0.026, 0.049, -8e-3, -0.045, -0.019];
var torsion = [0.028, -0.146, -0.095, 0.062, 0.103, 0, -0.092, -0.112];
var lift = [0.93, -1, -0.35, 0.1, -0.89, 1, -0.58, 0.84];
var shrug = [0.79, 0.37, -0.64, -0.86, -1, 0.09, 0.72, 1];
var lead = [0.68, 0.86, 0.62, -0.86, -0.44, 0.04, -0.29, 0.57];
var level = [0.4, 0.31, 0.72, 0.54, 0.8, 0.16, 0.94, 0.04];
var anticipation = [0.46, 0.21, 0.63, 0.15, 0.82, 0.34, 0.74, 0.11];
var supportHeight = [0.28, 0.08, 0.68, 0.8, 0.8, 0.22, 0.05, 0.71];
function ramp3(t, from, to) {
  const u = clamp2((t - from) / (to - from));
  return u * u * (3 - 2 * u);
}
function search(q, m, speed, beat, open, blocked, walk, bank, step, run) {
  q.gather = q.reach = q.sink = q.arc = 0;
  if (!(speed > 0 && walk)) return;
  const release = 1 - ramp3(0.61 * q.attack + 0.39 * q.press, 0.24, 0.86);
  const free = walk * release * (1 - 0.87 * q.follow) * (1 - 0.67 * Math.abs(bank));
  if (!free) return;
  const seed = Math.imul(m.key, 2246822507) >>> 0;
  const cycle = beat / (2.8 * speed * (1.87 + 0.58 * m.rest + 0.47 * m.hang)) + seed / 4294967296;
  const count = Math.floor(cycle);
  const bits = Math.imul(seed ^ count + 1, 2654435761) >>> 0;
  const span = (bits & 255) / 255, high = (bits >>> 8 & 255) / 255;
  const intent = (bits >>> 16 & 255) / 255;
  const t = cycle - count;
  const offHand = leadArm[q.type] === deadWeight || otherArm[q.type] === guard;
  const habitual = offHand ? -m.lead : m.lead;
  const active = span < 0.21 && m.limp < 0.66 ? -habitual : habitual;
  const hand = active > 0 ? 1 : 0;
  const clear = (1 - blocked[hand]) * (1 - blocked[hand + 2]);
  const start = 6e-3 + 0.092 * (bits >>> 24) / 255;
  const breakAt = start + 0.341 + 0.158 * span;
  const load = ramp3(t, start, start + 0.171) * (1 - ramp3(t, start + 0.177, start + 0.391));
  const push = ramp3(t, start + 0.126, start + 0.358) * (1 - ramp3(t, breakAt, breakAt + 0.224));
  const send = ramp3(t, start + 0.185, start + 0.404) * (1 - ramp3(t, breakAt + 0.046, breakAt + 0.337));
  const fall = ramp3(t, breakAt, breakAt + 0.213) * (1 - ramp3(t, breakAt + 0.239, 0.998));
  const reach2 = (0.29 + 0.71 * ramp3(intent, 0.04, 0.58)) * (0.86 + 0.14 * m.focus);
  q.counter = clamp2(0.95 * m.guard + 0.72 * run + 0.49 * high - 0.83);
  const pull = free * open * (0.41 + 0.59 * clear);
  const drive2 = push * reach2, side3 = active * pull;
  q.searchSide = active;
  q.highArc = high;
  q.stretch = reach2;
  q.gather = free * load;
  q.reach = free * send;
  q.sink = free * fall;
  q.arc = free * push;
  const loadSide = m.bad * (0.84 * q.support - 0.16 * step);
  const limp = free * open * (0.42 + 0.58 * m.limp) * (1 - 0.76 * run) * loadSide;
  const rest2 = clamp2(1.83 * (m.rest - 0.43) + 0.45 * (m.hang - 0.5), 0.65 * m.crook - 1, 0.21 + 0.79 * m.crook);
  const straighten = free * open * (1 - 0.73 * push) * rest2;
  q.chest += 0.029 * limp;
  q.lean += 0.022 * limp;
  q.tilt -= 0.081 * m.bad * limp;
  q.chest -= 0.044 * straighten;
  q.lean -= 0.057 * straighten;
  q.tilt -= 0.087 * straighten * m.bad;
  q.hips += side3 * (0.016 * load - 0.019 * drive2 + 8e-3 * fall);
  q.yield += pull * (0.021 * push + 0.011 * fall - 9e-3 * load);
  q.turn += side3 * (0.067 * drive2 - 0.038 * load);
  q.roll += side3 * (0.035 * drive2 - 0.027 * fall);
  q.chest += pull * (0.031 * drive2 + 0.047 * fall - 0.034 * load);
  q.lean += pull * (0.039 * drive2 + 0.043 * fall - 0.058 * load);
  q.sway += side3 * (-0.026 * load + 0.033 * drive2 + 0.012 * fall);
  q.rotate += side3 * (0.144 * load - 0.282 * drive2 + 0.092 * fall);
  q.tilt += side3 * (0.092 * load + 0.079 * drive2 - 0.141 * fall);
  q.gaze += side3 * (-0.057 * load + 0.074 * drive2 + 0.093 * fall);
}
function bearing(q, m, walk, run, open, step, breath, bank, windup, side3, front3) {
  const id = q.type, k = m.lead;
  const weight = open * q.free * (walk + 0.53 * (1 - walk) * q.follow);
  q.hinge = 0;
  q.foldSide = id === 3 || id === 4 ? -k : k;
  if (!weight) return;
  const heel = k * step, load = clamp2(k * q.support, -1, 1);
  const stance = 0.5 + 0.5 * load;
  const press = 0.5 + 0.5 * heel;
  const size = lift[id], rise = shrug[id], reach2 = lead[id];
  const room2 = weight * (1 - 0.41 * side3);
  const give = weight * (1 - 0.29 * run);
  const settle = clamp2(m.limp * (m.bad * q.support));
  const riseAtHeel = size * (0.63 + 0.37 * stance) + (0.61 + 0.39 * m.spring) * (0.29 * press - 0.27 * settle);
  const carry = rise * (0.7 + 0.14 * press + 0.18 * breath + 0.27 * q.release) + (0.33 - 0.64 * m.hang) * load - 0.12 * heel - 0.16 * q.gather + 0.08 * q.sink;
  const cut = bank * (0.48 + 0.52 * m.pivot);
  const steer2 = cut * (0.53 + 0.47 * size);
  const up4 = give * (0.023 * riseAtHeel - 9e-3 * settle);
  q.yield -= up4;
  q.chest -= 0.78 * up4 + 5e-3 * give * (size * (stance - press) - settle);
  q.hips += room2 * (k * (0.024 * carry - 5e-3 * reach2) + 0.014 * q.support * (1 - run) - 0.012 * steer2);
  q.depth += give * (0.028 * riseAtHeel + 0.012 * reach2 * (press - 0.5));
  q.roll += room2 * k * (0.068 * carry - 0.046 * rise * load);
  q.turn += room2 * (k * (0.099 * reach2 + 0.072 * rise * heel) - 0.094 * steer2);
  q.sway += room2 * (-0.033 * k * carry + 0.014 * q.support * (1 - run) + 0.022 * steer2);
  q.tilt += room2 * (0.202 * k * carry - 0.091 * steer2);
  q.rotate += room2 * (-k * (0.218 * reach2 + 0.105 * rise * (load - heel)) + 0.146 * steer2 + 0.11 * windup);
  q.hinge = give * (-size * (0.151 + 0.046 * m.crook) + 0.055 * (press - stance) + 0.035 * settle + 0.047 * q.sink - 0.036 * q.gather - 0.048 * size * Math.abs(cut)) * (1 - 0.24 * front3);
}
function pressure(q, m, speed, beat, open, space, blocked, bank, windup, look, step, breath, walk) {
  const side3 = Math.max(blocked[2], blocked[3]);
  const front3 = Math.max(blocked[0], blocked[1]);
  const close = Math.max(front3, side3) * open;
  const pair = Math.min(blocked[0], blocked[1]) * open;
  const run = clamp2(((speed || 0) - 2.62) * 0.65);
  search(q, m, speed, beat, open, blocked, walk, bank, step, run);
  const drop = level[q.type], send = anticipation[q.type];
  const beatOffset = Math.sin(beat * (0.197 + 0.046 * m.hang) + m.offset);
  const slip = clamp2(drop + 0.29 * beatOffset + 0.11 * breath + 0.16 * Math.abs(bank));
  const cast = q.attack * (1 - 0.36 * q.follow);
  q.low = slip;
  q.late = clamp2(send + 0.19 * beatOffset);
  q.fast = run * open;
  const free = (q.fast + 0.58 * (open - q.fast) * q.free) * walk * (1 - q.attack) * (1 - q.press) * (1 - q.follow);
  q.turnIn = clamp2(0.87 * bank + 0.26 * windup + 0.31 * look, -1, 1) * free;
  q.turnOut = clamp2(1.16 * bank - 0.53 * windup, -1, 1) * free;
  q.raise = cast * q.fast * (0.082 + 0.028 * (1 - slip) + 0.043 * q.brake) + close * (0.026 * (1 - 2 * m.rest) + 0.024 * step - 0.041 * pair * m.limp);
  q.pitch = close * (8e-3 + 6e-3 * m.crook + 0.014 * step) - cast * q.fast * (0.044 + 0.044 * (1 - slip));
  q.crowded = close;
  q.catch = clamp2(0.87 * q.attack + 0.46 * q.follow);
  q.cradle = clamp2(supportHeight[q.type] + 0.29 * beatOffset - 0.15 * breath);
  q.high = clamp2(1.5 - 2.05 * q.late - 0.46 * slip);
  const pass = side3 * open * (0.39 + 0.61 * walk);
  q.tilt += 0.22 * pass;
  q.pivot = -0.26 * pass + close * ((0.066 + 0.088 * m.twist) * (blocked[2] - blocked[3]) + 0.15 * windup - 0.11 * bank);
  q.scan = close * (0.16 * (blocked[0] - blocked[1]) + 0.13 * windup + (0.68 * m.focus - 0.24) * look - 0.086 * m.lead * step);
  q.scan += 0.116 * q.turnIn;
  q.across = 0.036 * pass * space + close * (0.017 * space + 0.034 * windup - 0.021 * bank + 9e-3 * m.lead * breath);
  const k = m.lead;
  const ready = ramp3(q.attack, 0.087, 0.65) * (1 - ramp3(q.press, 0.34, 0.9)) * (1 - q.follow);
  const coil = clamp2(0.79 * m.twist + 0.91 * m.tension - 0.88 * m.sweep - 0.41 + 0.74 * (0.42 - slip), -1, 1);
  const take = ready * open * (1 - 0.8 * side3) * (1 - 0.75 * front3);
  const carry = q.fast * q.fast * walk * (1 - ramp3(q.press, 0.21, 0.88)) * (1 - q.follow) * (1 - 0.63 * q.release);
  const high = clamp2(1.41 * q.high - 0.86 * q.low + 0.53 * m.guard - 0.56, -1, 1);
  const sideLoad = carry * (0.69 + 0.31 * k * q.support);
  const shoulder = sideLoad * high * (1 - 0.46 * side3) * (1 - 0.71 * front3);
  q.tilt += 0.144 * k * shoulder;
  q.sway -= 0.029 * k * shoulder;
  q.rotate -= 0.186 * k * shoulder;
  q.chest -= 0.031 * shoulder;
  q.lean -= 0.029 * shoulder;
  q.cradle += carry * (clamp2(0.56 + 0.52 * high + 0.21 * breath) - q.cradle) * 0.66;
  q.catch += sideLoad * (1 - q.catch) * (0.25 + 0.49 * Math.abs(high));
  q.high += carry * (clamp2(0.68 + 0.84 * high) - q.high);
  q.wind = take * coil;
  q.tilt += 0.142 * k * q.wind;
  q.rotate += k * take * (0.137 - 0.198 * coil);
  q.sway += 0.043 * k * q.wind;
  q.chest -= 0.031 * q.wind;
  q.lean -= 0.042 * q.wind;
  q.turn -= k * take * (0.084 - 0.061 * coil);
  q.hips -= 0.015 * k * q.wind;
  bearing(q, m, walk, run, open, step, breath, bank, windup, side3, front3);
}
function reachLine(q, to, k, shoulder, head2, scale, closeIn, fan, freeSide, spill, veer, timer) {
  const u = q.fast * freeSide;
  if (!u) return;
  const crouch = clamp2(closeIn * 2.6), low = q.low;
  const scoop = clamp2((crouch - 0.56) * 2.4);
  const height = to.y + shoulder.y - head2;
  const dip = 0.017 + 0.048 * low + (0.086 + 0.175 * (1 - q.late)) * q.follow + 0.051 * fan * q.late + 0.168 * scoop;
  const drop = Math.max(dip, Math.min(0.062 + 0.16 * scoop, 0.39 * height * scale + 0.028));
  const waiting = clamp2((timer - 1.247) / 0.144);
  const early = waiting * waiting * (3 - 2 * waiting);
  const wheel = veer * (0.04 + 0.311 * low) * (0.48 + 0.52 * q.late);
  const swing = early * (0.109 * q.late - 0.138 * q.high) + 0.104 * fan * (low - 0.38);
  const arc = u * (1 - ramp3(q.crowded, 0.12, 0.81)) * ramp3(timer, 1.239, 1.356);
  to.x += k * arc * (0.046 + 0.093 * q.high + 0.064 * q.late);
  to.y += arc * (0.086 * q.high + 0.041 * (1 - low)) / scale;
  to.z -= arc * (0.092 * q.late + 0.036 * low) / scale;
  to.y -= u * (drop * (1 - 0.53 * spill) + swing + wheel) / scale;
  to.x += u * k * (0.131 * scoop + 0.034 * low * (1 - crouch) + 0.016 * low * fan + 0.025 * q.follow + 0.091 * early * q.late + 0.21 * wheel);
  const z = to.z - (7e-3 + 0.064 * low + 0.041 * fan * q.late + 0.224 * wheel) / scale;
  to.z += u * (Math.max(0.189 - 0.047 * crouch, z) - to.z);
}
function carriage2() {
  const q = {}, pose2 = {}, pressPose = {};
  function body(m, walk, run, support, compression, breath, step, attack, press, follow, brake, left, right3, open, phase, walker) {
    const type = Math.imul(m.key, 2654435761) >>> 29;
    const k = m.lead;
    const rightArm = (k > 0 ? leadArm : otherArm)[type];
    q.highRight = rightArm === guard || rightArm === clutch || rightArm === seek;
    const plant = (1 - walk) * open;
    const front3 = clamp2(3.1 * (right3 - left), -1, 1);
    const stop = plant * (press + 0.36 * brake) * (1 - follow);
    const catchHeel = 4 * walk * stop;
    const uncoil = plant * follow;
    const load = front3 * (stop - 0.72 * uncoil);
    const travel = walk * open * (1 - attack) * (1 - press);
    const heel = travel * (0.64 + 0.36 * run) * m.limp;
    const drop = heel * Math.max(0, m.bad * support);
    q.release = 0.5 + 0.5 * Math.sin(phase * (0.218 + 0.099 * m.focus) + m.offset);
    q.support = support;
    q.attack = attack;
    q.press = press;
    q.commit = ramp3(Math.max(attack, press), 0.08, 0.63);
    q.follow = follow;
    q.brake = brake;
    q.type = type;
    q.frame = null;
    q.near = 0;
    q.ahead = 0;
    q.squeeze = 0;
    q.walking = walker ? walk * (1 - Math.max(attack, press, follow)) * (1 - 0.54 * run * run) : 0;
    q.hips = 0.024 * load + 9e-3 * heel * support;
    q.depth = 0.026 * catchHeel - 0.036 * stop - 0.028 * uncoil;
    q.yield = 0.043 * catchHeel - 0.012 * stop + 0.011 * uncoil + 0.018 * drop;
    q.turn = -0.103 * load - 0.041 * step * travel;
    q.roll = 0.046 * load - 0.031 * m.bad * drop;
    const committed = ramp3(Math.max(attack, press), 0.09, 0.9);
    q.free = 1 - committed;
    q.sway = travel * (k * side[type] * committed + 0.013 * support - 9e-3 * breath) + 0.017 * load;
    q.chest = 0.046 * catchHeel - 0.012 * stop - 9e-3 * uncoil + 0.024 * drop + travel * (0.33 * inclination[type] * committed + 0.013 * (compression - 0.5));
    q.lean = travel * (inclination[type] * committed + 0.014 * breath) + 0.013 * drop - 0.034 * stop - 0.01 * uncoil;
    q.rotate = k * torsion[type] * committed * travel - 0.071 * k * stop;
    q.tilt = travel * (0.075 * support - 0.96 * k * side[type] * committed) - 0.075 * m.bad * drop + 0.048 * load;
    q.gaze = travel * (0.044 * support - 0.053 * k * breath) + 0.071 * load;
    return q;
  }
  const empty = new Float32Array(6);
  function firstStep(m, speed, phase, step) {
    const breath = Math.sin(phase * m.tempo + m.offset);
    body(m, 1, 0, step, 0, breath, step, 0, 0, 0, 0, 0, 0, 1, phase, true);
    pressure(q, m, speed, phase, 1, 0, empty, 0, 0, 0, step, breath, 1);
    return breath;
  }
  function arm(m, k, run, walk, step, recovery, lag, breath, offer, bank, speed, trade, timer) {
    const leading = k === m.lead, type = (leading ? leadArm : otherArm)[q.type];
    const quick = clamp2((speed - 3.88) * 0.454) * run;
    const coast = k * recovery * walk;
    const delay2 = 0.075 + 0.325 * m.hang + 0.092 * k * m.twist;
    const front3 = -k * step * (1 - 0.5 * delay2 * delay2) * walk + delay2 * coast;
    const pump = (0.56 + 0.44 * run - 0.29 * quick) * front3 * (0.84 + 0.16 * front3 * front3);
    const lift2 = clamp2(0.5 + 0.46 * front3 - 0.19 * coast);
    const drift = 0.63 * lag + 0.37 * breath;
    const release = q.release * (0.84 + 0.16 * m.guard);
    const loose = 0.57 * m.limp + 0.43 * m.hang;
    const reach2 = leading ? offer : 0;
    const load = clamp2(0.5 + 0.47 * k * q.support);
    let angle2, bend, flare, twist2, yaw, roll, pitch2, turn4, curl2;
    if (type === drive) {
      angle2 = 0.495 + 0.245 * run + (0.59 + 0.14 * m.sweep - 0.105 * release) * pump + 0.117 * drift;
      bend = 0.59 + 0.36 * run + 0.62 * lift2 + 0.13 * coast;
      flare = 0.31 + 0.082 * m.twist - 0.065 * front3;
      twist2 = 0.065 + 0.51 * lift2 * lift2;
      yaw = -0.035 * lift2;
      roll = 0.18 * lift2;
      pitch2 = 0.04 + 0.17 * coast - 0.12 * lift2;
      turn4 = -0.34 + 0.32 * lift2;
      curl2 = 0.42 + 0.46 * m.tension - 0.42 * lift2 + 0.17 * drift;
      if (!leading && leadArm[q.type] === seek) {
        const drop = 0.86 - 0.46 * release + 0.12 * load;
        angle2 += drop * (-0.37 + 0.31 * pump - angle2);
        bend += drop * (0.32 + 0.42 * lift2 + 0.18 * coast - bend);
        twist2 *= 1 - 0.73 * drop;
        flare += 0.073 * drop;
        pitch2 += 0.22 * drop;
        turn4 -= 0.27 * drop;
        curl2 += drop * (-0.07 + 0.25 * coast - curl2);
      } else if (leading && q.type === 0) {
        const check = release * release * (0.61 + 0.34 * m.crook);
        angle2 += check * (0.06 + 0.19 * pump - angle2);
        bend += check * (1.31 + 0.22 * lag - bend);
        turn4 -= check * 0.31;
        curl2 += check * 0.26;
      }
    } else if (type === seek) {
      angle2 = 1.71 + 0.265 * run + 0.132 * drift + 0.42 * pump + 0.214 * reach2 - 0.8 * release;
      bend = 0.87 + 0.13 * lag - 0.43 * front3 - 0.18 * reach2 + 0.49 * release - 0.14 * coast;
      flare = 0.224 + 0.097 * m.sweep + 0.075 * lag - 0.115 * front3 + 0.097 * release;
      twist2 = 0.41 + 0.14 * breath + 0.138 * lift2;
      yaw = -0.041 - 0.069 * drift;
      roll = 0.21 + 0.17 * front3;
      pitch2 = -0.201 + 0.25 * breath + 0.19 * coast + 0.31 * release;
      turn4 = 0.49 + 0.23 * lag - 0.68 * release;
      curl2 = -0.34 - 0.31 * lag + 0.29 * coast + 0.72 * release - 0.25 * lift2;
      if (q.walking) {
        const cast = (1 - release) * (0.73 + 0.27 * m.focus);
        const close = leading ? 0.79 : 1;
        const letGo = leading ? 0.55 : 0.27 + 0.73 * ramp3(release, 0.08, 0.46);
        const relax = q.walking * (close + q.free * (letGo - close));
        const send2 = cast * lift2;
        angle2 += relax * (0.14 + 0.12 * run + 0.14 * cast + 0.28 * send2 + 0.66 * pump + 0.1 * drift - angle2);
        bend += relax * (0.56 + 0.14 * run + 0.79 * lift2 + 0.18 * coast - 0.24 * send2 * lift2 - bend);
        flare += relax * (0.3 + 0.085 * m.sweep - 0.124 * lift2 + 0.048 * lag - flare);
        twist2 += relax * (0.13 + 0.33 * lift2 + 0.092 * drift - twist2);
        yaw += relax * (0.041 - 0.092 * lift2 - yaw);
        roll += relax * (0.24 * lift2 - 0.087 * coast - roll);
        pitch2 += relax * (0.19 + 0.167 * coast - 0.225 * lift2 + 0.078 * lag - pitch2);
        turn4 += relax * (0.72 - 0.57 * lift2 + 0.12 * send2 - 0.14 * coast - turn4);
      }
    } else if (type === guard) {
      angle2 = 1.524 + 0.146 * run + 0.257 * drift + 0.46 * pump - 0.53 * release + 0.148 * load;
      bend = 1.47 + 0.38 * lift2 + 0.164 * breath - 0.42 * release + 0.158 * coast;
      flare = 0.245 + 0.07 * breath + 0.128 * release;
      twist2 = 0.37 + 0.17 * m.twist + 0.19 * lift2 + 0.12 * lag;
      yaw = 0.17 + 0.074 * front3;
      roll = 0.18 + 0.26 * drift;
      pitch2 = -0.09 + 0.24 * lag + 0.163 * coast;
      turn4 = -0.37 + 0.17 * breath;
      curl2 = 0.57 + 0.28 * lag - 0.23 * front3 - 0.42 * release;
    } else if (type === deadWeight) {
      const catchStep = load * (1 - release) * m.limp;
      angle2 = -0.157 - 0.17 * loose + 0.47 * pump + 0.117 * coast + 0.13 * lag + 0.24 * catchStep;
      bend = 0.168 + 0.192 * lift2 + 0.08 * breath + 0.194 * catchStep;
      flare = 0.19 + 0.071 * m.sweep + 0.054 * lift2 + 0.231 * catchStep;
      twist2 = 0.18 + 0.13 * lag;
      yaw = 0.04;
      roll = -0.15 + 0.13 * drift;
      pitch2 = 0.28 + 0.235 * coast + 0.14 * drift;
      turn4 = -0.49 + 0.24 * front3;
      curl2 = 0.06 + 0.28 * coast + 0.21 * breath;
      if (q.walking) {
        angle2 += q.walking * (0.048 + 0.245 * lift2 + 0.051 * drift);
        bend += q.walking * (0.168 + 0.243 * lift2 + 0.103 * coast);
        pitch2 += q.walking * (0.107 + 0.093 * coast + 0.067 * lag - pitch2);
        turn4 += q.walking * (0.69 - 0.17 * lift2 + 0.124 * coast + 0.088 * lag - turn4);
      }
    } else if (type === castOut) {
      angle2 = 0.857 + 0.308 * drift + 0.691 * pump + 0.254 * reach2 + 0.22 * release;
      bend = 0.43 + 0.48 * lift2 + 0.16 * coast;
      flare = 0.438 + 0.164 * breath + 0.17 * m.sweep - 0.123 * front3 + 0.171 * load;
      twist2 = 0.235 + 0.474 * lift2;
      yaw = 0.184 - 0.234 * lift2 + (leading ? 0 : 0.11 * release);
      roll = 0.24 + 0.26 * lag;
      pitch2 = 0.23 + 0.28 * drift + 0.12 * coast;
      turn4 = -0.47 + 0.36 * front3 + 0.31 * release;
      curl2 = -0.22 + 0.44 * lag - 0.24 * front3;
    } else if (type === clutch) {
      angle2 = 1.592 + 0.381 * pump + 0.207 * lag - 0.414 * release + 0.104 * run;
      bend = 1.63 + 0.26 * lift2 - 0.11 * drift - 0.46 * release;
      flare = 0.233 + 0.061 * m.twist + 0.117 * release;
      twist2 = 0.901 + 0.207 * lift2 + 0.12 * breath - 0.38 * release;
      yaw = -0.118 - 0.107 * drift + 0.148 * release;
      roll = 0.15 - 0.217 * front3;
      pitch2 = 0.07 + 0.18 * breath;
      turn4 = 0.22 + 0.34 * drift;
      curl2 = 0.59 + 0.3 * breath + 0.14 * front3 - 0.4 * release;
    } else {
      angle2 = 0.683 + 0.369 * drift + 0.688 * pump + 0.31 * reach2;
      bend = 0.43 + 0.74 * lift2 + 0.235 * breath;
      flare = 0.417 - 0.117 * front3 + 0.081 * lag;
      twist2 = 0.19 + 0.317 * lift2;
      yaw = 0.11 - 0.14 * front3;
      roll = 0.16 * front3;
      pitch2 = 0.19 + 0.31 * coast;
      turn4 = 0.18 - 0.31 * lag;
      curl2 = 0.13 + 0.42 * drift - 0.46 * front3;
    }
    const active = k === q.searchSide;
    const effort = 1 - q.free * (q.type === 5 ? 0.72 : retain[type]);
    const gather = q.gather * effort, send = q.reach * effort, fall = q.sink * effort;
    const stroke = Math.max(gather, q.arc * effort, send, fall);
    if (stroke && active) {
      const broad = type === castOut, rising = type === guard || type === clutch;
      const level2 = rising ? 0.87 : broad ? 0.16 : 0.45;
      const high = q.highArc + q.free * (level2 - q.highArc) * (rising || broad ? 0.71 : 0.18);
      const long = q.stretch * (1 - (rising ? 0.33 : 0) * q.free);
      const fold = 0.94 * gather + 0.82 * q.arc * effort * (1 - gather);
      angle2 += fold * (1.13 + 0.095 * run + 0.14 * front3 + 0.41 * high - angle2);
      bend += fold * (1.81 + 0.09 * coast - bend);
      twist2 += fold * (0.76 + 0.26 * m.guard - twist2);
      flare += fold * (0.248 + 0.134 * m.sweep - flare);
      turn4 += fold * (0.09 + 0.22 * coast - turn4);
      angle2 += send * (1.13 + long * (0.33 + 0.385 * high) + 0.134 * front3 + 0.071 * drift - angle2);
      bend += send * (1.69 - long * (1.08 + 0.15 * high) + 0.139 * coast - bend);
      flare += send * (0.248 + 0.154 * (1 - high) - 0.117 * long + 0.105 * coast - flare);
      twist2 += send * (0.296 + 0.34 * (1 - long) + 0.123 * breath - twist2);
      yaw += send * (0.087 - 0.252 * high - 0.121 * q.arc + 0.148 * fall - yaw);
      roll += send * (0.34 - 0.24 * coast - 0.17 * high - roll);
      turn4 += send * (0.33 + 0.34 * high + 0.17 * breath - turn4);
      pitch2 += send * (-0.107 - 0.18 * q.arc + 0.32 * fall + 0.103 * coast - pitch2);
      curl2 += send * (0.44 - 0.96 * long + 0.33 * fall - 0.16 * coast - curl2);
      const hang = fall * (1 - 0.64 * send) * (1 - 0.36 * run);
      angle2 += hang * (0.096 + 0.39 * pump + 0.087 * lag - angle2);
      bend += hang * (0.51 + 0.34 * front3 + 0.19 * m.rest - bend);
      flare += hang * (0.373 + 0.13 * m.sweep - flare);
      twist2 += hang * (0.143 + 0.083 * lag - twist2);
      turn4 += hang * (0.62 + 0.13 * breath - turn4);
      pitch2 += hang * (0.24 + 0.115 * coast - pitch2);
    } else if (stroke) {
      const trail = (0.72 * q.arc * effort + 0.42 * send * (1 - q.arc)) * (1 - 0.71 * q.counter);
      angle2 += trail * (-0.294 + 0.29 * pump + 0.123 * lag - angle2);
      bend += trail * (0.414 + 0.207 * front3 + 0.11 * coast - bend);
      twist2 += trail * (0.123 + 0.112 * breath - twist2);
      flare += trail * (0.343 + 0.124 * loose - flare);
      pitch2 += trail * (0.217 + 0.15 * coast - pitch2);
      turn4 += trail * (0.46 + 0.145 * lag - turn4);
      const recover2 = fall * (0.48 + q.counter * 0.44);
      angle2 += recover2 * (0.89 + 0.52 * q.counter + 0.32 * front3 - angle2);
      bend += recover2 * (1.22 + 0.48 * lift2 - bend);
      twist2 += recover2 * (0.52 + 0.34 * q.counter - twist2);
      roll += recover2 * (0.26 - 0.14 * coast - roll);
      curl2 += recover2 * (0.34 - 0.21 * front3 - curl2);
    }
    const { attack, press, follow, brake } = q;
    const hit = press * (1 - follow);
    const hold = Math.max(attack, press + (1 - press) * follow);
    const planted = (1 - walk) * hold;
    const cue = clamp2((1.51 - timer) / 0.263);
    const wind = cue * cue * (3 - 2 * cue);
    if (leading) {
      const low = type === deadWeight || type === rake;
      const high = type === guard || type === seek;
      const committed = clamp2(Math.max(press + 0.82 * (1 - press) * follow, 0.91 * attack));
      const recover2 = 1 - committed * committed * (3 - 2 * committed);
      pose2.weight = walk * (1 - Math.max(wind, follow) * (1 - recover2));
      const gather2 = clamp2(attack * (low ? 0.53 : high ? 0.18 : 0.37));
      angle2 += (1.49 - angle2) * gather2 - 0.11 * follow;
      bend += (1.24 + 0.33 * m.guard - bend) * gather2;
      flare += 0.147 * follow;
      const open = type === guard || type === clutch;
      pose2.contactRoll = (hit - 0.61 * follow) * (0.32 * (m.sweep - 0.5) + (open ? 0.39 : type === seek ? -0.27 : type === castOut ? 0.03 : -0.11));
      if (type === castOut) pose2.contactRoll += 0.19 * hit * brake * (1 - walk);
      if (type === rake) pose2.contactRoll += 1.92 * wind * (1 - wind);
      pose2.gripDelay = open ? 0.022 : low ? -0.017 : type === seek ? -0.012 : 6e-3;
    } else {
      const brace2 = type === guard || type === clutch;
      const wide = type === castOut || type === rake;
      angle2 += hit * (brace2 ? 0.34 : wide ? 0.064 : -0.27) + follow * (wide ? 0.42 : brace2 ? -0.33 : 0.28);
      bend += hit * (brace2 ? 0.21 : wide ? -0.28 : 0.072) + follow * (wide ? 0.26 : -0.15);
      flare += hit * (wide ? 0.24 : 0.07) + 0.14 * brake;
      pitch2 += 0.17 * hit - 0.16 * follow;
      curl2 += 0.27 * hit - 0.37 * follow;
      pose2.weight = (walk + 0.82 * planted) * (1 - 0.13 * hold) * (1 - trade * hold);
      const braceLoad = (0.27 * attack + 0.73 * Math.min(hold, Math.max(wind, follow))) * (1 - 0.51 * follow * follow);
      if (q.type === 7) {
        angle2 += 0.84 * braceLoad * (1.18 - angle2);
        bend += 0.88 * braceLoad * (1.57 - bend);
        twist2 += braceLoad * (0.924 - twist2);
        flare += braceLoad * (0.26 - flare);
        turn4 += braceLoad * 0.55;
      } else if (q.type === 6) {
        flare += braceLoad * 0.31;
        yaw += braceLoad * 0.164;
        angle2 -= braceLoad * 0.16;
      } else if (q.type === 1) {
        bend += braceLoad * 0.18;
        angle2 -= 0.24 * braceLoad - 0.28 * follow;
        turn4 += 0.41 * follow;
      }
      pose2.contactRoll = 0;
      pose2.gripDelay = 0;
    }
    let free = q.free * (1 - (active ? 0.88 : 0.59) * stroke);
    if (leading && type === deadWeight && timer > 1.02)
      free *= 1 - ramp3(1.51 - timer, 0, 0.12) * ramp3(timer, 1.02, 1.17);
    if (free) {
      if (type === drive) {
        const fold = free * (q.type === 0 ? 0.91 : leading ? 0.64 : 0.37);
        angle2 += fold * (1.09 + 0.69 * pump + 0.24 * lift2 + 0.18 * drift - angle2);
        bend += fold * (1.19 + 0.59 * lift2 + 0.14 * coast - bend);
        twist2 += fold * (0.44 + 0.32 * lift2 + 0.09 * lag - twist2);
        flare += fold * (0.285 + 0.12 * loose - 0.11 * lift2 - flare);
        pitch2 += fold * (0.15 + 0.18 * coast - 0.16 * lift2 - pitch2);
        turn4 -= fold * 0.18;
        curl2 += fold * (0.26 + 0.16 * lag - 0.49 * lift2 - 0.13 * front3 - curl2);
      } else if (type === guard || type === clutch) {
        const hold2 = free * (0.87 - 0.49 * release);
        angle2 += hold2 * (1.52 + 0.26 * lift2 + 0.19 * drift - angle2);
        bend += hold2 * (1.69 + 0.18 * lift2 - bend);
        twist2 += hold2 * ((type === clutch ? 1.01 : 0.58) + 0.14 * coast - twist2);
        flare += hold2 * (0.31 + 0.11 * load - flare);
        roll += hold2 * (0.3 + 0.13 * coast - roll);
        curl2 += 0.24 * hold2;
      } else if (type === deadWeight) {
        angle2 += free * (-0.28 + 0.34 * pump + 0.15 * drift + 0.14 * coast - angle2);
        bend += free * (0.22 + 0.17 * lift2 + 0.11 * breath - bend);
        pitch2 += free * (0.28 + 0.17 * coast - pitch2);
        turn4 += free * (-0.21 + 0.33 * lag - turn4);
        curl2 += free * (0.05 + 0.16 * lag + 0.19 * coast - curl2);
      } else if (type === castOut) {
        flare += free * (0.14 + 0.19 * load);
        bend -= free * (0.16 + 0.11 * front3);
        angle2 -= free * (0.16 + 0.19 * load);
      } else if (type === rake) {
        angle2 += free * (-0.27 - 0.25 * load + 0.13 * coast);
        bend -= free * (0.26 - 0.17 * lift2);
        flare += 0.11 * free * load;
      } else if (type === seek) {
        const slack = leading ? 0 : ramp3(release, 0.08, 0.38);
        angle2 += free * (0.14 + 0.19 * lift2 - 0.34 * release - 0.52 * slack);
        bend += free * 0.35 * slack;
        bend -= free * (0.19 * lift2);
        pitch2 -= free * 0.18;
      }
    }
    const looseSwing = q.free * (1 - 0.81 * Math.abs(bank));
    if (looseSwing && type === seek && !leading) {
      const weight = looseSwing * (1 - 0.9 * stroke) * (1 - 0.79 * q.crowded);
      const sweep2 = 0.82 * front3 + 0.28 * coast;
      angle2 += weight * (0.018 + 0.37 * run + 0.74 * sweep2 + 0.14 * drift - angle2);
      bend += weight * (0.19 + 0.61 * lift2 + 0.18 * coast + 0.094 * lag - bend);
      flare += weight * (0.32 + 0.1 * load + 0.05 * breath - flare);
      twist2 += weight * (0.09 + 0.23 * lift2 + 0.08 * drift - twist2);
      yaw += weight * (0.11 - 0.08 * lift2 - yaw);
      roll += weight * (-0.06 + 0.13 * coast - roll);
    } else if (looseSwing && type === drive && q.type === 0) {
      const bring = active ? q.gather : 0, open = active ? q.reach : 0;
      const push = active ? q.arc : 0;
      const use = looseSwing * (1 - 0.24 * q.sink) * (1 - 0.88 * q.ahead);
      const low = 0.72 + 0.45 * run + 0.94 * pump + 0.143 * drift - 0.55 * release;
      const forward4 = low + bring * (0.59 - low) + push * (1 - bring) * (1.11 - low);
      angle2 += use * (forward4 + open * (1.54 + 0.23 * q.highArc - forward4) - angle2);
      const crook = 1.08 + 0.43 * lift2 + 0.21 * coast + 0.18 * run;
      bend += use * (crook + 0.48 * bring + open * (0.46 + 0.42 * (1 - q.stretch) - crook) - bend);
      twist2 += use * (0.138 + 0.15 * lift2 + 0.22 * bring + 0.14 * push - 0.13 * open - twist2);
      flare += use * (0.295 + 0.042 * load - 0.135 * open - flare);
      yaw += use * (0.1 - 0.15 * push - yaw);
    } else if (looseSwing && type === guard && leading) {
      const hold2 = looseSwing * (1 - 0.54 * stroke) * (1 - 0.74 * q.ahead);
      angle2 += hold2 * (0.9 + 0.26 * lift2 + 0.19 * drift + 0.31 * release - angle2);
      bend += hold2 * (1.73 + 0.17 * lift2 + 0.11 * coast - bend);
      twist2 += hold2 * (0.53 + 0.28 * lift2 + 0.12 * coast - twist2);
      yaw += hold2 * (0.13 - 0.11 * lift2 - yaw);
    }
    if (looseSwing) {
      const extend = active ? q.reach : 0;
      const open = type === seek || type === castOut;
      const tight = type === clutch || type === guard;
      const load2 = clamp2(0.35 + 0.89 * m.tension - 0.47 * lift2);
      const weight = looseSwing * (0.82 + 0.16 * m.focus);
      const rest2 = tight ? 0.95 + 0.15 * lag : type === drive ? 1.26 * load2 - 0.43 : open ? -0.46 - 0.26 * lift2 : -0.14 + 0.22 * coast;
      const drag = type === deadWeight ? 0.39 : type === rake ? 0.29 : open ? -0.32 : type === guard ? -0.47 : 0.04;
      const roll2 = tight ? -0.86 : open ? 0.63 : type === drive ? -0.47 : 0.28;
      curl2 += weight * (rest2 + extend * (-0.78 - rest2) - curl2);
      pitch2 += weight * (drag + 0.21 * coast - 0.25 * extend + 0.15 * lag - pitch2);
      turn4 += weight * (roll2 + 0.25 * coast + 0.33 * extend - turn4);
    }
    const walking = q.walking * looseSwing * (1 - 0.74 * q.crowded);
    pose2.travel = walking;
    if (walking) {
      const open = active ? q.reach : 0;
      const brace2 = type === guard || type === clutch;
      const low = 1 - ramp3(angle2 + 0.527 * bend, 0.21, 1.32);
      const give = walking * (1 - 0.49 * open);
      const shoulder = give * (0.34 + 0.66 * load);
      if (brace2) {
        const high = 0.55 * m.guard + 0.45 * m.carry;
        angle2 -= give * (0.49 - 0.36 * high + 0.16 * release + 0.15 * coast);
        twist2 -= give * (0.21 + 0.18 * m.sweep - 0.16 * load);
        roll += shoulder * (0.14 - 0.19 * front3);
        bend += give * (0.13 * coast - 0.18 * release);
      } else {
        flare += give * (0.12 * load - 0.13 * low + 0.046 * coast);
        flare += give * low * (0.23 + 0.11 * m.sweep + 0.087 * load - flare) * 0.69;
        twist2 += give * (0.16 * lift2 - 0.065 * coast);
        angle2 -= give * (0.083 * coast + 0.063 * front3);
      }
      const drift2 = 0.092 * lag + 0.101 * coast - 0.076 * front3;
      const up4 = brace2 ? 0.022 - 0.19 * m.tension : type === drive ? 0.14 : type === rake ? 0.091 : -0.076;
      const lead2 = brace2 ? 0.08 + 0.26 * front3 : open * 0.32 + 0.19;
      const down3 = 1.19 + 0.17 * m.twist + 0.22 * step - yaw + 0.21 * twist2;
      pitch2 += walking * (up4 * (1 - low) + 0.073 * low + drift2 - 0.093 * open - pitch2) * 0.84;
      turn4 += walking * (lead2 + (down3 - lead2) * low + 0.17 * coast - turn4) * 0.8;
    }
    const inside = Math.max(0, k * q.turnIn), outside = Math.max(0, -k * q.turnOut);
    if (inside || outside) {
      angle2 += inside * (0.12 + 0.27 * pump - angle2) * 0.72 + outside * (0.66 + 0.23 * pump - angle2) * 0.53;
      bend += inside * (1.14 + 0.17 * m.guard - bend) * 0.63 + outside * (0.56 + 0.18 * m.limp - bend) * 0.54;
      flare += outside * (0.34 + 0.16 * m.sweep) + inside * (0.29 - flare) * 0.53;
      twist2 -= 0.39 * (inside + outside) * twist2;
      turn4 += outside * 0.37 - 0.21 * inside;
      pitch2 += 0.17 * outside - 0.11 * inside;
      curl2 += inside * 0.23 - outside * 0.29;
    }
    if (leading) {
      angle2 += 0.377 * q.wind;
      bend += 0.247 * q.wind;
      twist2 += 0.149 * q.wind;
      flare -= 0.075 * q.wind;
      pitch2 -= 0.201 * q.wind;
      turn4 += 0.194 * q.wind;
      curl2 -= 0.416 * q.wind;
    } else {
      angle2 -= 0.362 * q.wind;
      bend -= 0.144 * q.wind;
      flare += 0.13 * q.wind;
      curl2 += 0.307 * q.wind;
    }
    const over = Math.max(0, angle2 - 1.956);
    angle2 -= 0.47 * over;
    bend += 0.33 * over;
    bend = clamp2(bend, 0.102, 1.968);
    pose2.swing = angle2 - 0.473 * bend;
    pose2.bend = bend - 0.63;
    pose2.flare = flare + 0.16 * Math.max(0, -k * bank);
    pose2.twist = twist2;
    pose2.yaw = yaw;
    pose2.roll = roll;
    pose2.pitch = pitch2;
    pose2.pronation = turn4;
    pose2.curl = curl2;
    return pose2;
  }
  const checks = /* @__PURE__ */ new WeakMap();
  function linger(current, held, weight) {
    const lag = held - current;
    return current + weight * lag * (lag > 0 ? current / held : 1);
  }
  function pass(a, m, time, blocked, walk, step, recovery, open) {
    let pair = checks.get(a);
    const left = blocked[2], right3 = blocked[3], front3 = Math.max(blocked[0], blocked[1]);
    if (!pair || pair.key !== m.key || pair.time == null) {
      pair = { key: m.key, left, right: right3, front: front3, time };
      checks.set(a, pair);
    }
    const dt = time - pair.time;
    if (dt) {
      const ease6 = dt > 0 && dt < 0.15 ? 1 - Math.exp(-dt / (0.09 + 0.085 * m.hang)) : 1;
      pair.left += ease6 * (left - pair.left);
      pair.right += ease6 * (right3 - pair.right);
      pair.front += ease6 * (front3 - pair.front);
      pair.time = time;
    }
    const free = open * walk * (1 - q.follow);
    q.supportArm = ramp3(Math.max(q.attack, q.press), 0.13, 0.74);
    q.left = linger(left, pair.left, 0.68);
    q.right = linger(right3, pair.right, 0.68);
    q.ahead = linger(front3, pair.front, 0.64);
    const side3 = Math.max(q.left, q.right);
    q.squeeze = free * Math.max(q.ahead, side3);
    if (q.squeeze < 1e-3) {
      q.squeeze = 0;
      return;
    }
    const k = q.foldSide, hold = clamp2(0.5 + 0.5 * k * q.support);
    const push = q.left - q.right;
    const room2 = free * (1 - q.commit), close = q.squeeze * (1 - q.commit), through = room2 * side3;
    const take = room2 * q.ahead * (1 - side3);
    const high = clamp2(0.54 * m.guard + 0.82 * m.tension + 0.31 * q.release - 0.31);
    const catchUp = clamp2((pair.front - front3) * 2.3);
    q.carry = high;
    q.liftArm = clamp2(0.46 + 0.35 * k * q.support + 0.14 * k * step + 0.12 * k * recovery + 0.24 * catchUp);
    q.tilt += through * (-0.21 + 0.2 * q.support - 0.07 * step + 0.32 * k * (1 - 1.8 * high)) + take * k * (0.24 * high - 0.19 * hold);
    q.sway += room2 * 0.042 * push + take * k * (0.041 - 0.06 * hold);
    q.pivot += through * (0.105 + 0.115 * high + 0.11 * step - 0.18 * q.support + 0.22 * k * hold) + take * k * (0.29 - 0.52 * hold);
    q.hinge += close * (0.25 - 0.48 * high - 0.16 * hold + 0.18 * catchUp) - 0.065 * take;
  }
  function pressArm(k, m, front3, hand, beat, lag, trade) {
    const pose3 = pressPose;
    const side3 = k < 0 ? q.left : q.right, other = k < 0 ? q.right : q.left;
    const active = k === q.foldSide;
    const close = Math.max(side3, Math.min(q.ahead, front3), q.ahead * (active ? 0.61 : 0.15));
    const busy = k === m.lead ? 1 : ramp3(trade, 0.015, 0.34);
    const release = q.supportArm + busy * (q.commit - q.supportArm);
    const weight = q.squeeze * clamp2(1.43 * close + 0.14 * other) * (1 - hand) * (1 - release);
    const lift2 = active ? q.liftArm : 1 - q.liftArm;
    const shield = active ? (1 - ramp3(side3, 0.22, 0.78)) * ramp3(q.ahead, 0.25, 0.72) : 0;
    const up4 = k < 0 ? 1 - ramp3(front3, 0.34, 0.86) * (1 - shield) : shield * (q.highRight ? 1 - ramp3(front3, 0.42, 0.92) : 1);
    const height = clamp2(0.03 + 0.53 * q.carry + 0.56 * lift2 - 0.18 * front3 + 0.11 * lag + 0.14 * other - 0.26 * m.twist);
    const protect = ramp3(Math.max(front3, q.ahead), 0.08, 0.68);
    const draw = 1 - ramp3(0.78 * m.tension + 0.32 * m.guard + 0.17 * lift2, 0.35, 0.74);
    const behind = -0.37 - 0.17 * m.sweep - 0.12 * beat - 0.16 * lift2;
    const fold = 0.18 + 0.53 * height + 0.11 * lag - 0.33 * protect - 0.36 * draw * (1 - 0.57 * protect);
    pose3.amount = weight;
    pose3.swing = behind + (fold - behind) * up4;
    pose3.bend = -0.22 + 0.69 * lift2 + 0.14 * (1 - up4) * q.carry + up4 * (1.11 + 0.38 * height - 0.63 * lift2 + 0.115 * protect - 0.093 * draw);
    pose3.twist = 0.084 + up4 * (0.28 + 0.45 * protect + 0.12 * height + 0.1 * m.twist - 0.11 * draw);
    pose3.flare = 0.181 + 0.052 * lag + up4 * (-0.031 + 0.069 * front3 + 0.021 * draw);
    pose3.yaw = 0.073 + up4 * (-0.031 + 0.08 * lag);
    pose3.roll = 0.04 + up4 * (0.23 - 0.13 * height - 0.05 * draw);
    const role = (k === m.lead ? leadArm : otherArm)[q.type];
    const foldIn = role === drive || role === clutch;
    const drop = role === rake || role === deadWeight;
    const gather = role === rake ? up4 * (1 - 0.42 * protect) * (active ? 0.91 : 0.68) : 0;
    pose3.swing += gather * (-0.44 + 0.28 * lift2 - pose3.swing);
    pose3.bend += gather * (0.64 + 0.33 * lift2 - pose3.bend);
    pose3.twist += gather * (0.31 + 0.12 * lag - 0.14 * protect - pose3.twist);
    const turnOut = role === drive && k !== m.lead ? up4 : 0;
    const narrow = turnOut * (1 - protect) * ramp3(pose3.swing, 0.28, 0.64);
    pose3.swing -= narrow * 0.4;
    pose3.twist += narrow * (0.52 - pose3.twist);
    const rise = up4 * (1 - protect) * (role === guard ? 0.25 : role === clutch ? 0.32 : 0);
    pose3.swing += rise;
    pose3.bend -= 0.36 * rise;
    pose3.pitch = (drop ? 0.36 : foldIn ? 0.21 : 0.071) + 0.18 * beat + 0.16 * lag - up4 * (foldIn ? 0.17 : drop ? 0.35 : 0.46) - 0.32 * turnOut;
    pose3.pronation = 0.37 + 0.24 * lag + up4 * (foldIn ? -1.01 : drop ? 0.23 : -0.43);
    pose3.curl = 0.12 - 0.21 * beat - 0.11 * draw + up4 * (foldIn ? 0.72 : drop ? -0.59 : -0.68) - 1.52 * turnOut;
    const cover = protect * (role === castOut || role === clutch ? 1 : 0.18);
    pose3.open = 1 - cover;
    pose3.pitch += cover * (0.16 - 0.29 * up4 + 0.17 * beat + 0.09 * height + 0.11 * draw - pose3.pitch);
    pose3.pronation += cover * (0.53 - 0.67 * up4 + 0.15 * lag - pose3.pronation);
    return pose3;
  }
  function checkArm(a, m, k, time, rotation, bend, socket, pitch2, turn4) {
    q.wristPitch = pitch2;
    q.wristTurn = turn4;
    let pair = checks.get(a);
    if (!pair || pair.key !== m.key) {
      pair = { key: m.key };
      checks.set(a, pair);
    }
    const prev = pair[k];
    if (!prev) {
      pair[k] = { time, rotation: rotation.clone(), socket: socket.clone(), bend, pitch: pitch2, turn: turn4, pressure: q.crowded, delayed: false };
      return bend;
    }
    const dt = time - prev.time;
    if (dt === 0) {
      rotation.copy(prev.rotation);
      q.wristPitch = prev.pitch;
      q.wristTurn = prev.turn;
      return prev.bend;
    }
    let delayed = false;
    if (dt > 0 && dt < 0.15 && (q.crowded || prev.pressure || prev.delayed)) {
      const dp = pitch2 - prev.pitch, dr = turn4 - prev.turn;
      const rate = dp * dp + dr * dr, span = dt * 7.5;
      if (rate > span * span) {
        const hold = (1 - span / Math.sqrt(rate)) * (1 - q.commit) * q.free;
        q.wristPitch -= hold * dp;
        q.wristTurn -= hold * dr;
      }
      const d = bend - prev.bend;
      const step2 = 8 * (1 - Math.abs(rotation.dot(prev.rotation))) + 0.25 * d * d;
      const release = prev.delayed && !a.attack && q.crowded <= prev.pressure ? 1 - ramp3(q.crowded, 0, 0.15) : 0;
      const travel = socket.distanceToSquared(prev.socket) / (dt * dt);
      const moving = ramp3(travel, 3.05 ** 2, 5.6 ** 2) * (1 - ramp3(q.press, 0.03, 0.67));
      const limit = dt * (8.1 + Math.max(2.5 * q.press, 1.9 * release) - moving * (3.58 + 1.9 * release));
      if (step2 > limit * limit) {
        let keep = 1 - limit / Math.sqrt(step2);
        if (a.dead) {
          const left = Math.max(0, a.hurt - a.dead - dt);
          keep = Math.min(keep, left / (left + dt));
        }
        rotation.slerp(prev.rotation, keep);
        bend -= keep * d;
        delayed = true;
      }
    }
    prev.time = time;
    prev.bend = bend;
    prev.pitch = q.wristPitch;
    prev.turn = q.wristTurn;
    prev.pressure = q.crowded;
    prev.delayed = delayed;
    prev.rotation.copy(rotation);
    prev.socket.copy(socket);
    return bend;
  }
  const lines = /* @__PURE__ */ new WeakMap(), neighbours = [], closeArms = [];
  function spine(root, x, y, z, chest2, weight) {
    const f = q.frame, r = f.next, e = root.matrix.elements;
    q.turnArm = weight;
    r[12] = e[0] * x + e[8] * z;
    r[13] = e[5] * y + e[13];
    r[14] = e[2] * x + e[10] * z;
    const u = chest2.x - x, v = chest2.z - z;
    r[15] = e[0] * u + e[8] * v;
    r[16] = e[5] * (chest2.y - y);
    r[17] = e[2] * u + e[10] * v;
    r[18] = 1 / (r[15] * r[15] + r[16] * r[16] + r[17] * r[17] + 1e-3);
  }
  function clearArm(k, root, shoulder, rotation, elbow2, wrist2, turn4) {
    const frame = q.frame, e = root.matrix.elements;
    elbow2.set(0, -0.305, 0).applyQuaternion(rotation).add(shoulder);
    const x = wrist2.x + 0.19 * (wrist2.x - elbow2.x);
    const y = wrist2.y + 0.19 * (wrist2.y - elbow2.y);
    const z = wrist2.z + 0.19 * (wrist2.z - elbow2.z);
    const at = k > 0 ? 6 : 0, points = frame.next;
    frame.written |= k > 0 ? 2 : 1;
    let correction = 0, up4 = 0, out = 0;
    for (let joint2 = 0; joint2 < 2; joint2++) {
      const p = joint2 ? wrist2.set(x, y, z) : elbow2;
      const X = e[0] * p.x + e[8] * p.z + e[12], Y = e[5] * p.y + e[13], Z = e[2] * p.x + e[10] * p.z + e[14];
      const index = at + joint2 * 3;
      points[index] = X;
      points[index + 1] = Y;
      points[index + 2] = Z;
      const dz = p.z - shoulder.z, dy = p.y - shoulder.y;
      for (let i = 0; i < q.near; i++) {
        const other = closeArms[i], prev = other.last;
        if (q.turnArm && prev[18]) {
          const x2 = X - other.rootX - prev[12], y2 = Y - prev[13], z2 = Z - other.rootZ - prev[14];
          const along = clamp2((x2 * prev[15] + y2 * prev[16] + z2 * prev[17]) * prev[18]);
          const u = x2 - along * prev[15], v = y2 - along * prev[16], w = z2 - along * prev[17];
          const r = u * u + v * v + w * w;
          if (r < 0.298 ** 2) {
            const nx = u * e[0] + w * e[2], ny = v * e[5], nz = u * e[8] + w * e[10];
            const rx = p.x - shoulder.x, t = 1 - r / 0.298 ** 2;
            const f = q.turnArm * t * t * (joint2 ? 17.4 : 22.3);
            correction += f * (dz * ny - dy * nz);
            up4 += f * (dz * nx - rx * nz);
            out += f * (rx * ny - dy * nx);
          }
        }
        if (!other.valid) continue;
        if (joint2) {
          const blend = clamp2((Y - other.waist) * other.lengthInv);
          const dx = X - other.rootX - blend * (other.x - other.rootX);
          const dzWorld = Z - other.rootZ - blend * (other.z - other.rootZ);
          const h = Y - other.waist - blend * other.height;
          const r2 = dx * dx + dzWorld * dzWorld + h * h;
          if (r2 < 0.335 ** 2) {
            const u = 1 - r2 / 0.335 ** 2;
            correction += 8.7 * u * u * (h * dz * e[5] - dy * (dx * e[8] + dzWorld * e[10]));
          }
        }
        for (let j = 0; j < 12; j += 3) {
          const dx = X - prev[j] - other.moveX;
          if (Math.abs(dx) > 0.215) continue;
          const h = Y - prev[j + 1], d = Z - prev[j + 2] - other.moveZ;
          const dist2 = dx * dx + h * h + d * d;
          if (dist2 >= 0.215 ** 2) continue;
          const side3 = h * dz * e[5] - dy * (dx * e[8] + d * e[10]);
          const u = 1 - dist2 / 0.215 ** 2;
          correction += u * u * side3 * (joint2 ? 5.7 : 8.4);
          if (q.turnArm) {
            const nx = dx * e[0] + d * e[2], rx = p.x - shoulder.x;
            const f = q.turnArm * u * u * (joint2 ? 9.5 : 15);
            up4 += f * (dz * nx - rx * (dx * e[8] + d * e[10]));
            out += f * (rx * h * e[5] - dy * nx);
          }
        }
      }
    }
    if (up4 || out) {
      const room2 = clamp2((k * (elbow2.x - shoulder.x) - 0.042) * 8);
      if (k * out < 0) out *= room2;
      if (k * up4 < 0) up4 *= 0.51 + 0.49 * room2;
      const a = 0.5 * q.spaceArm / Math.sqrt(1 + 19 * (up4 * up4 + out * out));
      const y2 = a * up4, z2 = a * out;
      rotation.premultiply(turn4.set(0, y2, z2, Math.sqrt(1 - y2 * y2 - z2 * z2)));
    }
    if (correction) {
      const half = 0.5 * q.spaceArm * correction / Math.sqrt(1 + 30 * correction * correction);
      rotation.premultiply(turn4.set(-Math.sin(half), 0, 0, Math.cos(half)));
    }
  }
  // The pose last made is the one the neighbours clear, wherever its body went.
  function turnFrame(p) {
    const prev = p.last;
    p.last = p.next;
    p.next = prev;
    p.valid = p.dt && p.written === 3;
    p.next[18] = 0;
    p.written = 0;
    p.moveX = p.moveZ = 0;
  }
  function follow(a, p) {
    const dx = a.p[0] - p.rootX, dz = a.p[1] - p.rootZ;
    if (p.valid) {
      p.moveX += dx;
      p.moveZ += dz;
    }
    p.rootX = a.p[0];
    p.rootZ = a.p[1];
    p.x += dx;
    p.z += dz;
  }
  // `held`: the limbs stay as they were posed, and only the body's place is new.
  function stage(a, i, t, weight, held) {
    const g = a.gait;
    if (!weight || !g || a.titlePose || a.special || a.boss || a.entry || a.ragdoll) {
      neighbours[i] = null;
      return;
    }
    let p = lines.get(a);
    if (!p) {
      p = { since: t, across: 0, along: 0, dx: 0, dz: 0, last: new Float32Array(19), next: new Float32Array(19) };
      lines.set(a, p);
    }
    neighbours[i] = p;
    if (p.time === t && t != null) return;
    if (held) {
      if (!p.held) turnFrame(p);
      p.held = true;
      follow(a, p);
      return;
    }
    const dt = t - p.time;
    p.dt = dt > 0 && dt < 0.15 && p.sampled === p.time ? dt : 0;
    if (!p.dt) p.since = t;
    if (!p.held) turnFrame(p);
    p.held = false;
    if (!p.dt) p.valid = false;
    follow(a, p);
    p.waist = (p.floor || 0) + 0.88 * a.scale;
    p.height = 0.49 * a.scale;
    p.lengthInv = 1 / p.height;
    p.oldX = p.dx;
    p.oldZ = p.dz;
    p.level = p.dt ? p.floor : null;
    const use = p.dt ? ramp3(t - p.since, 0, 0.065) : 0;
    const u = p.across * use;
    const v = (0.145 + 0.182 * g.drive + 0.051 * g.run) * a.scale * (1 - use) + p.along * use;
    const s = Math.sin(g.yaw), c = Math.cos(g.yaw);
    p.sideX = c;
    p.sideZ = -s;
    p.x = a.p[0] + c * u + s * v;
    p.z = a.p[1] - s * u + c * v;
    p.free = 1 - 0.968 * ramp3(g.reach, 0.3, 0.96) * (1 - ramp3(g.follow, 0.02, 0.54));
    p.time = t;
  }
  function evade(a, cast, positions, root, x, z, open) {
    const sample = lines.get(a);
    if (!sample) return false;
    sample.sampled = sample.time;
    sample.floor = root.position.y;
    q.frame = sample;
    q.spaceArm = open * q.squeeze * (1 - q.commit);
    const e = root.matrix.elements;
    sample.across = x * root.scale.x;
    sample.along = z * root.scale.z;
    const px = a.p[0] + x * e[0] + z * e[8], pz = a.p[1] + x * e[2] + z * e[10];
    let dx = 0, dz = 0;
    for (let j = 0; j < cast.length; j++) {
      const p = neighbours[j];
      if (!p || p === sample) continue;
      const u = px - p.x;
      if (Math.abs(u) > 0.99) continue;
      const v = pz - p.z, r2 = u * u + v * v;
      if (r2 < 0.99 ** 2 && p.dt && q.spaceArm) closeArms[q.near++] = p;
      if (r2 > 0.66 ** 2) continue;
      const sideA = u * sample.sideX + v * sample.sideZ, sideB = u * p.sideX + v * p.sideZ;
      const side3 = ramp3((sideA * sideA + sideB * sideB) / (r2 + 0.012), 1.13, 1.87);
      const hold = (1 - sample.free) * (1 - p.free);
      const span = (0.251 - 0.028 * hold + 0.045 * side3 * (1 - hold)) * (a.scale + cast[j].scale);
      if (r2 >= span * span) continue;
      const r = Math.sqrt(r2), inset = span - r;
      const blend = 0.81 * (1 - ramp3(r, 0.04, 0.34));
      const nx = u + blend * (a.p[0] - positions[4 * j]);
      const nz = v + blend * (a.p[1] - positions[4 * j + 1]);
      const share = sample.free / (sample.free + p.free);
      const level2 = p.level == null ? 1 : 1 - ramp3(Math.abs(sample.floor - p.level), 0.36, 0.97);
      const move = level2 * positions[4 * j + 2] * share * inset * inset / (inset + 0.117) / Math.sqrt(nx * nx + nz * nz + 3e-3);
      dx += nx * move;
      dz += nz * move;
    }
    const total = dx * dx + dz * dz;
    if (total) {
      const k = 1 / Math.sqrt(Math.sqrt(1 + (total / 0.214 ** 2) ** 2));
      dx *= k;
      dz *= k;
    }
    if (sample.dt) {
      const u = dx - sample.oldX, v = dz - sample.oldZ, travel = u * u + v * v;
      const limit = 2.14 * sample.dt;
      if (travel > limit * limit) {
        const k = limit / Math.sqrt(travel);
        dx = sample.oldX + u * k;
        dz = sample.oldZ + v * k;
      }
    }
    sample.dx = dx;
    sample.dz = dz;
    if (!dx && !dz) return false;
    q.slipX = open * (dx * e[0] + dz * e[2]) / (root.scale.x * root.scale.x);
    q.slipZ = open * (dx * e[8] + dz * e[10]) / (root.scale.z * root.scale.z);
    return true;
  }
  return { body, firstStep, arm, pressure, reachLine, pass, pressArm, checkArm, stage, evade, spine, clearArm };
}

// base/src/composure.js
var reach = [0.047, 0.274, 0.112, 0.201, 0.278, 0.051, 0.221, 0.074];
var list = [-0.057, 0.052, -0.057, 0.112, 0.081, 2e-3, -0.092, -0.065];
var cant = [0.186, 0.046, -0.13, -0.237, -0.218, 2e-3, 0.169, 0.226];
var twist = [-0.19, -0.34, -0.24, 0.19, 0.29, 0.018, -0.27, -0.19];
var head = [0.046, -0.106, 0.097, 0.146, 0.125, -0.022, -0.11, 0.106];
var flex = [0.41, 0.74, 0.37, 0.92, 0.95, 0.31, 0.72, 0.54];
var ease3 = (t) => {
  t = clamp2(t);
  return t * t * (3 - 2 * t);
};
var delay = [0.31, 0.62, 0.41, 0.07, 0.01, 0.23, 0.81, 0.54];
var foldBack = [0.27, 0.94, 0.27, 0.32, 0.87, 0.18, 0.63, 0.12];
function spring(p, target2, dt, w, e) {
  const v = (target2 - p.goal) / dt;
  const lag = 2 * v / w, x = p.at - p.goal + lag, d = p.speed - v;
  const step = (d + w * x) * dt;
  p.at = target2 - lag + (x + step) * e;
  p.speed = v + (d - w * step) * e;
  p.goal = target2;
}
function axis(at) {
  return { at, goal: at, speed: 0 };
}
function composure() {
  const checks = /* @__PURE__ */ new WeakMap(), pose2 = {}, arm = {};
  function carry(a, m, line2, blocked, walk, run, acting, sway, lean, width, depth, step) {
    const g = a.gait, b = g.balance;
    const slack = a.attack > 1.17 ? ease3((a.attack - 1.32) / 0.19) : ease3((0.625 - a.attack) / 0.29);
    const distance = a.rangeOrigin === a.p && a.range != null ? a.range : Infinity;
    const room2 = ease3((distance - 1.29 - 0.33 * a.speed) / 1.62);
    const moving = acting * walk * slack * (1 - 0.85 * g.follow);
    const motion = moving * (0.86 + 0.14 * room2);
    const id = line2.type, k = m.lead;
    const near = acting * ease3((2.97 + 0.54 * a.speed - distance) / 1.96);
    const late = delay[id], scoop = foldBack[id];
    const waiting = a.attack > 1.17;
    const ready = waiting ? ease3((a.attack - 1.239 - 0.1 * (1 - late)) / (0.171 + 0.057 * late)) : ease3((0.59 - a.attack) / 0.316);
    const gather = near * ready * walk * (1 - g.follow);
    const coil = waiting ? near * ease3((a.attack - 1.212) / 0.138) * ease3((1.51 - a.attack) / 0.106) : 0;
    const reset = near * g.follow * (1 - g.drive) * (1 - 0.53 * g.reach);
    if (!(motion || gather || reset || coil)) return null;
    const weak = flex[id], load = b?.load ?? line2.support;
    const sideLoad = k * load;
    const shock = b?.trunk ?? step * step;
    const drop = weak * (0.5 + 0.5 * sideLoad) * (0.42 + 0.58 * shock);
    const drive2 = (b?.press ?? 0.35) - 0.35;
    const arc = g.bank ?? 0, trail = g.trail ?? 0, steer2 = 0.58 * arc + 0.42 * trail;
    const cut = arc - trail, brace2 = Math.max(0, -load * steer2);
    const early = blocked[3] - blocked[2], side3 = Math.max(blocked[3], blocked[2]);
    const front3 = Math.min(blocked[0], blocked[1]);
    const press = blocked[1] - blocked[0];
    const clock = a.phase / (2.8 * a.speed);
    let p = checks.get(a);
    if (!p || p.key !== m.key || clock < p.time || clock - p.time > 0.22) {
      p = { key: m.key, time: clock, side: side3, front: front3, edge: early, gap: press, spine: null };
      checks.set(a, p);
    } else if (clock > p.time) {
      const dt = clock - p.time;
      const take = 1 - Math.exp(-dt * (10 + 5 * m.pivot));
      p.edge += (early - p.edge) * take;
      p.gap += (press - p.gap) * take;
      p.side += (side3 - p.side) * take;
      p.front += (front3 - p.front) * (front3 > p.front ? take : 1 - Math.exp(-dt * (4 + 3 * m.spring)));
      p.time = clock;
    }
    const wait = p.front, thread = p.side;
    const close = Math.max(thread, wait);
    const free = motion * (1 - 0.27 * close);
    const slip = 0.51 * p.gap + 0.73 * p.edge;
    const release = clamp2((wait - front3) * 1.66);
    const catchUp = clamp2(1.73 * ((g.motion ?? 0) - (g.coast ?? 0)) + 0.56 * release);
    const brake = clamp2((b?.slow ?? 0) + 1.88 * (g.absorb ?? 0));
    const hold = wait * (0.35 + 0.65 * brake);
    const loaded = drop * (1 - 0.43 * run);
    const space = 1 - 0.56 * thread;
    const across3 = k * (list[id] + 0.058 * loaded) + (0.014 + 0.046 * weak) * load * (1 - 0.59 * run);
    const lateral = space * across3 - 0.058 * slip + 0.075 * steer2 + 0.046 * steer2 * brace2 - 0.036 * cut;
    const along = reach[id] + 0.046 * run + 0.054 * loaded + 0.039 * drive2 + 0.031 * line2.arc + 0.064 * catchUp - 0.126 * hold - 0.035 * thread + 0.056 * brake * (1 - wait);
    const mix3 = free * 0.738;
    const dx = mix3 * (lateral - sway * width), dz = mix3 * (along - lean * depth);
    const give = 1 / Math.sqrt(1 + (dx / 0.086) ** 2 + (dz / 0.152) ** 2);
    pose2.x = sway + give * dx / width;
    pose2.z = lean + give * dz / depth;
    pose2.turn = free * (k * (twist[id] + 0.129 * loaded) + 0.21 * cut + 0.073 * trail + 0.103 * steer2 * brace2) + motion * (0.24 * p.gap + 0.072 * thread * (1 - wait));
    pose2.roll = motion * (k * (cant[id] - 0.126 * loaded) + 0.13 * slip - 0.139 * steer2 - 0.055 * load);
    pose2.tip = motion * (k * head[id] - 0.106 * k * loaded - 0.097 * slip + 0.066 * steer2);
    pose2.nod = motion * ((weak - 0.54) * 0.073 + 0.093 * loaded + 0.074 * brake - 0.12 * catchUp - 0.089 * wait);
    pose2.look = motion * (0.13 * cut - 0.106 * slip);
    const send = waiting ? ease3((1.51 - a.attack) / (0.146 + 0.125 * late)) : 0;
    const roomToTurn = (1 - 0.81 * thread) * (1 - 0.52 * Math.abs(p.gap));
    const lineUp = (1 - 0.93 * wait) * (1 - 0.39 * Math.abs(p.gap));
    pose2.prepare = gather * lineUp;
    pose2.withdraw = reset * lineUp * roomToTurn;
    pose2.transfer = 0.5 + 0.5 * sideLoad;
    pose2.send = send;
    pose2.releaseArm = clamp2(0.47 + 0.44 * m.sweep - 0.46 * line2.arc);
    pose2.coil = id === 6 ? coil * lineUp : 0;
    pose2.tension = m.tension;
    if (gather || reset || coil) {
      const impact = clamp2(shock), landing2 = pose2.transfer;
      const bend = scoop * (0.68 + 0.32 * landing2);
      const low = 2 * bend - 0.71;
      const turn5 = (1 - 0.57 * thread) * (1 - 0.22 * Math.abs(p.gap));
      const weight = (1 - 0.79 * wait) * turn5;
      const load2 = gather * weight, back = reset * weight * roomToTurn, stepIn = coil * weight;
      const chest2 = load2 * (0.73 + 0.27 * impact), recover2 = back * (1 - 0.47 * impact);
      const give2 = clamp2(0.41 + 0.43 * m.limp + 0.16 * landing2);
      const shift2 = (0.044 + 0.049 * scoop) * sideLoad;
      const across4 = k * (1.19 * list[id] + shift2 + 0.033 * low);
      const along2 = 0.029 + 0.29 * scoop + 0.053 * impact + 0.015 * run;
      const mix4 = 0.84 * load2;
      const dx2 = mix4 * (across4 - pose2.x * width) + k * (stepIn * (0.058 * low - 0.023 * sideLoad) - 0.071 * recover2);
      const dz2 = mix4 * (along2 - pose2.z * depth) + stepIn * (0.118 * scoop - 0.068) + back * (0.119 - 0.183 * scoop - 0.047 * impact);
      const scale = 1 / Math.sqrt(1 + (dx2 / 0.094) ** 2 + (dz2 / 0.132) ** 2);
      pose2.x += scale * dx2 / width;
      pose2.z += scale * dz2 / depth;
      const rise = id === 3 ? 0.14 : id === 5 ? -0.12 : 0.102 - 0.29 * bend;
      const hitch = clamp2(1.67 * (m.guard - 0.18)) - 0.32;
      pose2.turn += k * (load2 * (0.28 * late - 0.164 + 0.148 * sideLoad - 0.22 * send) + stepIn * (0.44 * late - 0.206 - 0.145 * give2) - 0.39 * recover2);
      pose2.roll += k * (chest2 * (rise + 0.057 * send) + stepIn * (0.126 - 0.285 * scoop + 0.095 * hitch) + back * (0.36 * scoop - 0.18));
      pose2.dip = chest2 * (0.091 * scoop - 0.052 + 0.075 * impact - 0.057 * send) + stepIn * (0.101 * scoop - 0.08) - back * (0.11 - 0.097 * scoop);
      pose2.lag = k * (load2 * (0.092 - 0.161 * late + 0.058 * send) + 0.13 * recover2 + 0.069 * stepIn * sideLoad);
      pose2.tip += k * (chest2 * (0.15 - 0.34 * bend) + stepIn * (0.14 - 0.193 * bend) - 0.17 * recover2);
      pose2.clavicle = k * (chest2 * (0.117 * rise + 0.011 * send) + stepIn * (0.013 - 0.036 * scoop) - 0.014 * recover2);
    } else pose2.dip = pose2.lag = pose2.clavicle = 0;
    pose2.track = p;
    pose2.free = slack * acting * line2.free * (1 - 0.84 * close) * ease3(walk / 0.078);
    pose2.weight = moving * room2 * (1 - 0.22 * close);
    pose2.release = moving * (0.61 + 0.39 * room2);
    pose2.fold = wait;
    pose2.drive = catchUp;
    if (a.attack > 0 || a.dead || a.hurt) p.releaseAt = clock;
    const released = p.releaseAt == null ? 1 : ease3((clock - p.releaseAt) / 0.33);
    pose2.walkEase = released * line2.walking * pose2.weight * (1 - 0.57 * close) * (1 - 0.47 * run);
    const counter = id === 4 ? (0.66 + 0.32 * m.guard) * (0.91 - 0.09 * sideLoad) : 0;
    pose2.carrySide = id === 4 ? -k : line2.searchSide;
    const travel = id === 3 || id === 0 ? 1 : id === 7 ? 0.24 : 0.42;
    const lift2 = ease3((line2.arc + 2 * line2.reach - 0.5) / 1.5);
    pose2.carryWeight = counter + (1 - counter) * travel * lift2;
    pose2.manner = m;
    pose2.rush = run;
    pose2.load = load;
    pose2.steer = steer2;
    pose2.drop = loaded;
    return pose2;
  }
  function settle(m, run, x, y, z, sway) {
    const p = pose2.track;
    const q = p.spine ??= { time: p.time, x: axis(x), y: axis(y), z: axis(z), sway: axis(sway), carry: axis(pose2.carryWeight) };
    const dt = p.time - q.time;
    pose2.dt = dt;
    if (dt > 0) {
      const w = 19 + 9 * m.tension + 7 * m.spring - 5 * m.hang + 7 * run;
      const e = Math.exp(-w * dt);
      pose2.w = w;
      pose2.decay = e;
      spring(q.x, x, dt, w, e);
      spring(q.y, y, dt, w, e);
      spring(q.z, z, dt, w, e);
      spring(q.sway, sway, dt, w, e);
      spring(q.carry, pose2.carryWeight, dt, w, e);
      q.time = p.time;
    }
    pose2.carryWeight = q.carry.at;
    const dx = q.x.at * (0.75 + 0.15 * run) - x, dy = q.y.at - y, dz = q.z.at - z;
    const weight = 0.94 * pose2.free;
    const across3 = weight / Math.sqrt(1 + (dx / 0.125) ** 2 + (dz / 0.099) ** 2);
    pose2.rollShift = 0.67 * weight * (q.sway.at - sway);
    pose2.dx = across3 * dx;
    pose2.dz = across3 * dz;
    pose2.dy = weight * dy / Math.sqrt(1 + (dy / 0.057) ** 2);
  }
  function turn4(angle2) {
    const q = pose2.track.spine;
    if (!q.turn) q.turn = axis(angle2);
    else if (pose2.dt > 0) spring(q.turn, angle2, pose2.dt, pose2.w, pose2.decay);
    return angle2 + 0.46 * pose2.free * (q.turn.at - angle2);
  }
  function elbow2(p, line2, k, leading, beat, swing, flare, squeeze, obstructed, hand) {
    const id = line2.type;
    const free = p.weight * (1 - hand) * (1 - obstructed) ** 2 * (1 - squeeze);
    const crest = ease3((swing - 0.47) / 0.75);
    const inward = Math.max(0, k * p.steer), outward = Math.max(0, -k * p.steer);
    const drive2 = 0.23 * p.drive + 0.12 * p.rush;
    const carry2 = clamp2(0.5 + k * p.load * 0.48), drop = p.drop;
    const catchStep = clamp2(0.5 - 0.52 * beat + 0.24 * p.drive);
    const stretch = clamp2(1.23 * line2.reach);
    let aim = swing, lift2 = flare, weight = 0, bend = 0;
    if (leading) {
      switch (id) {
        case 0:
          weight = 0.71;
          aim = 0.034 - 0.25 * beat + 0.59 * stretch + 0.086 * drive2;
          bend = 0.96 + 0.18 * carry2 - 0.57 * stretch;
          lift2 = 0.35 - 0.16 * stretch;
          break;
        case 1:
          weight = 0.73;
          aim = 0.83 + 0.39 * catchStep + 0.17 * stretch + 0.13 * drive2;
          bend = 0.37 - 0.54 * catchStep + 0.11 * stretch;
          lift2 = 0.22 + 0.17 * carry2;
          break;
        case 2:
          weight = 0.76;
          aim = -0.11 + 0.35 * catchStep + 0.23 * stretch;
          bend = 1.15 + 0.116 * carry2;
          lift2 = 0.21;
          break;
        case 3:
          weight = 0.61;
          aim = -0.18 - 0.56 * beat + 0.52 * stretch;
          bend = -0.21 + 0.44 * catchStep;
          lift2 = 0.43 + 0.275 * drop;
          break;
        case 4:
          weight = 0.79;
          aim = -0.46 - 0.26 * beat - 0.36 * drop;
          bend = -0.293 - 0.116 * beat;
          lift2 = 0.31 + 0.16 * drop;
          break;
        case 5:
          weight = 0.63;
          aim = 0.064 - 0.73 * beat + 0.29 * stretch;
          bend = 0.68 - 0.27 * beat + 0.051 * carry2;
          lift2 = 0.27 - 0.072 * carry2;
          break;
        case 6:
          weight = 0.66;
          aim = 0.31 - 0.42 * beat + 0.18 * stretch + 0.14 * drive2;
          bend = 0.19 - 0.28 * beat;
          lift2 = 0.51 + 0.13 * carry2;
          break;
        case 7:
          weight = 0.77;
          aim = 0.68 + 0.42 * carry2 + 0.06 * stretch;
          bend = 1.15 - 0.16 * carry2;
          lift2 = 0.29 - 0.11 * carry2;
          break;
      }
    } else if (id === 3 || id === 4) {
      weight = id === 3 ? 0.65 : 0.61 * ease3((swing + 0.79) / 0.89);
      aim = id === 3 ? 0.68 + 0.57 * catchStep : 0.04 + 0.79 * catchStep;
      bend = id === 3 ? 0.81 + 0.19 * carry2 : 0.089 + 0.36 * carry2;
      lift2 = 0.24 + 0.11 * carry2;
    } else if (id === 7 || id === 6 || id === 1) {
      weight = 0.65;
      aim = -0.47 - 0.33 * beat;
      lift2 = 0.247 + 0.104 * catchStep;
      bend = -0.29 - 0.146 * beat;
    } else if (id === 0 || id === 5) {
      weight = 0.56;
      aim = -0.11 - 0.63 * beat + 0.166 * drive2;
      bend = (id === 5 ? 0.77 : -0.14) - 0.26 * beat;
      lift2 = 0.27 + 0.116 * catchStep;
    }
    const rest2 = p.walkEase * (1 - p.prepare);
    arm.drape = 0;
    if (rest2) {
      const m = p.manner, held = leading ? m.carry : m.guard;
      const drag = leading ? id === 4 : id === 1 || id === 6 || id === 7;
      const brace2 = drag ? 0 : held * held * (0.42 + 0.58 * line2.release);
      const send = k === line2.searchSide ? line2.reach * line2.stretch : 0;
      const forward4 = clamp2(0.48 - 0.43 * beat);
      const sweep2 = (0.28 + 0.11 * m.sweep + 0.094 * p.rush) * (1 - 0.54 * brace2) * beat;
      const angle2 = -0.096 - sweep2 + 0.28 * brace2 - 0.13 * drop + 0.06 * p.drive + 0.05 * p.steer;
      const curl2 = id === 3 && !leading ? m.crook * m.crook * (1 - brace2) * (1 - send) * (1 - forward4) : 0;
      const fold = 0.23 + 0.28 * forward4 + 0.16 * p.rush + 1.03 * brace2 + 1.08 * curl2;
      const rise = send ? send * (0.83 + 0.38 * line2.highArc) : 0;
      const bearing2 = k === p.carrySide;
      const across3 = bearing2 && id === 3 && !leading ? m.crook * (1 - m.guard) * (1 - forward4) : 0;
      const hang = bearing2 && id === 0 ? m.hang : 0;
      const hold = p.carryWeight * (bearing2 ? 0.93 - 0.94 * across3 : 0.46 + 0.29 * forward4);
      const u = rest2 * (drag ? 0.65 : 0.82 - 0.31 * send - 0.15 * brace2) * (1 - hold);
      aim += u * (angle2 + rise - aim);
      bend += u * (fold - 0.63 + send * (0.29 - 0.47 * brace2) - bend);
      lift2 += u * (0.185 + 0.056 * m.hang + 0.084 * send + 0.063 * drop - lift2);
      bend += rest2 * hold * (1 - brace2) * (bearing2 ? 0.048 + 0.105 * m.crook * (1 - forward4) : 0.15 * forward4);
      weight += u * (1 - weight);
      const load = rest2 * p.carryWeight;
      aim -= load * 0.26 * hang;
      bend -= load * 0.19 * hang;
      lift2 += load * (0.13 * across3 + (bearing2 && id === 4 ? 0.145 * m.guard : 0));
      if (bearing2 && id === 3 && !leading) {
        const loose = rest2 * (0.26 + 0.59 * m.guard) * (1 - 0.41 * send);
        aim += loose * (0.204 - 0.69 * beat + 0.137 * k * p.load - 0.193 * m.hang + 0.32 * send - aim);
        bend += loose * (0.045 - 0.163 * beat - 0.21 * k * p.load - 0.117 * send - bend);
        lift2 += loose * (0.33 + 0.086 * forward4 - lift2);
        weight += loose * (1 - weight);
      }
      arm.across = load * across3;
      const firm = m.tension * (0.38 + 0.62 * held);
      arm.drape = free * (u + rest2 * (1 - u) * (0.18 + 0.56 * firm));
      arm.pitchDown = 0.089 + 0.12 * m.hang + 0.11 * send + 0.117 * beat - 0.073 * brace2 - firm * (0.43 + 0.18 * forward4) + 0.109 * k * p.load;
    }
    const open = free * weight * (1 - 0.53 * p.fold);
    arm.swing = open * (aim - swing) + free * (0.29 * inward - 0.39 * outward);
    arm.flare = open * (lift2 - flare) + free * 0.226 * outward;
    arm.tuck = open;
    arm.bend = bend;
    arm.give = leading && id === 0 ? free * crest * 0.27 : 0;
    arm.amount = 0;
    const space = (1 - obstructed) * (1 - squeeze);
    const prepare = leading ? p.prepare : 0.28 * p.prepare;
    if ((prepare || p.withdraw || p.coil) && space) {
      const freed = space * (1 - 0.75 * p.fold) * (1 - 0.84 * obstructed) * (1 - 0.62 * squeeze);
      const raise = clamp2(0.5 - 0.46 * beat), heel = p.transfer;
      const extend = p.send;
      const out = leading ? p.coil * 0.36 : 0;
      const send = freed * (prepare + out) * (leading ? 1 : 1 - hand);
      const back = p.withdraw * freed * (1 - 0.73 * hand) * (leading ? 0.82 : 0.29);
      const hang = foldBack[id];
      let angle2, fold, wing, turn5, twist2, pitch2, spin3, curl2;
      if (leading) {
        switch (id) {
          case 0:
            angle2 = -0.3 + 0.97 * raise;
            fold = 1.11 + 0.16 * raise;
            wing = 0.39 - 0.12 * raise;
            turn5 = 0.74;
            twist2 = 0.089;
            pitch2 = -0.28;
            spin3 = -0.68;
            curl2 = 0.81;
            break;
          case 1:
            angle2 = 1.14 + 0.54 * raise - 0.2 * heel;
            fold = -0.13 + 0.16 * heel;
            wing = 0.22 - 0.1 * raise;
            turn5 = 0.23;
            twist2 = -0.08;
            pitch2 = -0.38;
            spin3 = 0.68;
            curl2 = -0.81;
            break;
          case 2:
            angle2 = 0.146 + 0.36 * heel;
            fold = 1.17;
            wing = 0.33;
            turn5 = 0.75;
            twist2 = 0.09;
            pitch2 = -0.27;
            spin3 = -0.58;
            curl2 = 0.76;
            break;
          case 3:
            angle2 = 0.58 + 0.81 * raise;
            fold = 0.36 + 0.32 * raise;
            wing = 0.63 - 0.27 * heel;
            turn5 = 0.53;
            twist2 = 0.12;
            pitch2 = 0.32;
            spin3 = 0.41;
            curl2 = 0.16;
            break;
          case 4:
            angle2 = -0.24 + 0.55 * raise;
            fold = -0.23 + 0.23 * raise;
            wing = 0.36;
            turn5 = 0.12;
            twist2 = 0.15;
            pitch2 = 0.27;
            spin3 = -0.23;
            curl2 = -0.24;
            break;
          case 5:
            angle2 = -0.61 + 0.94 * raise;
            fold = 0.76 + 0.32 * raise;
            wing = 0.28;
            turn5 = 0.21;
            twist2 = 0.08;
            pitch2 = 0.024;
            spin3 = -0.31;
            curl2 = 0.41;
            break;
          case 6:
            angle2 = -0.38 + 0.58 * raise;
            fold = 0.12 + 0.29 * raise;
            wing = 0.46 + 0.341 * raise + 0.09 * extend;
            turn5 = 0.28 + 0.31 * heel;
            twist2 = 0.12;
            pitch2 = 0.28;
            spin3 = 0.63;
            curl2 = -0.67;
            break;
          default:
            angle2 = 0.53 + 0.36 * heel;
            fold = 1.24;
            wing = 0.34 - 0.12 * heel;
            turn5 = 0.32;
            twist2 = 0.16;
            pitch2 = -0.29;
            spin3 = -0.81;
            curl2 = 0.86;
        }
        const uncoil = extend * (id === 6 ? 0.34 : id === 7 ? 0.21 : 0.91);
        angle2 += uncoil * (1.28 - 0.18 * hang - angle2);
        fold += uncoil * (0.16 + 0.33 * hang - fold);
        wing += uncoil * (0.28 + 0.19 * hang - wing);
        pitch2 -= 0.23 * extend;
        spin3 += 0.35 * extend;
        curl2 -= 0.92 * extend;
      } else {
        const catchUp = id === 4 || id === 3 || id === 2;
        angle2 = catchUp ? 0.14 + 0.49 * raise : -0.7 + 0.59 * raise + 0.17 * beat;
        fold = catchUp ? 0.69 + 0.36 * raise : -0.27 + 0.21 * raise;
        turn5 = catchUp ? 0.61 : 0.13;
        twist2 = 0.12;
        wing = catchUp ? 0.36 : 0.45 + 0.15 * raise;
        pitch2 = catchUp ? -0.23 : 0.21;
        spin3 = catchUp ? -0.51 : 0.48;
        curl2 = catchUp ? 0.36 : -0.23;
      }
      const fall = leading ? hang : 1 - hang;
      const amount = clamp2((0.57 + 0.39 * p.releaseArm) * send + 0.83 * back);
      const release = back / (back + send || 1);
      arm.amount = amount;
      arm.aim = angle2 + release * (0.27 - 0.89 * fall + 0.42 * raise - angle2);
      arm.fold = fold + release * (1.14 - 1.49 * fall + 0.17 * raise - fold);
      arm.wing = wing + release * (0.28 + 0.23 * fall - wing);
      arm.turn = turn5 + release * (0.69 - 0.51 * fall - turn5);
      arm.yaw = twist2;
      arm.pitch = pitch2 + release * (0.44 * fall - 0.21 - pitch2) + 0.23 * beat;
      arm.spin = spin3 + release * (0.84 * fall - 0.41 - spin3);
      arm.curl = curl2 + release * (0.64 - 0.68 * fall - curl2) + 0.19 * beat + 0.41 * (p.tension - 0.5);
    }
    return arm;
  }
  return { carry, settle, turn: turn4, elbow: elbow2 };
}

// base/src/tailoring.js
var sleevePitch = Math.PI * 0.5;
function raiseNeck(row, i, tilt, rise) {
  const axis5 = row.getY(i) + 0.58 * row.getZ(i);
  row.setX(i, row.getX(i) + tilt * axis5);
  row.setW(i, row.getW(i) + rise * axis5);
}
function fitting() {
  const lining = new Matrix4().makeScale(0.91, 1, 0.95).setPosition(0, -0.016, 5e-3);
  const reference = new Matrix4(), relative = new Matrix4(), inv = new Quaternion();
  const offset2 = new Vector3(), axis5 = new Quaternion();
  const hem = new Euler(), fit2 = new Vector3();
  const belt = new Matrix4(), direction = new Vector3(), drawUp = new Vector3();
  let stride, slot, shirt, scale;
  const size = new Vector3();
  const roll = [-1, 1].map((s) => new Quaternion(0, 0, s * Math.sin(sleevePitch / 2), Math.cos(sleevePitch / 2)));
  return {
    target(obj, open = false) {
      reference.compose(obj.position, obj.quaternion, obj.scale);
      if (open) reference.multiply(lining);
    },
    knee(obj) {
      this.target(obj);
      if (stride) {
        const e = reference.elements;
        e[12] += drawUp.x;
        e[13] += drawUp.y;
        e[14] += drawUp.z;
      }
    },
    pin(mesh, local2) {
      const e = relative.copy(local2).invert().multiply(reference).elements;
      const { yokeX, yokeY, yokeZ } = mesh.geometry.attributes, i = mesh.count;
      yokeX.setXYZW(i, e[0], e[4], e[8], e[12]);
      yokeY.setXYZW(i, e[1], e[5], e[9], e[13]);
      yokeZ.setXYZW(i, e[2], e[6], e[10], e[14]);
    },
    waist(mesh, obj, x, y, z, turn4, roll2, stocky, free, hip = 1) {
      size.copy(obj.scale);
      scale = Math.min(255, Math.round(size.x * 144)) + 256 * Math.min(255, Math.round(size.y * 112)) + 65536 * Math.min(255, Math.round(size.z * 144));
      slot = mesh.count;
      stride = mesh.geometry.attributes.stride;
      shirt = mesh.geometry.attributes.elbowFlex;
      if (free) {
        this.target(obj);
        stride.setXYZW(slot, 0, 0, 0, 0);
        stride = null;
      } else {
        reference.makeRotationFromEuler(hem.set(0, turn4, roll2)).scale(fit2.set((1.074 + 0.039 * stocky) * hip, 1, (1.074 + 0.075 * stocky) * hip));
        belt.copy(reference).invert();
        const e = reference.elements;
        drawUp.set(8e-3 * e[4], 8e-3 * e[5], 8e-3 * e[6]);
        reference.setPosition(x + 0.45 * e[4], y + 0.45 * e[5], z + 0.45 * e[6] - 4e-3);
      }
    },
    collar(q) {
      const turn4 = Math.round(30 * (q.x * q.z - q.w * q.y));
      const lean = Math.round(30 * (q.x * q.y + q.w * q.z));
      const wear = shirt.getW(slot);
      shirt.setW(slot, wear + Math.sign(wear) * (32 * (16 + lean) + 16 + turn4) / 262144);
    },
    thigh(side3, bone) {
      if (!stride) return;
      direction.copy(bone).negate().transformDirection(belt);
      if (side3 < 0) stride.setXY(slot, direction.x, direction.z);
      else {
        stride.setZ(slot, direction.x);
        stride.setW(slot, direction.z);
      }
    },
    shoulder(mesh, arm, yoke, side3, chest2, shoulder, breadth, slope = 0, neck, active = 0) {
      const shrug2 = offset2.copy(shoulder).sub(chest2).applyQuaternion(inv.copy(yoke).invert()).y;
      axis5.copy(inv.copy(arm).invert()).multiply(yoke);
      const lift2 = Math.min(1, 2.25 * (axis5.x * axis5.x + axis5.z * axis5.z));
      const press = Math.max(0, 2 * (axis5.x * axis5.w - axis5.y * axis5.z)) ** 2;
      const raised = Math.max(0, 2 * (axis5.x * axis5.x + axis5.z * axis5.z) - 1);
      const draw = Math.max(0, Math.min(1, 0.211 + 0.18 * lift2 + 0.25 * (press + raised * raised) + 5.6 * shrug2 + 1.6 * offset2.z));
      const dressed = shirt && shirt.getZ(slot) > 0;
      const level2 = dressed ? Math.round(31 * draw) : 0;
      if (level2) shirt.setY(slot, shirt.getY(slot) + (side3 < 0 ? 16 : 512) * level2);
      axis5.multiply(roll[+(side3 > 0)]);
      if (axis5.w < 0) axis5.set(-axis5.x, -axis5.y, -axis5.z, -axis5.w);
      mesh.geometry.attributes.yokeX.setXYZW(mesh.count, axis5.x, axis5.y, axis5.z, axis5.w);
      const pull = dressed ? 1.25 * level2 / 31 - 0.25 : 0;
      if (active) {
        const { yokeX, yokeY, yokeZ } = neck.geometry.attributes, n = neck.count - 1;
        const tilt = side3 * 0.124 * pull * active, up4 = 73e-4 * pull * active;
        raiseNeck(yokeX, n, tilt, up4);
        raiseNeck(yokeY, n, tilt, up4);
        raiseNeck(yokeZ, n, tilt, up4);
      }
      offset2.set(side3 * (0.157 - 0.012 * pull) * breadth, (slope + 0.044 * pull) * size.y, 0.038 * pull * size.z).applyQuaternion(yoke).add(chest2).sub(shoulder).applyQuaternion(inv);
      mesh.geometry.attributes.yokeY.setXYZW(mesh.count, offset2.x, offset2.y, offset2.z, side3 * scale);
    }
  };
}

// base/src/actorFooting.js
var { abs: abs4, sin: sin4, cos: cos4, atan, max: max3 } = Math;
var ramp4 = (x) => {
  x = clamp2(x);
  return x * x * (3 - 2 * x);
};
function outline(mesh) {
  const p = mesh.geometry.attributes.position, rings = /* @__PURE__ */ new Map(), edge = [];
  for (let i = 0; i < p.count; i++) {
    const x = abs4(p.getX(i)), y = p.getY(i), z = p.getZ(i);
    if (y > -0.099) continue;
    let ring = rings.get(z);
    if (!ring) rings.set(z, ring = { bottom: y, outer: 0, width: 0, y, top: y });
    if (y < ring.bottom) {
      ring.bottom = y;
      ring.width = 0;
    }
    if (y === ring.bottom) ring.width = max3(ring.width, x);
    if (x > ring.outer) {
      ring.outer = x;
      ring.y = ring.top = y;
    } else if (x === ring.outer) ring.top = max3(ring.top, y);
  }
  for (const [z, r] of rings) {
    edge.push([r.width, z, -r.bottom]);
    if (r.width) edge.push([-r.width, z, -r.bottom], [0, z, -r.bottom]);
    if (r.outer > r.width) edge.push([r.outer, z, -r.y], [-r.outer, z, -r.y]);
    if (r.top > r.y) {
      edge.push([r.outer, z, -r.top]);
      if (r.outer) edge.push([-r.outer, z, -r.top]);
    }
  }
  return edge;
}
function clearLip(level2, shoe, x, z, s, c, size, high) {
  const travel = (shoe.x - shoe.fromX) * s + (shoe.z - shoe.fromZ) * c;
  const dx = 0.053 * size * c, dz = -0.053 * size * s;
  for (let side3 = -1; side3 <= 1; side3 += 2) {
    const edge = side3 > 0 ? 0.225 : -0.116 + 0.24 * ramp4(shoe.pitch / 0.85);
    const step = 0.08 * side3;
    let along = Math.floor((travel + edge) / step) * step - travel;
    const mid = (along + 2.5 * step) * size;
    const upper2 = level2.cover(x + mid * s, z + mid * c, 0.207 * size, true);
    for (let i = 0; i < 6; i++, along += step) {
      const loss = max3(8e-3, (side3 * (along - edge) - 0.025) * 0.4) * size;
      if (upper2 <= high + loss) break;
      const ax = x + along * size * s, az = z + along * size * c;
      high = max3(high, level2(ax + dx, az + dz, void 0, high + loss) - loss);
      if (upper2 > high + loss) high = max3(high, level2(ax - dx, az - dz, void 0, high + loss) - loss);
    }
  }
  return high;
}
function soleFit(shoes2) {
  const rims = shoes2.map(outline), planted = /* @__PURE__ */ new WeakMap(), swing = /* @__PURE__ */ new WeakMap();
  const mid = 0.06, depth = 0.112;
  for (const rim2 of rims) {
    rim2.radius = rim2.width = rim2.depth = rim2.front = rim2.back = 0;
    for (const [x, z, d] of rim2) {
      rim2.radius = max3(rim2.radius, Math.hypot(x, z - mid, d - depth) + 1e-8);
      rim2.width = max3(rim2.width, abs4(x));
      rim2.depth = max3(rim2.depth, d);
      rim2.front = max3(rim2.front, z);
      rim2.back = max3(rim2.back, -z);
    }
  }
  const y = new Float64Array(4), plane2 = new Float64Array(4);
  return function fit2(b, a, shoe, level2, detail, ground, close) {
    const sole = rims[+close];
    const size = a.scale, inv = 1 / size, s = sin4(shoe.yaw), c = cos4(shoe.yaw);
    const x = a.p[0] + size * shoe.x, z = a.p[1] + size * shoe.z;
    const motion = shoe.swing ? ramp4(a.gait.walk * 1.1) : 0;
    const u = motion ? shoe.swing : 0;
    let mark;
    if (level2 && detail === 1 && !u && !shoe.pitch && !shoe.lift) {
      mark = planted.get(shoe);
      if (mark && mark.level === level2 && mark.close === close && mark.size === size && mark.yaw === shoe.yaw && abs4(mark.x - x) + abs4(mark.z - z) < 1e-7) {
        b.pitch = mark.pitch;
        b.roll = mark.roll;
        b.along = mark.along;
        b.across = mark.across;
        b.receiver = mark.receiver;
        b.rise = mark.rise;
        b.bank = mark.bank;
        b.y = mark.y;
        b.support = mark.support;
        b.base = mark.base;
        return;
      }
      if (!mark) {
        mark = {};
        planted.set(shoe, mark);
      }
    }
    const air = u ? motion * ramp4(sin4(Math.PI * u) * 2.12) : ramp4(shoe.lift / 0.031);
    let rise = 0, bank = 0;
    if (level2 && detail && air < 1) {
      for (let j = 0; j < 4; j++) {
        const u2 = (j % 2 ? 0.053 : -0.053) * size, v = (j < 2 ? -0.065 : 0.138) * size;
        y[j] = level2(x + c * u2 + s * v, z - s * u2 + c * v);
      }
      rise = clamp2((max3(y[2], y[3]) - max3(y[0], y[1])) * inv / 0.205, -0.3, 0.3);
      bank = clamp2(((y[1] - y[0]) / 0.106 + (y[3] - y[2]) / 0.106) * inv * 0.5, -0.18, 0.18);
    }
    const p = shoe.pitch - atan(rise) * detail * (1 - air);
    const r = atan(bank) * detail * (1 - air);
    const co = cos4(p), si = sin4(p), cr = cos4(r), sr = sin4(r);
    const pivot2 = shoe.pitch > 0 ? 0.152 + 0.053 * ramp4(shoe.pitch / 0.44) : -0.087;
    b.along = 0.119 * si + pivot2 * (1 - cos4(shoe.pitch)) - 0.016 * max3(0, sin4(shoe.pitch));
    b.across = -0.119 * sr;
    b.pitch = p;
    b.roll = r;
    const reference = max3(0.119 * co - 0.091 * si, 0.119 * co + 0.137 * si, 0.115 * co + 0.173 * si, 0.11 * co + 0.194 * si, 0.103 * co + 0.212 * si);
    let floor2 = ground, support = ground;
    b.receiver = ground;
    if (level2 && detail) {
      let start, end, stepUp = 0, drop = 0, clearance = 0, release;
      const balance = u && level2.cover && a.gait.balance;
      const visible = balance && (shoe === balance.left || shoe === balance.right);
      if (u) {
        const fx = a.p[0] + size * shoe.fromX, fz = a.p[1] + size * shoe.fromZ;
        start = level2(fx, fz);
        const tx = a.p[0] + size * shoe.toX, tz = a.p[1] + size * shoe.toZ;
        end = level2(tx, tz);
        if (u > 0.17 && level2.cover && level2.cover(tx, tz, 0.153 * size) > end + 0.038 * size) {
          const dx = 0.053 * size * c, dz = -0.053 * size * s;
          const x1 = tx + 0.138 * size * s, z1 = tz + 0.138 * size * c;
          const x0 = tx - 0.065 * size * s, z0 = tz - 0.065 * size * c;
          const fore2 = max3(level2(x1 - dx, z1 - dz), level2(x1 + dx, z1 + dz));
          const rear = max3(level2(x0 - dx, z0 - dz), level2(x0 + dx, z0 + dz));
          clearance = max3(0, fore2 - end - 0.061 * size, rear - end - 0.017 * size) * ramp4((u - 0.17) / 0.58);
        }
        if (visible && u > 0.2) {
          const hx = tx - 0.38 * size * s, hz = tz - 0.38 * size * c, w = 0.11 * size;
          let edge = start;
          if (level2.cover(hx, hz, w) > max3(start, end + 0.032 * size))
            edge = max3(edge, level2(hx - w * c, hz + w * s), level2(hx + w * c, hz - w * s));
          drop = max3(start, edge - 0.65 * shoe.lift * size) - end;
        }
        if (u < 0.42 && end - start > 0.049) {
          const ahead = level2(fx + size * 0.47 * s, fz + size * 0.47 * c);
          stepUp = clamp2((ahead - start - 0.04) / 0.077) * ramp4(u / 0.145) * (1 - ramp4((u - 0.12) / 0.3));
          release = ramp4(a.gait.walk * 2);
          b.along -= 0.081 * stepUp * release;
        }
      }
      support = level2(x, z);
      const arc = u ? start + (end - start) * ramp4((u - 0.05) / 0.9) + 0.26 * abs4(end - start) * sin4(Math.PI * u) + clearance : 0;
      let top = u && air === 1 ? arc + size * (reference + 0.86 * shoe.lift) : -Infinity;
      const first = si > 0 ? sole.length - 1 : 0, stride = si > 0 ? -1 : 1;
      const mx = size * (depth * sr + b.across), mz = size * (mid * co - depth * si * cr + b.along);
      const cx = x + c * mx + s * mz, cz = z - s * mx + c * mz, radius = size * sole.radius;
      plane2[3] = Infinity;
      const upper2 = level2.cover ? level2.cover(cx, cz, radius, true) : level2.treadLimit ? level2.treadLimit(cx, cz, radius, plane2) : Infinity;
      const extent = size * (abs4(co) * (sole.depth + sole.width * abs4(sr)) + max3(sole.front * si, -sole.back * si));
      if (top <= upper2 + extent && plane2[3] !== Infinity) {
        const across3 = c * plane2[1] - s * plane2[2], along = s * plane2[1] + c * plane2[2];
        const base = plane2[0] + across3 * (size * b.across - mx) + along * (size * b.along - mz) + plane2[3];
        const vertical = co - along * si;
        const A = size * (across3 * cr - vertical * sr), B = size * (along * co + si), C = size * (across3 * sr + vertical * cr);
        for (let j = first; j >= 0 && j < sole.length; j += stride) {
          const u2 = sole[j][0], v = sole[j][1], d = sole[j][2];
          if (top > base + A * u2 + B * v + C * d) continue;
          const heel = size * (co * (d * cr - u2 * sr) + si * v);
          const ax = size * (cr * u2 + sr * d + b.across), az = size * (co * v + si * (sr * u2 - cr * d) + b.along);
          const surface2 = level2(x + c * ax + s * az, z - s * ax + c * az, void 0, top - heel);
          top = max3(top, surface2 + heel);
        }
      } else if (top <= upper2 + extent) for (let j = first; j >= 0 && j < sole.length; j += stride) {
        const u2 = sole[j][0], v = sole[j][1], d = sole[j][2];
        const heel = size * (co * (d * cr - u2 * sr) + si * v);
        if (top > upper2 + heel) continue;
        const ax = size * (cr * u2 + sr * d + b.across), az = size * (co * v + si * (sr * u2 - cr * d) + b.along);
        const surface2 = level2(x + c * ax + s * az, z - s * ax + c * az, void 0, top - heel);
        top = max3(top, surface2 + heel);
      }
      floor2 = top - size * reference;
      b.receiver = ground + (support - ground) * detail;
      if (u) {
        support += (start + (end - start) * ramp4(u) - support) * motion;
        floor2 += (max3(floor2 - 0.86 * shoe.lift * size, arc) - floor2) * air;
        if (drop > 0.032 * size) {
          const carry = ramp4((drop * inv - 0.032) / 0.067) * motion;
          const hold = ramp4((u - 0.2) / 0.34) * (1 - ramp4((u - 0.78) / 0.22));
          floor2 += max3(0, end + Math.min(drop, 0.18 * size) - floor2) * carry * hold;
        }
        if (visible && a.gait.motion) {
          const high = floor2 + 0.76 * shoe.lift * air * size;
          const swept = clearLip(level2, shoe, x, z, s, c, size, high);
          floor2 += (swept - high) * motion * ramp4(a.gait.motion * 2.2) * Math.min(1, u / 0.12, (1 - u) / 0.125);
        }
        if (stepUp) floor2 += max3(0, start + (end - start) * stepUp - floor2) * release;
        if (visible && a.gait.motion) {
          let last = swing.get(shoe);
          if (!last) {
            last = {};
            swing.set(shoe, last);
          }
          const fx = a.p[0] + size * shoe.fromX, fz = a.p[1] + size * shoe.fromZ;
          const offset2 = size * (reference + shoe.lift), raw = floor2;
          const span = u - last.u;
          if (span >= 0 && span < 0.15 && abs4(last.x - fx) + abs4(last.z - fz) < 1e-3) {
            if (!span && raw === last.raw && offset2 === last.offset) floor2 = last.floor;
            else if (span && last.floor > floor2 + 7e-3 * size) {
              const target2 = end + 0.137 * size + 0.66 * clearance;
              const rate = max3(size, (last.y - target2) / (1 - last.u));
              const held = Math.min(last.floor, last.y - rate * span - offset2);
              floor2 += max3(0, held - floor2) * motion * ramp4(a.gait.motion * 2);
            }
          }
          last.x = fx;
          last.z = fz;
          last.u = u;
          last.y = floor2 + offset2;
          last.floor = floor2;
          last.raw = raw;
          last.offset = offset2;
        }
      }
    }
    b.support = ground + (support - ground) * detail;
    b.base = ground + (floor2 - ground) * detail;
    b.y = b.base + (reference + shoe.lift) * size;
    b.rise = rise;
    b.bank = bank;
    if (mark) {
      mark.x = x;
      mark.z = z;
      mark.size = size;
      mark.close = close;
      mark.level = level2;
      mark.yaw = shoe.yaw;
      mark.pitch = p;
      mark.roll = r;
      mark.along = b.along;
      mark.across = b.across;
      mark.receiver = b.receiver;
      mark.rise = rise;
      mark.bank = bank;
      mark.y = b.y;
      mark.support = b.support;
      mark.base = b.base;
    }
  };
}

// base/src/shirts.js
var { cos: cos5, sin: sin5 } = Math;
var elbowAngle = 0.63;
function alongArm(t) {
  const r = 0.134 / elbowAngle, angle2 = clamp2((t - 0.237) / 0.134) * elbowAngle;
  const fore2 = Math.max(0, t - 0.371);
  return [Math.min(t, 0.237) + r * sin5(angle2) + fore2 * cos5(angle2), r * (1 - cos5(angle2)) + fore2 * sin5(angle2), angle2];
}

// base/src/heads.js
function hairFall() {
  const springs = /* @__PURE__ */ new WeakMap();
  return (actor, time, mesh, matrix) => {
    const { portraitFit } = mesh.geometry.attributes, i = mesh.count - 1;
    const cut = portraitFit.getZ(i);
    if (cut < 2) return;
    const m = matrix.elements;
    const x = m[12] + 0.086 * m[4] - 0.013 * m[8], z = m[14] + 0.086 * m[6] - 0.013 * m[10];
    const fx = m[8], fz = m[10], s = springs.get(actor);
    const dt = s ? time - s.time : 0;
    if (!s || dt < 0 || dt > 0.13 || Math.abs(x - s.x) + Math.abs(z - s.z) > 1.24) {
      springs.set(actor, { x, z, time, fx, fz, dx: 0, dz: 0, spin: 0, u: 0, v: 0, w: 0, vx: 0, vz: 0, twist: 0, ready: false });
      return;
    }
    if (dt > 1e-4) {
      const dx = (x - s.x) / dt, dz = (z - s.z) / dt;
      const spin3 = clamp2((fx * s.fz - fz * s.fx) / dt, -8, 8);
      if (s.ready) {
        const drag = cut > 4 ? 7 : 12, rate = cut > 6 ? 13 : 17;
        const fade = Math.exp(-drag * dt), a = fade * Math.cos(rate * dt), b = fade * Math.sin(rate * dt) / rate;
        const gain = (drag * drag + rate * rate) * b;
        const u2 = s.u + 0.91 * clamp2(s.dx - dx, -1.05, 1.05);
        const v2 = s.v + 0.91 * clamp2(s.dz - dz, -1.05, 1.05);
        const w = s.w + 1.14 * clamp2(s.spin - spin3, -4, 4) - 7 * spin3 * dt;
        s.u = (a - drag * b) * u2 - gain * s.vx;
        s.v = (a - drag * b) * v2 - gain * s.vz;
        s.w = (a - drag * b) * w - gain * s.twist;
        s.vx = (a + drag * b) * s.vx + b * u2;
        s.vz = (a + drag * b) * s.vz + b * v2;
        s.twist = (a + drag * b) * s.twist + b * w;
      }
      s.dx = dx;
      s.dz = dz;
      s.spin = spin3;
      s.x = x;
      s.z = z;
      s.fx = fx;
      s.fz = fz;
      s.time = time;
      s.ready = true;
    }
    const u = s.vx - 48e-4 * s.dx, v = s.vz - 48e-4 * s.dz;
    const lateral = Math.round(clamp2(1e3 * (u * m[0] + v * m[2]), -29, 29));
    const depth = Math.round(clamp2(1e3 * (u * fx + v * fz), -29, 29));
    const twist2 = Math.round(clamp2(40 * s.twist, -7, 7));
    if (lateral || depth || twist2)
      portraitFit.setZ(i, cut + (32 + lateral + 64 * (32 + depth) + 4096 * (7 + twist2)) / 2097152);
  };
}
var skinDyes = [
  [0.774, 0.682, 0.632],
  [0.976, 0.952, 0.887],
  [0.892, 0.837, 0.78],
  [1.046, 1.018, 0.986],
  [1.034, 1.036, 1.012],
  [0.913, 0.868, 0.799],
  [0.659, 0.563, 0.507],
  [0.911, 0.902, 0.861],
  [1.015, 0.987, 0.977],
  [0.846, 0.765, 0.684],
  [0.993, 0.958, 0.916],
  [0.806, 0.746, 0.713],
  [0.948, 0.973, 0.959],
  [1.021, 0.964, 0.89],
  [0.761, 0.676, 0.609],
  [0.906, 0.844, 0.821]
];
function skinIndex(style, build) {
  return Math.imul(Math.round(style * 1e3) + 1024 * Math.round(build * 1e3), 1540483477) >>> 28;
}

// base/src/windows.js
var ease4 = (t) => clamp2(t) ** 2 * (3 - 2 * clamp2(t));
var ramp5 = (t, a, b) => ease4((t - a) / (b - a));
var heights = [0.293, 0.524, 0.761];
var slopes = [0.072, -0.115, 0.045];
var boardHeight = (w, i) => w.h * heights[i];
var boardSlope = (i) => slopes[i];
function entryLeg(e, k, width, depth, scale, knee, foot) {
  const { rig: r, blend: f } = e, i = k > 0 ? 4 : 6;
  if (e.rubble) {
    const leg = e.sides[+(k > 0)], a = leg.knee, b = leg.heel, p = e.hip;
    knee[0] = mix2(knee[0], (a.x-p.x)/width, f);
    knee[1] = mix2(knee[1], .885 + a.y-p.y, f);
    knee[2] = mix2(knee[2], (a.z-p.z)/depth, f);
    foot[0] = mix2(foot[0], (b.x-p.x)/width, f);
    foot[1] = mix2(foot[1], .885 + b.y-p.y, f);
    foot[2] = mix2(foot[2], (b.z-p.z)/depth, f);
    return;
  }
  const dx = k * 0.14 / (width * scale) - k * 0.088, dy = (r[i] - r[2]) / scale, dz = (r[i + 1] - r[1]) / (depth * scale);
  const d = Math.hypot(dx, dy, dz), reach2 = Math.min(1, 0.884 / d);
  const b = Math.sqrt(Math.max(0, 0.423 ** 2 - 0.25 * d * d)) / (Math.hypot(dy, dz) || 1);
  foot[0] = mix2(foot[0], k * 0.088 + dx * reach2, f);
  foot[1] = mix2(foot[1], 0.885 + dy * reach2, f);
  foot[2] = mix2(foot[2], dz * reach2, f);
  knee[0] = mix2(knee[0], k * 0.143 + dx * reach2 * 0.5, f);
  knee[1] = mix2(knee[1], 0.885 + dy * reach2 * 0.5 + dz * b, f);
  knee[2] = mix2(knee[2], dz * reach2 * 0.5 - dy * b, f);
}
var [down, forward] = alongArm(0.64);
var upper = 0.305;
var fore = Math.hypot(down - upper, forward);
var restAngle = Math.atan2(forward, down - upper);
var across = V(1, 0, 0);
var side2 = V();
var up2 = V();
var front2 = V();
var basis = new Matrix4();
var pose = new Quaternion();
var turn = new Quaternion();
function entryArm(e, k, width, depth, scale, shoulder, obj, bend, rigid) {
  const { rig: r, w, blend: f } = e;
  let x = k * 0.255, y = 0.44, z = -0.014;
  if (e.rubble) {
    const p = e.sides[+(k > 0)].palm;
    x = (p.x-e.hip.x)*scale;
    y = p.y*scale;
    z = p.z*scale;
  } else if (e.vault) {
    const lift2 = ramp5(e.time, 0.89, 1.44);
    x += k * 0.07 * lift2;
    y = mix2(0.44, 0.073, e.brace) + lift2 * (r[2] - 0.41);
    z = mix2(-0.014, 0.122, e.brace) + lift2 * (r[1] + 0.79);
    if (w.porch) {
      const rail = ramp5(e.time, 1.29, 1.48) * (1 - ramp5(e.time, 1.56, 1.82));
      y = mix2(y, 0.39, rail);
      z = mix2(z, 1.72, rail);
    }
  } else {
    const lead2 = (e.row === 1 ? -1 : 1) * k;
    x += k * (0.044 * e.heave + 0.094 * e.shove);
    y = mix2(y, boardHeight(w, e.row) + boardSlope(e.row) * x + 0.06, e.grip) + 0.07 * lead2 * e.heave - 0.16 * e.shove;
    z += 0.148 * e.grip - 0.046 * e.heave + 0.15 * e.shove;
  }
  up2.set(x / (width * scale), 0.888 + (y - r[2]) / scale, (z - r[1]) / (depth * scale)).sub(shoulder).negate();
  const d = up2.length();
  up2.normalize();
  side2.crossVectors(up2, front2.set(-k * 0.56, 1, 0.25)).normalize();
  front2.crossVectors(side2, up2);
  const angle2 = rigid ? restAngle : Math.acos(clamp2((d * d - upper * upper - fore * fore) / (2 * upper * fore), -0.49, 0.99));
  const a = upper + fore * Math.cos(angle2), b = fore * Math.sin(angle2);
  pose.setFromRotationMatrix(basis.makeBasis(side2, up2, front2));
  pose.multiply(turn.setFromAxisAngle(across, Math.atan2(b, a)));
  obj.quaternion.slerp(pose, f);
  obj.scale.setScalar(mix2(1, clamp2(d / Math.hypot(a, b), 0.78, 1.09), f));
  return mix2(bend, angle2 - restAngle, f);
}

// base/src/impact.js
var axis2 = V();
var pivot = V();
var spin = new Matrix4();
var offset = V();
var turn2 = new Quaternion();
function collapse(root, hit, t, scale, detached, partsOnly = false) {
  const { direction: d, point: point2, zone, side: side3 } = hit;
  axis2.set(d.z, 0, -d.x).normalize();
  const head2 = zone === "head", leg = zone === "leg";
  if (zone !== "torso") {
    detached.copy(root.matrix);
    pivot.copy(point2);
    if (!head2) pivot.y = root.position.y + scale * (leg ? 0.49 : 1.15);
    const floor2 = root.position.y + scale * (head2 ? 2e-3 : 0.135), v = (head2 ? 2.15 : 1.39) + d.y;
    const land = (v + Math.sqrt(v * v + 20 * Math.max(0, pivot.y - floor2))) / 10;
    const u = Math.min(t, land), bounce = clamp2((t - land) / 0.19);
    const y = u * (v - 5 * u) + 0.083 * Math.sin(bounce * Math.PI);
    const travel = (head2 ? 2.1 : 1.38) * (u + 0.12 * bounce);
    const angle2 = (u + 0.09 * bounce) * (head2 ? 10 : 6) * (side3 || 1);
    spin.makeRotationAxis(axis2, angle2);
    offset.copy(pivot).applyMatrix4(spin).negate().add(pivot);
    offset.x += travel * (d.x + 0.38 * axis2.x * (side3 || 1));
    offset.y += y;
    offset.z += travel * (d.z + 0.38 * axis2.z * (side3 || 1));
    detached.premultiply(spin.setPosition(offset));
  }
  if (partsOnly) return;
  const f = clamp2(t / (leg ? 0.42 : 0.51)), rebound = Math.sin(clamp2((t - 0.51) / 0.17) * Math.PI);
  const pitch2 = 1.51 * (0.28 * f + 0.72 * f * f) - 0.068 * rebound;
  root.quaternion.premultiply(turn2.setFromAxisAngle(axis2, pitch2));
  const slide = (0.18 + (head2 ? 0.23 : 0.13)) * (1 - Math.exp(-6 * t));
  root.position.x += d.x * slide;
  root.position.z += d.z * slide;
  root.position.y += 0.126 * f * f - 0.16 * Math.sin(Math.PI * f) + 0.032 * rebound - Math.max(0, t - 0.74) * 2;
  root.updateMatrix();
}

// base/src/fallContact.js
var axis3 = new Vector3();
var turn3 = new Quaternion();
var normal = new Vector3();
var line = new Vector3();
var target = new Vector3();
var hinge = new Vector3(1, 0, 0);
var across2 = new Vector3();
var tip = new Vector3();
var [down2, forward2] = alongArm(0.586);
var ease5 = (x) => {
  x = clamp2(x);
  return x * x * (3 - 2 * x);
};
var live = {};
var rest = {};
var angles = new Euler();
var splay = (k, bias) => k * 0.36 + 0.29 * bias;
var toePitch = (k, bias) => 0.24 + 0.14 * k * bias;
function fallPose(root, a, t = a.dead, motion = live) {
  const g = a.gait, hit = a.impact?.kill ? a.impact : null, phase = g.phase;
  const support = Math.cos(phase) * g.walk, side3 = hit?.side || 0;
  const lead2 = 0.53 * support + 0.32 * Math.sin(phase) + 0.38 * (2 * a.style - 1);
  const bias = clamp2(0.63 * lead2 + 0.53 * side3, -1, 1);
  const leg = hit?.zone === "leg", run = g.run * g.walk;
  const land = 0.534 + 0.051 * a.build + 0.019 * support * side3 - 0.022 * run - (leg ? 0.032 : 0);
  const u = clamp2(t / land), end = clamp2((u - 0.84) / 0.16);
  const tip2 = (0.58 * u + 0.42 * u * u - 0.1136 * end * end) / 0.8864;
  const buckle = Math.sin(Math.PI * ease5(t / (land * 0.91)));
  const settle = ease5((t - 0.072) / (land - 0.038));
  const rebound = Math.sin(Math.PI * clamp2((t - land) / 0.144)) ** 2;
  const d = hit?.direction;
  const start = d && d.x * d.x + d.z * d.z > 1e-4 ? Math.atan2(d.x, d.z) : g.yaw + Math.PI;
  const drift = 0.25 * bias + 0.095 * support, bearing2 = start + drift * settle;
  const x = Math.sin(bearing2), z = Math.cos(bearing2);
  axis3.set(z, 0, -x);
  root.quaternion.premultiply(turn3.setFromAxisAngle(axis3, 1.55 * tip2));
  root.rotateY((0.39 * bias + 0.17 * support) * ease5((t - 0.09) / (land + 0.036)));
  const travel = 0.232 + 0.11 * run + 0.086 * Math.abs(lead2) + (hit?.zone === "head" ? 0.066 : 0);
  const slide = travel * (1 - (1 - clamp2(t / (land + 0.105))) ** 3);
  motion.x = Math.sin(start + drift);
  motion.z = Math.cos(start + drift);
  motion.travel = travel;
  root.position.x += x * slide;
  root.position.z += z * slide;
  root.position.y += a.scale * (0.109 * tip2 - (0.078 + 0.048 * a.build) * buckle) - 2 * Math.max(0, t - (hit ? 0.74 : 0.75));
  root.updateMatrix();
  motion.land = land;
  motion.buckle = buckle;
  motion.settle = settle;
  motion.bias = bias;
  motion.rebound = rebound;
  return motion;
}
var legs = { up: new Vector3(), height: 0 };
var plane = { up: new Vector3(), height: 0, legs };
function project(plane2, e, gx, gz, floor2) {
  plane2.up.set(e[1] - gx * e[0] - gz * e[2], e[5] - gx * e[4] - gz * e[6], e[9] - gx * e[8] - gz * e[10]);
  plane2.height = e[13] - floor2;
}
function surface(H, level2, detail, a, x, z) {
  if (level2 && detail === 1) return level2(x, z);
  const ground = H(x, z, a.p) + 0.078;
  return level2 ? ground + (level2(x, z) - ground) * detail : ground;
}
var landings = /* @__PURE__ */ new WeakMap();
var endRoot = new Joint();
var shoeTurn = new Quaternion();
function landingProfile(position) {
  const cells = /* @__PURE__ */ new Map();
  for (let i = 0; i < position.count; i++) {
    tip.fromBufferAttribute(position, i);
    const key = Math.floor(tip.x * 22) + 32 * Math.floor(tip.y * 22) + 1024 * Math.floor(tip.z * 22);
    let cell = cells.get(key);
    if (!cell) {
      cell = { bounds: new Box3(), ids: [] };
      cells.set(key, cell);
    }
    cell.bounds.expandByPoint(tip);
    cell.ids.push(i);
  }
  const groups = [];
  for (const { bounds, ids } of cells.values()) {
    const sphere = bounds.getBoundingSphere(new Sphere());
    groups.push({ centre: sphere.center, radius: sphere.radius + 1e-7, ids });
  }
  return { position, groups };
}
function landing(root, a, breadth, H, level2, motion, restBoot, vertices) {
  const x = a.p[0], z = a.p[1], yaw = a.gait.yaw;
  let mark = landings.get(a);
  if (mark && mark.level === level2 && mark.vertices === vertices && mark.x === x && mark.z === z && mark.yaw === yaw && mark.sx === motion.x && mark.sz === motion.z && mark.travel === motion.travel) return mark;
  mark = { level: level2, vertices, x, z, yaw, sx: motion.x, sz: motion.z, travel: motion.travel, boots: [] };
  landings.set(a, mark);
  endRoot.position.set(x, H(x, z, a.p) + 0.13, z);
  endRoot.rotation.set(0, yaw, 0);
  endRoot.scale.copy(root.scale);
  fallPose(endRoot, a, 0.74, rest);
  fitFall(endRoot, a, breadth, H, level2, 1, rest, 0.74);
  for (let i = 0; i < 2; i++) {
    const b = { foot: [] }, k = 2 * i - 1;
    restBoot(i, a, level2, b);
    mark.boots.push(b);
    line.fromArray(b.foot).applyMatrix4(endRoot.matrix);
    angles.set(toePitch(k, rest.bias), b.angle + splay(k, rest.bias), b.roll + k * 0.25, "YXZ");
    shoeTurn.setFromEuler(angles).premultiply(endRoot.quaternion);
    let high = level2(line.x, line.z) + 0.088 * a.scale;
    const { position, groups } = vertices;
    const survey = level2.treadLimit?.(line.x, line.z, 0.25 * a.scale) ?? Infinity;
    normal.set(0, 1, 0).applyQuaternion(turn3.copy(shoeTurn).invert());
    let first = 0, bottom = Infinity;
    for (let j = 0; j < groups.length; j++) {
      const cell = groups[j], y = normal.dot(cell.centre) - cell.radius;
      if (y < bottom) {
        bottom = y;
        first = j;
      }
    }
    for (let j = 0; j < groups.length; j++) {
      const group = groups[j === 0 ? first : j === first ? 0 : j];
      const radius = group.radius * a.scale;
      tip.copy(group.centre).applyQuaternion(shoeTurn).multiplyScalar(a.scale);
      const cx = line.x + tip.x, cz = line.z + tip.z;
      const limit = level2.cover?.(cx, cz, radius) ?? survey;
      if (limit <= high + tip.y - radius) continue;
      for (const id of group.ids) {
        tip.fromBufferAttribute(position, id).applyQuaternion(shoeTurn).multiplyScalar(a.scale);
        if (limit <= high + tip.y) continue;
        high = Math.max(high, level2(line.x + tip.x, line.z + tip.z, void 0, high + tip.y) - tip.y);
      }
    }
    b.height = clamp2(high + 4e-3 * a.scale, b.floor - 0.24, b.floor + 0.48);
  }
  return mark;
}
function supportFall(root, a, breadth, H, level2, detail, motion, restBoot, vertices) {
  const weight = level2 ? detail * ease5((a.dead - motion.land + 0.105) / 0.18) : 0;
  const mark = weight ? landing(root, a, breadth, H, level2, motion, restBoot, vertices) : null;
  fitFall(root, a, breadth, H, level2, detail, motion, a.dead);
  legs.weight = weight;
  legs.boots = mark?.boots;
  return plane;
}
function fitFall(root, a, breadth, H, level2, detail, motion, t) {
  const e = root.matrix.elements, scale = a.scale;
  const { x: sx, z: sz } = motion;
  const px = a.p[0] + motion.travel * sx, pz = a.p[1] + motion.travel * sz;
  const x = px + 0.8 * scale * sx, z = pz + 0.8 * scale * sz;
  const dx = 0.46 * scale * sz, dz = -0.46 * scale * sx;
  const chest2 = surface(H, level2, detail, a, x + 0.56 * scale * sx, z + 0.56 * scale * sz);
  const left = surface(H, level2, detail, a, x - dx, z - dz), right3 = surface(H, level2, detail, a, x + dx, z + dz);
  const grade = clamp2((chest2 - 0.5 * (left + right3)) / (0.56 * scale), -0.16, 0.16);
  const bank = clamp2((right3 - left) / (0.92 * scale), -0.16, 0.16);
  const gx = grade * sx + bank * sz, gz = grade * sz - bank * sx;
  const sink = 2 * Math.max(0, t - (a.impact?.kill ? 0.74 : 0.75));
  const base = H(a.p[0], a.p[1], a.p) + 0.078;
  const ox = e[12] - px, oz = e[14] - pz;
  const floor2 = base + clamp2(chest2 - base, -0.2, 0.2) - sink - 1.36 * scale * grade + gx * ox + gz * oz;
  project(plane, e, gx, gz, floor2);
  const side3 = Math.abs(plane.up.x) * 0.168 * breadth;
  const bounce = motion.rebound;
  const align = ease5((t - 0.24) / (motion.land - 0.24));
  const seat = Math.max(0.165 * scale, 0.181 * plane.up.z, 0.096 * scale + 0.12 * Math.abs(plane.up.x));
  const adjust = align * (seat + 0.014 * scale * bounce - plane.height);
  root.position.y += adjust;
  e[13] = root.position.y;
  plane.height += adjust;
  const clearance = Math.max(0.167 * scale, 0.198 * plane.up.z, 0.093 * scale + side3, 0.13 * scale - 0.118 * plane.up.z) + 0.034 * scale * bounce;
  const rise = clearance - plane.height - 1.36 * plane.up.y;
  const settle = ease5((t - motion.land + 0.051) / 0.092);
  const span = 0.095 * scale, soft = clamp2((rise + span) / (2 * span));
  const lift2 = rise > span ? rise : span * soft * soft;
  const correction = lift2 + (rise - lift2) * settle;
  if (correction) {
    axis3.set(-e[6], 0, e[4]).normalize();
    root.quaternion.premultiply(turn3.setFromAxisAngle(axis3, clamp2(correction / (1.36 * scale), -0.18, 0.18)));
    root.updateMatrix();
    project(plane, e, gx, gz, floor2);
  }
  plane.contact = ease5((t - 0.04) / 0.16);
  plane.bias = motion.bias;
  plane.land = motion.land;
  const ax = px + 0.1 * scale * sx, az = pz + 0.1 * scale * sz;
  const l = surface(H, level2, detail, a, ax - 0.5 * dx, az - 0.5 * dz);
  const r = surface(H, level2, detail, a, ax + 0.5 * dx, az + 0.5 * dz);
  const slope = clamp2((left + right3 - l - r) / (1.4 * scale), -0.2, 0.2);
  const cross = clamp2((r - l) / (0.46 * scale), -0.2, 0.2);
  const u = slope * sx + cross * sz, v = slope * sz - cross * sx;
  project(legs, e, u, v, base + clamp2(0.5 * (l + r) - base, -0.2, 0.2) - sink - 0.1 * scale * slope + u * ox + v * oz);
  legs.contact = plane.contact;
  legs.align = align;
  legs.bias = motion.bias;
  legs.sink = sink;
}
function landArm(a, arm, bend, k, floor2) {
  normal.copy(floor2.up);
  const height = (floor2.height + normal.dot(arm.position)) / a.scale;
  const weight = ease5((a.dead - 0.215) / (0.193 + 0.014 * k * floor2.bias));
  const relax = bend + (-0.33 - bend) * weight;
  line.set(0, 0.305 - down2, forward2).applyAxisAngle(hinge, -relax);
  line.y -= 0.305;
  const vertical = normal.length() / a.scale, reach2 = line.length() * vertical;
  line.normalize().applyQuaternion(arm.quaternion);
  normal.normalize();
  const drop = clamp2((0.064 - height) / reach2, -0.51, 0.4);
  across2.set(normal.z, 0, -normal.x).normalize();
  const fan = 0.24 * floor2.bias + 0.12 * Math.sin(a.gait.phase + 0.92 * k);
  const spread = (k * 0.55 + 0.12 + fan) * across2.x + (0.31 + fan + 0.58 * Math.abs(normal.x) + 0.71 * k * normal.x) * across2.z;
  target.crossVectors(across2, normal).addScaledVector(across2, spread).normalize().multiplyScalar(Math.sqrt(1 - drop * drop)).addScaledVector(normal, drop);
  target.lerpVectors(line, target, weight).normalize();
  arm.quaternion.premultiply(turn3.setFromUnitVectors(line, target));
  tip.set(0, -0.156, -0.016).applyQuaternion(arm.quaternion);
  const pad = a.outfit === 1 ? 0.059 : 0.05;
  const rise = pad - height - reach2 * normal.dot(target) - vertical * normal.dot(tip);
  if (rise > 0) {
    axis3.crossVectors(target, normal).normalize();
    arm.quaternion.premultiply(turn3.setFromAxisAngle(axis3, weight * Math.min(0.26, rise / reach2)));
  }
  return relax;
}
function landBoot(boot2, root, { legs: floor2 }, k) {
  const u = floor2.align, s = root.scale, p = boot2.foot;
  boot2.angle += u * splay(k, floor2.bias);
  boot2.pitch += (toePitch(k, floor2.bias) - boot2.pitch) * u;
  const dest = floor2.boots?.[+(k > 0)];
  if (dest) boot2.roll += floor2.weight * (dest.roll - boot2.roll);
  boot2.roll += k * 0.25 * u;
  boot2.facing = Math.sin(boot2.angle);
  const e = root.matrix.elements;
  let rise = 0;
  if (floor2.weight < 1) {
    normal.copy(floor2.up).divide(s);
    turn3.setFromEuler(angles.set(boot2.pitch, boot2.angle, boot2.roll, "YXZ"));
    const { x, y, z } = normal.applyQuaternion(turn3.invert());
    const w = Math.abs(x);
    const rim2 = Math.max(
      0.092 * z + 0.119 * y,
      0.086 * z + 0.036 * w + 0.119 * y,
      0.03 * z + 0.058 * w + 0.119 * y,
      -0.137 * z + 0.067 * w + 0.119 * y,
      -0.195 * z + 0.05 * w + 0.11 * y,
      -0.212 * z + 0.103 * y,
      0.065 * z + 0.054 * w - 0.041 * y,
      -0.039 * z + 0.055 * w - 0.034 * y,
      -0.153 * z + 0.067 * w + 0.044 * y
    );
    const depth = s.y * Math.max(0.093, rim2 + 6e-3);
    rise = floor2.contact * (depth - floor2.height - floor2.up.dot(line.fromArray(p)));
  }
  if (dest) {
    const q = dest.foot, w = floor2.weight;
    const y = e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13];
    rise += (dest.height - floor2.sink - y - rise) * w;
    for (let i = 0; i < 3; i++) p[i] += (q[i] - p[i]) * w;
  }
  p[0] += rise * e[1] / (s.x * s.x);
  p[1] += rise * e[5] / (s.y * s.y);
  p[2] += rise * e[9] / (s.z * s.z);
}
function landKnee(knee, foot, hip, height, top, root, { legs: floor2 }) {
  const s = root.scale;
  line.fromArray(foot);
  const h = floor2.height + floor2.up.dot(target.fromArray(knee));
  if (h >= 0.103 * s.y) return;
  axis3.set(hip, height, top).sub(line).multiply(s).normalize();
  line.x = (hip + line.x) * 0.5;
  line.y = (height + line.y) * 0.5;
  line.z = (top + line.z) * 0.5;
  const mid = floor2.height + floor2.up.dot(line);
  target.sub(line).multiply(s);
  normal.copy(floor2.up).divide(s).addScaledVector(axis3, -normal.dot(axis3));
  const r = target.length(), len = normal.length();
  if (len < 1e-3 || r < 1e-3) return;
  normal.divideScalar(len);
  across2.crossVectors(axis3, normal);
  const y = clamp2((0.103 * s.y - mid) / len, -r, r);
  const side3 = across2.dot(target);
  const span = Math.sqrt(Math.max(0, r * r - y * y));
  tip.copy(normal).multiplyScalar(y).addScaledVector(across2, clamp2(1.7 * side3, -span, span));
  target.lerp(tip, floor2.contact).divide(s).add(line).toArray(knee);
}
function restHead(obj, a, root, floor2) {
  const height = floor2.height + floor2.up.dot(obj.position);
  const release = ease5((a.dead - floor2.land + 0.042) / 0.14);
  const drop = clamp2(height - 0.133 * a.scale, 0, 0.158 * a.scale) * release;
  obj.position.addScaledVector(normal.copy(floor2.up).divide(root.scale).divide(root.scale), -drop);
  obj.rotateZ(0.38 * release * floor2.up.x / a.scale);
  obj.rotateX(-0.32 * release * floor2.up.z / a.scale);
}

// base/src/tumble.js
var delta = V();
var right2 = V();
var up3 = V();
var forward3 = V();
var basis2 = new Matrix4();
var local = new Matrix4();
var pelvis = V();
var chest = V();
var kneePoint = V();
var point = V();
var corner = V();
var axis4 = V();
var spin2 = new Quaternion();
var world = new Matrix4();
var shoeFrame = new Matrix4();
var angle = new Euler();
var contact = { shoe: new Quaternion(), hand: new Quaternion() };
var smooth = MathUtils.smoothstep;
var downAxis = V(1, 0, 0);
var elbow = V();
var cuff = V();
var palm = V();
var normal2 = V();
function cushion(gap, width) {
  return gap >= width ? gap : gap <= -width ? 0 : (gap + width) ** 2 / (4 * width);
}
function padHeight(level2, x, z, d) {
  const h = level2(x, z), edge = 0.26 * d;
  if (level2.cover?.(x, z, d) <= h + edge) return h;
  return Math.max(h, Math.max(level2(x - d, z), level2(x + d, z), level2(x, z - d), level2(x, z + d)) - edge);
}
function tumblePose(root, actor, level2) {
  const [hip, l, r] = actor.ragdoll.nodes, scale = actor.scale;
  pelvis.copy(hip.p);
  chest.copy(l.p).lerp(r.p, 0.5);
  right2.subVectors(r.p, l.p).normalize();
  up3.subVectors(chest, pelvis).normalize();
  if (level2) {
    const weight = smooth(actor.dead, 0.045, 0.33);
    contact.level = level2;
    contact.weight = weight;
    contact.scale = scale;
    const base = padHeight(level2, pelvis.x, pelvis.z, 0.109 * scale);
    const low = padHeight(level2, l.p.x, l.p.z, 0.09 * scale), high = padHeight(level2, r.p.x, r.p.z, 0.09 * scale);
    const flank = Math.abs(right2.y), stocky = clamp2((actor.build - 0.48) * 1.93);
    const pad = (0.178 + 0.025 * stocky) * root.scale.z;
    const left = cushion(low + pad - l.p.y, 0.029 * scale);
    const other = cushion(high + pad - r.p.y, 0.029 * scale);
    chest.y += weight * (left + other) * 0.5;
    right2.y += weight * (other - left) / (0.36 * scale);
    const last = Math.max(hip.p.y - base - 0.15 * scale, Math.min(l.p.y - low, r.p.y - high) - 0.186 * scale);
    const facing = forward3.crossVectors(right2, up3).normalize().y;
    const rest2 = smooth(actor.dead, 0.68, 1.09) * (1 - smooth(last / scale, 0.03, 0.16)) * smooth(Math.abs(facing), 0.12, 0.52);
    contact.rest = rest2;
    contact.loose = smooth(actor.dead, 0.25, 0.61);
    contact.unfold = smooth(actor.dead, 0.635, 0.925);
    const belt = (0.163 + 0.024 * stocky) * root.scale.z + 0.041 * flank * scale * (1 - rest2);
    pelvis.y += weight * cushion(base + belt - pelvis.y, 0.025 * scale);
    chest.y += rest2 * (0.5 * (low + high) + pad - chest.y);
    right2.y += rest2 * (clamp2((high - low) / (0.36 * scale), -0.35, 0.35) - right2.y);
    up3.subVectors(chest, pelvis).normalize();
    point.copy(pelvis).addScaledVector(up3, 0.712 * scale);
    const brow = padHeight(level2, point.x, point.z, 0.095 * scale);
    const collar = padHeight(level2, chest.x, chest.z, 0.105 * scale);
    const slope = Math.max((brow + 0.117 * scale - pelvis.y) / (0.712 * scale), (collar + pad - pelvis.y) / (0.48 * scale));
    const y = up3.y + weight * cushion(slope - up3.y, 0.05);
    if (y > up3.y && Math.abs(up3.y) < 0.9999) {
      axis4.set(-up3.z, 0, up3.x).normalize();
      spin2.setFromAxisAngle(axis4, Math.asin(clamp2(y, -1, 1)) - Math.asin(up3.y));
      up3.applyQuaternion(spin2);
      right2.applyQuaternion(spin2);
    }
  }
  forward3.crossVectors(right2, up3).normalize();
  right2.crossVectors(up3, forward3);
  root.quaternion.setFromRotationMatrix(basis2.makeBasis(right2, up3, forward3));
  root.position.copy(pelvis).addScaledVector(up3, -0.888 * scale);
  root.updateMatrix();
  world.copy(root.matrix);
  local.copy(world).invert();
  const exit = Math.max(0, actor.dead - 1.08);
  root.matrix.elements[13] -= 2.7 * exit * (level2 ? clamp2(exit / 0.32) ** 2 : 1);
  return level2 ? contact : null;
}
function tumbleHead(obj, { level: level2, scale, weight, rest: rest2 }, actor) {
  point.copy(obj.position).applyMatrix4(world);
  const ground = padHeight(level2, point.x, point.z, 0.084 * scale);
  const h = (point.y - ground) / scale;
  const land = weight * Math.max(rest2, 1 - smooth(h, 0.21, 0.44));
  const cheek = actor.style < 0.5 ? -1 : 1;
  obj.rotateY(cheek * land * (0.32 + 0.82 * clamp2(-forward3.y)));
  const radius = 0.101 + 0.01 * clamp2(forward3.y);
  const rise = weight * cushion(radius - h, 0.025) - land * clamp2(h - radius, 0, 0.158);
  obj.position.addScaledVector(delta.setFromMatrixColumn(local, 1), rise * scale);
}
var rim = [
  [-0.086, -0.119, 0.036],
  [-0.062, 0.036, 0],
  [-0.035, -0.119, 0.058],
  [-0.03, 7e-3, 0.043],
  [0.032, 0.027, 0],
  [0.108, -0.119, 0.067],
  [0.168, -0.066, 0.051],
  [0.193, -0.111, 0.05],
  [0.204, -0.058, 0.023],
  [0.212, -0.103, 0]
];
function tumbleLeg(rig, k, knee, foot, frame, pitch2) {
  const i = k < 0 ? 3 : 4;
  point.copy(rig.nodes[i].p);
  if (frame) {
    const { level: level2, weight, scale } = frame;
    const floor2 = padHeight(level2, point.x, point.z, 0.072 * scale);
    const mid = level2((point.x + pelvis.x) * 0.5, (point.z + pelvis.z) * 0.5);
    const y = Math.max(floor2 + 0.105 * scale, Math.min(floor2 + 0.2 * scale, 2 * (mid + 0.104 * scale) - pelvis.y));
    point.y += weight * cushion(y - point.y, 0.021 * scale);
  }
  kneePoint.copy(point);
  point.copy(rig.nodes[i + 2].p);
  if (frame) {
    const { level: level2, weight, scale, shoe } = frame;
    const ground = level2(point.x, point.z), h = (point.y - ground) / scale;
    const roll = weight * (1 - smooth(h, 0.11, 0.35)), front3 = clamp2(-forward3.y);
    const flex2 = pitch2 + roll * (0.18 + 0.525 * front3 - pitch2);
    shoe.setFromEuler(angle.set(flex2, k * (-0.13 + roll * (0.76 + 0.03 * front3)), k * 0.19 * roll, "YXZ"));
    if (h < 0.35) {
      shoeFrame.makeRotationFromQuaternion(shoe).premultiply(world);
      shoeFrame.setPosition(point);
      let rise = -Infinity;
      for (const [z, y, w] of rim) for (let j = w ? -1 : 1; j <= 1; j += 2) {
        corner.set(j * w, y, z).applyMatrix4(shoeFrame);
        rise = Math.max(rise, level2(corner.x, corner.z) - corner.y);
      }
      point.y += Math.max(0, rise + 5e-3 * scale) + roll * Math.min(0, rise + 5e-3 * scale);
      if (Math.abs(point.y - kneePoint.y) > 0.063 * scale) {
        let lift2 = 0;
        for (let j = 1; j < 5; j++) {
          corner.lerpVectors(kneePoint, point, j / 5);
          lift2 = Math.max(lift2, level2(corner.x, corner.z) + 0.078 * scale - corner.y);
        }
        lift2 = weight * Math.min(lift2, 0.116 * scale);
        point.y += lift2;
        kneePoint.y += lift2;
      }
    }
  }
  kneePoint.applyMatrix4(local).toArray(knee);
  point.applyMatrix4(local).toArray(foot);
}
var supports = /* @__PURE__ */ new WeakMap();
function handProfile(mesh, continuous) {
  let rim2 = supports.get(mesh);
  if (rim2) return rim2;
  const { position: p, anchor: a } = mesh.geometry.attributes;
  const scores = [], indices = [], points = [];
  for (let i = 0; i < p.count; i++) {
    const v = point.fromBufferAttribute(p, i);
    const pin = a.getW(i);
    if (pin >= 2) continue;
    if (pin > 1) for (let j = 0; j < 3; j++) {
      const t = a.getComponent(i, j) * 65536;
      v.setComponent(j, v.getComponent(j) + (t - Math.floor(t + 0.5)) * 0.125);
    }
    if (continuous) {
      v.y += 0.536036;
      v.z -= 0.167498;
      v.applyAxisAngle(downAxis, 0.63);
    }
    if (v.y > -0.018) continue;
    let n = 0;
    for (let y = -1; y <= 0; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
      if (!x && !y && !z) continue;
      const d = x * v.x + y * v.y + z * v.z;
      if (scores[n] === void 0 || d > scores[n]) {
        scores[n] = d;
        indices[n] = i;
        (points[n] ??= V()).copy(v);
      }
      n++;
    }
  }
  rim2 = points.filter((_, i) => indices.indexOf(indices[i]) === i);
  supports.set(mesh, rim2);
  return rim2;
}
var handFrame = new Quaternion();
var pitch = new Quaternion();
var gradient = V();
var wrist = V();
var knuckle = V();
var sweep = V();
var wristAxis = V(0, 1, 0);
function armSupport(obj, bend, frame, joint2, mesh, shirt, rigid) {
  const rolled = shirt === 2, continuous = shirt === 0 || rolled, glove = shirt === 1;
  const { level: level2, weight, scale } = frame;
  const e = world.elements;
  elbow.set(0, -0.305, 0).applyQuaternion(obj.quaternion);
  cuff.set(0, 0.305 - 0.536036, 0.167498).applyAxisAngle(downAxis, -bend).applyQuaternion(obj.quaternion).add(elbow);
  normal2.set(e[1], e[5], e[9]).multiplyScalar(1 / scale);
  axis4.crossVectors(cuff, normal2).normalize();
  gradient.crossVectors(normal2, axis4);
  const settle = frame.loose * (1 - smooth((joint2.y - level2(joint2.x, joint2.z)) / scale, 0.078, 0.19));
  frame.restHand = settle;
  let need = armLift(elbow, obj, shirt === 0 ? 0.057 : 0.075, level2, scale, 0.19);
  let wristAngle = armLift(cuff, obj, continuous ? 0.033 : 0.046, level2, scale, 0.29);
  if (!continuous && !rigid && frame.unfold && settle && need > wristAngle) {
    corner.set(0, -0.231036, 0.167498).applyAxisAngle(downAxis, -bend - Math.PI / 2).applyQuaternion(obj.quaternion);
    const rate = corner.dot(normal2);
    const gap2 = (need - wristAngle) * Math.max(0.29, gradient.dot(cuff));
    const release = frame.unfold * settle * clamp2(-gap2 * rate / (rate * rate + 8e-3), -0.54 - bend, 0.28);
    bend += release;
    cuff.set(0, -0.231036, 0.167498).applyAxisAngle(downAxis, -bend).applyQuaternion(obj.quaternion).add(elbow);
    axis4.crossVectors(cuff, normal2).normalize();
    gradient.crossVectors(normal2, axis4);
    wristAngle = armLift(cuff, obj, continuous ? 0.033 : 0.046, level2, scale, 0.29);
  }
  need = Math.max(need, wristAngle);
  for (let i = 1; i <= 3; i++) {
    corner.lerpVectors(elbow, cuff, i * 0.25);
    const padding = rolled && i <= 2 ? 0.066 : continuous ? 0.043 : 0.064;
    need = Math.max(need, armLift(corner, obj, padding, level2, scale, 0.22));
  }
  const pads = handProfile(mesh, continuous);
  handFrame.copy(obj.quaternion).multiply(spin2.setFromAxisAngle(downAxis, -bend - 0.63));
  const tilt = armAngle(need, weight, settle);
  spin2.setFromAxisAngle(axis4, tilt);
  wrist.copy(cuff).applyQuaternion(spin2).add(obj.position).applyMatrix4(world);
  handFrame.premultiply(spin2);
  sweep.copy(normal2).applyQuaternion(pitch.copy(handFrame).invert());
  let depth = -Infinity;
  if (!continuous) sweep.applyQuaternion(pitch.copy(frame.hand).invert());
  if (glove) sweep.multiplyScalar(1.077);
  for (const pad of pads) depth = Math.max(depth, -pad.dot(sweep));
  let sum = 0;
  knuckle.set(0, 0, 0);
  for (const pad of pads) {
    const w = Math.max(0, 1 - (depth + pad.dot(sweep)) / 0.046) ** 2;
    knuckle.addScaledVector(pad, w);
    sum += w;
  }
  knuckle.multiplyScalar(1 / sum).cross(sweep);
  if (!continuous) knuckle.applyQuaternion(frame.hand);
  const radius = continuous ? 0.041 : 0.052;
  const high = (wrist.y - level2(wrist.x, wrist.z)) / scale - radius;
  const gap = depth - radius + (continuous ? 8e-3 : 5e-3) - clamp2(0.5 * high, -0.012, 0.026);
  const spring2 = settle * gap / (knuckle.x ** 2 + knuckle.y ** 2 + 25e-4);
  frame.flex = clamp2(spring2 * knuckle.x, -0.55, 0.55);
  frame.roll = clamp2(spring2 * knuckle.y, continuous ? -0.21 : -0.44, continuous ? 0.21 : 0.44);
  pitch.setFromAxisAngle(wristAxis, frame.roll).multiply(spin2.setFromAxisAngle(downAxis, frame.flex));
  if (!continuous) frame.hand.premultiply(pitch);
  handFrame.copy(obj.quaternion).multiply(spin2.setFromAxisAngle(downAxis, -bend - 0.63));
  handFrame.multiply(continuous ? pitch : frame.hand);
  for (const pad of pads) {
    palm.copy(pad).multiplyScalar(glove ? 1.077 : 1).applyQuaternion(handFrame).add(cuff);
    need = Math.max(need, armLift(palm, obj, continuous ? 0.01 : 7e-3, level2, scale, 0.32));
  }
  const lift2 = armAngle(need, weight, settle);
  obj.quaternion.premultiply(spin2.setFromAxisAngle(axis4, lift2));
  return bend;
}
function armAngle(need, weight, settle) {
  return weight * clamp2(need, -0.23, 0.52) * (need < 0 ? settle : 1);
}
function edgeHeight(level2, x, z, h, d) {
  if (level2.cover?.(x, z, d, true) <= h + 0.024) return h;
  let lift2 = h;
  for (let k = 0; k < 4; k++) {
    const u = k < 2 ? k ? d : -d : 0, v = k > 1 ? k === 3 ? d : -d : 0;
    const edge = level2(x + u, z + v);
    if (edge <= h + 0.038) continue;
    let a = 0, b = 1;
    for (let j = 0; j < 3; j++) {
      const m = (a + b) * 0.5;
      if (level2(x + u * m, z + v * m) > (h + edge) * 0.5) b = m;
      else a = m;
    }
    lift2 = Math.max(lift2, h + (edge - h) * (1 - smooth(0.5 * (a + b), 0.18, 1)));
  }
  return lift2;
}
function armLift(offset2, obj, r, level2, scale, limit) {
  point.addVectors(offset2, obj.position).applyMatrix4(world);
  let h = level2(point.x, point.z);
  if (offset2 !== palm) h = edgeHeight(level2, point.x, point.z, h, 0.093 * scale);
  return ((h - point.y) / scale + r) / Math.max(limit, gradient.dot(offset2));
}
function tumbleArm(rig, k, shoulder, obj, rigid, frame, mesh, shirt) {
  const joint2 = rig.nodes[k < 0 ? 7 : 8].p;
  delta.copy(joint2).applyMatrix4(local).sub(shoulder);
  const reach2 = delta.length(), bend = rigid ? 0 : clamp2((0.55 - reach2) * 4, -0.26, 0.84);
  const lean = frame ? 1.15 * frame.loose * forward3.y : 0;
  up3.set(0, -Math.cos(lean), -Math.sin(lean));
  obj.quaternion.setFromUnitVectors(up3, delta.normalize());
  obj.rotateX(lean + 0.29 + 0.47 * bend);
  return frame ? armSupport(obj, bend, frame, joint2, mesh, shirt, rigid) : bend;
}

// base/src/strains.js
var { sin: sin6, cos: cos6, PI: PI3 } = Math;
var clinker = 3156273;
var soot = 1776418;
var ash = 6444627;
var rust = 8731432;
var hot = 16732700;
var core = 16768134;
var blue = 4382463;
var sides = [-1, 1];
function strains(parts, put) {
  const [shell, coarse, spine, light, fog] = parts, coats = [parts.slice(5, 7), parts.slice(7, 9)], vapor = new Color();
  const obj = new Joint(), v = V(), up4 = V(0, 1, 0);
  let bulk, zone, side3, flash, last;
  function form(m, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz);
    obj.updateMatrix();
    last = m;
    put(m, c, zone, side3, obj.matrix, m === light || m === fog ? 0 : flash);
  }
  function bone(c, x, y, z, X, Y, Z, w, d) {
    v.set(X - x, Y - y, Z - z);
    obj.position.set((x + X) * 0.5, (y + Y) * 0.5, (z + Z) * 0.5);
    obj.scale.set(w, 0.5 * v.length() + 0.034, d);
    obj.quaternion.setFromUnitVectors(up4, v.normalize());
    obj.updateMatrix();
    put(bulk, c, zone, side3, obj.matrix, flash);
  }
  function start(near, flinch) {
    bulk = near ? shell : coarse;
    flash = flinch;
    zone = "torso";
    side3 = 0;
  }
  const frame = new Matrix4(), inv = new Matrix4(), tone = new Color();
  function mantle(a, near, flinch, x, y, z) {
    const body = near ? shell : coarse;
    const n = body.count, l = light.count, s = spine.count;
    envelope(a, near, flinch, x, y, z);
    if (body.count === n) return;
    last.getMatrixAt(last.count - 1, frame);
    frame.multiply(inv.copy(obj.matrix).invert());
    body.count = n;
    light.count = l;
    spine.count = s;
    const heavy = a.kind === "brute", style = a.style, phase = a.phase;
    const swell = heavy ? 0 : 0.018 * sin6(phase * 1.48) + a.fuse * 0.235;
    const pulse = heavy ? clamp2(2.1 * a.charge) : clamp2(a.fuse * 1.53);
    const lean = Math.atan2(z, 0.49), character = (style * 193.37 + a.face * 0.21) % 1;
    obj.position.set(x, y, z);
    obj.rotation.set(lean * (heavy ? 0.86 : 0.73), 0.064 * sin6(phase) - 0.198 * (style - 0.5), -(heavy ? 0.51 : 1.77) * x + 0.028 * sin6(phase - 0.45));
    obj.scale.set(1 + swell * 0.21 + 0.03 * (character - 0.5), heavy ? 1 : 1.002 + 0.115 * character + 0.16 * swell, 1 + swell + 0.093 * (character - 0.5));
    obj.updateMatrix();
    if (!heavy) {
      obj.matrix.elements[6] += 0.26 * z / 0.49;
    }
    const mesh = coats[+heavy][+near];
    mesh.setMatrixAt(mesh.count, frame.multiply(obj.matrix));
    mesh.setColorAt(mesh.count++, tone.setRGB(0.92 + 0.16 * style + 0.67 * flinch, pulse, (heavy ? -1 : 1) * (1 + character)));
  }
  function envelope(a, near, flinch, x, y, z) {
    start(near, flinch);
    if (a.kind === "brute") {
      const furious = a.charge > 0;
      for (const k of sides) {
        form(bulk, soot, x + k * 0.213, y - 0.045, z, 0.166, 0.176, 0.213, -0.29, 0, -k * 0.28);
        for (let i = 0; i < 3; i++) {
          const px = x + k * (0.177 + 0.046 * i), py = y + 0.087 - 0.079 * i;
          form(bulk, i === 1 ? 7162178 : 5783874, px, py, z + 0.036, 0.122, 0.087, 0.196, -0.23, k * 0.14, -k * 0.39);
          form(light, furious ? core : 15755318, px, py - 0.039, z + 0.204, 0.072, 0.012, 0.019, 0, k * 0.18, -k * 0.39);
        }
        form(spine, ash, x + k * 0.301, y + 0.139, z - 0.064, 0.081, 0.169, 0.07, -0.48, 0, -k * 0.69);
        form(spine, clinker, x + k * 0.175, y + 0.147, z - 0.131, 0.07, 0.17, 0.058, -0.78, 0, -k * 0.33);
        if (near) for (let i = 0; i < 4; i++)
          form(bulk, rust, x + k * (0.052 + 0.02 * i), y - 0.12 + 0.018 * i, z + 0.139, 0.045, 0.018, 0.055, 0, 0, k * 0.28);
      }
    } else {
      const size = 1 + 0.041 * sin6(a.phase * 1.48) + a.fuse * 0.26;
      form(bulk, 5858354, x, y - 0.24, z - 0.015, 0.332 * size, 0.407 * size, 0.315 * size, -0.27);
      form(bulk, 8619575, x, y - 0.27, z + 0.141, 0.284 * size, 0.313 * size, 0.24 * size, -0.16);
      for (let i = 0; i < 13; i++) {
        const u = i * 2.4, v2 = i % 5 * 0.106 - 0.46, r = (0.056 + 0.045 * (0.5 + 0.5 * sin6(i * 41))) * size;
        const dx = 0.292 * sin6(u) * size, dz = 0.311 * cos6(u) * size;
        form(bulk, i % 2 ? 9940024 : 7374390, x + dx, y + v2, z + dz + 0.056, r, r * 1.19, r);
        form(light, a.fuse ? 15400820 : 12580403, x + dx * 1.17, y + v2 + 0.025, z + dz * 1.17 + 0.056, r * 0.55, r * 0.64, r * 0.55);
      }
      for (const k of sides) {
        form(bulk, 6914359, x + k * 0.209, y + 0.017, z - 0.116, 0.157, 0.186, 0.177);
        form(light, 13500227, x + k * 0.259, y + 0.108, z - 0.016, 0.069, 0.08, 0.064);
      }
    }
  }
  const canine = canineParts(spine, light, form, bone, (region, side) => {
    zone = region;
    side3 = side;
  });
  function runner(a, near, flinch) {
    start(near, flinch);
    canine.draw(a, bulk, near);
  }
  // Current shots replay the original compact geometry in poseContact.
  // Keep its exact shape, slot order and zone labels out of the draw pass.
  function runnerContact(a, near, flinch, attack) {
    start(near, flinch);
    const t = a.phase, fall = clamp2(a.dead / 0.31), bound = sin6(t), reach2 = cos6(t);
    const y = 0.554 + 0.09 * bound + 0.063 * Math.abs(reach2) - 0.28 * fall;
    const h = y + 0.145 + 0.071 * reach2 + 0.066 * attack, jaw = h + 0.018 - 0.049 * flinch;
    const coal = a.dead ? rust : a.outrider ? blue : a.breakRun ? 16775614 : hot;
    if (a.breakRun && !a.dead) {
      const fold = a.breakRun.fire ? 1.34 : 0.31 + 0.09 * sin6(t);
      for (const k of sides) {
        form(light, 16760104, k * 0.17, h + 0.22, -0.12, 0.081, 0.41, 0.075, -fold, 0, -k * 0.34);
        form(light, 16776426, k * 0.17, h + 0.22, -0.1, 0.049, 0.44, 0.06, -fold, 0, -k * 0.34);
      }
    }
    form(bulk, soot, 0, y, -0.066, 0.167, 0.173, 0.433, 0.14 * reach2);
    form(bulk, clinker, 0, h - 0.087, 0.182, 0.216, 0.259, 0.29, 0.28 + 0.19 * reach2);
    form(bulk, clinker, 0, y - 0.018, -0.364, 0.168, 0.187, 0.214, -0.19);
    bone(ash, 0, y - 0.01, -0.45, 0, y + 0.128 + 0.12 * reach2, -0.705, 0.068, 0.063);
    form(spine, clinker, 0, y + 0.076 + 0.138 * reach2, -0.813, 0.052, 0.169, 0.066, -1.99 + 0.34 * bound);
    for (let i = 0; i < 5; i++) {
      const r = 0.148 - 0.013 * i;
      form(spine, i % 2 ? ash : clinker, 0, h + 0.19 - i * 0.037, 0.21 - i * 0.121, r * 0.47, r, r * 0.66, -0.67);
    }
    for (const k of sides) {
      for (let i = 0; i < 4; i++) {
        const x = k * (0.201 - i * 0.015), z = 0.23 - i * 0.101;
        form(light, coal, x, h - 0.09 - 0.019 * i, z, 0.029, 0.129 - 9e-3 * i, 0.018, -0.47, k * 0.15);
        form(bulk, clinker, x * 0.98, h - 0.077 - 0.019 * i, z + 0.039, 0.046, 0.144 - 9e-3 * i, 0.043, -0.47);
      }
      zone = "leg";
      side3 = k;
      for (let front3 = 1; front3 >= 0; front3--) {
        const sign = front3 ? 1 : -1, s = t + (front3 ? 0 : 3.05) + k * 0.38;
        const stride = sin6(s), lift2 = Math.max(0, cos6(s)), x = k * (front3 ? 0.157 : 0.131);
        const z = front3 ? 0.259 : -0.355, top = front3 ? h - 0.06 : y;
        let ankle = z + stride * 0.352 * (1 - fall) + sign * 0.14 * fall, foot = 0.05 + 0.226 * lift2 * lift2;
        let paw = x*1.12;
        const hole=a.entry;
        if (hole?.rubble) {
          const limb=hole.sides[+(k>0)], p=front3?limb.palm:limb.heel;
          ankle=mix2(ankle, .553+p.z-hole.head.z, hole.blend);
          foot=mix2(foot, jaw+p.y-hole.head.y, hole.blend);
          paw=mix2(paw,p.x-hole.head.x,hole.blend);
        }
        const elbow2 = z + stride * 0.13 - sign * (0.101 + 0.146 * lift2), mid = 0.27 + 0.097 * lift2 + 0.037 * bound;
        bone(clinker, x, top, z, x * 1.14, mid, elbow2, 0.091, front3 ? 0.103 : 0.135);
        bone(ash, x * 1.14, mid, elbow2, paw, foot, ankle, 0.049, 0.054);
        form(bulk, soot, paw, foot, ankle + 0.038, 0.067, 0.054, 0.115, -0.24 * lift2);
        if (near) for (const j of sides) form(spine, 13476224, paw + j * 0.024, foot - 0.018, ankle + 0.133, 0.014, 0.046, 0.013, 1.67);
      }
      zone = "torso";
      side3 = 0;
    }
    bone(clinker, 0, h - 0.07, 0.22, 0, jaw, 0.566, 0.158, 0.157);
    zone = "head";
    form(bulk, clinker, 0, jaw, 0.553, 0.159, 0.164, 0.211, 0.19);
    form(bulk, ash, 0, jaw - 0.023, 0.725, 0.106, 0.074, 0.147, 0.19);
    form(bulk, soot, 0, jaw - 0.036, 0.838, 0.092, 0.06, 0.058);
    form(light, coal, 0, jaw - 0.097, 0.714, 0.091, 0.033, 0.116, 0.21);
    form(bulk, clinker, 0, jaw - 0.132 - 0.048 * attack, 0.69, 0.096, 0.049, 0.163, 0.24 + 0.31 * attack);
    for (const k of sides) {
      form(spine, ash, k * 0.124, jaw + 0.137, 0.444, 0.07, 0.176, 0.046, -0.88, 0, -k * 0.27);
      form(spine, soot, k * 0.159, jaw + 0.036, 0.428, 0.067, 0.161, 0.065, -1.3, 0, -k * 0.3);
      form(bulk, soot, k * 0.102, jaw + 0.047, 0.672, 0.071, 0.043, 0.119, 0.22, k * 0.36, -k * 0.33);
      form(light, core, k * 0.095, jaw + 0.017, 0.718, 0.052, 0.018, 0.037, 0.19, k * 0.52, k * 0.33);
      form(spine, 14795942, k * 0.079, jaw - 0.105, 0.795, 0.022, 0.062, 0.019, 2.96);
      if (near) for (let i = 0; i < 4; i++)
        form(spine, 12953739, k * 0.089, jaw - 0.091, 0.751 - i * 0.031, 0.011, 0.029, 0.011, 3.06);
    }
  }
  function death(a) {
    start(false, 0);
    const green = a.kind === "bloater", brute = a.kind === "brute", fire = isHound(a);
    const t = a.dead - (brute ? 0.39 : 0);
    if (t < 0 || t > 0.79) return;
    const y = green ? 1.13 : fire ? 0.49 : 0.09;
    const c = green ? 7601953 : fire ? hot : brute ? 10120276 : 7353648;
    const gain = typeof me !== "undefined" && me?.reduceFlashing ? .23 : 1;
    if (green || fire) form(fog, c, 0, y, 0, 1.3 + t, 1.3 + t, gain * 0.95 * clamp2(1 - t / 0.31));
    for (let i = 0; i < (green ? 34 : fire ? 26 : 15); i++) {
      const u = i * 2.4 + a.phase, r = t * (1.4 + i % 7 * 0.58), life = 0.36 + 0.056 * (i % 8), f = 1 - t / life;
      if (f <= 0) continue;
      const x = cos6(u) * r, z = sin6(u) * r, h = y + (i % 9 * 0.62 - (green ? 1.7 : 0)) * t - 5 * t * t;
      if (i % 4 === 0) {
        const size = (green ? 0.69 : 0.33) + t * 0.86;
        form(fog, c, x * 0.71, Math.max(0.09, h * 0.76), z * 0.71, size, size, gain * 0.53 * f);
      }
      if (h < 0) continue;
      const w = (green ? 0.048 : fire ? 0.019 : 0.035) * f;
      form(green || fire ? light : coarse, i % 3 ? c : green ? 14876550 : fire ? core : soot, x, h, z, w, w * (fire ? 4 : 1.6), w, u, t * 11, u);
    }
  }
  function flare(a, chest2) {
    start(false, 0);
    const t = a.charge, fold = clamp2((t - 0.64) / 0.14), heat = clamp2(t / 0.58);
    for (const k of sides) {
      const x = chest2.x + k * 0.246, y = chest2.y + 0.034, z = chest2.z + 0.115;
      form(fog, hot, x, y, z, 0.45 + 0.11 * heat, 0.44 + 0.11 * heat, 0.077 + 0.126 * heat - 0.111 * fold);
      for (let i = 0; i < 3; i++) {
        const open = clamp2((t - 0.17 * i) / 0.21);
        if (!open) continue;
        const reach2 = (0.094 + 0.304 * open - 0.046 * i) * (1 - 0.25 * fold) * (1 + 0.137 * k - 0.12 * sin6(i * 1.57 + k));
        const angle2 = 0.515 + 0.32 * i + 0.102 * k + 0.084 * sin6(9 * t + 2.4 * i), dx = sin6(angle2) * k, dy = cos6(angle2) * (1 - 0.85 * fold);
        const py = y - 0.059 * i - 0.066 * fold - 0.021 * k;
        vapor.setRGB(-1, t + 0.17 * i + 0.31 * k, open);
        form(
          fog,
          vapor,
          x + 0.43 * dx * reach2,
          py + 0.43 * dy * reach2,
          z - 0.21 * fold,
          0.106 * open,
          0.65 * reach2,
          0.8 * open,
          -1.32 * fold,
          0,
          -k * angle2
        );
      }
    }
  }
  function wake(a) {
    start(false, 0);
    const t = a.phase * 0.22;
    if (a.outrider) {
      for (const k of sides) {
        form(fog, blue, k * 0.17, 0.81, 0.03, 0.8, 0.85, 0.55 + 0.12 * sin6(t * 2));
        for (let j = 0; j < 4; j++) {
          const h = 0.29 - 0.036 * j + 0.035 * sin6(t * 2 + j);
          form(
            light,
            j % 2 ? 13369343 : blue,
            k * (0.16 + 0.04 * j),
            1.05 - j * 0.04,
            0.18 - 0.17 * j,
            0.06,
            h,
            0.061,
            -0.52 - j * 0.1,
            0,
            -k * 0.51
          );
        }
      }
      return;
    }
    for (let i = 0; i < 5; i++) {
      const f = (t + 0.39 * i) % 1, r = 0.018 * (1 - f);
      form(light, i % 2 ? core : hot, 0.19 * sin6(i * 2.4) + 0.093 * f * sin6(i + t), 0.78 + 0.44 * f, -0.2 - f * 0.93, r, r, r * 2.6);
    }
    for (const k of sides) form(fog, hot, k * 0.201, 0.641, 0.1, 0.29, 0.32, 0.26 + 0.088 * sin6(t * 5));
  }
  return { parts: [shell, coarse, spine, light, fog, ...coats.flat()], mantle, runner, prepareRunner: canine.prepare, runnerContact, death, wake, flare };
}
function isHound(a) {
  return a.kind === "burnt" || a.kind === "runner" || a.kind === 5;
}

// base/src/crawlPose.js
var { smoothstep: smoothstep2 } = MathUtils;
var { sin: sin7, cos: cos7 } = Math;
function crawlPose(down3, forward4) {
  const x = V(), y = V(), z = V(), basis3 = new Matrix4(), aim = new Quaternion(), turn4 = new Quaternion();
  const elbow2 = Math.hypot(down3 - 0.305, forward4), rest2 = Math.atan2(forward4, down3 - 0.305);
  let pitch2, s, c, depth, hip, base, side3, give, land, reach2, settle, drive2, step, swing;
  function lower(a, root) {
    const age = a.crawl.age + a.dead, low = a.kind === "crawler";
    side3 = a.crawl.side;
    give = smoothstep2(age, 0, 0.29);
    land = smoothstep2(age, 0.12, 0.5);
    settle = smoothstep2(a.dead, 0, 0.32);
    reach2 = smoothstep2(1.51 - a.attack, 0, 0.32) * smoothstep2(a.attack, 0.73, 1.13) * (1 - settle);
    const catchHand = sin7(Math.PI * smoothstep2(age, 0.3, 0.6));
    drive2 = smoothstep2(age, 0.39, 0.6) * (1 - settle);
    step = sin7(a.phase) * drive2;
    swing = cos7(a.phase) * drive2;
    pitch2 = land * (1.19 + 0.17 * catchHand - 0.048 * step * step - 0.1 * reach2 + 0.36 * settle);
    s = sin7(pitch2);
    c = cos7(pitch2);
    depth = root.scale.z / a.scale;
    base = low ? 0.353 : 0.885;
    hip = mix2(base, 0.46, give) - 0.339 * smoothstep2(age, 0.25, 0.5) + 0.014 * step * step - 0.022 * settle;
    root.translateX((0.069 * side3 * (give - land) + 0.024 * swing) * a.scale);
    root.translateZ(((low ? -0.211 : 0) * (1 - land) + 0.085 * reach2 - 0.047 * land) * a.scale);
    root.position.y += a.scale * hip - Math.max(0, a.dead - 0.68) * 1.82;
    root.rotateX(pitch2);
    root.translateY(-0.885 * a.scale);
    root.updateMatrix();
    return land;
  }
  function head2(obj, flinch) {
    obj.position.lerp(x.set(0.028 * swing + 0.028 * side3 * settle, 1.586 - 0.05 * settle, -0.046 + 0.071 * settle - 0.036 * flinch), land);
    obj.rotateX(land * (-1.19 + 0.13 * step * step + 0.92 * settle - 0.09 * reach2));
    obj.rotateY(land * (0.095 * step + side3 * 0.54 * settle));
  }
  function joint2(p, lateral, height, along) {
    p[0] = mix2(p[0], lateral, give);
    p[1] = mix2(p[1], 0.885 + c * (height - hip) + s * along, give);
    p[2] = mix2(p[2], (c * along - s * (height - hip)) / depth, give);
  }
  function leg(k, knee, foot) {
    const tuck = k === side3 ? 0 : 0.5 * (drive2 - k * step), bend = smoothstep2(land, 0.13, 1);
    const back = 0.39 * bend - 0.059 * tuck;
    const h = Math.max(0.041, hip - Math.sqrt(Math.max(0, 0.414 ** 2 - back ** 2)));
    joint2(knee, k * (0.132 + 0.069 * bend + 0.124 * tuck), h, -back);
    foot[1] += base - hip;
    joint2(foot, k * (0.135 + 0.062 * bend + 0.035 * k * swing), 0.078 + 0.026 * tuck, -back - 0.403);
  }
  function shoe(obj, k) {
    obj.rotation.set(0.15 * give - pitch2, k * (1.29 * land - 0.13), k * 0.3 * land, "XYZ");
  }
  function arm(k, shoulder, obj, bend) {
    const strike = k === -side3 ? reach2 : 0, brace2 = k === side3 ? reach2 : 0;
    const lift2 = Math.max(0, k * swing);
    const along = mix2(0.81 + 0.235 * k * step - 0.138 * drive2 - 0.14 * brace2, 0.998, strike) - 0.14 * settle;
    const h = 0.066 + 0.103 * lift2 + 0.132 * strike - 0.022 * settle;
    const wide = 0.298 + 0.059 * lift2 + 0.14 * settle - 0.19 * strike;
    y.set(k * wide, 0.885 + c * (h - hip) + s * along, (c * along - s * (h - hip)) / depth).sub(shoulder);
    const angle2 = Math.acos(clamp2((y.lengthSq() - 0.305 ** 2 - elbow2 ** 2) / (0.61 * elbow2), -0.51, 0.972));
    const arc = Math.atan2(elbow2 * sin7(angle2), 0.305 + elbow2 * cos7(angle2));
    y.normalize().negate();
    z.set(-k, 0.23 * c, -0.23 * s);
    x.crossVectors(y, z).normalize();
    z.crossVectors(x, y);
    aim.setFromRotationMatrix(basis3.makeBasis(x, y, z)).multiply(turn4.setFromAxisAngle(x.set(1, 0, 0), arc));
    const weight = smoothstep2(land, 0, 0.72);
    obj.quaternion.slerp(aim, weight);
    return mix2(bend, angle2 - rest2, weight);
  }
  return { lower, head: head2, leg, shoe, arm };
}

// base/src/actors.js
function animate(H, camera, surface2, parts, heights2, outputs) {
  const seams = fitting(), motionStyle = carriage2(), bearingStyle = composure(), swingHair = hairFall();
  const pair = (i) => parts.slice(i, i + 2), four = (i) => [pair(i), pair(i + 2), pair(i + 4), pair(i + 6)];
  const hats = headwear(pair(0)), shoes2 = pair(2), hands = [[pair(4), pair(6)], [pair(8), pair(10)]], bare = [pair(12), pair(14)], necks = pair(16);
  const shirts = four(18), sleeves = four(26), seat = pair(34), legs2 = [[pair(36), pair(38)], [pair(40), pair(42)]], heads = four(44);
  const { shades, shoe: printSole, drape } = footLight(parts[52], H, heights2);
  const {guard:guard2,effects}=outputs;
  // The desktop suit takes the complete display matrices directly.
  // Keep the crowd, posture, fitted throat and every emitted joint. Its
  // material, contacts and shadows never read the donor instance rows.
  const suit=!!outputs.surface;
  const projector=outputs.projector=suit?null:footProjector(...alongArm(.586));
  const skins = [12037540, 12760233, 9929590, 11574929], complexion = new Color(), flesh = new Color();
  const frames = [[0.958, 0.959, 0.022], [0.946, 0.879, 0.024], [1.092, 1.114, 8e-3], [1.018, 0.999, 0.018]];
  const from = V(), to = V(), axis5 = V();
  const chest2 = V(), yoke = new Quaternion();
  const vertebra = V(), occiput = V(), cervical = V();
  const shoulder = V(), wrist2 = V(), arm = new Quaternion(), angles2 = new Euler(), across3 = V(1, 0, 0);
  const [down3, forward4] = alongArm(0.586), dragPose = crawlPose(down3, forward4);
  const palms = [];
  const forearmAxis = V(0, Math.cos(elbowAngle), -Math.sin(elbowAngle));
  function markPalm(mark, project2, bend, flexion, side4, spin3) {
    wrist2.set(0, -0.108, 0);
    if (side4) {
      const rest2 = side4 > 0 ? 0.398 : 0.106;
      wrist2.applyAxisAngle(across3, rest2 + flexion - elbowAngle);
      if (spin3) wrist2.applyAxisAngle(forearmAxis, spin3);
      wrist2.y += 0.305 - down3;
      wrist2.z += forward4;
      wrist2.applyAxisAngle(across3, -bend);
      wrist2.y -= 0.305;
    }
    wrist2.applyMatrix4(matrix);
    if (mark) palms.push(wrist2.x, wrist2.y, wrist2.z);
    if (project2) projector.palm(wrist2);
  }
  const forearm = Math.hypot(down3 - 0.305, forward4), restBend = Math.atan2(forward4, down3 - 0.305);
  const root = new Joint(), obj = new Joint(), matrix = new Matrix4(), color = new Color(), up4 = V(0, 1, 0);
  obj.quaternion._onChange?.(() => {
  });
  const dyes = /* @__PURE__ */ new Map();
  function dye(hex) {
    let tint = dyes.get(hex);
    if (!tint) {
      tint = new Color(hex);
      dyes.set(hex, tint);
    }
    return tint;
  }
  const throatPose = new Matrix4(), neckTurn = new Quaternion();
  const upperBody = new Matrix4(), lowerBody = new Matrix4(), shrink = V();
  let dissolve = 0, part = 0;
  const detached = new Matrix4(), flashColor = new Color(15166784);
  let cast, visitor, zone, side3, slot, sever, wounds;
  const special = strains(parts.slice(53), (mesh, c, region, k, local2, flash) => {
    zone = region;
    side3 = k;
    instance(mesh, c, flash, 0, local2);
  });
  const thigh = V(), shin = V(), joint2 = V(), leg = new Matrix4(), plane2 = new Quaternion();
  const arrivals = /* @__PURE__ */ new WeakMap();
  function arrival(a, player) {
    const yaw = !a.yaw && a.chasedAt == null && player?.actors?.includes(a) ? Math.atan2(player.p[0] - a.p[0], player.p[1] - a.p[1]) : a.yaw;
    let p = arrivals.get(a);
    if (!p || p.phase !== a.phase || p.yaw !== yaw || p.speed !== a.speed || p.scale !== a.scale || p.build !== a.build || p.style !== a.style) {
      p = { ...a, yaw };
      const distance = a.speed / 60;
      advanceGait(p, Math.sin(yaw) * distance, Math.cos(yaw) * distance, 1 / 60, Infinity);
      arrivals.set(a, p);
    }
    return p;
  }
  function ankleLift(stride, recovery, style) {
    return 0.134 * Math.max(0, recovery + 0.17) ** 2 * (0.8 + 0.19 * style - 0.22 * stride);
  }
  let positions = new Float64Array(4 * 64);
  const blocked = [0, 0, 0, 0, 0, 0];
  const boots = [{ foot: [], knee: [] }, { foot: [], knee: [] }];
  const fitSole = soleFit(shoes2), balance = {};
  function denim(mesh, bone, length, ease6, pants, flinch, taper, bend, calf) {
    if (!visitor && !suit) mesh.geometry.attributes.stride.setXYZ(mesh.count, Math.round(96 + 256 * taper), Math.round(255 * bend), calf);
    obj.scale.set(ease6, length / 0.41, ease6);
    obj.quaternion.setFromUnitVectors(axis5, bone).multiply(plane2);
    instance(mesh, pants, flinch);
  }
  function placeBoot(i, a, shoe, s, c, width, depth, ground, fall, level2, detail, close, b = boots[i]) {
    if (!visitor && shoe.display) shoe = shoe.display;
    const angle2 = shoe.yaw - a.gait.yaw;
    const x = shoe.x * c - shoe.z * s, z = shoe.z * c + shoe.x * s;
    const fallback = H(a.p[0] + a.scale * shoe.x, a.p[1] + a.scale * shoe.z, a.p) + 0.078;
    const finish = !visitor && level2 === null ? fallback - 0.074 * detail : fallback;
    fitSole(b, a, shoe, level2, detail, finish, close);
    const u = Math.sin(angle2), v = Math.cos(angle2);
    b.foot[0] = (x + u * b.along + v * b.across) / width;
    const height = (b.y - ground) / a.scale;
    const rise = (finish - ground) / a.scale;
    b.foot[1] = level2 ? clamp2(height, -0.11, 0.72) : height + clamp2(rise, -0.2, 0.14) - rise;
    b.foot[2] = (z + v * b.along - u * b.across) / depth;
    b.angle = angle2;
    b.facing = u;
    b.floor = b.base;
    b.adjust = (b.support - fallback) / a.scale;
    if (!visitor && !suit && b === boots[i]) printSole(i, width * b.foot[0], b.foot[1], depth * b.foot[2], angle2, b.pitch, b.roll);
  }
  function restBoot(i, a, level2, b) {
    const g = a.gait, s = root.scale;
    const shoe = { ...i ? g.right : g.left };
    placeBoot(
      i,
      a,
      shoe,
      Math.sin(g.yaw),
      Math.cos(g.yaw),
      s.x / s.y,
      s.z / s.y,
      H(a.p[0], a.p[1], a.p) + 0.13,
      1,
      level2,
      1,
      false,
      b
    );
  }
  // A falling body settles on the last shoe in the active wardrobe.
  // Auto carries only the far shoe, including for actors near the camera.
  const restingShoes = shoes2.map(mesh=>landingProfile(mesh.geometry.attributes.position));
  function legRoom(foot, k, x, z, turn4, roll, width, depth, socket, length) {
    const dx = (x + k * socket - foot[0]) * width, dz = (z - k * socket * turn4 - foot[2]) * depth;
    return foot[1] - k * socket * roll + Math.sqrt(Math.max(0.01, length ** 2 - dx * dx - dz * dz));
  }
  function settleBoot(boot2, t) {
    const e = root.matrix.elements, p = boot2.foot, s = root.scale;
    const y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13];
    const dy = (boot2.floor + s.y * 0.103 - y) * clamp2(t / 0.19);
    p[0] += dy * e[1] / (s.x * s.x);
    p[1] += dy * e[5] / (s.y * s.y);
    p[2] += dy * e[9] / (s.z * s.z);
  }
  function instance(mesh, c, flash = 0, bend = 0, local2) {
    if (!local2) obj.updateMatrix();
    const loose = sever && zone === sever.zone && side3 === sever.side;
    matrix.multiplyMatrices(loose ? detached : root.matrix, local2 || obj.matrix);
    if (visitor) return visitor(mesh, matrix, zone, side3, slot++, bend, c);
    if (wounds) effects.attach(wounds, slot++, matrix, bend);
    if (!suit && mesh.pinToYoke) seams.pin(mesh, local2 || obj.matrix);
    if (dissolve) {
      const e = matrix.elements, angle2 = part++ * 2.4;
      e[12] += 0.57 * dissolve * Math.cos(angle2);
      e[14] += 0.57 * dissolve * Math.sin(angle2);
      e[13] += dissolve * (0.24 + 0.34 * Math.sin(angle2 * 3.1));
      matrix.scale(shrink.setScalar((1 - dissolve) ** 2));
    }
    if (suit) {
      // The pose is consumed synchronously. Reuse row zero, including
      // portrait and jaw values needed to fit the current actor's throat.
      outputs.surface.take(mesh, matrix, zone, side3, slot, bend);
      return;
    }
    const rows = mesh.instanceMatrix.data, array = rows.array, offset2 = mesh.count * rows.stride;
    matrix.toArray(array, offset2);
    const tint = typeof c === "number" ? dye(c) : c;
    const value = flash > 0 ? color.copy(tint).lerp(flashColor, flash * (typeof me !== "undefined" && me?.reduceFlashing ? .12 : .48)) : tint;
    array[offset2 + 16] = value.r;
    array[offset2 + 17] = value.g;
    array[offset2 + 18] = value.b;
    mesh.count++;
  }
  function shape(x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz, "YXZ");
  }
  const reachResult = {};
  function resolveReach(a, m, k, leading, trade, grab, press, follow, squeeze, obstructed, inside, snap, reaching, line2, gesture, roomForSwing, unwind, absorb, brake, spill, walk, veer, hy, bend, swivel, flexion, pronation) {
    const closeIn = clamp2(1.17 - (a.range ?? 1.17), 0, 0.44);
    const grip = grab + press * (1.47 * closeIn - 0.25) * follow;
    const freeSide = (leading ? 1 : trade) * (1 - squeeze) * (1 - obstructed) * (1 - 0.79 * inside);
    const early = line2 ? line2.fast * (0.48 - line2.late) : 0;
    const weight = grip * freeSide * (1 - snap) * reaching * MathUtils.smoothstep(1.45 + 0.081 * early - a.attack, 0, 0.28 + 0.113 * early);
    const pull = MathUtils.smoothstep(1.3 - a.attack, 0, 0.235);
    const cushion2 = MathUtils.smoothstep(1.3 - a.attack, 0, 0.11) * (1 - follow) * (1 - 1.5 * closeIn);
    const turn4 = weight * pull * (1 - follow);
    swivel += 0.28 * turn4;
    flexion += 0.19 * turn4;
    const delay2 = gesture ? gesture.gripDelay * roomForSwing : 0;
    const catchUp = MathUtils.smoothstep(1.289 - a.attack - 0.047 * m.hang - delay2, 0, 0.189 - 0.046 * m.tension);
    const gripping = clamp2(grab + 0.67 * follow) * clamp2(13 * grab) * freeSide * (1 - snap) * reaching;
    const release = follow * (0.36 + 0.34 * MathUtils.smoothstep(1 - a.attack, 0, 0.44));
    const grasp = -0.78 + 0.18 * m.guard + catchUp * (1.38 + 0.19 * m.tension - 0.16 * m.guard) - release;
    flexion += gripping * (0.105 * catchUp - 0.069 + 0.095 * (m.twist - 0.5));
    if (line2 && a.attack > 1.17) {
      const turnIn = gripping * MathUtils.smoothstep(a.attack, 1.17, 1.315);
      const guard3 = line2.type === 7 || line2.type === 2;
      flexion -= turnIn * (guard3 ? 0.59 : 0.17);
      pronation += turnIn * (guard3 ? -0.59 : 0.37);
    }
    const roll = line2 ? (0.45 - 0.89 * line2.low) * (1 - 0.6 * follow) : 0;
    pronation += gripping * (0.34 * catchUp - 0.17 + roll);
    flexion += gripping * (0.14 * roll - 0.084 * follow);
    swivel += gripping * (0.19 * m.sweep - 0.13 + 0.095 * catchUp);
    to.set(
      k * (0.143 + 0.044 * m.guard - 0.033 * pull + 0.08 * follow + 0.22 * closeIn) / root.scale.x,
      (1.49 + 0.032 * m.guard - 0.024 * pull - 0.018 * cushion2 - 0.018 * follow) / root.scale.y,
      (0.888 + 0.026 * m.hang + 0.036 * pull - 0.068 * cushion2 - 0.258 * follow - closeIn * (1 - 0.56 * follow)) / root.scale.z
    ).sub(shoulder);
    to.x += k * unwind * (0.023 + 0.018 * m.sweep) * (1 - follow) * freeSide / root.scale.x;
    to.y -= unwind * ((0.051 + 0.045 * m.hang) * absorb + 0.023 + 0.111 * follow) / root.scale.y;
    to.z += unwind * (0.045 * brake - 0.044 * absorb - 0.064 * follow) / root.scale.z;
    const fan = MathUtils.smoothstep(a.attack, 1.17, 1.245);
    to.z -= 0.032 * fan / root.scale.z;
    if (k > 0) to.y += 0.023 * fan / root.scale.y;
    if (leading && fan) {
      to.x += k * 0.049 * fan / root.scale.x;
      to.z -= 0.035 * fan / root.scale.z;
      swivel -= 0.26 * weight * fan;
      if (k > 0) flexion -= 0.12 * weight * fan;
    }
    if (spill) {
      to.x += k * spill * (0.035 + 0.105 * walk) / root.scale.x;
      to.y -= spill * (0.053 + 0.187 * walk) / root.scale.y;
      to.z -= spill * (0.155 - 0.103 * walk) / root.scale.z;
    }
    if (line2) motionStyle.reachLine(line2, to, k, shoulder, hy, root.scale.y, closeIn, fan, freeSide, spill, veer, a.attack);
    if (!a.lunge && a.attack < 1.17 && a.attack > 0.73) {
      const sink = MathUtils.smoothstep(1.17 - a.attack, 0, 0.1 + 0.032 * m.hang) * MathUtils.smoothstep(a.attack, 0.73, 1.01) * (1 - follow);
      const high = MathUtils.smoothstep((to.y + shoulder.y - hy) * root.scale.y, -0.12, 0.092);
      to.y -= (0.077 + 0.053 * m.sweep) * sink * high * freeSide / root.scale.y;
    }
    const cosine = (to.lengthSq() - 0.305 * 0.305 - forearm * forearm) / (2 * 0.305 * forearm);
    const foldLimit = -0.38 - 0.12 * clamp2(7 * brake);
    bend += (Math.acos(clamp2(cosine, foldLimit, 0.86)) - restBend - bend) * weight;
    wrist2.set(0, 0.305 - down3, forward4).applyAxisAngle(across3, -bend);
    wrist2.y -= 0.305;
    wrist2.applyQuaternion(obj.quaternion).normalize();
    to.normalize().multiplyScalar(weight).addScaledVector(wrist2, 1 - weight).normalize();
    obj.quaternion.premultiply(arm.setFromUnitVectors(wrist2, to));
    reachResult.bend = bend;
    reachResult.swivel = swivel;
    reachResult.flexion = flexion;
    reachResult.pronation = pronation;
    reachResult.grasp = grasp;
    reachResult.gripping = gripping;
  }
  function clearWrist(a, k, bend, swivel, entry, floor2, acting, height, knee, hip, top) {
    if (!visitor && a.kind === "bloater" && !entry && !a.ragdoll && !floor2) {
      wrist2.set(0, 0.305 - down3, forward4).applyAxisAngle(across3, -bend);
      wrist2.y -= 0.305;
      wrist2.applyQuaternion(obj.quaternion).add(shoulder);
      const low = clamp2((chest2.y - wrist2.y - 0.168) * 4.6) * clamp2((0.486 - wrist2.z) * 6.1);
      const need = 0.274 + 0.024 * a.fuse - k * wrist2.x;
      const halfAngle = low * clamp2(need / Math.max(0.24, shoulder.y - wrist2.y), 0, 0.36) * 0.5;
      obj.quaternion.premultiply(arm.set(0, 0, k * Math.sin(halfAngle), Math.cos(halfAngle)));
    }
    if (swivel) {
      wrist2.set(0, 0.305 - down3, forward4).applyAxisAngle(across3, -bend);
      wrist2.y -= 0.305;
      obj.quaternion.multiply(arm.setFromAxisAngle(wrist2.normalize(), k * swivel));
    }
    if (acting) {
      wrist2.set(0, 0.305 - down3, forward4).applyAxisAngle(across3, -bend);
      wrist2.y -= 0.305;
      wrist2.applyQuaternion(obj.quaternion).add(shoulder);
      const along = clamp2((height - wrist2.y + 0.09) / Math.max(0.17, height - knee[1]));
      const x = hip + along * (knee[0] - hip), z = top + along * (knee[2] - top);
      const low = clamp2((height + 0.34 - wrist2.y) * 3.82);
      const room2 = clamp2((0.521 - Math.abs(wrist2.z - z)) * 2.73);
      const widen = clamp2(0.196 - k * (wrist2.x - x), 0, 0.245);
      const half = 0.478 * acting * low * room2 * widen / Math.max(0.344, shoulder.y - wrist2.y);
      if (half) obj.quaternion.premultiply(arm.set(0, 0, k * Math.sin(half), Math.cos(half)));
    }
  }
  function turnHand(k, covered, step, m, walk, pronation, beat, brace2, hand, lag, flexion, stride, reach2) {
    obj.rotateY(k * (0.16 - 0.29 * step * (m ? walk : 1) + pronation));
    obj.rotateX(m ? Math.min(0.81, 0.42 + 0.16 * beat + 0.19 * brace2 - 0.26 * hand + 0.11 * lag + flexion) : 0.46 + 0.22 * stride + 0.28 * reach2);
    obj.rotateZ(k * (0.06 + 0.18 * reach2));
    if (covered) obj.rotateY(k * (0.193 + 0.334 * reach2 + 0.11 * brace2 + 0.078 * lag + 0.119 * hand));
  }
  function cuffHand(k, shirtId, mold, bend, entry, step, m, walk, pronation, beat, brace2, hand, lag, flexion, stride, reach2, wrap2, set, skin, flinch, rolling) {
    wrist2.set(0, 0.305 - down3, forward4).applyAxisAngle(across3, -bend);
    wrist2.y -= 0.305;
    if (entry) wrist2.multiply(obj.scale);
    wrist2.applyQuaternion(arm).add(shoulder);
    obj.position.copy(wrist2);
    obj.quaternion.copy(arm);
    obj.rotateX(-elbowAngle - bend);
    const covered = shirtId === 1;
    obj.scale.setScalar(covered ? 1.077 : 1);
    arm.copy(obj.quaternion);
    if (rolling) obj.quaternion.multiply(rolling.hand);
    else turnHand(k, covered, step, m, walk, pronation, beat, brace2, hand, lag, flexion, stride, reach2);
    const palm2 = hands[+(k === 1)][+covered][mold];
    if (!visitor && !suit) {
      arm.invert().multiply(obj.quaternion);
      const { elbowFlex, yokeX } = palm2.geometry.attributes;
      yokeX.setXYZW(palm2.count, -arm.x, -arm.y, -arm.z, arm.w);
      elbowFlex.setXYZW(palm2.count, 0, wrap2, 0, covered ? 1 : 0);
    }
    instance(palm2, covered ? set?.gloves ?? 15656925 : skin, flinch);
  }
  function pose2(a, t, accessory, set = costume(a), player) {
    dissolve = a.vapor ? clamp2(a.dead / 0.29) : 0;
    if (dissolve === 1 && !a.special) return;
    const hit = a.impact, age = hit ? t - hit.at : 1;
    const dragging = a.crawl && !a.entry && !a.ragdoll;
    sever = !dragging && hit?.kill && hit.zone !== "torso" ? hit : null;
    if (!visitor && hit && !hit.shown) effects.strike(a, hit);
    wounds = null;
    part = 0;
    zone = null;
    let kick = 0, recoil = 0, twistHit = 0;
    if (hit && age >= 0 && age < 0.26) {
      const brace2 = 0.5 + 0.5 * Math.cos((a.gait?.phase ?? a.phase) + (hit.side || 0));
      const peak = 0.061 + 0.018 * brace2 + 8e-3 * a.build;
      const u = age < peak ? age / peak : 1 - clamp2((age - peak) / (0.137 + 0.032 * brace2));
      kick = u * u * (3 - 2 * u) * (0.71 + 0.25 * brace2);
      kick += (1 - kick) * hitTravel(age) * (hit.zone === "head" ? .96 : .46);
      recoil = kick - (hit.kill ? 0 : 0.14 * Math.sin(Math.PI * clamp2((age - peak - 0.055) / 0.117)) ** 2);
      if (hit.zone === "torso") twistHit = 0.21 * (2 * brace2 - 1) * recoil;
    }
    const acrossHit = recoil ? recoil * (hit.direction.x * Math.cos(a.yaw) - hit.direction.z * Math.sin(a.yaw)) : 0;
    const backHit = recoil ? recoil * (hit.direction.z * Math.cos(a.yaw) + hit.direction.x * Math.sin(a.yaw)) : 0;
    const shoulderHit = hit?.zone === "arm" ? kick * hit.side : 0, headHit = hit?.zone === "head" ? kick : 0;
    const entry = a.entry, f = entry?.blend || 0;
    const breach = entry?.rubble ? entry : null;
    const walking = !visitor && set && !a.gait && !entry && !a.ragdoll && !dragging && !a.special && !a.boss && a.kind === "walker" && a.speed > 0 && !a.dead && !a.hurt && !a.attack && !hit && !a.titlePose ? arrival(a, player) : a;
    // Solve towards this actor's own walking stance as the last foot
    // clears the gap. The default window-vault stance has a raised
    // back foot and would snap to a different stride on the final frame.
    const gait = entry && !breach || a.ragdoll || dragging ? null : walking.gait;
    const x = a.p[0], z = a.p[1], phase = (!visitor && set && gait?.balance ? gait.balance.phase : gait?.phase) ?? a.phase, step = Math.sin(phase), recovery = Math.cos(phase);
    const remaining = a.hurt - (gait ? a.dead : 0), flash = hit ? kick : clamp2(remaining * 6), fall = clamp2(a.dead * 2.5);
    const yieldHit = !visitor && !hit && remaining > 0 && gait && !a.special && !a.boss && !(a.motorUntil > t) && (gait.motion != null || a.dead);
    const flinch = yieldHit ? 0.63 * MathUtils.smoothstep(Math.min((0.155 - remaining) / 0.065, remaining / 0.09), 0, 1) : flash;
    const attack = gait ? gait.drive * (1 - fall) : clamp2((a.attack - 0.64) * 3.7);
    const { face, build, outfit, style } = a;
    const coat = set?.shade ?? a.coat, pants = set?.pants ?? a.pants;
    const shirtId = set?.id ?? outfit;
    const crawler = a.kind === "crawler" && !a.ragdoll, brute = a.kind === "brute", burnt = isHound(a);
    const rush = brute && a.charge ? clamp2(a.charge / 0.52) : 0;
    const stocky = clamp2((build - 0.48) * 1.93), slender = clamp2((0.42 - build) * 2.38);
    const portrait = visitor ? null : portraits.get(a);
    const head2 = portrait?.face ?? face, body = portrait?.build ?? build;
    const fill = body - build;
    const figure = visitor || !set ? standard : set.figure;
    const buildFrame = frames[face], shoulders = buildFrame[0], neck = buildFrame[1], stoop = buildFrame[2], frame = style - 0.5;
    const width = (0.867 + 0.281 * build + 0.048 * frame + 0.067 * stocky) * (brute ? 1.23 : 1), depth = 0.874 + 0.292 * build - 0.066 * frame + 0.082 * stocky;
    const breadth = shoulders - 0.036 * frame - 0.067 * stocky + 0.045 * slender + 0.26 * fill + 0.58 * (frames[head2][0] - shoulders);
    const span = breadth * figure.span;
    const tone = (0.872 + 0.156 * style + 0.07 * body) * (set?.pigment ?? 1);
    const skin = flesh.copy(dye(skins[head2])).multiplyScalar(tone * tone);
    const swatch = skinIndex(style, body), tint = skinDyes[swatch];
    skin.r *= tint[0] * tint[0] * (1 + 0.076 * frame);
    skin.g *= tint[1] * tint[1] * (1 - 0.057 * frame);
    skin.b *= tint[2] * tint[2] * (1 - 0.148 * frame);
    const distance = (camera.position.x - x) ** 2 + (camera.position.z - z) ** 2, close = !camera.compact && !a.standard && distance < 3.15 ** 2;
    // Which of a part's two sets is drawn: a computer's close-up, a phone's far one.
    const mold = +(close || camera.compact && !visitor && distance > camera.far);
    root.position.set(x, entry ? entry.w.ground : H(x, z, a.p) + 0.13, z);
    // Leave the contact visitor and the desktop suit's source pose intact.
    if (!visitor && !suit && (a.viewX || a.viewZ)) {
      root.position.x += a.viewX;
      root.position.z += a.viewZ;
    }
    root.rotation.set(0, gait?.yaw ?? a.yaw, 0);
    if (burnt) root.scale.setScalar(a.scale);
    else root.scale.set(width, 1, depth).multiplyScalar(a.scale);
    root.updateMatrix();
    if (a.special && a.dead) {
      const fade = dissolve;
      dissolve = 0;
      sever = null;
      if (!visitor) special.death(a);
      if (fade === 1 || a.kind === "bloater") return;
      dissolve = fade;
    }
    const braced = brute && !a.dead && a.charge && a.plantPhase != null;
    let leftLift = gait ? 0 : ankleLift(-step, -recovery, style), rightLift = gait ? 0 : ankleLift(step, recovery, style);
    if (braced) {
      const lift3 = 1 - Math.min(clamp2(a.charge / 0.16), clamp2((0.79 - a.charge) / 0.12));
      leftLift *= lift3;
      rightLift *= lift3;
    }
    let groundShift = 0, groundRoll = 0, level2, detail, floor2;
    if (gait) {
      detail = clamp2((16 ** 2 - distance) / (16 ** 2 - 11 ** 2));
      level2 = detail && surface2?.(a.p, !visitor);
      const s = Math.sin(gait.yaw), c = Math.cos(gait.yaw);
      const marks = !visitor && set && gait.balance ? gait.balance : gait;
      placeBoot(0, walking, marks.left, s, c, width, depth, root.position.y, fall, level2, detail, close);
      placeBoot(1, walking, marks.right, s, c, width, depth, root.position.y, fall, level2, detail, close);
      const load2 = clamp2(0.5 + (0.028 + 0.14 * gait.run) * step - 0.69 * recovery);
      const pressure2 = 0.5 + (load2 * load2 * (3 - 2 * load2) - 0.5) * gait.walk;
      const l = boots[0].adjust, r = boots[1].adjust;
      groundShift = (l + pressure2 * (r - l)) * (1 - fall);
      groundRoll = clamp2((r - l) * 0.67, -0.085, 0.085) * (1 - fall);
    }
    const castWeight = a.ragdoll ? 1 - MathUtils.smoothstep(a.dead, 1.12, 1.31) : 1 - fall;
    const project2 = !visitor && !entry && !a.split && projector?.actor(root, distance, castWeight);
    const mark = !visitor && !suit && distance < 9 && !a.dead;
    if (!visitor && f < 0.5) {
      obj.position.set(0, 0, 0);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(1 / width, 1, 1 / depth);
      if (!gait) {
        printSole(0, -0.134 * width, 0.066 + leftLift, (-0.338 * step - 0.39 * leftLift) * depth, 0.13, 0, 0);
        printSole(1, 0.134 * width, 0.066 + rightLift, (0.338 * step - 0.39 * rightLift) * depth, -0.13, 0, 0);
        if (distance < 16 ** 2) level2 = surface2?.(a.p, true);
        else if (a.ragdoll) level2 = a.ragdoll.car?.level ?? surface2?.(a.p, true);
      }
      const datum = suit ? 0 : drape(root, a, level2, distance);
      instance(shades, complexion.setRGB(datum, fall, a.low ? -1 : 0));
    }
    wounds = a.wounds;
    zone = "torso";
    side3 = slot = 0;
    if (entry) root.position.y = entry.base;
    const canine = burnt && !visitor ? special.prepareRunner(a, flinch) : null;
    if (breach) {
      const p = burnt ? breach.head : breach.hip, d = f*a.scale;
      const localX = p.x - (canine?.headX ?? 0), localZ = p.z - (canine?.headZ ?? (burnt ? .553 : 0));
      const cs = Math.cos(a.yaw), sn = Math.sin(a.yaw);
      root.position.x += (cs*localX + sn*localZ)*d;
      root.position.z += (cs*localZ - sn*localX)*d;
      if (burnt) {
        const bound = Math.sin(a.phase), reach = Math.cos(a.phase);
        const jaw = canine?.headY ?? (.554+.09*bound+.063*Math.abs(reach)+.145+.071*reach+.018-.049*flinch);
        root.position.y = a.p.floor + mix2(.13,(p.y-jaw)*a.scale,f);
      }
    }
    const dropping = gait && a.dead && !a.split && !a.special && !a.vapor;
    let motion, rolling;
    if (burnt) {
      const fall2 = clamp2(a.dead / 0.32);
      root.rotation.z = fall2 * (style > 0.5 ? 1 : -1) * 1.37;
      root.position.y += fall2 * 0.155;
      root.position.x += fall2 * 0.42 * Math.sin(a.yaw);
      root.position.z += fall2 * 0.42 * Math.cos(a.yaw);
      root.updateMatrix();
      dissolve = Math.max(dissolve, clamp2((a.dead - 0.13) / 0.42));
      if (!visitor) outputs.stasisPose?.(a, root.matrix);
      if (dissolve < 1) {
        if (visitor) special.runnerContact(a, distance < 81, flinch, attack);
        else special.runner(a, distance < 81, flinch);
      }
      if (!a.dead && !visitor && distance < 400 && !breach) special.wake(a);
      return;
    }
    let prone = 0;
    if (dragging) prone = dragPose.lower(a, root);
    else if (crawler) {
      const flop = clamp2(a.dead / 0.29);
      root.rotation.z = (style > 0.5 ? 1 : -1) * 1.19 * flop;
      root.translateY(-0.532 * a.scale * (1-f));
      root.translateZ(-0.211 * a.scale * (1-f));
      root.position.y += 0.08 * flop - Math.max(0, a.dead - 0.67) * 1.48;
      root.updateMatrix();
    } else if (brute && a.dead && !a.ragdoll) {
      const drop = clamp2(a.dead / 0.45);
      root.position.y += 0.26 * drop - 0.34 * Math.sin(Math.PI * drop) + 0.056 * Math.sin(Math.PI * clamp2((a.dead - 0.45) / 0.17));
      root.rotation.x = -1.52 * drop * drop;
      root.updateMatrix();
    } else if (a.ragdoll) rolling = tumblePose(root, a, !visitor && level2);
    else if (dropping) {
      if (sever) collapse(root, hit, a.dead, a.scale, detached, true);
      motion = fallPose(root, a);
    } else if (hit?.kill) {
      if (entry) root.updateMatrix();
      collapse(root, hit, a.dead, a.scale, detached);
    } else if (a.dead) {
      const tip3 = clamp2((a.dead - 0.087) / 0.49);
      root.rotation.x = -1.51 * tip3 * tip3;
      root.rotation.z = 0.23 * (style - 0.5) * tip3;
      root.position.y += 0.135 * tip3 * tip3 - 0.14 * Math.sin(Math.PI * tip3) - Math.max(0, a.dead - 0.75) * 2;
      root.updateMatrix();
    } else if (entry) {
      root.updateMatrix();
    }
    if (gait && a.dead) {
      if (motion) {
        if (a.dead > 0.04) floor2 = supportFall(root, a, breadth, H, level2, detail, motion, restBoot, restingShoes[camera.compact?0:1]);
      } else {
        const land = clamp2((a.dead - 0.37) / 0.21), e = root.matrix.elements;
        root.rotateX(-0.078 * land * e[9] / root.scale.z);
        root.rotateZ(0.078 * land * e[1] / root.scale.x);
        root.position.y -= 0.042 * land * a.scale;
        root.updateMatrix();
      }
      for (const k of [-1, 1]) {
        if (sever?.zone === "leg" && sever.side === k) continue;
        const boot2 = boots[+(k > 0)];
        if (floor2?.legs.weight !== 1) settleBoot(boot2, a.dead - (boot2.pitch > 0 ? 0.074 : 0.013));
        if (floor2) landBoot(boot2, root, floor2, k);
      }
    }
    const tilt = entry?.rig[3] || 0;
    const stooping = entry ? f * Math.sin(tilt) : 0, rise = entry ? f * Math.cos(tilt) : 0;
    const falling = hit?.kill || gait && a.dead;
    const slump = motion ? motion.buckle : falling ? Math.sin(Math.PI * clamp2(gait ? (a.dead - 0.063) / 0.52 : a.dead / 0.53)) : 0;
    const settle = motion ? motion.settle : falling ? clamp2((a.dead - 0.09) / 0.44) : 0;
    const m = gait ? manner(a) : null, walk = gait ? gait.walk * (1 - 0.32 * (gait.plant ?? 0)) * (1 - settle) : 0;
    const cant2 = m ? m.lead : frame < 0 ? -1 : 1, run = gait ? (gait.effort ?? gait.run) * walk : 0, load = walk * (1 - 0.18 * attack);
    const breath = m ? Math.sin(a.phase * m.tempo + m.offset) : 0;
    if (walking !== a) blocked.fill(0);
    const space = m && walking === a ? room(a, cast, blocked, visitor ? null : positions) * (1 - settle) : 0, fold = m ? m.crook * (1 - settle) : 0;
    const follow = m ? gait.follow * (1 - settle) : 0, press = m ? gait.reach * (1 - settle) : 0;
    const hitch = m ? m.bad * m.limp : 0;
    const ahead = m ? blocked[2] * (1 - settle) : 0, behind = m ? blocked[3] * (1 - settle) : 0;
    const narrow = Math.max(ahead, behind);
    const trade = Math.max(-space * cant2, cant2 > 0 ? behind : 0);
    const cradle = m ? m.crook * (1 - m.guard) : 0;
    const reaching = !visitor && m && !a.special && !a.boss ? clamp2(1 - a.dead / 0.18) : 0;
    const unwind = reaching ? reaching * MathUtils.smoothstep(1.17 - a.attack, 0, 0.15) * MathUtils.smoothstep(a.attack, 0.52, 0.925) : 0;
    let grab = press * (1 - 0.61 * follow);
    if (reaching && a.attack > 1.17) {
      const ease7 = MathUtils.smoothstep(1.51 - a.attack, 0, 0.34);
      grab += 0.62 * reaching * (Math.min(attack, ease7) - grab) * clamp2((a.attack - 1.17) / 0.09);
    }
    let gather = 0, spill = 0, glance = 0, veer = 0;
    if (reaching && a.attack > 0.34) {
      const free = reaching * (1 - flinch) * (1 - narrow);
      const high = clamp2(1.22 * (m.tension - m.sweep) + 0.28 * breath, -1, 1);
      if (a.attack > 1.21)
        gather = free * high * MathUtils.smoothstep(1.51 - a.attack, 0, 0.14) * MathUtils.smoothstep(a.attack, 1.21, 1.37);
      else if (a.attack < 1.04 && a.attack > 0.63)
        gather = 0.68 * free * high * follow * MathUtils.smoothstep(1.04 - a.attack, 0, 0.15) * MathUtils.smoothstep(a.attack, 0.63, 0.86);
      const target2 = a.lunge?.target ?? a.rangeGoal;
      if (target2 && a.rangeOrigin === a.p && a.attack < 1.51 && !(a.frozenUntil > t)) {
        const dx = target2[0] - x, dz = target2[1] - z;
        const across4 = dx * Math.cos(gait.yaw) - dz * Math.sin(gait.yaw);
        veer = MathUtils.smoothstep(Math.abs(across4), 0.18, 0.78) * MathUtils.smoothstep(1.51 - a.attack, 0, 0.21) * MathUtils.smoothstep(a.attack, 0.34, 0.63);
        const release = reaching * (1 - flinch) * Math.min(1, press + 0.75 * follow) * MathUtils.smoothstep(a.attack, 0.34, 0.55);
        glance = 0.39 * release * clamp2(across4 / Math.max(0.7, a.range ?? 1.17), -1, 1) * MathUtils.smoothstep(1.3 - a.attack, 0, 0.17);
        spill = release * (1 - narrow) * MathUtils.smoothstep(Math.abs(across4), 0.62, 0.82) * MathUtils.smoothstep(1.17 - a.attack, 0, 0.11);
      }
    }
    const bank = (gait?.bank ?? 0) * (0.47 + 0.53 * run) * (1 - settle);
    const inertia = gait?.coast != null ? (gait.coast - gait.motion) * (1 - settle) : 0;
    const windup = gait?.trail != null ? (gait.bank - gait.trail) * (1 - settle) : 0;
    const look = m ? (gait.look ?? 0.62 * Math.sin(a.yaw - gait.yaw)) * (1 - settle) : 0;
    const brake = Math.max(0, inertia), launch = Math.max(0, -inertia);
    const absorb = (gait?.absorb ?? 0) * (1 - settle);
    const phrase = m ? a.phase * (0.019 + 0.022 * m.tempo) + m.offset * 0.15915 : 0;
    const beatTime = phrase - Math.floor(phrase) - 0.42;
    const take = Math.max(0, 1 - 17 * beatTime * beatTime);
    const offer = m ? take * take * (0.38 + 0.62 * m.carry) * (1 - 0.64 * cradle) * (1 - narrow) * (1 - attack) * walk : 0;
    const spring2 = m ? (m.spring - 0.5) * (0.48 * walk + 0.52 * run) : 0;
    const receiving = absorb ? clamp2((boots[1].foot[2] - boots[0].foot[2]) * 2.8, -1, 1) * absorb : 0;
    const support = 1.09 * receiving + ((0.32 + 0.28 * run + 0.11 * spring2) * step - (0.95 - 0.15 * run - 0.08 * spring2) * recovery) * load;
    const loss = beatTime < 0.08 ? beatTime + 0.42 : beatTime - 0.58;
    const guardBeat = Math.max(0, 1 - 11 * loss * loss);
    const catchStep = m ? guardBeat * guardBeat * m.limp * (0.36 + 0.64 * fold) * (0.81 + 0.19 * m.bad * support) * (1 - attack) * (1 - narrow) * walk : 0;
    const sided = m ? catchStep * m.bad : 0;
    const heel = (0.91 - 0.22 * run) * step - (0.415 + 0.31 * run) * recovery;
    const compression = heel * heel * load * (1 + 0.37 * hitch * step);
    const buckle = Math.max(0, hitch * (0.61 * step - 0.79 * recovery)) ** 2 * load * (1 - 0.64 * run);
    const coil = attack - press;
    const yieldSide = motion ? motion.buckle * motion.bias : 0;
    let rock = 0, drawBack = 0, inhale = 0, reset = 0, braceSide = 0;
    if (reaching && follow > 0.1 && attack < 0.92 && walk < 0.72 && a.speed > 0) {
      reset = reaching * (1 - flinch) * (1 - Math.min(blocked[0], blocked[1])) * MathUtils.smoothstep(follow, 0.1, 0.86) * (1 - MathUtils.smoothstep(attack, 0.025, 0.92)) * (1 - MathUtils.smoothstep(walk, 0.03, 0.72));
      const beat = a.phase * (0.64 + 0.12 * m.rest) / a.speed + m.offset;
      const wave = reset * Math.sin(beat);
      rock = wave * (1 - 0.62 * narrow);
      drawBack = reset * Math.cos(beat);
      const side4 = cant2 * (0.98 * wave + 0.19 * drawBack);
      braceSide = side4 * (1 - blocked[side4 > 0 ? 3 : 2]) * MathUtils.smoothstep(boots[1].foot[0] - boots[0].foot[0], 0.04, 0.21) * MathUtils.smoothstep(follow, 0.35, 0.8) * (1 - MathUtils.smoothstep(walk, 0.01, 0.35));
      inhale = 0.5 * (reset + drawBack);
    }
    const strideHold = clamp2(1 - a.dead / 0.18);
    const acting = !visitor && m && set ? (1 - flinch) * strideHold * (1 + 0.57 * strideHold * (1 - strideHold)) : 0;
    const line2 = acting ? motionStyle.body(
      m,
      walk,
      run,
      support,
      compression,
      breath,
      step,
      attack,
      press,
      follow,
      brake,
      boots[0].foot[2],
      boots[1].foot[2],
      acting * (1 - 0.69 * narrow),
      a.phase,
      a.kind === "walker"
    ) : null;
    if (line2) motionStyle.pressure(line2, m, a.speed, a.phase, acting, space, blocked, bank, windup, look, step * walk, breath, walk);
    const cue = line2 && a.titlePose;
    if (cue) cue.body(line2, breath);
    else if (line2 && cast.length > 1) motionStyle.pass(a, m, t, blocked, walk, step, recovery, acting);
    if (line2 && braceSide) {
      line2.hips += 0.035 * braceSide;
      line2.roll += 0.061 * braceSide;
      line2.yield += 0.014 * braceSide * braceSide;
      line2.chest += 0.011 * braceSide * braceSide;
      line2.tilt -= 0.069 * braceSide;
      line2.gaze += 0.046 * braceSide;
    }
    const weight = acting * (1 - 0.67 * attack) * (1 - 0.39 * narrow);
    const stance = weight ? shift(
      balance,
      gait,
      m,
      figure,
      boots[0].foot,
      boots[1].foot,
      width,
      depth,
      walk,
      run,
      step,
      support,
      compression,
      launch,
      bank,
      weight,
      acting
    ) : null;
    const transfer2 = stance && gait.balance && !a.boss && !a.special;
    if (transfer2) carryWeight(stance, gait, m, walk, run, acting, a.attack, narrow, blocked);
    const bearing2 = transfer2 ? stance.force : 0;
    const socket = stance?.socket ?? 0.088, length = stance?.length ?? 0.858;
    const reachLimit = stance ? length + 6e-3 : 0.864;
    let hipX = gait ? (stance?.x ?? 0) + (line2?.hips ?? 0) + (0.054 - 0.029 * run) * support - 0.018 * cant2 * attack + 0.032 * space + 0.024 * bank + 0.081 * yieldSide : 0;
    let hipZ = gait ? (stance?.z ?? 0) + (line2?.depth ?? 0) + 0.041 * press - 0.043 * coil - 0.023 * follow + 0.012 * support * hitch + 0.143 * brake + 0.041 * absorb : 0;
    const hipTurn = gait ? (stance?.turn ?? 0) + (line2?.turn ?? 0) - (0.162 + 0.055 * run) * step * load + 0.102 * cant2 * attack - 0.092 * space - 0.071 * bank : 0;
    const hipRoll = (stance?.roll ?? 0) + (line2?.roll ?? 0) + groundRoll + 0.091 * support - 0.042 * step * load - 0.054 * hitch * compression;
    const grounded = transfer2 && !cue ? acting * clamp2(walk + 1.25 * absorb + attack) : 0;
    const start = grounded && bearing2 && !a.dead && arrivals.get(a);
    const arrivalWeight = start && a.speed > 0 ? 1 - MathUtils.smoothstep((a.phase - start.phase) / (2.8 * a.speed), 0, 0.19) : 0;
    let overFoot = 0;
    if (grounded && bearing2) {
      const left = gait.balance.left.swing, right3 = gait.balance.right.swing;
      const across4 = (left - right3) * (1 - left - right3);
      const air = Math.min(left, right3) * (1 - MathUtils.smoothstep(Math.max(left, right3), 0.7, 1));
      const pressure2 = clamp2(4 * Math.abs(across4)) * (1 - gait.plant) * (1 - 2 * air);
      const track = boots[+(across4 > 0)].foot[0] * width;
      const aim = clamp2(track, -0.145, 0.145) * (0.91 - 0.22 * run);
      const shift2 = clamp2(aim - hipX * width, -0.12, 0.12);
      if (arrivalWeight) {
        const plant = (1 - run) * (1 - narrow);
        const ease7 = pressure2 + plant * pressure2 * (1 - pressure2) * (2 * pressure2 - 1);
        const target2 = clamp2(track, -0.145, 0.145) * (0.91 - 0.22 * run + 0.063 * plant);
        const carry = clamp2(target2 - hipX * width, -0.12, 0.12);
        overFoot = arrivalWeight * bearing2 * (ease7 * (0.59 - 0.13 * run + 0.201 * plant) * carry - pressure2 * (0.59 - 0.13 * run) * shift2) / width;
      }
      hipX += bearing2 * pressure2 * (0.59 - 0.13 * run) * shift2 / width;
    }
    let hipY = gait ? 0.885 + (stance?.up ?? 0) - (line2?.yield ?? 0) + groundShift + 0.012 * walk + 0.011 * run + 0.04 * spring2 - (0.054 + 0.018 * run + 0.031 * spring2) * compression - 0.023 * buckle - (0.018 - 0.038 * loss) * catchStep - 0.068 * brake - 0.127 * absorb - 0.042 * attack - 0.021 * flinch - 0.021 * fold - (motion ? (0.103 + 0.075 * style) * motion.buckle : 0.13 * Math.sin(Math.PI * clamp2(a.dead / 0.44))) : 0.885;
    const planted = !a.dead ? 1 : motion && !visitor ? 1 - (floor2?.contact ?? 0) : 0;
    const ceiling = gait && planted ? Math.min(
      legRoom(boots[0].foot, -1, hipX, hipZ, hipTurn, hipRoll, width, depth, socket, reachLimit),
      legRoom(boots[1].foot, 1, hipX, hipZ, hipTurn, hipRoll, width, depth, socket, reachLimit)
    ) : hipY;
    const give = planted * Math.min(0.076, Math.max(0, hipY - ceiling));
    hipY -= give;
    let riseOverFoot = 0;
    if (bearing2) {
      const room2 = ceiling - hipY - 0.012, goal2 = stance.rise + groundShift - hipY;
      const transition = 0.079, soft = Math.max(0, transition - Math.abs(goal2 - room2));
      const rise2 = Math.max(0, Math.min(room2, goal2) - soft * soft / (4 * transition));
      riseOverFoot = bearing2 * rise2 * 0.93;
      hipY += riseOverFoot;
    }
    const bob = gait ? groundShift + (stance?.chest ?? 0) - (line2?.chest ?? 0) + 0.014 * walk + 0.038 * spring2 - 6e-3 * run - (0.049 + 0.016 * run + 0.029 * spring2) * ((0.74 - 0.206 * run) * step - (0.673 + 0.174 * run) * recovery) ** 2 * load - 0.59 * give - 0.037 * attack - 0.052 * press - (0.047 * fold - 5e-3) * run - 0.099 * fold + 0.016 * breath + 8e-3 * frame * support - 0.053 * buckle - (0.054 + 0.065 * loss) * catchStep + 0.026 * follow - 0.097 * brake - 0.139 * absorb - 0.051 * launch - 0.022 * inhale : 0.039 * step * step;
    let sway = gait ? ((line2?.across ?? 0) + (stance?.sway ?? 0) + (line2?.sway ?? 0) + (0.034 - 0.023 * run) * support + 0.022 * step * load + hitch * (0.075 * buckle - 0.052) + 0.021 * breath + 0.087 * bank + 0.054 * sided + cant2 * (0.025 * attack - 0.064 * coil - 0.076 * follow) + 0.085 * space + 0.039 * cant2 * rock) * (1 - settle) - 0.122 * yieldSide : recovery * 0.043 * (1 - f) + (entry?.sway || 0);
    const riseToMeet = line2 ? Math.min(line2.raise, 0.026 + Math.max(0, hipY - 0.865 - bob)) : 0;
    let y = crawler ? 1.065 + bob + 0.114 * attack - 0.12 * fall : (1.36 + bob + riseToMeet - flinch * 0.045 - 0.095 * slump - 0.118 * rush) * (1 - f) + 0.853 * f + 0.51 * rise;
    if (prone) y += prone * (1.35 - y);
    const incline = crawler ? 0.47 + 0.05 * attack : ((gait ? (line2?.pitch ?? 0) + (stance?.lean ?? 0) + (line2?.lean ?? 0) + 0.03 + 0.202 * fold + 0.014 * compression + 0.032 * breath + 0.064 * buckle + 0.049 * catchStep + 0.119 * brake + 0.049 * absorb + 0.082 * launch + (0.086 - 0.059 * fold) * attack + 0.069 * press - 0.073 * follow - 0.06 * Math.abs(space) + 0.027 * drawBack : 0.122 + 0.22 * attack) + 0.176 * rush + (0.074 + 0.021 * fold) * run - 0.058 * spring2 + (hit ? 0.12 * backHit : -flinch * 0.16) + 0.16 * slump) * (1 - settle * 0.88) * (1 - f) + 0.51 * stooping;
    let lean = (incline + (line2 ? line2.crowded * walk * 0.36 * Math.max(0, 0.18 - incline) : 0)) * (1 - prone);
    if (rolling) {
      lean *= 1 - rolling.weight;
      sway *= 1 - 0.74 * rolling.weight;
      y -= bob * rolling.weight;
    }
    if (line2?.hinge) {
      const h = y - hipY + 0.018;
      const angle2 = line2.hinge * (line2.hinge > 0 ? clamp2((0.345 - lean) * 6) : clamp2((lean - 0.014) * 7));
      const half = 0.5 * angle2 * angle2;
      y -= angle2 * lean + half * h;
      lean += angle2 * h - half * lean;
    }
    if (bearing2) {
      const reach2 = lean * depth, excess = Math.max(0, reach2 - 0.165);
      lean -= bearing2 * (0.069 * reach2 + 0.53 * excess * excess / (excess + 0.043)) / depth;
      const span2 = 0.498 + 9e-3 * frame - 0.011 * fold + stance.recoil;
      const height = Math.sqrt(Math.max(0.085, span2 * span2 - (lean * depth) ** 2 - (sway * width) ** 2));
      const lift3 = hipY + height - 0.018 - y;
      y += 0.27 * riseOverFoot + bearing2 * 0.69 * lift3;
    }
    let foldAtBelt = 0;
    if (grounded) {
      const drive2 = gait.balance, loaded = Math.max(0, stance.load * m.bad) * drive2.drag;
      const arrest = clamp2(1.8 * absorb + 0.48 * attack + 0.37 * Math.abs(bank));
      const flex2 = 0.014 + 9e-3 * run + 8e-3 * loaded + 0.011 * arrest + (8e-3 + 9e-3 * run) * clamp2(drive2.shock);
      const room2 = ceiling - hipY - flex2;
      if (room2 > 0) {
        const free = Math.max(0, length + 0.097 + groundShift - hipY);
        const pace = clamp2(1.24 * attack + 1.26 * absorb + 0.28 * Math.abs(bank));
        const bound = 0.016 + 0.172 * pace;
        const bend = room2 * room2 / (room2 + 0.018);
        const amount = grounded * Math.min(free, bound, bend) * (0.74 + 0.26 * pace);
        const held = 1 - bearing2;
        const slack = Math.max(0, y - hipY + 0.018 - Math.sqrt(Math.max(0.04, 0.448 ** 2 - (lean * depth) ** 2 - (sway * width) ** 2)));
        const lip = clamp2((room2 - 0.119) * 10);
        foldAtBelt = held * Math.min(slack + 0.069 * lip, amount);
        hipY += foldAtBelt + bearing2 * amount;
        y += bearing2 * amount;
      }
    }
    const freeSway = sway, freeLean = lean;
    const poise = line2 && !cue && !a.special && !a.boss && a.speed > 0 ? bearingStyle.carry(walking, m, line2, blocked, walk, run, acting, sway, lean, width, depth, step) : null;
    if (poise) {
      const h = y - hipY + 0.018 + foldAtBelt;
      const span2 = h * h + (width * sway) ** 2 + (depth * lean) ** 2;
      sway = poise.x;
      lean = poise.z;
      y += Math.sqrt(Math.max(0.055, span2 - (width * sway) ** 2 - (depth * lean) ** 2)) - h;
      bearingStyle.settle(m, run, (hipX + sway) * width, y, (hipZ + lean) * depth, sway);
      sway += poise.dx / width;
      lean += poise.dz / depth;
      y += poise.dy;
      const stand = Math.sqrt(Math.max(0.055, span2 - (width * sway) ** 2 - (depth * lean) ** 2));
      const stretch = y - hipY + 0.018 + foldAtBelt - stand;
      const room2 = Math.max(0, ceiling - hipY);
      const raise = stretch > 0 ? stretch * room2 / (room2 + stretch) : stretch;
      hipY += 0.74 * raise;
      y -= 0.5 * (stretch - raise);
    }
    if (line2 && !cue && cast.length > 1 && motionStyle.evade(
      a,
      cast,
      positions,
      root,
      hipX + 1.04 * freeSway,
      hipZ + freeLean + 0.063,
      acting
    )) {
      const old = (width * sway) ** 2 + (depth * lean) ** 2, h = y - hipY + 0.018 + foldAtBelt;
      sway += line2.slipX;
      lean += line2.slipZ;
      y += Math.sqrt(Math.max(0.055, h * h + old - (width * sway) ** 2 - (depth * lean) ** 2)) - h;
      line2.pivot += 0.85 * line2.slipX;
      line2.tilt += 0.61 * line2.slipX;
    }
    if (arrivalWeight) {
      const drop = clamp2(0.23 + 0.45 * m.crook + 0.42 * m.limp - 0.45 * m.spring);
      const weak = 0.5 + 0.5 * m.bad * gait.balance.load;
      const carry = arrivalWeight * bearing2 * (1 - run) * (1 - gait.plant) * (1 - 0.74 * narrow);
      const settle2 = carry * drop * (0.019 + 0.013 * weak + 8e-3 * m.hang);
      hipX += overFoot;
      hipY -= settle2;
      y -= 0.86 * settle2;
    }
    const walkEase = poise?.walkEase ?? 0;
    const carriedWeight = poise?.carryWeight ?? 0;
    if (walkEase) {
      const high = y - hipY + 0.018 + foldAtBelt;
      const span2 = high * high + (sway * width) ** 2 + (lean * depth) ** 2;
      const across4 = hipX + sway, bow = lean * depth;
      sway += walkEase * (1 - 0.72 * carriedWeight) * (across4 / Math.sqrt(1 + (across4 * width / 0.148) ** 2) - across4);
      lean += walkEase * (1 - 0.83 * carriedWeight) * (lean / Math.sqrt(1 + (bow / 0.225) ** 2) - lean);
      y += Math.sqrt(Math.max(0.055, span2 - (sway * width) ** 2 - (lean * depth) ** 2)) - high;
    }
    if (breach) {
      const p=breach.hip, q=breach.neck;
      hipX*=1-f;hipZ*=1-f;hipY=mix2(hipY,.885,f);
      y=mix2(y, .854+q.y-p.y, f);
      lean=mix2(lean, (q.z-p.z)/depth, f);
      sway=mix2(sway, (q.x-p.x)/width, f);
    }
    const shoulderSway = poise ? sway - poise.dx / width + poise.rollShift : sway;
    let roll = 0.183 * ((stance?.tilt ?? 0) + (line2?.tilt ?? 0)) + cant2 * (0.026 * gather - 0.019 * spill * walk - 8e-3 * rock) - shoulderSway * 0.39 + 9e-3 * step * (gait ? walk : 1) - 0.016 * acrossHit - 0.024 * shoulderHit + (m ? (-0.015 * hitch + 0.012 * breath + 0.017 * cant2 * attack - 0.027 * hitch * buckle + 0.022 * cant2 * coil) * (1 - settle) : 0);
    if (bearing2) {
      const twist2 = Math.max(0, Math.abs(roll) - 0.04);
      roll -= bearing2 * Math.sign(roll) * 0.83 * twist2 * twist2 / (twist2 + 0.019);
    }
    if (poise) roll += poise.roll * (0.183 - 0.44 * Math.abs(roll));
    if (breach) roll = mix2(roll,breach.tilt,f);
    shape(hipX, hipY + 3e-3, hipZ - 0.021, (0.364 + 0.021 * stocky) * figure.hip, 0.261, (0.267 + 0.033 * stocky) * figure.hip, tilt * f * 0.48, hipTurn, hipRoll);
    instance(seat[mold], pants, flash);
    if (project2) projector.hips(matrix);
    if (a.split) {
      lowerBody.copy(root.matrix);
      const t2 = clamp2(a.dead / 0.48), s = a.split, angle2 = s * 1.65 * t2;
      upperBody.makeRotationZ(angle2).setPosition(
        -s * t2 + 0.92 * Math.sin(angle2),
        0.92 * (1 - Math.cos(angle2)) + 0.38 * Math.sin(t2 * Math.PI),
        -0.32 * t2
      );
      root.matrix.multiply(upperBody);
      upperBody.copy(root.matrix);
    }
    const spine = gait ? y - hipY + 0.018 + foldAtBelt : crawler ? y - 0.855 : (0.493 - 0.095 * slump - 0.118 * rush) * (1 - f) + 0.51 * rise, fit2 = 0.937 + 0.015 * stocky - 8e-3 * slender;
    const shoulderBeat = gait ? Math.sin(phase + 0.07 + 0.57 * m.twist - 0.12 * m.limp) : step;
    const turn4 = gait ? (poise?.turn ?? 0) + (line2?.pivot ?? 0) + (stance?.twist ?? 0) + (line2?.rotate ?? 0) + ((0.139 + 0.134 * m.twist + (0.148 * m.sweep + 0.018) * run) * shoulderBeat * load - 0.214 * cant2 * (m.carry - 0.45) + 0.092 * breath - 0.073 * hitch * buckle + 0.123 * bank + (0.31 + 0.14 * m.twist) * look - 0.196 * sided - cant2 * (0.21 - 0.62 * beatTime) * offer) * (1 - 0.68 * attack) - cant2 * (0.305 * attack - 0.245 * coil - 0.327 * follow) * (1 - 1.36 * trade) - 0.29 * space + 0.231 * narrow + cant2 * (0.173 * gather + 0.102 * spill * (1 - walk) + 0.194 * rock) : (0.064 * step - 0.198 * frame) * (1 - f) * (1 - 0.68 * attack);
    let shoulderTurn = poise ? bearingStyle.turn(turn4) : turn4;
    if (arrivalWeight) {
      const excess = Math.max(0, Math.abs(shoulderTurn) - 0.422);
      const weight2 = arrivalWeight * bearing2 * (1 - run) * (1 - narrow) * (1 - press);
      shoulderTurn -= weight2 * Math.sign(shoulderTurn) * excess * excess / (0.196 + excess);
    }
    if (walkEase) {
      const yaw = shoulderTurn / (0.37 + 0.61 * carriedWeight), tilt2 = roll / (0.183 * (0.16 + 0.423 * carriedWeight));
      shoulderTurn += walkEase * (shoulderTurn / Math.sqrt(1 + yaw * yaw) - shoulderTurn);
      roll += walkEase * (roll / Math.sqrt(1 + tilt2 * tilt2) - roll);
    }
    const shirt = shirts[shirtId][mold];
    if (!visitor && !suit) dress(shirt, set);
    shape(
      hipX + sway * fit2 + 0.1 * acrossHit,
      y + 0.039 - (1 - fit2) * spine,
      hipZ + fit2 * lean,
      span,
      Math.hypot(spine, lean, sway) * fit2 / 0.44,
      (1 + 0.13 * stocky - 0.045 * slender + 0.28 * fill) * figure.ribs,
      Math.atan2(lean, spine - 0.019 * (1 - f)),
      shoulderTurn + 0.21 * shoulderHit + twistHit - 0.31 * yieldSide,
      roll / 0.183
    );
    if (!visitor && !suit) seams.waist(shirt, obj, hipX, hipY, hipZ, hipTurn, hipRoll, stocky, entry || crawler || a.split || a.ragdoll, figure.hip);
    instance(shirt, coat, flash);
    if (project2) projector.torso(matrix, width, depth);
    if (!visitor) outputs.stasisPose?.(a, matrix);
    if (a.boss && !visitor && (!breach || breach.neck.y>.16)) guard2(a, matrix, t);
    if (accessory?.actor === a) accessory.fit(matrix);
    chest2.copy(obj.position);
    yoke.copy(obj.quaternion);
    if (line2?.frame) motionStyle.spine(root, hipX, hipY, hipZ, chest2, poise?.release ?? 0);
    if (!suit) seams.target(obj, shirtId === 1 || shirtId === 2);
    if (brute || a.kind === "bloater") special.mantle(a, distance < 81, flinch, chest2.x, chest2.y, chest2.z);
    const lag = m ? Math.sin(a.phase * m.tempo + m.offset - 0.84) : Math.sin(phase * (0.36 + 0.23 * style) + 6 * build + face);
    const snap = flinch * (2 - flinch);
    const hx = hipX + sway * (m ? 1.16 : 1.36) + (m ? 8e-3 - 0.014 * cant2 * press : 0.016) + 0.011 * lag + 0.031 * cant2 * snap + 0.14 * acrossHit, hy = y + (crawler ? 0.154 : 0.255) - stoop - 0.034 * fold - 0.014 * press + 0.014 * run * (compression - 0.5) + 0.01 * frame - 0.017 * stocky - 0.222 * (f - rise) - 0.071 * stooping - 0.021 * absorb, hz = hipZ + lean + (crawler ? 0.214 : 0.102) + stoop * 0.8 + 0.02 * fold + (hit ? 0.075 * backHit : -0.027 * snap) + 0.156 * stooping + 0.034 * absorb;
    const skull = 0.943 + 0.117 * body;
    if (poise) obj.position.set(hx - 0.81 * (poise.x - freeSway), hy, hz - 0.45 * (poise.z - freeLean));
    else obj.position.set(hx, hy, hz);
    let lift2 = 0, aside = 0, tip2 = 0, reflex = 0;
    if (!visitor && m && !a.dead && !a.special && !a.boss && a.speed > 0) {
      const range = a.rangeOrigin === a.p && a.range != null ? a.range * a.range : distance;
      const waiting = Math.min(blocked[0], blocked[1]) * (1 - walk);
      const free = Math.max(waiting, MathUtils.smoothstep(range, 2.85 ** 2, 4.25 ** 2)) * (1 - snap) * (1 - MathUtils.smoothstep(attack, 0.35, 0.72));
      if (free) {
        const period = 2.05 + 1.02 * m.rest, time = a.phase / (2.8 * a.speed) + m.offset;
        const cycle = Math.floor(time / period);
        const bits = Math.imul(m.key + cycle, 2654435761) >>> 0;
        const age2 = time - cycle * period - 0.17 - 0.74 * (bits >>> 8 & 255) / 255;
        const hold = 0.31 + 0.32 * (bits & 255) / 255;
        const check = MathUtils.smoothstep(age2, 0, 0.21) * (1 - MathUtils.smoothstep(age2, hold, hold + 0.36));
        const drift = free * check * (1 - clamp2(1.7 * Math.abs(look)));
        const side4 = (bits >>> 31 ? 1 : -1) * (0.67 + 0.33 * m.pivot);
        const gap = blocked[0] - blocked[1];
        aside = drift * (side4 + Math.abs(gap) * (gap - side4)) * (0.161 - 0.104 * walk);
        tip2 = -0.43 * aside;
        lift2 = (free * (0.87 + 0.21 * m.focus) - 0.65 * drift) * (0.043 + 0.101 * fold - 0.116 * run + 0.061 * catchStep + 0.018 * lag);
        const returnTime = age2 - hold;
        reflex = free * (1 - walk) * MathUtils.smoothstep(returnTime, -0.067, 0) * (1 - MathUtils.smoothstep(returnTime, 0.024, 0.157));
      }
    }
    lift2 += (0.047 + 0.106 * fold) * reset + 0.047 * drawBack;
    tip2 += 0.083 * cant2 * rock + (line2?.gaze ?? 0);
    if (poise) {
      tip2 += poise.tip;
      lift2 -= poise.nod;
      aside += poise.look;
    }
    const articulate = !a.special && !a.boss ? acting : 0;
    const nod = articulate * (0.018 + 0.129 * press + 0.036 * run - 0.023 * breath + 0.039 * attack);
    let headRoll = (style - 0.55) * 0.39 + step * 0.048 * (m ? walk : 1) + 0.082 * lag - 0.24 * cant2 * snap - 0.36 * acrossHit + (m ? 0.112 * hitch - 0.052 * support - 0.125 * bank - 0.103 * hitch * buckle - 0.154 * sided : 0) + tip2;
    if (walkEase) headRoll += walkEase * (headRoll / Math.sqrt(1 + (headRoll / 0.29) ** 2) - headRoll);
    obj.rotation.set(
      0.064 + nod + step * 0.051 * (m ? walk : 1) + 0.059 * lag - attack * 0.16 + 0.162 * fold + (0.175 + 0.286 * loss) * catchStep - 0.088 * press - 0.165 * run - 0.19 * brake + 0.244 * absorb + (hit ? backHit * (0.19 + 0.48 * headHit) : -0.39 * snap) + tilt * f * 0.42 - lift2,
      (m ? 0.044 * recovery * walk + look + glance * (1 - clamp2(1.7 * Math.abs(look))) + 0.042 * bank - 0.126 * space + 0.063 * breath : 0.105 * Math.cos(phase)) + 0.09 * frame - 0.084 * lag + 0.26 * snap * cant2 + aside + (line2?.scan ?? 0),
      headRoll,
      "YXZ"
    );
    const goal = articulate && a.rangeOrigin === a.p && a.speed > 0 ? a.rangeGoal : null;
    const attend = goal && a.range < 5.2 ? articulate * (1 - MathUtils.smoothstep(a.range, 2.08 + 0.86 * m.focus, 4.37 + 0.83 * m.focus)) : 0;
    const heightAt = goal && goal === player?.p ? player.eye : root.position.y + 1.55;
    const regard = attend ? sight(walking, m, goal, heightAt, attend, press, follow, lag) : null;
    if (poise && (poise.dip || poise.lag)) {
      obj.rotation.set(obj.rotation.x + poise.dip, obj.rotation.y + poise.lag, obj.rotation.z, "YXZ");
    }
    if (cue) cue.head(obj.rotation);
    if (dragging) dragPose.head(obj, flinch);
    if (articulate) carryHead(articulate, fold, press, width, depth, frame, stocky, lag, walkEase);
    if (floor2 && sever?.zone !== "head") restHead(obj, a, root, floor2);
    else if (rolling) tumbleHead(obj, rolling, a);
    if (breach) {
      const p=breach.hip, q=breach.head;
      obj.position.set(mix2(obj.position.x,(q.x-p.x)/width,f),
        mix2(obj.position.y,.885+q.y-p.y-.023*kick,f),
        mix2(obj.position.z,(q.z-p.z-.045*kick)/depth,f));
      obj.rotation.x = mix2(obj.rotation.x,breach.gaze-.32*kick,f);
      obj.rotation.z = mix2(obj.rotation.z,breach.tilt,f);
    }
    const collarLimit = walkEase ? obj.position.y + cervical.set(0, -0.12, 0.067).applyQuaternion(obj.quaternion).y - 0.037 : 0;
    const throatMesh = necks[mold], faceMesh = heads[head2][mold];
    const girth = (portrait ? frames[head2][1] : neck) * (0.98 + 0.048 * body - 0.028 * slender) * figure.neck;
    const effort = 0.2 * attack + 0.028 * lag + 0.082 * snap;
    if (visitor) {
      obj.scale.set(girth / width, 1 - 0.054 * frame, girth / depth);
      instance(throatMesh, skin, flash);
    }
    obj.scale.set((skull + 0.069 * frame) / width, 1 - 0.054 * frame, (skull - 0.046 * frame) / depth);
    if (!visitor) {
      throatMesh.geometry.attributes.drift.setX(throatMesh.count, clamp2(1.56 * frame + 0.15 * head2 - 0.18, -1, 1));
      fitPortrait(
        faceMesh,
        body,
        portrait?.fit ?? style,
        lag,
        breath,
        step * walk,
        gait ? press : attack,
        attack,
        settle,
        head2,
        follow * (1 - 0.61 * inhale),
        set?.hat,
        reflex,
        run,
        m && a.speed > 0 ? a.phase / (2.8 * a.speed) : 0,
        walk,
        regard?.clear ?? 0,
        regard?.alert ?? 0
      );
      fitThroat(throatMesh, faceMesh, head2, frame, girth, skull, effort, skin, flash);
      if (!suit && set && (shirtId === 0 || shirtId === 3)) seams.collar(neckTurn);
    }
    zone = "head";
    const skinLevel = (Math.round(1024 * tone) * 16 + swatch) / 16384;
    instance(faceMesh, complexion.setRGB(1 + effort, 0.81 + 0.22 * style, skinLevel));
    if (!visitor && !suit) lightEyes(a, matrix.elements, 0, head2);
    if (!visitor && !suit && m && !a.dead && a.rangeOrigin === a.p && a.rangeGoal)
      fixEyes(faceMesh, matrix, a.rangeGoal, heightAt, regard?.offset);
    else if (cue?.gaze) fixEyes(faceMesh, matrix, cue.gaze, root.position.y + cue.gaze[2]);
    if (!visitor && !suit && head2 === 1) swingHair(a, t, faceMesh, matrix);
    if (!visitor && !suit && set?.hat) hats.fit(set, head2, matrix);
    if (project2) projector.head(matrix, set?.hat);
    const ease6 = 0.978 + (set?.ease ?? 0) + 0.126 * frame + 0.029 * stocky + (outfit === 1 ? 0.061 : outfit === 2 ? -0.068 : 0);
    const taper = clamp2((outfit === 1 ? 0.092 : outfit === 2 ? -0.148 : outfit === 3 ? 0.014 : -0.056) + 0.125 * frame - 0.048 * slender + 1.58 * (set?.ease ?? 0), -0.254, 0.224);
    const carryThrough = !visitor && m && !crawler ? (1 - settle) * (motion ? 1 - MathUtils.smoothstep(a.dead, 0, 0.18) : 1) : 0;
    const first = !visitor && !gait && set && a.kind === "walker" && !entry && !dragging && !a.ragdoll && !a.dead && !flinch && !a.attack ? manner(a) : null;
    const armBreath = first ? motionStyle.firstStep(first, a.speed, phase, step) : breath;
    const armProfile = m || first, armWeight = first ? 1 : acting, armWalk = first ? 1 : walk;
    const armLag = first ? Math.sin(phase * first.tempo + first.offset - 0.84) : lag;
    // The leg, sleeve and wrist solve uses the finished head and trunk.
    // Keep the side order and the same live joint values, but let a
    // mobile engine compile this part independently of the trunk.
    function solveLimbs() {
      for (let k = -1; k <= 1; k += 2) {
        zone = "leg";
        side3 = k;
        if (a.split) root.matrix.copy(lowerBody);
        const stride = step * k, lift3 = k < 0 ? leftLift : rightLift;
        const boot2 = boots[+(k > 0)], foot = boot2.foot, knee = boot2.knee;
        const hip = hipX + k * socket, height = hipY + k * socket * hipRoll, top = hipZ - k * socket * hipTurn;
        if (!gait) {
          foot[0] = k * 0.134;
          foot[1] = 0.066 + lift3;
          foot[2] = stride * 0.338 - lift3 * 0.39;
          knee[0] = k * 0.119;
          knee[1] = 0.477 + lift3 * 0.47;
          knee[2] = 0.082 + stride * 0.151 + lift3 * 0.59;
        }
        if (gait) {
          const dx = (hip - foot[0]) * width, dy = height - foot[1], dz = (top - foot[2]) * depth;
          const span2 = Math.max(1e-3, dx * dx + dy * dy + dz * dz);
          const bias = stance ? length * stance.ratio / span2 : 0;
          const arc2 = length * length * 0.25 - 0.25 * span2 - bias * bias * span2 + (stance?.ratio ?? 0) ** 2;
          const depth2 = arc2 >= 7e-3 ? arc2 : 16e-4 + Math.max(0, arc2 + 38e-4) ** 2 / 0.0216;
          const mid = 0.5 + bias;
          if (stance) {
            const sagittal = Math.max(1e-3, dy * dy + dz * dz), bend2 = Math.sqrt(depth2);
            const sweep3 = bearing2 ? bearing2 * clamp2(-k * stance.load) * (k * (0.035 + 0.049 * m.twist) + 0.079 * stance.steer) : 0;
            const side4 = clamp2(0.32 * boot2.facing + k * (0.052 + 0.034 * compression) + 0.14 * hipTurn + sweep3, -0.23, 0.23);
            const lane = k * (hip * width - dx * mid);
            const steer2 = 0.92 * Math.max(0, 0.079 - lane) - 0.57 * Math.max(0, lane - 0.151);
            const limit = 0.66 * bend2 * Math.sqrt(sagittal / span2);
            let across4 = clamp2(side4 * bend2 + k * steer2, -limit, limit);
            if (acting < 1) {
              const outward = 0.58 * boot2.facing + k * (0.047 + 0.065 * compression) + 0.11 * hipTurn;
              const dot = (dx * outward + dz) / span2;
              const rest3 = (outward - dx * dot) * Math.sqrt(depth2 / Math.max(0.06, 1 + outward * outward - dot * dot * span2));
              across4 = rest3 + (across4 - rest3) * acting * acting * (3 - 2 * acting);
            }
            const scale = Math.sqrt(Math.max(0, depth2 - across4 * across4 * span2 / sagittal) / sagittal);
            const pull = mid + dx * across4 / sagittal;
            knee[0] = hip + (across4 - dx * mid) / width;
            knee[1] = height - dy * pull - dz * scale;
            knee[2] = top + (dy * scale - dz * pull) / depth;
          } else {
            const outward = 0.58 * boot2.facing + k * (0.047 + 0.065 * compression) + 0.11 * hipTurn;
            const dot = (dx * outward + dz) / span2;
            const bend2 = Math.sqrt(depth2 / Math.max(0.06, 1 + outward * outward - dot * dot * span2));
            const h = 0.5 + dot * bend2;
            knee[0] = hip + (outward * bend2 - dx * h) / width;
            knee[1] = height - dy * h;
            knee[2] = top + (bend2 - dz * h) / depth;
          }
          if (hit?.zone === "leg" && hit.side === k) knee[2] += 0.084 * kick;
          if (floor2 && !(sever?.zone === "leg" && sever.side === k)) landKnee(knee, foot, hip, height, top, root, floor2);
        } else if (crawler) {
          knee[0] = k * (0.236 + 0.063 * stride);
          knee[1] = 0.636 + lift3 * 0.57;
          knee[2] = -0.072 + 0.213 * stride;
          foot[1] = 0.607 + lift3 * 0.46;
          foot[2] = -0.446 + 0.185 * stride;
        } else if (a.ragdoll) tumbleLeg(a.ragdoll, k, knee, foot, rolling, -lift3 * (0.74 + 1.59 * stride));
        else if (entry && !breach) entryLeg(entry, k, width, depth, a.scale, knee, foot);
        else if (hit) {
          const buckle2 = hit.kill ? 0.16 * Math.sin(Math.PI * clamp2(a.dead / 0.56)) : hit.zone === "leg" && hit.side === k ? 0.105 * kick : 0;
          knee[1] -= buckle2 * 0.5;
          knee[2] += buckle2;
        }
        if (breach) entryLeg(entry, k, width, depth, a.scale, knee, foot);
        if (dragging) dragPose.leg(k, knee, foot);
        joint2.fromArray(knee);
        thigh.set(hip, height, top).sub(joint2);
        if (!visitor && !suit) seams.thigh(k, thigh);
        shin.subVectors(joint2, from.fromArray(foot));
        const upperLength = thigh.length(), lowerLength = shin.length();
        thigh.divideScalar(upperLength || 1);
        shin.divideScalar(lowerLength || 1);
        const crease = clamp2((0.91 - thigh.dot(shin)) * 0.65);
        axis5.addVectors(thigh, shin).normalize();
        plane2.setFromUnitVectors(up4, axis5);
        obj.position.copy(joint2);
        if (!visitor && !suit) {
          const kneeFit = ease6 * figure.knee;
          const fold2 = crease * (0.38 + 0.62 * crease);
          obj.quaternion.copy(plane2);
          obj.scale.set(kneeFit * (1 + 0.046 * fold2), 1, kneeFit * (1 + 0.48 * fold2));
          obj.translateZ(-0.052 * kneeFit * fold2);
          seams.knee(obj);
          obj.position.copy(joint2);
        }
        const pair2 = legs2[+(k > 0)][mold];
        const calf = set?.shorts ? set.shorts * skin.r : 0;
        denim(pair2[0], thigh, upperLength, ease6 * figure.thigh, pants, flash, taper, crease, calf);
        denim(pair2[1], shin, lowerLength, ease6 * figure.calf, pants, flash, taper, crease, calf);
        const leather = set?.shoes ?? (outfit === 1 ? 9528644 : outfit === 3 ? 11972771 : 7695718);
        const shoe = shoes2[mold];
        if (!visitor && !suit) shoe.geometry.attributes.stride.setX(shoe.count, set?.canvas ? set.canvas + k / 32 : -1);
        if (gait) {
          leg.makeRotationFromEuler(angles2.set(boot2.pitch, boot2.angle, boot2.roll, "YXZ"));
          const e = leg.elements;
          for (let j = 0; j < 12; j += 4) {
            e[j] /= width;
            e[j + 2] /= depth;
          }
          instance(shoes2[mold], leather, flash, 0, leg.setPosition(foot[0], foot[1], foot[2]));
        } else {
          shape(foot[0], foot[1], foot[2], 1, 1, 1, -lift3 * (0.74 + 1.59 * stride) * (1 - f) + tilt * f * (k < 0 ? 0.91 : 0.45), -k * 0.13);
          if (dragging) dragPose.shoe(obj, k);
          else if (rolling) obj.quaternion.copy(rolling.shoe);
          instance(shoe, leather, flash);
        }
        if (project2) {
          projector.leg(root.matrix, hip, height, top, knee, foot, ease6);
          projector.shoe(matrix);
        }
        zone = "arm";
        if (a.split) root.matrix.copy(upperBody);
        const leading = k === cant2, blockedSide = m ? blocked[+(k > 0)] * (1 - settle) : 0;
        const obstructed = blockedSide * (1 + (k < 0 ? 0.4 : 0.82) * acting * (1 - blockedSide));
        const released = unwind + acting * (follow * (0.28 + 0.72 * press) - unwind);
        const extended = leading ? released * (1 - obstructed) : 0;
        const inside = Math.max(0, -k * space) * (1 - 0.94 * extended);
        const raised = k > 0 && line2?.highRight;
        let squeeze = (k < 0 ? ahead : behind) * (1 - 0.92 * extended);
        if (raised) squeeze += 0.8 * squeeze * (1 - squeeze) ** 2 * acting * walk * (1 - attack) * (1 - press);
        const hand = m ? (leading ? grab : Math.max(trade * grab, (0.48 + 0.39 * m.guard) * follow)) * (1 - 0.79 * inside) * (1 - obstructed) : attack;
        const tucked = leading ? cradle : 0;
        const beat = m ? k * Math.sin(phase - 0.29 - 0.51 * m.hang + 0.26 * k * m.twist) * walk * (1 - 0.67 * tucked) : stride;
        const reach2 = clamp2((k === 1 ? style : 1 - style) * 0.835 + 0.158 - beat * (0.205 - 0.105 * style) + 0.055 * lag + 0.7 * hand - 0.23 * snap);
        const jerk = shoulderHit * k > 0 ? kick : 0;
        const brace2 = m ? (leading ? m.carry * (0.76 + 0.22 * breath) * (1 - cradle) + cradle * (0.92 - 0.16 * breath) : 0.51 * m.guard * (1 - 0.55 * breath)) * (1 - 0.74 * obstructed) : 0;
        const slack = m && !leading ? (1 - m.guard) * (1 - run) * (1 - hand) : 0;
        const loose = m ? 0.053 + 0.79 * brace2 + 0.083 * fold - 0.58 * tucked + 0.075 * breath * k - 0.19 * inside - 0.34 * coil - (0.36 - 0.27 * brace2 + 0.19 * run) * beat + 0.09 * lag - 0.29 * snap - 0.219 * slack - 0.17 * k * hitch * buckle + 0.19 * (m.sweep - 0.5) * beat : 1.49 * reach2 - 0.238 + 0.091 * Math.cos(phase + 0.4 * k) + 0.11 * attack;
        const carry = loose - (loose + 0.245) * obstructed;
        const liftArm = m ? 1.172 + 0.233 * m.hang + 0.133 * m.guard - 0.18 * follow - 0.084 * stocky : 0;
        let swing = crawler ? -0.2 - 0.61 * stride + 0.54 * attack : (carry + (m ? (liftArm - carry) * hand : 0) - 0.61 * jerk) * (1 - settle) - 0.18 * settle;
        let flare = 0.185 + 0.053 * beat + 0.047 * reach2 + 0.38 * jerk + (0.32 + 0.13 * k) * settle + (m ? 0.083 * brace2 + 0.069 * m.twist * lag - 0.114 * inside - 0.102 * hand + 0.081 * obstructed : 0);
        if (!leading && reset) {
          const room2 = (1 - squeeze) * (1 - obstructed);
          swing += room2 * (0.32 * inhale - 0.064 * reset);
          flare += room2 * (0.089 * reset + 0.082 * rock);
        }
        if (leading && gather) {
          swing += 0.17 * gather * (1 - obstructed);
          flare += 0.15 * Math.max(0, gather) * (1 - obstructed);
        }
        const free = m ? (1 - squeeze) * (1 - obstructed) * (1 - hand) * (1 - attack) * (1 - snap) : 0;
        const lead2 = m ? 0.38 - 0.83 * m.hang + 0.18 * k * m.twist + 0.11 * breath : 0;
        const arc = k * ((1 - 0.5 * lead2 * lead2) * step + lead2 * recovery);
        const pump = arc * (0.79 + 0.21 * arc * arc);
        const drive2 = run * free;
        const drag = m && !leading ? (1 - m.guard) * m.limp * free * walk : 0;
        const guard3 = m && leading ? fold * (0.42 + 0.58 * m.guard) : 0;
        const seek2 = leading ? offer * free : 0;
        const sweep2 = m ? clamp2(m.sweep + 0.19 * k * lag + 0.21 * (leading ? m.guard : -m.limp)) : 0;
        const tension = m ? clamp2(0.165 + 0.85 * m.tension + 0.31 * (leading ? m.carry : -m.hang) + 0.36 * guard3 + 0.21 * breath) : 0;
        const braceUp = leading ? guard3 * (0.45 + 0.55 * tension) : 0;
        const protect = Math.max(0, k * sided) * free, balance2 = Math.max(0, -k * sided) * free;
        if (m) {
          swing += (-0.188 - 0.17 * fold + 0.223 * tension + 0.42 * braceUp - (0.39 + 0.463 * sweep2 - 0.216 * braceUp) * pump - swing) * drive2;
          swing += (-0.504 - 0.55 * fold - 0.21 * beat + 0.19 * lag - swing) * drag * 0.84;
          swing += (1.083 + 0.168 * lag - 0.21 * beat + 1.13 * beatTime - swing) * seek2;
          flare += (0.083 - 0.084 * pump + 0.26 * m.twist - 0.077 * tension - flare) * drive2 + 0.145 * drag + (0.12 + 0.36 * m.hang + beatTime) * seek2;
          swing += (0.61 + 0.095 * lag - swing) * protect - 0.236 * balance2;
          swing += k * windup * (0.31 + 0.25 * m.hang) * free;
          flare += 0.18 * Math.max(0, -k * bank) * free + (0.144 - flare) * protect + 0.38 * balance2;
        }
        const shrug2 = m ? 0.036 * (leading ? attack : follow) + 0.026 * trade * hand + 0.021 * k * shoulderBeat * load - 0.026 * inside - 0.018 * k * hitch + 0.018 * tucked - 0.017 * slack - 0.015 * k * hitch * buckle + (0.038 - 0.133 * beatTime) * seek2 - 0.019 * drag + 0.036 * protect - 0.024 * balance2 - (0.011 + 0.029 * sweep2) * drive2 * pump : 0;
        const settleArm = walkEase * (1 - squeeze) * (1 - obstructed);
        const rise2 = k === poise?.carrySide ? 0.027 + 9e-3 * shoulderBeat * k : -2e-3;
        const carried = shrug2 + settleArm * (-0.014 - 0.73 * shrug2 + 5e-3 * k * shoulderBeat + rise2 * carriedWeight);
        placeShoulder(k, breadth, reach2, carried + k * (poise?.clavicle ?? 0), inside, squeeze, articulate, swing, hand);
        if (settleArm && shoulder.y > collarLimit) {
          const excess = shoulder.y - collarLimit;
          shoulder.y -= settleArm * excess * excess / (excess + 0.012);
        }
        let twist2 = m ? 0.39 + 0.62 * brace2 * (1 - hand) + 0.16 * lag + 0.22 * fold + 0.16 * follow - 0.22 * slack : 0.61 + 0.47 * reach2 + 0.24 * lag;
        let yaw = m ? -0.036 + 0.17 * obstructed : -0.103 * reach2;
        if (m) {
          const pass2 = clamp2((0.514 - swing) * 1.78) * (1 - squeeze) * (1 - 0.86 * obstructed) * (1 - hand) * (1 - 0.6 * attack) * (1 - snap);
          const outside = clamp2(k * (knee[0] - hipX) - 0.142, 0, 0.117);
          const clear = clamp2(0.233 + 0.104 * run + 1.53 * outside + 2.27 * (0.173 - k * (shoulder.x - hipX)), 0.164 + 0.073 * run, 0.66);
          flare += Math.max(0, clear - flare) * pass2;
          twist2 += (0.22 - 0.118 * pump + 0.31 * tension + 0.24 * braceUp - twist2) * drive2;
          twist2 += (0.157 - twist2) * drag + (0.51 - 0.92 * beatTime - twist2) * seek2;
          twist2 += (0.06 - twist2) * pass2 * (0.65 + 0.16 * run);
          const wrapIn = protect * (1 - pass2);
          twist2 += (1.13 - twist2) * wrapIn;
          yaw -= (0.217 + 0.163 * m.crook + 0.45 * beatTime) * seek2 + 0.21 * wrapIn;
        }
        if (m && hand) {
          flare += (0.14 + 0.204 * m.crook + 0.08 * m.guard - flare) * hand;
          const line3 = 0.048 + 0.079 * m.guard + 0.052 * follow - k * shoulder.x;
          const aim = 1.85 * line3 + (0.213 + 0.2 * m.crook) * twist2 - 0.94 * flare;
          yaw += (clamp2(aim, -0.62, 0.39) - yaw) * hand;
        }
        if (squeeze) {
          if (k > 0) {
            const rest3 = -0.143 - 0.385 * squeeze - 1.94 * (shoulder.z - hipZ) + 0.151 * brace2 + 0.11 * hand - 0.15 * inside;
            const tuck2 = 0.153 + clamp2(0.203 + hipX - shoulder.x, -0.03, 0.165) * 2.48;
            swing += (rest3 + 0.1 * lag - swing) * (0.78 + 0.196 * inside) * squeeze;
            flare += (tuck2 - flare) * 0.84 * squeeze;
            twist2 += (0.105 + 0.139 * lag - twist2) * 0.93 * squeeze;
          } else {
            const arc2 = (1 - ahead) * (1 - behind) * (0.55 + 2.23 * ahead);
            const raise = 0.932 + 0.28 * hand + 0.13 * brace2 + 0.118 * (1 - squeeze);
            swing += (raise + 0.1 * lag - swing) * (0.74 - 0.39 * hand) * squeeze;
            flare += (0.028 + 0.051 * hand - flare) * 0.84 * squeeze;
            twist2 += (0.34 + 1.48 * arc2 + 0.139 * lag - twist2) * 0.93 * squeeze;
            yaw += (0.11 - 0.124 * behind - 1.26 * arc2) * squeeze;
          }
        }
        let trail = 0, highCarry = 0;
        if (m && set && !a.ragdoll) {
          const open = free * (1 - settle) * (1 - seek2) * (1 - protect) * (1 - balance2) * walk * clamp2(1 - a.dead / 0.19);
          const weak = k === m.bad;
          const guarded = clamp2((m.guard - 0.46) * 2.51) * m.rest;
          const loose2 = (weak ? clamp2(1.67 * m.limp - 0.56) : 0.19 * m.limp) * (0.58 + 0.42 * m.rest);
          trail = open * Math.max(loose2, leading ? 0 : 0.76 * guarded);
          highCarry = open * (leading ? Math.max(clamp2(1.71 * m.carry - 0.52), guarded) : 0.23 * m.guard) * (1 - trail);
          swing += trail * (-0.38 - 0.24 * fold - 0.29 * pump + 0.13 * lag - swing);
          flare += trail * (0.315 + 0.109 * lag + 0.086 * run - flare);
          twist2 += trail * (0.048 + 0.138 * breath - twist2);
          swing += highCarry * (0.658 + 0.18 * lag - 0.33 * pump - swing);
          flare += highCarry * (0.22 + 0.14 * m.twist - flare);
          twist2 += highCarry * (0.23 + 0.22 * m.guard + 0.1 * lag - twist2);
          yaw += 0.089 * trail + 0.122 * highCarry;
        }
        let carryBend = 0, flexion = 0, pronation = 0, swivel = 0, grasp = 0;
        if (carryThrough) {
          const looseSide = (k === m.bad ? m.limp : 0.13 * m.limp) * (leading ? 0.38 : 1);
          const coast = k * (recovery * (0.64 + 0.36 * run) + 0.27 * step) * walk;
          const hold = (leading ? m.carry : m.guard) - 0.51 * looseSide;
          const ease7 = free * carryThrough;
          const arrest = clamp2(0.11 * (m.sweep - 0.5) + 0.19 * (hold - 0.47) - 0.092 * coast, -0.123, 0.123) * ease7;
          swing += 0.57 * arrest;
          carryBend = clamp2(arrest + 0.075 * (0.5 - m.rest + lag * 0.36) * ease7, -0.116, 0.116);
          twist2 += ease7 * clamp2(0.154 * (m.twist - 0.46) - 0.116 * coast + 0.057 * brace2, -0.103, 0.103);
          swivel = (0.46 * (m.rest - 0.4) + 0.112 * coast + 0.17 * (m.twist - 0.43)) * clamp2(1.06 * swing + 0.44) * (1 - squeeze) * (1 - obstructed) * carryThrough * (1 - 0.51 * hand);
          const under = leading ? 0 : clamp2((twist2 - 0.62) * 2.1) * clamp2((swing - 0.29) * 2.6) * press * (1 - hand) * carryThrough;
          const cross = under * clamp2((twist2 - 0.94) * 3.08);
          swing -= 0.158 * under + 0.062 * cross;
          const wave = carryThrough * (1 - 0.87 * hand) * (1 - 0.54 * follow);
          flexion = wave * clamp2(0.38 * (0.36 - hold) + 0.196 * coast + 0.122 * lag - 0.15 * brace2 - 0.097 * run + 0.201 * under + 0.141 * cross, -0.48, 0.29);
          pronation = wave * (0.41 * (m.twist - 0.48) + 0.19 * coast - 0.234 * looseSide + 0.156 * (m.rest - 0.5));
        }
        let roomForSwing = armWeight * (1 - squeeze) * (1 - obstructed) * (1 - 0.63 * protect) * (1 - 0.65 * balance2);
        if (raised) roomForSwing *= (1 - squeeze) ** 4;
        const check = line2 ? line2.crowded * walk * (1 - hand) * (0.39 + 0.48 * (1 - attack)) : 0;
        if (check) roomForSwing *= 1 - check * (leading ? 0.51 : 0.78) * (1 - 0.62 * line2.free);
        const gesture = roomForSwing ? motionStyle.arm(
          armProfile,
          k,
          run,
          armWalk,
          step,
          recovery,
          armLag,
          armBreath,
          offer,
          bank,
          a.speed,
          trade,
          a.attack
        ) : null;
        if (gesture && cue) cue.arm(gesture, k);
        const action = gesture ? roomForSwing * gesture.weight : 0;
        const pinned = obstructed + (0.294 + 0.317 * follow) * squeeze * (1 - obstructed);
        const pocket = acting * (k < 0 ? pinned : leading ? 0.67 * squeeze * press * (1 - obstructed) : 0);
        if (pocket) {
          const back = -0.352 - 0.735 * (shoulder.z - hipZ) + 0.092 * lag;
          swing += 0.86 * pocket * ((k < 0 ? back : 0.4 + 0.18 * squeeze + 0.12 * lag) - swing);
          flare += 0.79 * pocket * ((k < 0 ? 0.295 : 0.26) - flare);
          twist2 += 0.81 * pocket * ((k < 0 ? 0.124 : 0.51 + 0.14 * squeeze) - twist2);
          yaw += 0.84 * pocket * (0.046 - yaw);
        }
        const shortSleeve = shirtId === 0 || shirtId === 2;
        const rest2 = shortSleeve ? k > 0 ? 0.398 : 0.106 : 0.42 + 0.16 * beat + 0.19 * brace2 - 0.26 * hand + 0.11 * lag;
        if (action) {
          swing += action * (gesture.swing - swing);
          flare += action * (gesture.flare - flare);
          twist2 += action * (gesture.twist - twist2);
          yaw += action * (gesture.yaw - yaw);
          swivel += action * (gesture.roll - swivel);
          flexion += action * (gesture.pitch - rest2 - flexion);
          pronation += action * (gesture.pronation - pronation);
        }
        const gatherArm = line2 && k === line2.foldSide ? acting * line2.free * walk * obstructed * (1 - squeeze) * (1 - inside) * (1 - hand) : 0;
        if (gatherArm) {
          const tuck2 = clamp2(0.79 + 0.17 * k * recovery + 0.09 * lag);
          const tight = squeeze * (0.63 + 0.74 * inside);
          swing += gatherArm * (-0.45 - 0.96 * (shoulder.z - hipZ) - 0.24 * tuck2 + 0.14 * beat - 1.18 * tight - swing);
          flare += gatherArm * (0.35 + 0.047 * lag - flare);
          twist2 += gatherArm * (0.067 + 0.051 * beat - twist2);
          yaw += gatherArm * (0.11 - yaw);
          flexion += gatherArm * (-0.21 + 0.12 * lag - flexion);
          pronation += gatherArm * (0.32 - 0.25 * tuck2 - pronation);
        }
        if (gesture) swivel += roomForSwing * gesture.contactRoll;
        const prepare = line2 ? line2.fast * (1 - squeeze) * (1 - obstructed) * (1 - hand) * (1 - reset) : 0;
        const delayed = line2 && leading ? (line2.type === 7 ? 0.68 : line2.type === 0 ? 0.85 : 0) * line2.free : 0;
        const wind = prepare ? prepare * line2.catch * (leading ? 1 : 0.19) * (1 - delayed) : 0;
        const upArm = wind ? leading ? line2.high : 1 - line2.high : 0;
        const pass = acting * squeeze * squeeze * (0.34 + 0.66 * walk);
        const counter = leading ? 0 : prepare * clamp2(0.62 * press + 0.38 * attack + 0.37 * follow) * (0.46 + 0.54 * walk) * (1 - narrow);
        if (counter) {
          const lift4 = line2.cradle;
          swing += counter * (-0.47 + 1.38 * lift4 + 0.19 * lag - swing);
          twist2 += counter * (0.102 + 0.41 * lift4 + 0.09 * breath - twist2);
          flare += counter * (0.327 + 0.173 * (1 - lift4) + 0.127 * lag - flare);
          yaw += counter * (0.157 - 0.17 * lift4 - yaw);
        }
        if (wind) {
          swing += wind * (0.022 + 1.048 * upArm + 0.16 * lag - 0.127 * line2.low - swing);
          flare += wind * (0.344 - 0.11 * upArm + 0.074 * breath - flare);
          twist2 += wind * (0.197 + 0.435 * upArm + 0.105 * lag - twist2);
          yaw += wind * (0.096 - 0.114 * upArm - yaw);
          swivel += wind * (0.234 * upArm - 0.034 - swivel);
        }
        const looseArm = line2 && !leading && (line2.type === 1 || line2.type === 6);
        const slip = looseArm ? acting * squeeze * walk * (1 - hand) * (1 - obstructed) * (1 - reset) : 0;
        if (slip) {
          swing += slip * (-0.33 - 1.14 * (shoulder.z - hipZ) + 0.11 * lag - swing);
          flare += slip * (0.21 - flare);
          twist2 += slip * (0.112 - twist2);
          yaw += slip * (0.08 - yaw);
          pronation += slip * (-0.42 - pronation);
          flexion += 0.24 * slip;
        }
        swing += k * 0.131 * pass;
        flare -= pass * clamp2(flare - 0.12, 0, 0.03);
        const tuck = pass * (1 - attack) * clamp2((twist2 - 0.46) * 5) * clamp2((swing - 0.12) * 4.5);
        twist2 -= 0.24 * tuck;
        const shoulderLead = shoulder.z - hipZ;
        const trailOut = line2?.walking && squeeze ? acting * walk * (1 - hand) * (1 - press) * (1 - follow) * squeeze * (1 - blocked[k > 0 ? 5 : 4]) * clamp2((0.83 - attack) * 2.3) * clamp2((0.21 - swing) * 2.4) * (k > 0 ? clamp2((shoulderLead - 0.086) * 5.3) : looseArm ? 1 : 0) : 0;
        if (trailOut) {
          swing += trailOut * (-0.66 - 1.29 * shoulderLead + 0.11 * beat - 0.043 * lag - swing);
          flare += trailOut * (0.089 + 0.03 * lag - flare);
          twist2 += trailOut * (0.132 + 0.088 * lag - twist2);
          yaw += trailOut * (0.091 - yaw);
          pronation += trailOut * (0.72 + 0.1 * beat - pronation);
          flexion += trailOut * (-0.067 + 0.074 * lag - flexion);
        }
        const ready = leading && attend ? attend * roomForSwing * walk * (1 - follow) * (1 - delayed) * (1 - MathUtils.smoothstep(press, 0.025, 0.73)) * (1 - MathUtils.smoothstep(swing, 0.2, 1.06)) * (0.28 + 0.53 * m.focus) * (1 - 0.78 * inside) * (1 - MathUtils.smoothstep(Math.max(squeeze, obstructed), 0, 0.395)) : 0;
        if (ready) {
          swing += ready * (0.73 + 0.25 * m.guard - swing);
          flare += ready * (0.29 + 0.13 * lag - flare);
          yaw += ready * (0.07 - yaw);
          twist2 += ready * (0.34 + 0.16 * m.tension - twist2);
          flexion -= 0.24 * ready;
        }
        const balanceArm = bearing2 ? bearing2 * (1 - obstructed) * (1 - hand) * (1 - MathUtils.smoothstep(squeeze, 0.19, 0.67)) : 0;
        let cradleArm = 0;
        if (balanceArm) {
          const inner = Math.max(0, k * stance.steer), outer = Math.max(0, -k * stance.follow);
          const low = (1 - MathUtils.smoothstep(swing, 0.25, 1.12)) * (0.28 + 0.72 * MathUtils.smoothstep(swing, -0.61, 0.04));
          const gather2 = (leading ? 0.17 + 0.34 * fold + 0.55 * m.tension : 0.11 * m.guard) * (0.45 + 0.55 * run);
          cradleArm = balanceArm * low * clamp2(gather2 * (1 - delayed) + 0.65 * inner + 0.13 * k * stance.load);
          swing += cradleArm * (0.86 + 0.17 * m.guard - swing) + balanceArm * (0.22 * inner - 0.31 * outer);
          flare += balanceArm * (0.23 * outer + 0.097 * inner) + cradleArm * (0.28 - flare);
          twist2 += cradleArm * (0.39 + 0.18 * m.guard - twist2);
        }
        if (k > 0 && bearing2 && squeeze) {
          const check2 = bearing2 * squeeze * (1 - hand) * (1 - press) * MathUtils.smoothstep(0.32 - swing, 0, 0.51);
          const thread = MathUtils.smoothstep(ahead, 0.13, 0.81) * (1 - obstructed);
          swing += check2 * (0.89 * thread - 0.22);
          flare -= check2 * (0.062 + 0.093 * thread);
        }
        const checked = line2?.squeeze ? motionStyle.pressArm(k, m, blockedSide, hand, beat, lag, trade) : null;
        if (checked) {
          const w = checked.amount;
          swing += w * (checked.swing - swing);
          flare += w * (checked.flare - flare);
          twist2 += w * (checked.twist - twist2);
          yaw += w * (checked.yaw - yaw);
          swivel += w * (checked.roll - swivel);
          flexion += w * (checked.pitch - rest2 * checked.open - flexion);
          pronation += w * (checked.pronation - pronation);
        }
        const yieldElbow = poise ? bearingStyle.elbow(poise, line2, k, leading, beat, swing, flare, squeeze, obstructed, hand) : null;
        if (yieldElbow) {
          const q = yieldElbow;
          swing += q.swing;
          flare += q.flare;
          if (q.drape) {
            twist2 += q.drape * (0.14 + 0.21 * brace2 + 0.07 * lag + 0.96 * q.across - twist2);
            flexion += q.drape * (q.pitchDown - rest2 - flexion);
            pronation += q.drape * (0.14 + 0.08 * lag - 0.17 * beat - pronation);
            swivel *= 1 - 0.7 * q.drape;
          }
          if (q.amount) {
            swing += q.amount * (q.aim - swing);
            flare += q.amount * (q.wing - flare);
            twist2 += q.amount * (q.turn - twist2);
            yaw += q.amount * (q.yaw - yaw);
            flexion += q.amount * (q.pitch - rest2 - flexion);
            pronation += q.amount * (q.spin - pronation);
            swivel *= 1 - 0.63 * q.amount;
          }
        }
        arm.setFromEuler(angles2.set(-swing, k * yaw, k * flare, "YXZ"));
        obj.position.copy(shoulder);
        obj.scale.setScalar(1);
        obj.quaternion.copy(arm);
        obj.rotateY(-k * twist2);
        const sleeve = sleeves[shirtId][mold];
        let bend = sleeve.material.isShaderMaterial ? 0 : m ? (-0.239 + 0.61 * brace2 + 0.68 * tucked + 0.162 * k * recovery * walk + 0.39 * run + 0.138 * lag + 0.15 * attack + 0.32 * inside + 0.39 * coil - 0.134 * obstructed - 0.106 * slack) * (1 - hand) + (-0.127 + 0.446 * m.crook + 0.108 * m.guard + 0.239 * follow) * hand : first ? gesture.bend : 0.24 * Math.cos(phase + 0.57 * k) + 0.17 * (0.5 - reach2) - 0.18 * attack;
        if (m) {
          bend += (0.234 + 0.711 * tension - (0.118 + 0.21 * sweep2) * pump + 0.301 * braceUp + 0.141 * k * recovery - bend) * drive2;
          bend += (-0.402 - bend) * drag + (0.118 + 0.21 * m.guard - 1.07 * beatTime - bend) * seek2;
          bend += (1.184 - bend) * protect + (-0.22 - bend) * balance2;
          bend += trail * (-0.502 + 0.077 * lag - bend);
          bend += highCarry * (0.986 + 0.142 * breath - 0.172 * pump - bend);
          bend = clamp2(bend + carryBend, -0.556, 1.36);
          bend += 0.81 * pocket * ((k < 0 ? -0.18 : 0.854) + 0.12 * lag - bend);
          if (action) bend += action * (gesture.bend - bend);
          if (gatherArm) bend += gatherArm * (1.08 + 0.161 * k * recovery + 0.086 * lag - 0.46 * squeeze - bend);
          if (wind) bend += wind * (0.362 + 0.454 * upArm - 0.133 * lag - bend);
          if (counter) bend += counter * (-0.351 + 1.3 * line2.cradle + 0.096 * lag - bend);
          if (pass) bend = clamp2(bend - k * 0.144 * pass, -0.556, 1.36);
          bend += slip * (-0.22 + 0.094 * lag - bend);
          if (trailOut) bend += trailOut * (-0.169 + 0.085 * lag - bend);
          if (ready) bend += ready * (0.91 + 0.24 * m.tension - bend);
          if (cradleArm) bend += cradleArm * (1.1 + 0.22 * m.tension - bend);
          if (checked) bend += checked.amount * (checked.bend - bend);
          if (yieldElbow) {
            bend += yieldElbow.tuck * (yieldElbow.bend - bend);
            bend += yieldElbow.give * clamp2(0.81 - bend, 0, 0.48);
            if (yieldElbow.amount) bend += yieldElbow.amount * (yieldElbow.fold - bend);
          }
        }
        if (a.ragdoll) {
          const covered = shirtId === 1;
          if (rolling && !shortSleeve) {
            obj.quaternion.identity();
            turnHand(k, covered, step, m, walk, pronation, beat, brace2, hand, lag, flexion, stride, reach2);
            rolling.hand.copy(obj.quaternion);
          }
          const handsForSide = shortSleeve ? bare[+(k === 1)] : hands[+(k === 1)][+covered];
          bend = tumbleArm(a.ragdoll, k, shoulder, obj, sleeve.material.isShaderMaterial, rolling, handsForSide[0], shirtId);
        } else if (entry) bend = entryArm(entry, k, width, depth, a.scale, shoulder, obj, bend, sleeve.material.isShaderMaterial);
        else if (floor2 && a.dead > 0.215 && !(sever?.zone === "arm" && sever.side === k))
          bend = landArm(a, obj, bend, k, floor2);
        let gripping = 0;
        if (reaching && grab > 1e-3 && (leading || trade)) {
          resolveReach(
            a,
            m,
            k,
            leading,
            trade,
            grab,
            press,
            follow,
            squeeze,
            obstructed,
            inside,
            snap,
            reaching,
            line2,
            gesture,
            roomForSwing,
            unwind,
            absorb,
            brake,
            spill,
            walk,
            veer,
            hy,
            bend,
            swivel,
            flexion,
            pronation
          );
          bend = reachResult.bend;
          swivel = reachResult.swivel;
          flexion = reachResult.flexion;
          pronation = reachResult.pronation;
          grasp = reachResult.grasp;
          gripping = reachResult.gripping;
        }
        if (dragging) bend = dragPose.arm(k, shoulder, obj, bend);
        else clearWrist(a, k, bend, swivel, entry, floor2, armWeight, height - foldAtBelt, knee, hip, top);
        if (line2?.frame && line2.crowded && !a.dead && !entry && !dragging)
          motionStyle.clearArm(k, root, shoulder, obj.quaternion, joint2, wrist2, arm);
        if (line2 && cast.length > 1 && (!a.dead && !flinch || yieldHit)) {
          bend = motionStyle.checkArm(a, m, k, t, obj.quaternion, bend, wrist2.copy(shoulder).applyMatrix4(root.matrix), flexion, pronation);
          flexion = line2.wristPitch;
          pronation = line2.wristTurn;
        }
        arm.copy(obj.quaternion);
        if (!visitor && !suit) seams.shoulder(sleeve, arm, yoke, k, chest2, shoulder, span, figure.slope, throatMesh, articulate);
        if (!visitor && !suit) dress(sleeve, set, true, bend);
        instance(sleeve, coat, flash, bend);
        if (project2) projector.sleeve(matrix, bend);
        let wrap2 = 0;
        if (!visitor && !suit && distance < 49) {
          const carry2 = 0.127 + 0.102 * lag + 0.104 * beat + 0.164 * brace2 + 0.081 * style + 0.21 * tucked + 0.29 * tension * drive2 + 0.27 * protect - 0.19 * balance2 - 0.27 * seek2 - 0.29 * hand + 0.12 * follow + 0.225 * jerk - 0.158 * settle;
          const swingGrip = m ? free * (0.297 * (tension - 0.56) - 0.198 * drag + 0.215 * k * lag + 0.246 * pump * walk - 0.184 * seek2) : 0;
          const loose2 = action ? carry2 + swingGrip + action * (gesture.curl - carry2 - swingGrip) : carry2 + swingGrip;
          let grip = checked ? loose2 + checked.amount * (checked.curl - loose2) : loose2;
          if (yieldElbow?.amount) grip += yieldElbow.amount * (yieldElbow.curl - grip);
          const pressure2 = clamp2(grip + (grasp - grip) * gripping, -1, 1);
          wrap2 = fingerPose(
            armProfile,
            k,
            pressure2,
            gripping,
            follow,
            beat,
            armLag,
            flexion,
            rolling ? rolling.restHand : settle,
            clamp2((49 - distance) / 21),
            action ? action * gesture.travel : 0
          );
        }
        if (shortSleeve) {
          const palm2 = bare[+(k === 1)][mold];
          if (rolling) flexion += rolling.flex;
          const spin3 = rolling ? rolling.roll : armWeight ? k * clamp2(pronation + armWeight * (0.29 * (armProfile.twist - 0.5) - 0.18 * beat + 0.14 * armLag), -0.84, 0.84) : 0;
          if (armWeight) flexion = Math.max(-0.93, flexion);
          if (!visitor && !suit) {
            const { elbowFlex, drift } = palm2.geometry.attributes;
            elbowFlex.setXYZW(palm2.count, bend, wrap2, 1 + 0.01 * figure.arm + 4e-3 * spin3, 2.5 + flexion);
            const stain = 2 * ((style * (k > 0 ? 5 : 3) + body * 1.83 + 0.23 * head2) % 1) - 1;
            drift.setX(palm2.count, set && shirtId === 0 ? k * (2.5 + Math.round(255 * set.cut) + 0.4375 * stain) : stain);
          }
          instance(palm2, skin, flash, bend);
          if (mark || project2) markPalm(mark, project2, bend, flexion, k, spin3);
          continue;
        }
        cuffHand(
          k,
          shirtId,
          mold,
          bend,
          entry,
          step,
          armProfile,
          armWalk,
          pronation,
          beat,
          brace2,
          hand,
          lag,
          flexion,
          stride,
          reach2,
          wrap2,
          set,
          skin,
          flash,
          rolling
        );
        if (mark || project2) markPalm(mark, project2);
      }
    }
    solveLimbs();
    if (braced && !visitor) special.flare(a, chest2);
  }
  const looks2 = /* @__PURE__ */ new WeakMap();
  function sight(a, m, goal, height, hold, press, follow, lag) {
    const gait = a.gait, e = root.matrix.elements, s = root.scale;
    const dx = goal[0] - e[12], dz = goal[1] - e[14];
    const x = (dx * e[0] + dz * e[2]) / (s.x * s.x) - obj.position.x;
    const z = (dx * e[8] + dz * e[10]) / (s.z * s.z) - obj.position.z;
    const y = (height - e[13]) / s.y - obj.position.y;
    const yaw = clamp2(Math.atan2(x, Math.max(0.26, z)), -0.81, 0.81);
    const pitch2 = clamp2(-Math.atan2(y, Math.sqrt(0.056 + x * x + z * z)), -0.52, 0.59);
    const screen = Math.min(blocked[0], blocked[1]) * (1 - MathUtils.smoothstep(gait.drive, 0.06, 0.65));
    const gap = blocked[0] - blocked[1];
    const edge = clamp2(m.lead * (1 - 2.7 * Math.abs(gap)) + 3.3 * gap, -1, 1);
    const skirt = screen * edge;
    let q = looks2.get(gait);
    const dt = q ? (a.phase - q.phase) / (2.8 * a.speed) : 0;
    if (!q || dt < 0 || dt > 0.18) {
      q = {
        phase: a.phase,
        yaw: yaw + gait.yaw,
        pitch: pitch2,
        eye: skirt,
        neck: skirt,
        occlusion: screen,
        clear: hold * (1 - screen),
        effort: hold * (1 - screen),
        alert: 0,
        offset: 0
      };
      looks2.set(gait, q);
    } else if (dt) {
      const delay2 = 0.03 + 0.052 * m.hang - 0.014 * m.focus;
      let turn5 = yaw + gait.yaw - q.yaw;
      turn5 -= 2 * Math.PI * Math.round(turn5 / (2 * Math.PI));
      const weight2 = dt > 0 && dt < 0.18 ? 1 - Math.exp(-dt / delay2) : 1;
      q.yaw += turn5 * weight2;
      q.pitch += (pitch2 - q.pitch) * weight2;
      q.phase = a.phase;
      const quick = dt / (dt + 0.033 + 0.028 * m.rest), slow = dt / (dt + 0.105 + 0.122 * m.hang);
      q.eye += quick * (skirt - q.eye);
      q.neck += slow * (q.eye - q.neck);
      q.occlusion += quick * (screen - q.occlusion);
      q.clear = hold * (1 - q.occlusion);
      const effort = clamp2(q.clear + 0.36 * Math.min(1, Math.abs(turn5) * 8));
      q.alert += quick * (clamp2(2.6 * (effort - q.effort) + 2.9 * Math.abs(turn5) * q.clear) - q.alert);
      q.effort += slow * (effort - q.effort);
    }
    let turn4 = q.yaw - gait.yaw;
    turn4 -= 2 * Math.PI * Math.round(turn4 / (2 * Math.PI));
    const limit = 0.53 + 0.095 * m.pivot;
    const r = obj.rotation;
    const load = press * (1 - follow);
    const free = hold * (1 - MathUtils.smoothstep(gait.drive, 0.02, 0.63));
    const weight = hold * (0.81 + 0.167 * m.focus - 0.085 * follow) + 0.054 * free * (1 - follow);
    const dip = 0.019 + 0.038 * (1 - m.focus) + 0.04 * lag + 0.02 * load - 0.014 * free * (1 - follow);
    const lean = q.neck * free * (0.6 + 0.4 * q.occlusion);
    q.offset = q.eye * free * (0.33 + 0.16 * m.pivot);
    r.set(
      r.x + weight * (q.pitch + dip - r.x) - 0.057 * Math.abs(lean),
      r.y + (0.86 - 0.16 * m.hang) * weight * (clamp2(turn4, -limit, limit) - r.y) + (0.135 + 0.076 * m.pivot) * lean,
      r.z + hold * (m.lead * (0.041 + 0.09 * m.twist) * load - 0.24 * r.z) - 0.106 * lean,
      "YXZ"
    );
    return q;
  }
  function carryHead(articulate, fold, press, width, depth, frame, stocky, lag, walkEase) {
    vertebra.set(0, 0.079 * obj.scale.y, -0.028 * obj.scale.z).applyQuaternion(yoke).add(chest2);
    occiput.set(0, -0.052, -0.027).applyQuaternion(obj.quaternion);
    cervical.set(0, 0.037, 0.014).applyQuaternion(yoke).addScaledVector(obj.position, 0.43).addScaledVector(vertebra, -0.43).addScaledVector(occiput, 0.43);
    cervical.y += 0.029 - 9e-3 * fold - 3e-3 * press;
    cervical.x *= width;
    cervical.z *= depth;
    cervical.z += walkEase * 0.011;
    cervical.x *= 1 - 0.33 * walkEase;
    cervical.setLength(0.094 + 5e-3 * frame - 4e-3 * stocky + 25e-4 * lag - 2e-3 * press);
    cervical.x /= width;
    cervical.z /= depth;
    obj.position.lerp(cervical.add(vertebra).sub(occiput), articulate);
  }
  function fitThroat(throatMesh, faceMesh, head2, frame, girth, skull, effort, skin, flinch) {
    const { portraitFit, jawPose } = faceMesh.geometry.attributes, index = faceMesh.count;
    const arch = portraitFit.getX(index), fleshFit = portraitFit.getY(index), jaw = jawPose.getX(index);
    const base = head2 === 1 ? 0.01 : head2 === 2 ? -0.015 : 0;
    const drop = head2 === 2 ? 0.02 : head2 === 0 ? 0.011 : 6e-3;
    const larynx = 39e-4 * arch + 57e-4 * fleshFit - 69e-4 * frame - drop * jaw - 0.026 * effort;
    const spanX = (head2 === 2 ? 1.083 : head2 === 0 ? 1 : 0.964) + 0.047 * arch + 0.022 * fleshFit;
    const spanZ = head2 === 1 ? 0.925 : head2 === 2 ? 1.041 : 0.998;
    const q = neckTurn.copy(obj.quaternion).conjugate().multiply(yoke);
    const lean = 2 * (q.y * q.z + q.w * q.x);
    const hollow = 1 - MathUtils.smoothstep(lean, 0.27, 0.83);
    const turn4 = 2 * (q.w * q.y - q.x * q.z), tension = turn4 * turn4;
    const neckWidth = (0.59 * spanX + 0.41 * girth / (skull + 0.069 * frame)) * (0.962 + 0.092 * tension);
    throatPose.set(
      neckWidth,
      0,
      0.025 * jaw - 0.082 * turn4,
      23e-4 * jaw - 18e-4 * turn4,
      0,
      1,
      larynx / 0.15,
      base + 0.59 * larynx,
      0.049 * turn4,
      0,
      spanZ - 0.123 * hollow + 0.046 * tension,
      35e-4 * frame - 2e-3 * jaw + 62e-4 * hollow,
      0,
      0,
      0,
      1
    );
    obj.updateMatrix();
    throatPose.premultiply(obj.matrix);
    instance(throatMesh, skin, flinch, 0, throatPose);
  }
  function placeShoulder(k, breadth, reach2, shrug2, inside, squeeze, articulate, swing, hand) {
    shoulder.set(k * 0.166 * breadth, -0.014 + 0.011 * reach2 + shrug2, 4e-3 + 0.018 * reach2 + 0.57 * shrug2 - 0.044 * inside - 0.025 * k * squeeze);
    if (articulate) {
      const reachUp = MathUtils.smoothstep(swing + 0.42 * hand, -0.32, 1.32);
      const rise = 9e-3 * reachUp - 0.01 * hand;
      const advance = 0.012 * reachUp - 3e-3 * hand;
      const tuck = 2.75 * (0.58 * (shoulder.y + 0.014 + rise) ** 2 + 0.83 * (shoulder.z + advance) ** 2);
      shoulder.x -= k * tuck * articulate;
      shoulder.y += articulate * rise;
      shoulder.z += articulate * advance;
    }
    shoulder.applyQuaternion(yoke).add(chest2);
  }
  const portraits = /* @__PURE__ */ new WeakMap();
  const view = actorView(), faces = new Int8Array(parts.length).fill(-1);
  heads.forEach((molds, head) => { for (const m of molds) faces[parts.indexOf(m)] = head; });
  const limbs = betweenPoses(parts, heights2, (a, array, at, part) => {
    if (!suit && faces[part] >= 0) lightEyes(a, array, at, faces[part]);
  });
  let rideKit;
  // 0: out of sight. 1: posed on this beat. 2: drawn between two poses.
  let shown = new Uint8Array(64);
  function draw(actors, t, world2, accessory, day = false, player, nightMenu = false) {
    if (!suit) beginEyes(true);
    projector?.begin(world2, day);
    effects.begin(t, world2);
    guard2();
    palms.length = 0;
    for (let m of parts) m.count = 0;
    cast = actors;
    if (positions.length < 4 * cast.length) positions = new Float64Array(4 * cast.length);
    if (shown.length < cast.length) shown = new Uint8Array(cast.length);
    view.set(camera);
    limbs.begin(camera.focal);
    for (let i = 0; i < cast.length; i++) {
      const b = cast[i];
      fitUniform(portraits, cast, i);
      const u = b.dead ? b.dead / (0.31 + 0.028 * b.build - 0.021 * (b.gait?.run ?? 0)) : 0;
      positions[i * 4] = u >= 1 || b.low ? Infinity : b.p[0];
      positions[i * 4 + 1] = b.p[1];
      positions[i * 4 + 2] = u ? 1 - MathUtils.smoothstep(u, 0, 0.72) : 1;
      positions[i * 4 + 3] = u ? 1 - MathUtils.smoothstep(u, 0.03, 1) : 1;
      shown[i] = view.visible(b,H) ? accessory?.actor !== b && limbs.holds(b) ? 2 : 1 : 0;
      if (cast.length > 1) motionStyle.stage(b, i, t, !b.low && positions[i * 4 + 2], shown[i] === 2);
    }
    let previous = null;
    for (let i = 0; i < cast.length; i++) {
      const a = cast[i], set = costume(a, previous);
      if (set?.runner) previous = set;
      if (!shown[i]) continue;
      if (shown[i] === 2) { limbs.hold(a); continue; }
      if (outputs.surface && !outputs.surface.begin(a)) continue;
      limbs.mark();
      pose2(a, t, accessory, set, player);
      // The hat fitter and the special outfits bypass instance(). Tag
      // exactly the rows just emitted, so they share this actor’s deck.
      if (a.entry?.rubble) limbs.each((i, array, at) => { if (i !== 52) array[at+3]=a.p.floor+1024; });
      limbs.keep(a, (camera.position.x - a.p[0]) ** 2 + (camera.position.z - a.p[1]) ** 2);
    }
    if(player?.objective?.paintCrew){
      // Append to the same native pose rows without registering the runners
      // as enemies or inheriting damage from the last ordinary actor.
      dissolve=0;sever=null;wounds=null;
      rideKit??={camera,root,obj,instance,shape,seams,chest:chest2,yoke,neckTurn,arm,shoulder,
        frames,shirts,necks,heads,seat,fitThroat,swingHair,hats,legs:legs2,shoes:shoes2,
        sleeves,bare,cuffHand,costume,dress,fitPortrait,fingerPose,skinDyes,alongArm};
      rideKit.compact=camera.compact;
      player.objective.paintCrew(rideKit,t);
    }
    effects.finish();
    if (!suit) finishEyes();
  }
  draw.trace = (a, visit, t) => {
    visitor = visit;
    try {
      pose2(a, t);
    } finally {
      visitor = null;
    }
  };
  draw.palms = palms;
  return draw;
}

// town-kit/jointRows.js
var Channel = class {
  constructor(data, offset2, n) {
    this.data = data;
    this.offset = offset2;
    this.itemSize = n;
  }
  getComponent(i, k) {
    return this.data.array[i * this.data.stride + this.offset + k];
  }
  getX(i) {
    return this.data.array[i * this.data.stride + this.offset];
  }
  getY(i) {
    return this.data.array[i * this.data.stride + this.offset + 1];
  }
  getZ(i) {
    return this.data.array[i * this.data.stride + this.offset + 2];
  }
  getW(i) {
    return this.data.array[i * this.data.stride + this.offset + 3];
  }
  setX(i, v) {
    this.data.array[i * this.data.stride + this.offset] = v;
    return this;
  }
  setY(i, v) {
    this.data.array[i * this.data.stride + this.offset + 1] = v;
    return this;
  }
  setZ(i, v) {
    this.data.array[i * this.data.stride + this.offset + 2] = v;
    return this;
  }
  setW(i, v) {
    this.data.array[i * this.data.stride + this.offset + 3] = v;
    return this;
  }
  setXY(i, x, y) {
    return this.setX(i, x).setY(i, y);
  }
  setXYZ(i, x, y, z) {
    return this.setXY(i, x, y).setZ(i, z);
  }
  setXYZW(i, x, y, z, w) {
    return this.setXYZ(i, x, y, z).setW(i, w);
  }
};
// Attach the section of the original channel table covered by this
// provider. A later Max selection only adds previously absent bindings.
function bindAnchors(rows, channels, buffer, base=0) {
  if(!channels)return;
  // The shared figures end before the light lists that lie behind them.
  const end=base?base+buffer.byteLength:sharedBytes;
  for(let index=0;index<rows.length;index++){
    const attributes=rows[index].geometry.attributes;
    if (channels[index]?.anchor) {
      for(const key of ["position","anchor"]){
        const [offset,kind,width,normalized,length]=channels[index][key];
        if(kind!=="Float32Array"||normalized||width!==(key==="position"?3:4))throw Error("Contact geometry layout");
        if(offset<base||offset>=end)continue;
        const array=new Float32Array(buffer,offset-base,length);
        const attr=new Channel({stride:width,array},0,width);
        attr.count=length/width;
        attributes[key]=attr;
      }
    }
  }
}
function makeRows(layout, shoe, channels, buffer, detail, capacity=128) {
  const rows=layout.map(({ stride, slots, type }, index) => {
    const data = { stride, array: new Float32Array(stride * (index >= 53 ? 2200 : capacity)) };
    const attributes = {};
    for (const [name, [offset2, n]] of Object.entries(slots)) attributes[name] = new Channel(data, offset2, n);
    if (index === 2 || index === 3) {
      const array = shoe[index - 2], p = new Channel({ stride: 3, array }, 0, 3);
      p.count = array.length / 3;
      attributes.position = p;
    }
    return {
      index,
      count: 0,
      material: { isShaderMaterial: type === "ShaderMaterial" },
      pinToYoke: !!attributes.yokeZ,
      instanceMatrix: { data },
      geometry: { attributes },
      // The source uses this API for the fitted cap and special outfits.
      setMatrixAt(i, m) {
        m.toArray(data.array, i * stride);
      },
      getMatrixAt(i, m) {
        m.fromArray(data.array, i * stride);
      },
      setColorAt(i, c) {
        c.toArray(data.array, i * stride + 16);
      },
      getColorAt(i, c) {
        c.fromArray(data.array, i * stride + 16);
      }
    };
  });
  bindAnchors(rows,channels,buffer);
  if(detail)bindAnchors(rows,channels,detail,sharedBytes);
  return rows;
}
export {
  animate,
  bindAnchors,
  makeRows
};
function footProjector(down,forward){
 const span=18;
 const rows={array:new Float32Array(96*20*8),count:96*20};
 const vp=new Matrix4(),box=new Vector4();
 const axisUp=new Vector3(0,1,0),position=new Vector3();
 const orient=new Quaternion(),turn=new Euler(),scale=new Vector3(1,1,1);
 const basis=new Matrix4(),rotation=new Matrix4();
 const ortho=new Matrix4().makeOrthographic(-9,9,9,-9,.5,40.5);
 const u={bodyLight:{value:new Vector4()}};
  const vector=()=>new Vector3();
  const eye=vector(),focus=vector(),dir=vector(),xAxis=vector(),yAxis=vector(),point=vector();
  const axes=[xAxis,yAxis];
  const belt=vector(),chest=vector(),elbow=vector(),wrist=vector(),a=vector(),b=vector();
  let n=0,target,size=1,enabled=false;
  const bodies={rows,get count(){return n},rain:false,compact:false};
  function segment(from,r,to,s){
    const data=rows.array,i=8*n++;
    from.toArray(data,i);data[i+3]=r*size;
    to.toArray(data,i+4);data[i+7]=s*size;
  }
  function begin(world,day){
    enabled=!!(world?.house||world?.actorCover)&&(day||bodies.compact||bodies.rain);
    n=0;
    u.bodyLight.value.x=0;
  }
  function actor(root,distance,opacity){
    if(!enabled||distance>16**2||opacity<=0||n+20>rows.count)return false;
    size=root.scale.y*opacity;
    return true;
  }
  function hips(matrix){belt.setFromMatrixPosition(matrix)}
  function torso(matrix,width,depth){
    chest.set(0,-.085,0).applyMatrix4(matrix);
    const fit=.58*width+.42*depth;
    segment(belt,.154*fit,chest,.18*fit);
    a.set(-.133,-.05,0).applyMatrix4(matrix);b.set(.133,-.05,0).applyMatrix4(matrix);
    segment(a,.104*fit,b,.104*fit);
  }
  function head(matrix,hat){
    a.set(0,-.047,.008).applyMatrix4(matrix);
    b.set(0,hat?.074:.054,-.008).applyMatrix4(matrix);
    segment(chest,.082,a,.073);
    segment(a,.094,b,hat?.118:.109);
    if(hat===1)segment(b,.064,a.set(0,.058,.149).applyMatrix4(matrix),.042);
  }
  function leg(root,hip,height,top,knee,ankle,fit){
    a.set(hip,height,top).applyMatrix4(root);
    b.fromArray(knee).applyMatrix4(root);
    segment(a,.107*fit,b,.081*fit);
    a.fromArray(ankle).applyMatrix4(root);
    segment(b,.079*fit,a,.061*fit);
  }
  function shoe(matrix){
    a.set(0,-.052,-.036).applyMatrix4(matrix);
    b.set(0,-.063,.142).applyMatrix4(matrix);
    segment(a,.064,b,.061);
  }
  function sleeve(matrix,bend){
    a.setFromMatrixPosition(matrix);
    elbow.set(0,-.305,0).applyMatrix4(matrix);
    const c=Math.cos(bend),s=Math.sin(bend),v=.305-down;
    wrist.set(0,-.305+v*c+forward*s,forward*c-v*s).applyMatrix4(matrix);
    segment(a,.085,elbow,.062);
    segment(elbow,.061,wrist,.042);
  }
  function palm(mark){segment(wrist,.041,mark,.046)}

 function light(lens,solar){
  const res=bodies.compact?512:768;
  if(!n)return 0;
  dir.fromArray(solar).normalize();
  if(dir.y<=.012)return 0;
  const r=lens.rotation;
  eye.set(0,0,-1).applyQuaternion(orient.setFromEuler(turn.set(r.x,r.y,r.z,"YXZ")));
  eye.y=0;
  focus.copy(lens.at).addScaledVector(eye,4.16);focus.y-=.79;
  position.copy(focus).addScaledVector(dir,20);
  rotation.lookAt(position,focus,axisUp);
  orient.setFromRotationMatrix(rotation);
  basis.compose(position,orient,scale);
  xAxis.setFromMatrixColumn(basis,0);yAxis.setFromMatrixColumn(basis,1);
  for(const axis of axes){
   const v=focus.dot(axis);
   position.addScaledVector(axis,Math.round(v*res/span)*span/res-v);
  }
  basis.compose(position,orient,scale);
  // r187 cameras discard even subpixel scale drift in the inverse view.
  basis.decompose(position,orient,point);
  if(point.x!==1||point.y!==1||point.z!==1)basis.compose(position,orient,scale);
  vp.multiplyMatrices(ortho,basis.invert());
    box.set(1,1,-1,-1);
    const data=rows.array;
    for(let i=0;i<8*n;i+=4){
      point.fromArray(data,i).applyMatrix4(vp);
      const r=(data[i+3]+.15)*2/span;
      box.x=Math.min(box.x,point.x-r);box.y=Math.min(box.y,point.y-r);
      box.z=Math.max(box.z,point.x+r);box.w=Math.max(box.w,point.y+r);
    }
    if(box.x>=1||box.y>=1||box.z<=-1||box.w<=-1)return 0;

  return 1;
 }
 return {begin,actor,hips,torso,head,leg,shoe,sleeve,palm,light,bodies,box,vp};
}

export {Joint};

// Expose the original stepper to Aftershock’s authoritative movement adapter.
export {advanceGait};

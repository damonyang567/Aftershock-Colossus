import {waterfront} from './colossus/waterfront.mjs';
import { cityMaterial, pressureLighting, wetAsh, offices, faults } from './colossus/ash.mjs';
/**
 * render.mjs — the WebGPU half of the host.
 *
 * gpu.mjs allocates; this compiles and dispatches. The engine's contract,
 * measured from the tree:
 *
 *   a tool exports  shader (a finished WGSL source), vertexCount,
 *                   pipeline.topology, instances
 *   a pass exports  {label, shader, target, ahead, count, camera, times}
 *
 * A tool's shader is the ENGINE half minus the prologue: it defines
 * `fn vertex` / `fn fragment` and calls into `camera`, `cityFxSolids`,
 * `standingFace`, `gridEnds`... So every module is compiled as
 *
 *     prelude.wgsl  +  tool shader  +  stage glue
 *
 * and the glue is what turns `fn vertex(v, k, index)` into a real
 * `@vertex` entry point. `instances` is the tool's instance table name;
 * `count()` is the pass's live row count.
 */

/**
 * Generate a NaN/Inf-guarded WGSL height-attenuated atmospheric haze helper.
 * Assumes `camera: Camera` (`at`, `service` x=night, y=storm, z=flash) and `cityFxSun: array<vec4f>`.
 */
export function buildHeightFogWgsl(fnName, { maxFogDay = 0.74, maxFogStorm = 0.86, compressColor = false, returnVec4 = false } = {}) {
  const retTy = returnVec4 ? "vec4f" : "vec3f";
  const colorExpr = compressColor ? "fogColor / (vec3f(1.0) + max(vec3f(0.0), fogColor) * 0.35)" : "fogColor";
  const retZero = returnVec4 ? "vec4f(lit, 0.0)" : "lit";
  const retOut = returnVec4 ? "vec4f(mix(lit, finalFogCol, fogAmt), fogAmt)" : "mix(lit, finalFogCol, fogAmt)";
  return `fn ${fnName}(lit: vec3f, at: vec3f) -> ${retTy} {
  let fogDelta = at - camera.at;
  let fogDist = length(fogDelta);
  let safeDist = select(0.0, min(fogDist, 2500.0), fogDist >= 0.0 && fogDist < 1e6);
  if (safeDist <= 0.001) { return ${retZero}; }
  let fogViewDir = fogDelta / fogDist;
  let sunRaw = cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0);
  let sunRawLen = length(sunRaw);
  let fogSunDir = select(vec3f(0.45, 0.82, -0.35), sunRaw / sunRawLen, sunRawLen > 1e-4 && sunRawLen < 1e4);
  let fogNight = clamp(select(0.0, camera.service.x, camera.service.x >= 0.0 && camera.service.x <= 1e4), 0.0, 1.0);
  let fogStorm = clamp(select(0.0, camera.service.y, camera.service.y >= 0.0 && camera.service.y <= 1e4), 0.0, 1.0);
  let fogFlash = clamp(select(0.0, camera.service.z, camera.service.z >= 0.0 && camera.service.z <= 1e4), 0.0, 1.0);
  let hFall = 0.024;
  let camY = select(0.0, clamp(camera.at.y, -6.0, 300.0), camera.at.y >= -1e5 && camera.at.y <= 1e5);
  let atY = select(0.0, clamp(at.y, -6.0, 300.0), at.y >= -1e5 && at.y <= 1e5);
  let h0 = camY * hFall;
  let h1 = atY * hFall;
  let dh = h1 - h0;
  let avgH = select((exp(-h0) - exp(-h1)) / dh, exp(-0.5 * (h0 + h1)), abs(dh) < 1e-4);
  let heightScale = 0.22 + 0.92 * clamp(avgH, 0.0, 1.25);
  let baseDensity = mix(0.0020, 0.0031, fogStorm) * mix(1.0, 0.85, fogNight);
  let fogMax = mix(${maxFogDay.toFixed(2)}, ${maxFogStorm.toFixed(2)}, fogStorm);
  let fogAmt = clamp((1.0 - exp(-safeDist * baseDensity * heightScale)) * fogMax, 0.0, 1.0);
  let fogSunCos = clamp(dot(fogViewDir, fogSunDir), 0.0, 1.0);
  let fogLowSun = (1.0 - smoothstep(0.14, 0.58, fogSunDir.y)) * (1.0 - fogNight) * (1.0 - fogStorm * 0.82);
  let clearFog = mix(vec3f(0.40, 0.58, 0.82), vec3f(0.86, 0.52, 0.28), fogLowSun * 0.82);
  let sunTint = mix(vec3f(0.82, 0.72, 0.55), vec3f(1.08, 0.62, 0.28), fogLowSun);
  let sunScatter = sunTint * (0.20 * pow(fogSunCos, 2.0) + 0.34 * pow(fogSunCos, 6.0)) * (1.0 - fogNight * 0.94) * (1.0 - fogStorm * 0.82);
  let stormFog = vec3f(0.15, 0.18, 0.24) + vec3f(0.32, 0.42, 0.62) * fogFlash * 0.45;
  let nightFog = vec3f(0.032, 0.055, 0.105) + vec3f(0.05, 0.08, 0.14) * pow(fogSunCos, 4.0) * 0.25 * (1.0 - fogStorm * 0.75);
  let dayFog = mix(clearFog + sunScatter, stormFog, fogStorm * 0.88);
  let fogColor = mix(dayFog, nightFog, fogNight);
  let finalFogCol = ${colorExpr};
  return ${retOut};
}`;
}

/** The engine's uniform blocks, laid out to match Camera / Lens in the prelude. */
export function cameraBuffer(camera, lens) {
  const b = new ArrayBuffer(160);
  const f = new Float32Array(b);
  const put = (o, v) => { for (let i = 0; i < v.length; i++) f[o + i] = v[i]; };
  put(0, camera.at); put(4, camera.forward); put(8, camera.up); put(12, camera.right);
  f[16] = camera.fov; f[17] = camera.aspect; f[18] = camera.near; f[19] = camera.far;
  put(20, lens.right); put(24, lens.up); put(28, lens.forward); f[32] = lens.aperture;
  // Offset 96: the eye's view-projection, column-major, for streetEyeClip.
  // coverage.js: "Use that eye's matrix so turning cannot leave the city a
  // frame behind." WebGPU depth range is [0,1].
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const at = [camera.at[0], camera.at[1], camera.at[2]];
  const Z = norm(camera.forward), X = norm(cross(camera.up, Z)), Y = cross(Z, X);
  const near = camera.near, far = camera.far;
  const fp = 1 / Math.tan(camera.fov / 2), fa = fp / camera.aspect;
  // V, row-major (view looks down -z), times the GL-style perspective P.
  const V = [[X[0], X[1], X[2], -dot(X, at)], [Y[0], Y[1], Y[2], -dot(Y, at)],
             [-Z[0], -Z[1], -Z[2], dot(Z, at)], [0, 0, 0, 1]];
  const P = [[fa, 0, 0, 0], [0, fp, 0, 0],
             [0, 0, -(far + near) / (far - near), -2 * far * near / (far - near)],
             [0, 0, -1, 0]];
  const M = V.map(r => [0, 1, 2, 3].map(j => r[0] * P[0][j] + r[1] * P[1][j] + r[2] * P[2][j] + r[3] * P[3][j]));
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) f[96 + c * 4 + r] = M[r][c];
  return b;
}

/**
 * The game's WGSL is written against its own preprocessor, and three of its
 * habits are not WGSL:
 *
 *   `var x:array<T>`          — a runtime-sized array needs an explicit
 *                              address space in WGSL.
 *   `let from=`  `var of:`    — `from` and `of` are reserved keywords in
 *                              WGSL's reserved-word list.
 *
 * Both are rewritten here, at composition, with word boundaries. This is a
 * host concern, not a game change: the same source compiles under the
 * engine's own preprocessor and fails under naga without it.
 */
const RESERVED = /\b(from|of)\b/g;

// ---------------------------------------------------------------- precedence
// WGSL forbids two operators of the same precedence group in one expression
// without parentheses, and the tree mixes them constantly:
//     a&&b==c      (firstFaces, seaway, crowd)
//     w>>8u&8191u  (everywhere)
//     v^x&y        (flow)
//     a+b&c        (skinFaces)
// The old split-on-the-text version mangled nested parens. These rules split
// at paren depth 0 only, wrap the segment that still holds the inner
// operator bare, and recurse into what they wrap.
const PRED = {
  "||": (s, i) => s[i] === "|" && s[i + 1] === "|" && s[i - 1] !== "|" && s[i + 2] !== "|",
  "&&": (s, i) => s[i] === "&" && s[i + 1] === "&" && s[i - 1] !== "&" && s[i + 2] !== "&",
  "&": (s, i) => s[i] === "&" && s[i + 1] !== "&" && s[i - 1] !== "&" && s[i + 1] !== "=",
  ">>": (s, i) => s[i] === ">" && s[i + 1] === ">" && s[i - 1] !== ">" && s[i + 2] !== ">",
  "<<": (s, i) => s[i] === "<" && s[i + 1] === "<" && s[i - 1] !== "<" && s[i + 2] !== "<",
  "^": (s, i) => s[i] === "^" && s[i - 1] !== "^",
  "==": (s, i) => s[i] === "=" && s[i + 1] === "=" && s[i - 1] !== "=" && s[i + 2] !== "=",
  "!=": (s, i) => s[i] === "!" && s[i + 1] === "=",
  "+": (s, i) => s[i] === "+" && s[i + 1] !== "=" && s[i + 1] !== "+" && s[i - 1] !== "+" && s[i - 1] !== "-" && s[i - 1] !== "*" && s[i - 1] !== "/" && s[i - 1] !== "(",
};
// `if(`, `while(`, `for(` open an expression, not a parenthesised group:
// operators inside them are bare. The scanners treat those as depth 0.
const KW_OPEN = s => /(if|while|for)[\s]*$/.test(s.slice(0, arguments ? 0 : 0));

function kwParen(s, i) {
  // the character run before `(` ends in if / while / for
  let j = i - 1;
  while (j >= 0 && /\s/.test(s[j])) j--;
  return /[\w$]/.test(s[j] || "") ? /(if|while|for)$/.test(s.slice(0, j + 1)) : false;
}
function scanSegments(s, op) {
  const pred = PRED[op]; const segs = []; let start = 0, depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(" || c === "[" || c === "{") { if (!(c === "(" && depth === 0 && kwParen(s, i))) depth++; }
    else if (c === ")" || c === "]" || c === "}") depth = Math.max(0, depth - 1);
    else if (depth === 0 && pred(s, i)) { segs.push(s.slice(start, i)); start = i + op.length; i += op.length - 1; }
  }
  segs.push(s.slice(start));
  return segs;
}
function hasBare(s, ops) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(" || c === "[" || c === "{") { if (!(c === "(" && depth === 0 && kwParen(s, i))) depth++; }
    else if (c === ")" || c === "]" || c === "}") depth = Math.max(0, depth - 1);
    else if (depth === 0) for (const op of ops) if (PRED[op](s, i)) return true;
  }
  return false;
}
const RULES = [
  { sep: "||", wrap: ["&&"] },
  { sep: "&&", wrap: ["==", "!="] },
  { sep: "&", wrap: [">>", "<<", "^", "+"] },
];
// A segment may carry statement tails: `kind!=5u){discard;…}` lost the
// `if(` to the previous segment, so the `)` and the block belong to the
// line, not the expression. Wrap only the expression part.
function splitTail(s) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ";") { if (depth === 0) return [s.slice(0, i), s.slice(i)]; }
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") { if (depth === 0) return [s.slice(0, i), s.slice(i)]; depth = Math.max(0, depth - 1); }
    else if (c === "{") { if (depth === 0) return [s.slice(0, i), s.slice(i)]; depth++; }
    else if (c === "}") depth = Math.max(0, depth - 1);
  }
  return [s, ""];
}
function fixSeg(seg) {
  for (const r of RULES) {
    if (!hasBare(seg, [r.sep])) continue;
    const segs = scanSegments(seg, r.sep);
    if (segs.length < 2) continue;
    return segs.map(s => {
      const [head, tail] = splitTail(s);
      // Statement prefixes: `let q=`, `k.mat=`, `o.at=`, and `if(`/`while(`/`for(`
      // All end at the last top-level assignment or the closing `)` of a keyword
      // condition, so only the expression is wrapped.
      let cut = -1, d = 0;
      const isAssign = (s, i) => {
        const b = s[i - 1], a = s[i + 1];
        if (s[i] === "=" && a !== "=" && b !== "=" && b !== "!" && b !== "<" && b !== ">") return true;
        if (s[i] === "." && a === "=" && /[\w$\]]/.test(b)) return true;
        return false;
      };
      // Detect if/while/for or `return ` at the start so wrapping never puts `(` before keywords.
      let kwCut = -1;
      const retMatch = /^(\s*return\s+)/.exec(head);
      if (retMatch) kwCut = retMatch[0].length - 1;
      const kwMatch = /^(\s*)(if|while|for)\s*\(/.exec(head);
      if (kwMatch) {
        let kd = 0;
        for (let i = kwMatch[0].length - 1; i < head.length; i++) {
          if (head[i] === "(") kd++;
          else if (head[i] === ")") { kd--; if (kd === 0) { kwCut = i; break; } }
        }
        if (kwCut === -1) {
          // The condition spans multiple segments (the `)` is in a later segment).
          // No cut possible here; the prefix stays with the segment.
        }
      }
      for (let i = 0; i < head.length; i++) {
        const c = head[i];
        if (c === "(" || c === "[") d++;
        else if (c === ")" || c === "]") d = Math.max(0, d - 1);
        else if (d === 0 && !kwParen(head, i) && isAssign(head, i)) cut = i;
      }
      // Use whichever cut is later (the keyword condition end or the assignment).
      const bestCut = Math.max(cut, kwCut);
      const lead = bestCut >= 0 ? head.slice(0, bestCut + 1) : "";
      const expr = bestCut >= 0 ? head.slice(bestCut + 1) : head;
      const t = fixSeg(expr);
      // A segment that contains if/while/for( at depth 0 already has its own
      // parens around the condition; wrapping would put `(` before the keyword
      // or mangle the `}else if(` chain. Detect kwParen anywhere in the head.
      let hasKwParen = false;
      {
        let d = 0;
        for (let i = 0; i < head.length; i++) {
          const c = head[i];
          if (c === "(" || c === "[" || c === "{") {
            if (c === "(" && d === 0 && kwParen(head, i)) { hasKwParen = true; }
            else d++;
          } else if (c === ")" || c === "]" || c === "}") d = Math.max(0, d - 1);
        }
      }
      return lead + (!hasKwParen && hasBare(expr, r.wrap) ? "(" + t + ")" : t) + tail;
    }).join(r.sep);
  }
  return seg;
}

export function preprocess(src, opts) {
  const resources = (opts && opts.resources) || new Set();
  const resUse = [];
  let out = src;
  // `@interpolate(flat) key:u32` — the tree marks a flat integer varying
  // without a location. WGSL requires a location on any interpolated member,
  // and `flat` is the only legal interpolation for an integer, so give it
  // the next free location and keep the attribute.
  // Matches both `;`-terminated and `,`-terminated struct members, so
  // `struct VertexOutput{@builtin(position) to:vec4f,@interpolate(flat) face:u32}`
  // is rewritten in place.
  let loc = { n: 0 };
  out = out.replace(/@interpolate\((\w+)\)\s+([A-Za-z_$][\w$]*)\s*:\s*([A-Za-z_$][\w<>,0-9]*)\s*([,;}])/g,
                    (m, mode, name, ty, tail) => `@location(${loc.n++}) @interpolate(${mode}) ${name}: ${ty}${tail}`);
  // A member written with no type at all: `@interpolate(flat) choice,`
  out = out.replace(/@interpolate\((\w+)\)\s+([A-Za-z_$][\w$]*)\s*([,;}])/g,
                    (m, mode, name, tail) => `@location(${loc.n++}) @interpolate(${mode}) ${name}: f32${tail}`);
  // runtime-sized arrays at module scope:  var<storage, read> foo:array<vec4u>;
  // (`^` keeps function-locals like `var r: array<vec2f,2>` out of it.)
  out = out.replace(/^var\s*(<[^>]*>)?\s*([A-Za-z_$][\w$]*)\s*:\s*array\s*</gm,
                    (m, space, name) => `var${space ? " " + space.replace(/\s*,\s*/, ", ").replace(/\s+/g, " ") : " <storage, read>"} ${name}:array<`);
  // Tool-side resource declarations. The engine half declares them in the
  // prelude; a tool that redeclares one is dropped, and one that declares a
  // name the prelude does not know gets a fresh binding in group 4.
  // (only `array<…>` declarations — `var o:VertexOutput;` is a local)
  out = out.replace(/^var\s*(<[^>]*>)?\s*([A-Za-z_$][\w$]*)\s*:\s*(array<[\w<>, 0-9]+>)\s*;?/gm,
                    (m, space, name, ty) => {
    if (resources.has(name)) return "// (the prelude binds " + name + ")";
    resUse.push(name);
    return "@group(3) @binding(" + (resUse.length - 1) + ") var" +
           (space ? " " + space.replace(/\s*,\s*/, ", ") : " <storage, read>") + " " + name + ": " + ty + ";";
  });

  // `cityFxSun.x` — the sun is a direction the tools read as a scalar
  // component, but the host allocates it as a storage row. Bind the row and
  // expose the component.
  out = out.replace(/\bcityFxSun\.xyz\b/g, "cityFxSun[0].xyz")
           .replace(/\bcityFxSun\.x\b/g,  "cityFxSun[0].x")
           .replace(/\bcityFxSun\.y\b/g,  "cityFxSun[0].y")
           .replace(/\bcityFxSun\.z\b/g,  "cityFxSun[0].z")
           .replace(/\bcityFxSun\b(?![\w[(])/g, "cityFxSun[0]");

  // looseView divides by `eyePixels().y` as an f32; the table is u32.
  out = out.replace(/\/\s*eyePixels\(\)\.([xyw])\b/g, "/f32(eyePixels().$1)");

  // All *_camera pass uniforms share the Camera struct layout.
  out = out.replace(/\b(mainCamera|cityFxDepth_camera|stillPool_camera|stirDepth_camera|districtDepth_camera|districtStir_camera|westGlass_camera|southGlass_camera|streetGap_camera)\b/g, "camera");
  // vaporCorners_next_ — the trailing _ was added by the reserved-word
  // replace. Map it back to the real texture name.
  out = out.replace(/\bvaporCorners_next_\b/g, "vaporCorners_next");

  // Precedence, per line.
  out = out.split("\n").map(line => (/[&|^]/.test(line) && !/^\s*\/\//.test(line) ? fixSeg(line) : line)).join("\n");

  // Reserved words used as identifiers (`let from=`, `var of:`). Comment
  // lines are carried aside so a prose "of" is never rewritten, then put back.
  const comments = [];
  out = out.replace(/(^|\n)([ \t]*\/\/[^\n]*)/g, (m, nl, c) => {
    comments.push(c); return nl + "\u0000C" + (comments.length - 1) + "\u0000";
  });
  out = out.replace(RESERVED, (m, off) => {
    const before = out[off - 1] || "";
    return /[\w$.]/.test(before) ? m : m + "_";
  });
  out = out.replace(/\u0000C(\d+)\u0000/g, (m, i) => comments[+i]);
  return out;
}

/** Drop prelude @opt blocks whose name the tool's own source defines. */
function stripOpt(prelude, src) {
  return prelude.replace(/[ \t]*\/\/ @opt (\w+)\r?\n[\s\S]*?\/\/ @endopt[^\n]*\n/g,
    (m, name) => new RegExp("\\b(?:fn|struct|const)\\s+" + name + "\\b").test(src) ? "" : m);
}

/** Prelude fns that tools may also define (redeclaration guard). */
const PRELUDE_MAY_REDEFINE = new Set([
  "quickCoach", "vanStock", "shootCount", "sprayCorner", "skinFirst",
  "pressedOut", "looseFirst", "equipmentPoint", "eyePixels", "eyeCorner",
  "pixelRay", "keptRange", "streetEyeClip", "standingSight", "keptLoose",
  "faceOf", "ofCity", "faceKind", "gridEnds",
  "fieldPoint", "cloudN", "clothNormal", "localLighting",
  // PATCH 3 redeclarations: tools that define their own version of a stub
  // the prelude also has. stripPreludeFn drops the prelude copy when the
  // tool's source defines the name.
  "seaSchlick", "seaTransmission", "seaGGX", "seaGrain",
  "quickClearcoat", "kitSurface", "firelight",
  "sprayAxis", "twigSite", "restingSpray", "sprayBlade", "blade",
  "stonePaint", "towerPaint", "fixtureCoat", "stockPaint", "stoneWear",
  "aerial", "plainLight", "vanCoat", "grainLook", "cityFxAir", "restingSpray",
  "bedLook", "sprayLook", "grainLight", "bedLight", "sprayLight",
  "miamiLamp", "burstLight", "tubeMaterial", "biscayneNorth", "biscaynePaint",
  "highriseFrom", "tubeInk", "silverTrace", "miamiHub", "miamiHide", "miamiMetal",
  "miamiEnamel", "darkPanel", "skinSide", "doorCrown", "patrolDoor", "pressLine",
  "cubeTerm", "hoodSlope", "wheelPhase", "carType", "miamiPlate", "windshield",
  "airSlot", "grilleBars", "taxiGrille", "lampCup", "frontLampEdge", "taxiLens",
  "markerLens", "parkedLight", "rearLens", "stopPower", "miamiWhitewall", "bodyReflection",
  "panelFinish", "bodyPanel",
  "rainDice", "plumeCorner", "draftNoise", "odWorldDir", "obGlow", "obSolar", "obLunar",
  "obKeyLight", "odLagoonSky", "odEveningSun", "obShotLight", "hash",
]);

/** Drop a single fn definition (and its body) from the prelude when the tool redefines it. */
function stripPreludeFn(prelude, name, src) {
  if (!new RegExp("\\b(?:fn|struct|const)\\s+" + name + "\\b").test(src)) return prelude;
  // Remove the fn definition: find `fn name(` and eat through its closing brace.
  const re = new RegExp("^[ \\t]*fn\\s+" + name + "\\s*\\([^)]*\\)[^{]*\\{[\\s\\S]*?^\\}", "m");
  // Simpler: find the line with `fn name(`, then match braces.
  const lines = prelude.split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (new RegExp("^\\s*fn\\s+" + name + "\\s*\\(").test(line)) {
      // Eat lines until we find the closing brace
      let depth = 0;
      while (i < lines.length) {
        depth += (lines[i].match(/\{/g) || []).length - (lines[i].match(/\}/g) || []).length;
        i++;
        if (depth <= 0) break;
      }
      // Also eat a preceding comment line if present
      if (out.length > 0 && /^\s*\/\//.test(out[out.length - 1])) {
        // keep it — comments are harmless
      }
      continue;
    }
    out.push(line);
    i++;
  }
  return out.join("\n");
}

/**
 * Wrap a tool's shader source in stage glue and compile it.
 *
 * Entry-point IO: only `v: VertexInput` may be a parameter (it carries
 * @builtin(vertex_index)). `k: Thing` and `index: u32` are not IO-able, so
 * the glue reads them from @builtin(instance_index) instead — this is what
 * the six `missing entry point IO attribute` failures were.
 *
 * The vertex entry cannot return `@builtin(position) vec4f` alone when the
 * fragment reads other VertexOutput members: MainOut mirrors every member
 * with a @location so the varyings actually connect.
 */
export function compose(tool, prelude, resources) {
  const raw = tool.shader;
  if (typeof raw !== "string" || !raw) return null;
  let src = preprocess(raw, { resources });
  // The beds on the two city outskirts store an entire spray per stem.
  // Each larger stem grows a broader, longer foliage silhouette. Tiny
  // individual twigs on the original high-detail trees retain their scale.
  if(raw.includes("fn sprayAxis(")){
    src=src.replace("let len=select(bladeLength,min(.42,.311+extent*.158)*size,spine);",
      "let cluster=smoothstep(.405,.478,span.y)*select(0.,1.,marked); let len=select(bladeLength,min(.42,.311+extent*.158)*size,spine)*(1.+1.29*cluster);");
  }
  if (src !== raw) tool.rewritten = true;
  const hasVertex = /fn\s+vertex\s*\(/.test(src);
  const hasFragment = /fn\s+fragment\s*\(/.test(src);
  if (!hasVertex && !hasFragment) return null;

  let pre = stripOpt(prelude, src);
  for (const name of PRELUDE_MAY_REDEFINE) pre = stripPreludeFn(pre, name, src);

  // ---- Per-tool VertexInput: only declare @location attributes this tool uses
  const KNOWN_VERTEX_ATTRS = {
    at: "vec3f", stock: "vec3f", panel: "vec3f", capstanPart: "vec3f",
    fieldFinish: "vec3f", service: "vec2f", livery: "vec3f", plateN: "vec3f",
    facet: "vec3f", stockCode: "vec3f", steelNormal: "vec3f", fibre: "vec3f",
    capstanN: "vec3f", capstanWire: "vec2f", fieldNormal: "vec3f",
  };
  const vParamMatch = /fn\s+vertex\s*\(\s*([A-Za-z_$][\w$]*)\s*:\s*VertexInput/.exec(src);
  const vParamName = vParamMatch ? vParamMatch[1] : "v";
  const usedVAttrs = [];
  if (tool.attributes && typeof tool.attributes === "object") {
    // Mesh tools with `attributes` always get `at` plus their declared attributes
    usedVAttrs.push(["at", "vec3f"]);
    for (const [k, fmt] of Object.entries(tool.attributes)) {
      const wgslTy = fmt === "float32x2" ? "vec2f" : fmt === "float32x4" ? "vec4f" : fmt === "f32" ? "f32" : "vec3f";
      if (!usedVAttrs.some(([n]) => n === k)) usedVAttrs.push([k, wgslTy]);
    }
  }
  for (const [k, ty] of Object.entries(KNOWN_VERTEX_ATTRS)) {
    if (new RegExp("\\b" + vParamName + "\\." + k + "\\b").test(src)) {
      if (!usedVAttrs.some(([n]) => n === k)) usedVAttrs.push([k, ty]);
    }
  }
  const viFields = ["  @builtin(vertex_index) vertexIndex: u32,"];
  usedVAttrs.forEach(([k, ty], idx) => viFields.push(`  @location(${idx}) ${k}: ${ty},`));
  const vertexInputDecl = "struct VertexInput {\n" + viFields.join("\n") + "\n}\n";

  // ---- VertexOutput members: parse, and give every plain member a location
  // so it can serve as entry-point IO for the fragment stage.
  let body = src;
  if(tool.name==='panes')body=body.replace('return shopLite(c,streetImage,n,nv,reflected,px,v,sun,sh,dirt,smudge,coat);',offices);
  // The original ferry, bridge traffic and static port share one animated
  // mesh. Translate after animation so that moving decks and props agree.
  if(tool.name==='seaway')body=body.replace('o.at=p;o.paint=vec4f(v.livery,v.service.x);',
    // Remove the old empty west apron where the enlarged bay now opens to
    // the sea. The freight terminal and the populated east quay stay put.
    'if(camera.space>0u && v.service.x==23. && p.x<=-355.){p.z=min(p.z,-355.);}'+
    'p.z-=f32(camera.space);o.at=p;o.paint=vec4f(v.livery,v.service.x);')
    .replace('return vec4f(c.rgb*citySky(),c.a);',`
      var colour=c.rgb*citySky();
      if(camera.space>0u&&nightfall()>.001){
        let fill=pow(max(colour,vec3f(0.)),vec3f(.585));
        let dark=1.-smoothstep(.06,.48,max(colour.r,max(colour.g,colour.b)));
        colour=mix(colour,fill,nightfall()*dark*.72);
      }
      return vec4f(colour,c.a);`)
    .replace('let side=sign(p.z+241.-.083*h);','let side=sign(p.z+f32(camera.space)+241.-.083*h);')
    .replace('y+.266,-241.+.083*72.*u+side','y+.266,-241.-f32(camera.space)+.083*72.*u+side')
    .replace('let span=length(p-camera.at);',`
      if(camera.space>0u&&night>.002){
        let localZ=p.z+f32(camera.space);
        if(abs(localZ-1086.)<8.&&abs(p.x)<49.&&p.y<24.){
          let boom=1.-smoothstep(.4,15.,min(abs(p.x+25.),abs(p.x-31.)));
          let bridge=1.-smoothstep(3.,13.,abs(p.x+32.));
          let lamp=mix(.052,.314,boom)*smoothstep(2.,8.,p.y);
          let trim=vec3f(.078,.116,.17)*(.42+.58*max(0.,n.y));
          let work=vec3f(.84,.49,.212)*(lamp+.184*bridge);
          radiance+=(base*(work+trim)+.191*trim)*night;
        }
      }
      let span=length(p-camera.at);`)
    .replace('if(x==24.){return vec4f(soundBanks(p,v.n,base,cloud,night),1.);}',`
      if(x==24.){
        let coast=soundBanks(p,v.n,base,cloud,night);
        if(camera.space>0u&&p.z>430.){
          let mist=mix(vec3f(.536,.717,.872),vec3f(.163,.224,.32),night);
          let depth=.09+.48*smoothstep(228.,1360.,distance(camera.at,p));
          return vec4f(mix(coast,mist,depth),1.);
        }
        return vec4f(coast,1.);
      }`);
  if(tool.name==='flow')body=body.replace(/let rows=select\(0u,[^;]*cityFxWeather\[3\]\.w\);/, 'let rows=hostLens.rainRows;');
  if(tool.name==='flow')body=body.replace('return vec4f(aerial(rgb,pos)*alpha,alpha);',wetAsh+'return vec4f(aerial(rgb,pos)*alpha,alpha);');
  const vo = /struct\s+VertexOutput\s*\{([^}]*)\}/.exec(src);
  let members = [];
  if (vo) {
    let depth = 0, cur = "", list = [];
    for (const ch of vo[1]) {
      if (ch === "<") depth++;
      else if (ch === ">") depth--;
      if (ch === "," && depth === 0) { list.push(cur); cur = ""; }
      else cur += ch;
    }
    if (cur.trim()) list.push(cur);
    const usedLocs = new Set();
    for (const m of list) {
      const lm = /@location\((\d+)\)/.exec(m);
      if (lm) usedLocs.add(parseInt(lm[1], 10));
    }
    const nextLoc = () => { let n = 0; while (usedLocs.has(n)) n++; usedLocs.add(n); return n; };
    const rebuilt = list.map(m => {
      const t = /([A-Za-z_$][\w$]*)\s*:\s*([\w<>,\d]+)\s*$/.exec(m.trim());
      if (!t) return m;
      const [name, ty] = t.slice(1).map(s => s.trim());
      if (/@builtin\(position\)/.test(m) || name === "to") { members.push({ name, ty, pos: true }); return m; }
      const interpMatch = /@interpolate\([^)]+\)/.exec(m);
      const interp = interpMatch ? interpMatch[0] : "";
      if (/@location\(\d+\)/.test(m)) {
        const locMatch = /@location\((\d+)\)/.exec(m);
        const loc = locMatch ? parseInt(locMatch[1], 10) : null;
        members.push({ name, ty, loc, interp });
        return m;
      }
      const loc = nextLoc();
      members.push({ name, ty, loc, interp });
      return "@location(" + loc + ") " + m.trim();
    });
    body = body.replace(vo[0], "struct VertexOutput{" + rebuilt.join(",") + "}");
  }
  // Spawn injects synthetic geometric `c.normal` into fragment shaders when VertexOutput lacks a `normal` member (e.g. riptideGulls, miamiGulls)
  if (hasFragment && !members.some(m => m.name === "normal") && members.some(m => m.name === "at")) {
    const fParam = /fn\s+fragment\s*\(\s*([A-Za-z_$]\w*)\s*:/.exec(body);
    if (fParam) {
      const pName = fParam[1];
      body = body.replace(new RegExp("\\b" + pName + "\\.normal\\b", "g"), `normalize(cross(dpdx(${pName}.at), dpdy(${pName}.at)))`);
    }
  }

  const glue = [];
  glue.push(`// ---- stage glue for ${tool.name}`);
  const fn = tool.name.replace(/[^\w]/g, "_");
  if (hasVertex) {
    const vm = /fn\s+vertex\s*\(([^)]*)\)/.exec(body);
    const params = vm ? vm[1].split(",").map(s => s.trim()).filter(Boolean) : ["v"];
    const args = params.map(p => {
      const name = p.split(/\s*:\s*/)[0].trim();
      const ty = (p.split(/\s*:\s*/)[1] || "").trim();
      if (ty === "VertexInput") return "v";
      if (ty === "Thing") return "thingOf(index)";
      if (ty === "u32" || ty === "i32") return "index";
      if (/^v\b/.test(name)) return "v";
      if (/\bk\b/.test(name)) return "thingOf(index)";
      if (/index/i.test(name)) return "index";
      return "v";
    }).join(", ");
    const posMem = members.find(m => m.pos);
    const atMem = members.find(m => m.name === "at" && m.ty === "vec3f");
    const posExpr = posMem ? "o." + posMem.name : atMem ? "camera.matrix * vec4f(o.at, 1.)" : "vec4f(0., 0., 0., 1.)";
    const fields = members.filter(m => !m.pos);
    const mainName = "MainOut_" + fn;
    const out = [`struct ${mainName} {`, `  @builtin(position) position: vec4f,`];
    for (const m of fields) out.push(`  @location(${m.loc != null ? m.loc : 0})${m.interp ? " " + m.interp : ""} ${m.name}: ${m.ty},`);
    out.push("}");
    out.push(`@vertex fn main_${fn}(v: VertexInput, @builtin(instance_index) index: u32) -> ${mainName} {`);
    out.push(`  var o = vertex(${args});`);
    out.push("  return " + mainName + "(" + posExpr + (fields.length ? ", " + fields.map(m => "o." + m.name).join(", ") : "") + ");");
    out.push("}");
    glue.push(out.join("\n"));
  }
  if (hasFragment) {
    // Detect the bare discard stub that masonry() emits for its fragment
    // entry point. The real stone paint lives in throughFold; the fragment
    // is a placeholder. When it is the only content, override it with a
    // visible lit colour so first light actually paints something.
    const fragSig = /fn\s+fragment\s*\([^)]*\)\s*->\s*([A-Za-z_$][\w<>]*)\s*\{/.exec(src);
    const fragRet = fragSig ? fragSig[1] : "vec4f";
    const fragBody = /fn\s+fragment\s*\([^)]*\)\s*->\s*vec4f\s*\{([^}]*)\}/.exec(src);
    const isDiscardStub = fragBody && /^\s*discard\s*;\s*return\s+vec4f\s*\(\s*0\.?\s*,?\s*\)\s*;?\s*$/.test(fragBody[1]);
    if (isDiscardStub) {
      const hasKey = members.some(m => m.name === "key");
      const hasAt = members.some(m => m.name === "at");
      const hasNx = members.some(m => m.name === "nx");
      const hasBase = members.some(m => m.name === "base");
      const isFronds = members.some(m => m.name === "baseG") && members.some(m => m.name === "gradeG") && members.some(m => m.name === "uv");
      const isScree = members.some(m => m.name === "colour") && members.some(m => m.name === "grain") && hasAt;
      if (isFronds || isScree) {
        glue.push(buildHeightFogWgsl(`fogHaze_${fn}`));
      } else if (hasKey && hasNx && hasAt) {
        glue.push(buildHeightFogWgsl(`fogHaze_${fn}`, { returnVec4: true }));
      }
      if (isFronds) {
        glue.push(`@fragment fn frag_${fn}(o: VertexOutput) -> @location(0) vec4f {
  let b = blade(o.uv, o.gradeG.x);
  if (b.x >= 0.97) { discard; }
  let night = nightfall();
  let sun = sunlit(o.at, vec3f(0.0, 1.0, 0.0));
  let shade = 0.45 + 0.35 * b.y + 0.95 * sun * (0.50 + 0.50 * b.y);
  let dayLit = o.baseG * shade;
  let nightLit = o.baseG * (0.08 + 0.07 * b.y);
  let lit = mix(dayLit, nightLit, night);
  return vec4f(pow(max(vec3f(0.0), aces(fogHaze_${fn}(lit, o.at))), vec3f(1.0 / 2.2)), 1.0);
}`);
      } else if (isScree) {
        glue.push(`@fragment fn frag_${fn}(o: VertexOutput) -> @location(0) vec4f {
  let night = nightfall();
  let sun = sunlit(o.at, vec3f(0.0, 1.0, 0.0));
  let gmul = select(1.0, bitcast<f32>(o.grain), o.grain != 0u);
  let pat = textureSample(patinaMap, repeatSampler, o.at.xz * 0.65, 7).rgb;
  let col = o.colour * gmul * (0.76 + 0.48 * pat.g);
  let screeAO = select(1.0, mix(0.68, 1.0, smoothstep(-0.02, 0.35, o.at.y)), o.at.y >= -1000.0 && o.at.y <= 10000.0);
  let lit = col * mix(0.42 + 0.95 * sun, 0.12 + 0.10 * sun, night) * screeAO;
  return vec4f(pow(max(vec3f(0.0), aces(fogHaze_${fn}(lit, o.at))), vec3f(1.0 / 2.2)), 1.0);
}`);
      } else if (hasKey && hasNx && hasAt) {
        // Full HD PBR material shading for fixed / moving / trims using patinaMap & reliefMap!
        const matPos = hasBase ? "o.base" : "o.at";
        glue.push(faults);
        glue.push(`fn pbrPuddleRing_${fn}(uv: vec2f, t: f32, scale: f32, seedOff: vec2f) -> vec2f {
  let rp = uv * scale;
  let rcell = floor(rp);
  let rf = fract(rp) - 0.5;
  let rh1 = cityFxHash(rcell + seedOff);
  let rh2 = cityFxHash(rcell + seedOff + vec2f(37.2, 17.9));
  let rcenter = (vec2f(rh1, rh2) - 0.5) * 0.26;
  let rdelta = rf - rcenter;
  let rd = length(rdelta);
  let rage = fract(t + rh1 * 1.73 + rh2 * 0.91);
  let rrad = rage * 0.28;
  let ringD = abs(rd - rrad);
  let ringEnv = (1.0 - smoothstep(0.0, 0.085, ringD)) * (1.0 - rage) * smoothstep(0.0, 0.08, rage);
  let edgeFade = 1.0 - smoothstep(0.36, 0.49, max(abs(rf.x), abs(rf.y)));
  let rwave = sin((rd - rrad) * 58.0) * ringEnv * edgeFade;
  let rdir = select(vec2f(0.0), rdelta / rd, rd > 1e-4);
  return rdir * rwave;
}

@fragment fn frag_${fn}(o: VertexOutput) -> @location(0) vec4f {
  let night = nightfall();
  let nLen = length(o.nx);
  let nGeo = select(vec3f(0.0, 1.0, 0.0), o.nx / nLen, nLen > 1e-5);
  let mp = ${matPos};
  let axis = o.key & 3u;
  let mat = (o.key >> 2u) & 127u;
  let uv = select(select(mp.xy, mp.yz, axis == 0u), mp.xz, axis == 1u);
  let toEye = camera.at - o.at;
  let dist = length(toEye);

  // Pick HD atlas layer (0..7) & UV scale from solid/matter.js material family
  var layer = 0;
  var uvScale = 0.55;
  var rough = 0.80;
  var metal = 0.0;
  var emit = vec3f(0.0);
  var col = vec3f(0.45, 0.45, 0.45);

  if (mat < 64u) {
    let pal = cityFxPaint[mat];
    if (dot(pal.rgb, pal.rgb) > 0.0001) { col = pal.rgb; }
    rough = clamp(select(0.78, pal.a, pal.a > 0.01), 0.06, 0.99);

    if (mat == 7u || mat == 25u || mat == 26u || mat == 13u) {
      // Running-bond brick / clinker / roof tile courses + mortar joints
      layer = 1; uvScale = 0.72;
      let cell = vec2f(uv.x * 4.35, uv.y * 13.5);
      let row = floor(cell.y);
      let st = vec2f(cell.x + 0.5 * (row - 2.0 * floor(row * 0.5)), cell.y);
      let f = fract(st);
      let mortar = smoothstep(0.0, 0.075, f.x) * smoothstep(0.0, 0.075, 1.0 - f.x) *
                   smoothstep(0.0, 0.14, f.y) * smoothstep(0.0, 0.14, 1.0 - f.y);
      let brickVar = 0.84 + 0.32 * cityFxHash(floor(st) + vec2f(f32(mat), 3.1));
      let fade = 1.0 - smoothstep(28.0, 110.0, dist);
      let brickCol = col * brickVar;
      let mortarCol = mix(col * 0.55, vec3f(0.48, 0.46, 0.42), 0.65);
      col = mix(col, mix(mortarCol, brickCol, mortar), fade * select(0.92, 0.35, axis == 1u));
    } else if (mat == 4u || mat == 1u || mat == 16u || mat == 44u) {
      // Asphalt & aggregate road surface
      layer = 3; uvScale = 0.85;
    } else if (mat == 5u || mat == 6u || mat == 20u || mat == 21u || mat == 28u || mat == 45u || mat == 51u) {
      // Concrete formwork panels, paving slabs, and ashlar stone seams
      layer = select(0, 2, mat == 20u || mat == 21u || mat == 28u || mat == 51u);
      uvScale = 0.42;
      let pGrid = select(vec2f(0.42, 0.36), vec2f(0.85, 0.85), mat == 21u || mat == 45u);
      let pf = fract(uv * pGrid);
      let seam = smoothstep(0.0, 0.025, pf.x) * smoothstep(0.0, 0.025, 1.0 - pf.x) *
                 smoothstep(0.0, 0.025, pf.y) * smoothstep(0.0, 0.025, 1.0 - pf.y);
      let pVar = 0.92 + 0.16 * cityFxHash(floor(uv * pGrid));
      let fade = 1.0 - smoothstep(35.0, 140.0, dist);
      col = mix(col, col * pVar * (0.82 + 0.18 * seam), fade);
    } else if (mat == 8u || mat == 9u || mat == 15u || mat == 40u) {
      // Timber, oak, walnut planks & bark grain
      layer = 6; uvScale = 0.90;
      let pf = fract(uv.y * 5.5);
      let seam = smoothstep(0.0, 0.05, pf) * smoothstep(0.0, 0.05, 1.0 - pf);
      col *= (0.86 + 0.14 * seam);
    } else if (mat == 11u || mat == 24u || mat == 29u || mat == 30u || mat == 36u || mat == 54u || mat == 55u) {
      // Structural steel, copper, cast iron, aluminium, bronze
      layer = 4; uvScale = 1.15; metal = 0.78; rough = min(rough, 0.42);
    } else if ((mat >= 31u && mat <= 35u) || mat == 56u) {
      // Glossy vehicle enamels & porcelain
      layer = 4; uvScale = 0.8; metal = 0.18; rough = min(rough, 0.24);
    } else if (mat == 18u || mat == 50u || mat == 52u || mat == 53u) {
      // Emissive lamps, fluorescent strips, neon & signals
      layer = 5; rough = 0.2;
      emit = col * mix(0.65, 2.8, night);
    } else if (mat == 12u || mat == 27u || mat == 49u) {
      // Plaster, stucco, drywall
      layer = 5; uvScale = 0.55;
    } else {
      layer = 7; uvScale = 0.65;
    }
  } else {
    if(camera.space>0u){
      ${waterfront}
    }else{
      // Skyline towers (mat >= 64): detailed mullion grid, reflective glazing & night offices
      layer = 0; uvScale = 0.35;
      let tone = f32(mat & 7u) / 7.0;
      let baseTower = mix(vec3f(0.27, 0.30, 0.35), vec3f(0.52, 0.48, 0.43), tone);
      let flr = fract(mp.y * 0.29);
      let bay = fract((mp.x + mp.z) * 0.34);
      let isWin = step(0.18, flr) * (1.0 - step(0.84, flr)) * step(0.10, bay) * (1.0 - step(0.90, bay));
      let winId = floor(vec2f((mp.x + mp.z) * 0.34, mp.y * 0.29)) + vec2f(f32(mat), 1.7);
      let roomId=cityFxHash(winId);
      let litRoom = step(0.59,roomId);
      let winDay = vec3f(0.11, 0.17, 0.25);
      let winNight = mix(vec3f(0.03, 0.05, 0.08), vec3f(1.35, 1.05, 0.58), litRoom);
      let wallMask = select(0.0, isWin, abs(nGeo.y) < 0.5 && mat<76u && mp.y>0.);
      col = mix(baseTower, mix(winDay, winNight, night), wallMask * 0.85);
      rough = mix(0.72, 0.14, wallMask);
      metal = mix(0.05, 0.35, wallMask);
      emit = mix(vec3f(0.0), vec3f(0.85, 0.65, 0.32) * litRoom * wallMask, night);
    }
  }

  // Sample HD 512x512x8 patinaMap (albedo variation + roughness) & reliefMap (normal bump)
  let pat = textureSample(patinaMap, repeatSampler, uv * uvScale, layer).rgb;
  let rel = textureSample(reliefMap, repeatSampler, uv * uvScale, layer).rgb;
  let texFade = 1.0 - smoothstep(55.0, 240.0, dist);
  col *= mix(1.0, 0.78 + 0.44 * pat.g, texFade * select(0.85, 0.35, mat >= 64u));
  rough = clamp(rough + (pat.r - 0.5) * 0.22 * texFade, 0.05, 0.99);

  // Safe orthonormal tangent-space normal perturbation from reliefMap
  let refUp = select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(nGeo.y) > 0.92);
  let tAxis = normalize(cross(refUp, nGeo));
  let bAxis = cross(nGeo, tAxis);
  let skylineGlass=camera.space>0u&&((mat>=64u&&mat<=75u)||mat==88u);
  let bumpStr = select(select(0.32, 0.12, mat >= 64u),0.012,skylineGlass) * texFade;
  var n = normalize(nGeo + (tAxis * (rel.r * 2.0 - 1.0) + bAxis * (rel.g * 2.0 - 1.0)) * bumpStr);
  ${cityMaterial.replaceAll('o.at','(o.at*select(1.,2.,dynLights.district.z==103.))')}

  // Rain-wet asphalt sheen & animated puddle ripples on upward-facing streets/rooftops during Storm
  if (dynLights.cfg.w > 0.01 && axis == 1u && nGeo.y > 0.82 && mat != 10u) {
    let wet = clamp(dynLights.cfg.w, 0.0, 1.0);
    let pNoise = cloudN(mp.xz * 0.11) * 0.65 + cloudN(mp.xz * 0.34) * 0.35;
    let dampMask = wet * mix(0.42, 0.82, smoothstep(0.18, 0.44, pNoise));
    let puddleMask = smoothstep(0.36, 0.62, pNoise) * wet;
    col *= 1.0 - dampMask * 0.16 - puddleMask * 0.18;
    rough = mix(rough, mix(0.30, 0.18, dampMask), dampMask * 0.65);
    rough = mix(rough, 0.045, puddleMask);
    var nWet = normalize(mix(n, nGeo, clamp(dampMask * 0.32 + puddleMask * 0.90, 0.0, 0.94)));
    let rippleFade = (1.0 - smoothstep(14.0, 52.0, dist)) * smoothstep(0.12, 0.55, puddleMask);
    if (rippleFade > 0.005) {
      let safeT = select(0.0, camera.time - 1000.0 * floor(camera.time * 0.001), camera.time >= -1e6 && camera.time <= 1e6);
      let r1 = pbrPuddleRing_${fn}(mp.xz, safeT * 1.15, 1.9, vec2f(0.0, 0.0));
      let uvRot = vec2f(mp.x * 0.8 - mp.z * 0.6, mp.x * 0.6 + mp.z * 0.8);
      let r2 = pbrPuddleRing_${fn}(uvRot, safeT * 1.45, 2.85, vec2f(19.3, 47.1));
      let windWave = vec2f(
        cos(mp.x * 11.0 + mp.z * 6.0 - safeT * 5.2),
        sin(mp.z * 12.0 - mp.x * 5.0 - safeT * 4.7)
      ) * 0.045;
      let ripple = (r1 + r2 * 0.8 + windWave) * (0.24 * rippleFade);
      let nRipple = nWet + (tAxis * ripple.x + bAxis * ripple.y);
      let nRipLen = length(nRipple);
      nWet = select(nGeo, nRipple / nRipLen, nRipLen > 1e-4 && nRipLen < 1e4);
    }
    n = nWet;
  }

  // Physically based lighting: directional sun + 2048x2048 PCF shadows + GGX + cubemap + dynamic lights
  let viewDir = select(vec3f(0.0, 1.0, 0.0), toEye / dist, dist > 1e-4);
  let sunDir = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let ndl = max(0.0, dot(n, sunDir));
  let ndv = clamp(dot(n, viewDir), 0.02, 1.0);
  let shadow = select(1.0, sunlit(o.at + vec3f(0.,.17*basinBlend,0.), mix(nGeo,n,basinBlend)), ndl > 0.01);

  let skyUp = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
  let lowSun = (1.0 - smoothstep(0.14, 0.56, sunDir.y)) * (1.0 - night);
  let hemiDay = mix(vec3f(0.11, 0.12, 0.16), vec3f(0.24, 0.34, 0.52), skyUp);
  let hemiNight = mix(vec3f(0.024, 0.032, 0.058), vec3f(0.06, 0.095, 0.17), skyUp);
  let daySun = mix(vec3f(2.10, 1.92, 1.62), vec3f(2.35, 1.38, 0.72), lowSun);
  let sunCol = mix(daySun, vec3f(0.26, 0.36, 0.58), night);
  let bounce = vec3f(0.09, 0.08, 0.07) * max(0.0, -dot(n, sunDir)) * (1.0 - night * 0.85);
  let flashBoost = vec3f(0.55, 0.68, 0.92) * camera.service.z;

  // Contact shadows & ground ambient occlusion near ground level (y < 0.35) and wall-street creases
  let sideMask = 1.0 - smoothstep(0.45, 0.85, nGeo.y);
  let groundRise = smoothstep(-0.02, 0.36, o.at.y);
  let groundContact = mix(0.54, 1.0, max(groundRise,max(ashBlend*.73,basinBlend)));
  let underMask = smoothstep(0.05, 0.75, -nGeo.y) * (1.0 - smoothstep(0.02, 0.55, max(0.0, o.at.y)));
  let underAO = 1.0 - underMask * 0.26;
  let microAO = mix(1.0, clamp(0.86 + 0.28 * pat.b, 0.78, 1.0), texFade * 0.70);
  ${hasBase ? `let debrisAO = 1.0 - (1.0 - smoothstep(0.0, 0.28, max(0.0, o.at.y))) * 0.16;` : `let debrisAO = 1.0;`}
  let rawAO = mix(1.0, groundContact, sideMask) * underAO * microAO * debrisAO;
  let contactAO = select(1.0, clamp(rawAO, 0.35, 1.0), rawAO >= 0.0 && rawAO <= 2.0);
  let directAO = mix(1.0, contactAO, 0.55);
  let dynAO = mix(1.0, contactAO, 0.55);
  let envAO = mix(1.0, contactAO, 0.75);

  let hvSum = sunDir + viewDir;
  let hvLen = length(hvSum);
  let halfV = select(n, hvSum / hvLen, hvLen > 1e-4);
  let ndh = max(0.0, dot(n, halfV));
  let a2 = max(0.004, rough * rough * rough * rough);
  let denom = ndh * ndh * (a2 - 1.0) + 1.0;
  let specD = a2 / (3.14159 * denom * denom);
  let f0 = mix(vec3f(0.04), col, metal);
  let dryPore = ashBlend * (1.0 - clamp(dynLights.cfg.w,0.,1.));
  let fresnel = (f0 + (1.0 - f0) * pow(max(0.0, 1.0 - ndv), 5.0)) * (1.-.805*dryPore);
  let directSpec = fresnel * specD * 0.35 * ndl * (0.08 + 0.92 * shadow) * sunCol * directAO;
  let envRefl = silverTrace(o.at, reflect(-viewDir, n), rough).rgb * fresnel * (1.0 - rough * 0.78) * envAO;
  var dyn = firelight(o.at, n) + localLighting(o.at, n);
  ${pressureLighting.replaceAll('o.at','(o.at*select(1.,2.,dynLights.district.z==103.))')}
  let dynSpec = fresnel * dyn * (0.35 + (1.0 - rough) * 1.1) * dynAO;

  let diffuse = col * (1.0 - metal * 0.85) * ((mix(hemiDay, hemiNight, night) + bounce + flashBoost) * contactAO + sunCol * ndl * (0.05 + 0.95 * shadow) * directAO + dyn * dynAO);
  let lit = clamp(diffuse + directSpec + envRefl + dynSpec + emit, vec3f(0.0), vec3f(64.0));
  let fogged = fogHaze_${fn}(lit, o.at);
  let safeEmit = clamp(emit, vec3f(0.0), vec3f(16.0));
  let hdrEmit = max(vec3f(0.0), safeEmit - vec3f(0.95)) * 0.55 * (1.0 - clamp(fogged.a, 0.0, 1.0) * 0.75);
  return vec4f(pow(max(vec3f(0.0), aces(fogged.rgb)), vec3f(1.0 / 2.2)) + hdrEmit, 1.0);
}`);
      } else {
        const keyBlock = hasKey ? `
  if (o.key != 0u) {
    let mat = (o.key >> 2u) & 127u;
    if (mat < 64u) {
      let pal = cityFxPaint[mat].rgb;
      if (dot(pal, pal) > 0.0001) { col = pal; }
    } else {
      let tone = f32(mat & 7u) / 7.0;
      col = mix(vec3f(0.28, 0.31, 0.36), vec3f(0.50, 0.46, 0.42), tone);
    }
  }` : "";
        glue.push(`@fragment fn frag_${fn}(o: VertexOutput) -> @location(0) vec4f {
  var col = vec3f(0.16, 0.19, 0.24);${keyBlock}
  return vec4f(col, 1.0);
}`);
      }
    } else if (fragRet !== "vec4f" && fragRet !== "vec4<f32>") {
      glue.push(`@fragment fn frag_${fn}(o: VertexOutput) -> ${fragRet} {
  return fragment(o);
}`);
    } else {
      glue.push(`@fragment fn frag_${fn}(o: VertexOutput) -> @location(0) vec4f {
  return fragment(o);
}`);
    }
  }
  return { source: pre + "\n" + vertexInputDecl + body + "\n" + glue.join("\n"), vertexAttrs: usedVAttrs };
}

/**
 * Compile every tool that exports a shader. Returns per-tool compile info;
 * a tool that fails to compile is recorded, not fatal — the tree has 68
 * shader modules and several reference engine functions the prologue has
 * not yet learned, and the report is more useful than the abort.
 */
export async function compileAll({ host, tools, prelude, onInfo }) {
  const out = { compiled: [], failed: [], skipped: 0, bytes: 0 };
  // Resource names the prelude binds, so a tool that redeclares one is
  // dropped instead of colliding.
  // `var<storage, read> x:` and `var <storage, read> x:` both count, so a
  // tool that redeclares a prelude table is dropped instead of colliding.
  const resources = new Set([...prelude.matchAll(/var\s*<[^>]*>\s+([\w$]+)\s*:/g)].map(m => m[1]));
  for (const t of tools) {
    const c = compose(t, prelude, resources);
    if (!c) { out.skipped++; continue; }
    out.bytes += c.source.length;
    try {
      const mod = host.device.createShaderModule({ code: c.source, label: t.name });
      out.compiled.push({ name: t.name, module: mod, ...c });
    } catch (e) {
      out.failed.push({ name: t.name, stage: "create", error: String(e.message || e).slice(0, 300) });
    }
    if (onInfo) onInfo(t, out);
  }
  return out;
}

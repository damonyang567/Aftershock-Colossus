diagnostic(off, derivative_uniformity);

// prelude.wgsl — the engine half of every composed shader.
//
// A tool's `shader` export is a finished WGSL source: `fn vertex`, `fn
// fragment`, sometimes `fn clearance`. It never declares the types it uses,
// because the engine prepends its own half. Everything below is the surface
// the tree's 68 shader-exporting tools actually touch.

alias vec2f = vec2<f32>;
alias vec3f = vec3<f32>;
alias vec4f = vec4<f32>;

// ---------------------------------------------------------------- camera
struct Thing   { at: vec3f, nx: vec3f, local: vec3f }
// VertexInput is injected per-tool by compose() in render.mjs so tools without
// vertex buffers only declare @builtin(vertex_index).

// seaway.js reads `v.service.y` and `v.at`, and looseView divides by
// `eyePixels().y` as an f32. Those come from the engine, not from the
// entry-point IO, so the preprocessor substitutes them by name.
fn serviceAt(y: f32) -> f32 { return y; }
struct Service  { x: f32, y: f32, z: f32, w: f32 }

struct Camera  {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f,
  service: Service,
}
struct HostLens  { right: vec3f, sprayRows:u32, up: vec3f, rainRows:u32, forward: vec3f, aperture: f32 }

@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<uniform> hostLens: HostLens;
// Offset 96 of the camera buffer: the eye's view-projection. coverage.js:
// "Use that eye's matrix so turning cannot leave the city a frame behind."
@group(0) @binding(2) var<uniform> eyeMatrix: mat4x4f;
@group(0) @binding(4) var<uniform> hiddenBodies: array<vec4u, 4>;
struct DynLight { posRadius: vec4f, colorInt: vec4f, dirCone: vec4f }
struct DynLights {
  cfg:vec4f, lights:array<DynLight,24>,
  epicentre:vec4f, front:vec4f, soles:array<vec4f,2>,
  scars:array<vec4f,8>, district:vec4f, giant:vec4f,
  track:vec4f, prints:array<vec4f,24>,
  feeds:array<vec4f,300>, lots:array<vec4f,256>, losses:array<vec4f,64>,
}
@group(0) @binding(5) var<uniform> dynLights: DynLights;
fn streetEyeClip(point: vec3f) -> vec4f { return eyeMatrix * vec4f(point, 1.); }

// The per-instance Thing. The glue reads @builtin(instance_index); the
// engine's instance table fills this in for real once passes dispatch.
fn thingOf(index: u32) -> Thing { return Thing(vec3f(0.), vec3f(0.), vec3f(0., 0., f32(index))); }

// ---------------------------------------------------------------- span tables
// spans.js: standingRows = 393216, maxLoose = 6914048. A span is one
// 4-byte word per row; `slab_start(k)` is the engine's table indirection.
//
// Resource variables need an explicit @group/@binding. The engine assigns
// group 0 to uniforms and group 1 onward to storage, in declaration order,
// and the same numbering is used when the pipeline layout is built.
struct Span  { xyz: vec3u, w: u32 }
struct Entry { xyz: vec3u, w: u32 }

@group(1) @binding(0)  var<storage, read> cityFxSolids:  array<vec4u>;
@group(1) @binding(1)  var<storage, read> cityFxLoose:   array<vec4u>;
@group(1) @binding(2)  var<storage, read> cityFxPaint:   array<vec4f>;
@group(1) @binding(3)  var<storage, read> cityFxSun:     array<vec4f>;
@group(1) @binding(4)  var<storage, read> cityFxWeather: array<vec4f>;
@group(1) @binding(5)  var<storage, read> cityFxShutter: array<vec4f>;
@group(1) @binding(6)  var<storage, read> cityFxSight:   array<u32>;
@group(1) @binding(7)  var<storage, read> shipAboard:    array<u32>;
@group(1) @binding(8)  var<storage, read> seenTotal:     array<u32>;
@group(1) @binding(9)  var<storage, read> sunStandTotal: array<u32>;
@group(1) @binding(10) var<storage, read> sunStirTotal:  array<u32>;
@group(1) @binding(11) var<storage, read> cityFxKeys:    array<u32>;
@group(1) @binding(12) var<storage, read> seenFaces:     array<u32>;
@group(1) @binding(13) var<storage, read> looseList:     array<u32>;
@group(1) @binding(14) var<storage, read> sunStand:      array<u32>;
@group(1) @binding(15) var<storage, read> sunStir:       array<u32>;
@group(1) @binding(16) var<storage, read> cityFxEnclosed: array<vec4u>;
@group(1) @binding(17) var<storage, read> cityFxFrames:   array<mat4x4f>;
@group(1) @binding(18) var<storage, read> watcher:        array<vec4f>;
@group(1) @binding(19) var<storage, read> cityFxGreen:    array<vec4u>;
@group(1) @binding(20) var<storage, read> cityFxHull:     array<vec4u>;
@group(1) @binding(21) var<storage, read> cityFxBank:     array<u32>;
@group(1) @binding(22) var<storage, read> cityFxSpalls:   array<vec4f>;
@group(1) @binding(23) var<storage, read> cityFxGranules: array<vec4f>;
@group(1) @binding(24) var<storage, read> cityFxClasts:   array<vec4f>;
@group(1) @binding(25) var<storage, read> skinTable:      array<vec4u>;

fn slab_start(k: Thing) -> u32 { return u32(k.at.x) * 3u; }
fn toWorld(p: vec3f, k: Thing) -> vec3f { return p + k.at; }

// ---------------------------------------------------------------- span decode
// coverage.js: sightSpan(row) is the row's span, a stationary row before the
// sight base and a loose row after it. sunMaps.js: stirSpan/standSpan take a
// face, which is a row times four with bit 31 saying loose or enclosed.
fn sightSpan(row: u32) -> vec4u {
  if (row < cityFxSight[1] && shipAboard[0] != 0u) { return vec4u(0u); }
  return keptSpan(row);
}
fn keptSpan(row: u32) -> vec4u {
  let base = cityFxSight[1];
  if (row < base && row >= cityFxSight[2]) { return vec4u(0u); }
  if (row < base) { return standingSight(row); }
  return keptLoose(row - base);
}
fn keptLoose(i: u32) -> vec4u {
  let cut = cityFxLoose[i];
  if (shipAboard[0] != 0u && (cut.w & 0x1fff7fu) == 11u) {
    let ends = gridEnds(cut.xyz);
    if (all(ends[0] >= vec3f(12.92, 42.78, -15.18)) && all(ends[1] <= vec3f(13.08, 45.34, -2.76))) {
      return vec4u(0u);
    }
  }
  return cut;
}
fn standingSight(row: u32) -> vec4u {
  return cityFxSolids[row] & vec4u(0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffe000ffu);
}
fn stirSpan(face: u32) -> vec4u {
  if ((face >> 31u) != 0u) { return cityFxEnclosed[(face & 0x7fffffffu) >> 2u]; }
  return keptLoose((face >> 2u) - cityFxSight[1]);
}
fn standSpan(face: u32) -> vec4u { return sightSpan(face >> 2u); }

// coverage.js / surfaces.js: mark decoding, and a material point on one axis.
fn faceOf(mark: u32) -> u32 { return mark & 0xf1ffffffu; }
fn ofCity(seen: u32) -> bool { return seen != 0u && (seen < 0x10000000u || seen >= 0x80000000u); }
fn tileCoord(p: vec3f, axis: u32) -> vec2f {
  // The axis is the face normal. A facade needs its along-wall distance
  // and its height. Sampling the slab thickness made all the windows edges.
  if(camera.space>0u){
    if(axis==0u){return p.zy;}
    if(axis==1u){return p.xz;}
    return p.xy;
  }
  if (axis == 1u) { return vec2f(p.x, p.y); }
  if (axis == 2u) { return vec2f(p.y, p.z); }
  return vec2f(p.x, p.z);
}

fn looseFirst(which: u32) -> u32 { return which * 16u * seenTotal[44]; }
fn pressedOut(w: u32) -> f32 {
  let cloth = clothProfile(w);
  if (cloth != 0u) { return select(.001, .125, cloth >= 4u && cloth < 29u); }
  let m = w & 127u;
  let profile = w & 0xffe000ffu;
  if (profile == 0xe0000037u) { return .4; }
  if (profile == 0xa7e0001du || profile == 0xc7e0001du) { return .02; }
  if ((w & 128u) == 0u || (w >> 31u) != 0u || m == 7u || m == 25u || m == 26u) { return 0.; }
  if (m == 15u) { return .001; }
  let form = (w >> 21u) & 31u;
  return select(.13, .4, form == 23u || form >= 29u);
}

// coverage.js: the watcher slots. mirrorHere() finds which of the three
// mirror watchers stands at the eye; 9u says none.
// @opt mirrorHere
fn mirrorHere() -> u32 {
  for (var k = 6u; k < 9u; k++) { if (all(watcher[k].xyz == camera.at)) { return k; } }
  return 9u;
}
// @endopt

// scree.js: a cell of the bank and the ground corner of it. bankFaces,
// farFaces and rubbleShade all read bedCorner(cellOf(row), j, c).at; scree
// defines its own, so the block is dropped where the tool does.
// @opt Cell
struct Cell { mat: u32, origin: vec2f, base: f32, crest: f32, corners: vec4f, frac: vec4f, offset: vec2f, turn: f32, radius: f32 }
// @endopt
// @opt cellOf
fn cellOf(i: u32) -> Cell {
  let a = cityFxBank[i * 3u];
  var k: Cell;
  k.mat = (a >> 20u) & 63u;
  k.origin = vec2f(f32(a & 1023u), f32((a >> 10u) & 1023u)) - vec2f(512., 704.);
  k.base = 0.; k.crest = 0.; k.corners = vec4f(0.); k.frac = vec4f(.5);
  k.offset = vec2f(0.); k.turn = 0.; k.radius = 0.;
  return k;
}
// @endopt
// @opt Bed
struct Bed { at: vec3f, colour: vec3f, lip: f32, foot: vec2f, grain: u32 }
// @endopt
// @opt bedCorner
fn bedCorner(k: Cell, j: u32, c: u32) -> Bed {
  var b: Bed;
  b.at = vec3f(k.origin.x, k.base, k.origin.y) + vec3f(k.corners[j & 3u], 0., k.corners[(j + 2u) & 3u]) * .125;
  b.colour = vec3f(.229, .192, .163); b.lip = .5; b.foot = vec2f(0.); b.grain = 0u;
  return b;
}
// @endopt

// gravel.js: a grain and the place of its body. farFaces/grainFaces read
// grainPoint(g, grainRow(g, j, c)); gravel defines its own set.
// @opt Grain
struct Grain { at: vec3f, basis: mat3x3f, row: u32, four: u32, kind: u32, lift: f32, scale: f32, seed: f32, tone: vec3f, sleep: bool, live: bool }
// @endopt
// @opt grainOf
fn grainOf(i: u32) -> Grain {
  var g: Grain;
  g.at = vec3f(0.); g.basis = mat3x3f(1., 0., 0., 0., 1., 0., 0., 0., 1.);
  g.row = 0u; g.four = 0u; g.kind = 0u; g.lift = 0.; g.scale = .05;
  g.seed = 0.; g.tone = vec3f(.5); g.sleep = false; g.live = false;
  return g;
}
// @endopt
// @opt grainPoint
fn grainPoint(g: Grain, q: vec4f) -> vec3f { return g.at + g.basis * q.xyz * g.scale; }
// @endopt
// @opt grainRow
fn grainRow(g: Grain, j: u32, c: u32) -> vec4f { return vec4f(0.); }
// @endopt

// finish.js: the material of a face.
// @opt Finish
struct Finish { normal: vec3f, base: vec3f, emit: vec3f, spec: vec3f, rough: f32 }
// @endopt

// inlay.js: the hull page table, transcribed verbatim from its `pageTable`
// export (bookRoom = 16384, hullBook = 4096). skinFaces carries its own.
// @opt hullBook
const hullBook = 4096u;
fn hullPage(slot: u32) -> u32 { return cityFxHull[slot >> 2u][slot & 3u]; }
fn hullAt(base: u32, i: u32) -> vec4u { return cityFxHull[hullBook + (hullPage(base + (i >> 8u)) & 8191u) * 256u + (i & 255u)]; }
fn hullBase(row: u32) -> u32 { return (row >> 8u) - (hullPage(row >> 8u) >> 13u); }
// @endopt

// skinFaces.js: one corner of one skin plate. skinFaces defines its own, so
// render.mjs drops this block for any tool that redefines it.
// @opt SkinCorner
struct SkinCorner { at: vec3f, nx: vec3f, mat: u32, key: u32 }
fn noSkin() -> SkinCorner { return SkinCorner(vec3f(0.), vec3f(0.), 0u, 0u); }
fn skinCorner(key: u32, k: u32) -> SkinCorner {
  let plate = cityFxSolids[key & 393215u];
  let corner = plate & vec4u(1048575u);
  let w = corner[array<u32,4>(1u,2u,0u,3u)[k % 4u]];
  let at = vec3f(f32(w & 1048575u) * .000001,
                 f32((w >> 20u) & 1048575u) * .000001,
                 f32((w >> 10u) & 1048575u) * .000001);
  return SkinCorner(at, vec3f(0.), plate.w & 127u, 2147483648u | key);
}
// @endopt
// @opt Skin
struct Skin { axis: u32, high: bool, mat: u32, marks: u32, body: u32, fresh: bool, curved: bool, profile: bool }
fn skinOf(plate: vec4u) -> Skin { return Skin(0u, false, 0u, 0u, 0u, false, false, false); }
fn skinNormal(s: Skin, w: u32) -> vec3f { return vec3f(0., 1., 0.); }
// @endopt
fn faceKind(stock: u32, wear: u32, car: bool, fitted: bool) -> u32 {
  if (car) { return 0x6000000u; }
  if (fitted && fixtureStock(wear)) { return 0x8000000u; }
  if (!fitted && stock >= 64u) { return 0x2000000u; }
  if (stock == 4u || (stock >= 20u && stock <= 23u)) { return 0x4000000u; }
  return select(0u, 0xa000000u, stock == 57u);
}

// @opt seaway_coast
fn seaway_coast(k: Thing) -> f32 { return select(0., 250., cityFxPaint[196].x == 102.); }
// @endopt

// ---------------------------------------------------------------- textures
@group(2) @binding(0) var paintedCity: texture_2d<f32>;
@group(2) @binding(1) var cityKeyDepth: texture_depth_2d;
@group(2) @binding(2) var streetGap: texture_depth_2d;
@group(2) @binding(3) var dipped: texture_2d<f32>;
@group(2) @binding(4) var treeWind: texture_3d<f32>;
@group(2) @binding(5) var developed: texture_2d<f32>;
@group(2) @binding(6) var negative: texture_2d<f32>;
@group(2) @binding(7) var imageOwners: texture_2d<f32>;
@group(2) @binding(8) var silverFace: texture_cube<f32>;
@group(2) @binding(9) var lightSources: texture_3d<f32>;
@group(2) @binding(10) var diffuseField: texture_3d<f32>;
@group(2) @binding(11) var wallDepth: texture_depth_2d;
@group(2) @binding(12) var cityFxDepth: texture_depth_2d;
@group(2) @binding(13) var cityKeys: texture_2d<u32>;
@group(2) @binding(14) var reliefMap: texture_2d_array<f32>;

fn eyePixels() -> vec2f { return camera.resolution; }
fn eyeHeight() -> f32 { return camera.resolution.y; }
fn fixedWallCoverage() -> f32 { return 1.; }

// ---------------------------------------------------------------- math the
// tree leans on but WGSL does not ship
//
// NOTE: `select` is NOT declared here. WGSL already has
//     select(falseT, trueT, cond)  /  select(falseF, trueF, cond)
// for every vector width, and the tree calls it exactly that way:
//     select(j, 5u, j==3u)          -> u32
//     select(lo.xz, hi.xz, high)    -> vec2f
//     select(0u, 512u, high)        -> u32
//     select(-rim, rim, high)       -> vec2f
// Declaring overloads would shadow the builtin and fail to parse.

// ---------------------------------------------------------------- span decode
// gridEnds packs lo/hi into one vec4u: xz low pair, then xz high pair.
fn gridEnds(pair: vec3u) -> mat2x3f {
  if (pair.y < 1073741824u) {
    let lo = vec3f(pair & vec3u(524287u, 131071u, 524287u)) - vec3f(262144., 65536., 262144.);
    let hi = lo + (vec3f(pair >> vec3u(19u, 17u, 19u)) + 1.);
    return mat2x3f(lo * .0015625, hi * .0015625);
  }
  return mat2x3f((vec3f(pair & vec3u(65535u)) - 32768.) * .0125,
                 (vec3f(pair >> vec3u(16u)) - 32768.) * .0125);
}

// standingFace / solidFace — real front-facing box geometry from stage.js
fn standingFace(words: vec4u, index: u32) -> BlockCorner {
  return faceAt(words, index, mat4x4f(1.,0.,0.,0., 0.,1.,0.,0., 0.,0.,1.,0., 0.,0.,0.,1.), false);
}
fn isHiddenBody(id: u32) -> bool {
  if (id == 0u) { return false; }
  for (var k: u32 = 0u; k < 4u; k = k + 1u) {
    let v = hiddenBodies[k];
    if (v.x == id || v.y == id || v.z == id || v.w == id) { return true; }
  }
  return false;
}
fn solidFace(words: vec4u, index: u32) -> BlockCorner {
  let id = (words.w >> 8u) & 8191u;
  if (id > 0u) {
    if (isHiddenBody(id)) {
      return BlockCorner(camera.at - camera.forward, vec3f(0., 1., 0.), vec3f(0.), 0u, 0u);
    }
    return faceAt(words, index, cityFxFrames[id], true);
  }
  return standingFace(words, index);
}

fn abovePavement(stock: u32, y: f32) -> bool { return y > 0.02 || stock == 8u; }
fn underFoot(entry: vec4u, y: f32) -> bool { return entry.w == 0xffffffffu && y < 0.02; }
// @opt beyondFold
fn beyondFold(at: vec3f) -> bool { return true; }
// @endopt
fn stoneImage(at: vec3f, n: vec3f, base: vec3f, key: u32, s: vec4u, o: u32) -> vec4f {
  return vec4f(0.5, 0.48, 0.45, 1.);
}

// ---------------------------------------------------------------- fullscreen
fn fullscreen(index: u32) -> vec4f {
  // triangle-list, 3 vertices, covering the viewport
  let x = f32(index & 1u) * 4.0 - 1.0;
  let y = f32((index >> 1u) & 1u) * 4.0 - 1.0;
  return vec4f(x, y, 0., 1.);
}

// ---------------------------------------------------------------- entry
// Every tool's shader defines `fn vertex` / `fn fragment`. The engine picks
// the stage from the tool's `pipeline.topology` and `vertexCount`.


// ═══════════════════════════════════════════════════════════════════════
// PATCH 2 — real engine signatures from coverage.js / stage.js / fronds.js
// ═══════════════════════════════════════════════════════════════════════

// ---------------------------------------------------------------- camera
// coverage.js:300 — eyePixels returns the camera resolution as vec2f.
// facade.js:38, looseView.js:57 — divide by eyePixels().y.
// stage.js — mainCamera is the same uniform as camera; engine exposes both.
// The camera buffer carries resolution (vec2f) and matrix (mat4x4f) too.

// ---------------------------------------------------------------- dynamic sun, shadows, nightfall
fn nightfall() -> f32 { return camera.service.x; }
fn sunlit(p: vec3f, n: vec3f) -> f32 {
  let sunDir = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let ndlRaw = max(0.0, dot(n, sunDir));
  let bias = mix(0.11, 0.035, ndlRaw);
  let sc = eyeMatrix * vec4f(p + n * bias + sunDir * 0.04, 1.);
  let suv = vec2f(sc.x * 0.5 + 0.5, 0.5 - sc.y * 0.5);
  if (any(suv < vec2f(0.002)) || any(suv > vec2f(0.998)) || sc.z <= 0.0 || sc.z >= 1.0) { return 1.0; }
  let t = 1.0 / 2048.0;
  // A linearly filtered 3-by-3 kernel has separable 1D weights
  // (1-f, 1, 1, f)/3. Group each neighbouring pair into one bilinear tap.
  if(camera.space>0u){
    let grid=suv*2048.-.5;
    let cell=floor(grid);let f=fract(grid);
    let a=2.-f;let b=1.+f;
    let u=(cell-.5+1./a)*t;let v=(cell+1.5+f/b)*t;
    let p=textureSampleCompareLevel(cityFxDepth,shadowSampler,u,sc.z)*a.x*a.y;
    let q=textureSampleCompareLevel(cityFxDepth,shadowSampler,vec2f(v.x,u.y),sc.z)*b.x*a.y;
    let r=textureSampleCompareLevel(cityFxDepth,shadowSampler,vec2f(u.x,v.y),sc.z)*a.x*b.y;
    let s=textureSampleCompareLevel(cityFxDepth,shadowSampler,v,sc.z)*b.x*b.y;
    return (p+q+r+s)*(1./9.);
  }
  var vis = 0.0;
  for (var oy = -1; oy <= 1; oy++) {
    for (var ox = -1; ox <= 1; ox++) {
      vis += textureSampleCompareLevel(cityFxDepth, shadowSampler, suv + vec2f(f32(ox), f32(oy)) * t, sc.z);
    }
  }
  return vis / 9.0;
}
fn sunlightPower() -> f32 { return mix(1.0, 0.12, camera.service.x); }
fn cityFxHash(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn sprayBlade(uv: vec2f, choice: f32, footprint: f32) -> vec3f { return vec3f(uv, 0.); }
fn blade(uv: vec2f, choice: f32) -> vec3f { return vec3f(uv, 0.); }
fn restingSpray(pack: vec4u, stem: u32, corner: u32, size: f32) -> Spray { return Spray(vec3f(0.), vec2f(0.), vec3f(0.), vec2f(0.)); }
// @opt Lens
struct Lens { ray: vec3f, rx: vec3f, ry: vec3f, far: f32 }
// @endopt
// @opt Loose
struct Loose { at: vec3f, n: vec3f, base: vec3f, more: vec3f }
// @endopt
// @opt Hit
struct Hit { at: vec3f, dx: vec3f, dy: vec3f, w: vec3f, wx: vec3f, wy: vec3f, n: vec3f }
// @endopt
// @opt hitFace
fn hitFace(l: Lens, a: vec3f, b: vec3f, c: vec3f) -> Hit {
  var h: Hit;
  h.at = a; h.dx = vec3f(0.); h.dy = vec3f(0.);
  h.w = vec3f(1., 0., 0.); h.wx = vec3f(0.); h.wy = vec3f(0.);
  h.n = normalize(cross(b - a, c - a) + vec3f(0., 1e-6, 0.));
  return h;
}
// @endopt
// @opt Glaze
struct Glaze { n: vec3f, uv: vec2f }
// @endopt
fn grainLook(seen: u32, l: Lens) -> Loose { return Loose(vec3f(0.), vec3f(0., 1., 0.), vec3f(.5), vec3f(0.)); }
fn bedLook(face: u32, l: Lens) -> Loose { return Loose(vec3f(0.), vec3f(0., 1., 0.), vec3f(.5), vec3f(0.)); }
fn sprayLook(seen: u32, l: Lens) -> Loose { return Loose(vec3f(0.), vec3f(0., 1., 0.), vec3f(.5), vec3f(0.)); }
fn grainLight(of_: Loose, sh: f32, field: vec4f, around: vec3f) -> vec3f { return of_.base * (around + sh); }
fn bedLight(of_: Loose, sh: f32, around: vec3f) -> vec3f { return of_.base * (around + sh); }
fn sprayLight(of_: Loose, sun: f32) -> vec3f { return of_.base * sun; }
const isMainCamera: bool = true;
fn plainLight(n: vec3f, sun: f32) -> vec3f { return vec3f(sun); }
fn clothNormal(lo: vec3f, hi: vec3f, cloth: u32, q: vec3f) -> vec3f { return vec3f(0., 0., 1.); }
fn vanCoat(local: vec3f, geo: vec3f, view: vec3f, m: u32, marks: u32, px: f32, a: f32, b: f32, c: f32) -> Finish {
  var f: Finish;
  f.normal = geo; f.base = vec3f(.5); f.emit = vec3f(0.); f.spec = vec3f(.5); f.rough = .5;
  return f;
}
fn waySheet(wear: u32) -> bool { return wear != 0u; }
fn project(p: vec3f, cam: Camera) -> vec4f {
  let c = cam.matrix * vec4f(p, 1.);
  let ndc = c.xyz / max(1e-5, abs(c.w));
  return vec4f(ndc.x * .5 + .5, .5 - ndc.y * .5, ndc.z, c.w);
}
fn aerial(rgb: vec3f, at: vec3f) -> vec3f {
  let fogDelta = at - camera.at;
  let fogDist = length(fogDelta);
  let safeDist = select(0.0, min(fogDist, 2500.0), fogDist >= 0.0 && fogDist < 1e6);
  if (safeDist <= 28.0) { return rgb; }
  let fogViewDir = fogDelta / fogDist;
  let sunRaw = cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0);
  let sunRawLen = length(sunRaw);
  let fogSunDir = select(vec3f(0.45, 0.82, -0.35), sunRaw / sunRawLen, sunRawLen > 1e-4 && sunRawLen < 1e4);
  let dark = clamp(select(0.0, nightfall(), nightfall() >= 0.0 && nightfall() <= 1e4), 0.0, 1.0);
  let cover = clamp(max(cloudCover(), select(0.0, camera.service.y, camera.service.y >= 0.0 && camera.service.y <= 1e4)), 0.0, 1.0);
  let hFall = 0.024;
  let camY = select(0.0, clamp(camera.at.y, -6.0, 300.0), camera.at.y >= -1e5 && camera.at.y <= 1e5);
  let atY = select(0.0, clamp(at.y, -6.0, 300.0), at.y >= -1e5 && at.y <= 1e5);
  let h0 = camY * hFall;
  let h1 = atY * hFall;
  let dh = h1 - h0;
  let avgH = select((exp(-h0) - exp(-h1)) / dh, exp(-0.5 * (h0 + h1)), abs(dh) < 1e-4);
  let heightScale = 0.22 + 0.92 * clamp(avgH, 0.0, 1.25);
  let density = mix(0.0015, 0.0030, cover) * mix(1.0, 0.78, dark);
  let haze = clamp((1.0 - exp(-max(0.0, safeDist - 28.0) * density * heightScale)) * mix(0.66, 0.80, cover), 0.0, 0.85);
  let fogSunCos = clamp(dot(fogViewDir, fogSunDir), 0.0, 1.0);
  let fogLowSun = (1.0 - smoothstep(0.14, 0.58, fogSunDir.y)) * (1.0 - dark) * (1.0 - cover * 0.82);
  let clearFog = mix(vec3f(0.46, 0.62, 0.82), vec3f(0.84, 0.54, 0.32), fogLowSun * 0.80);
  let sunTint = mix(vec3f(0.75, 0.66, 0.50), vec3f(0.95, 0.58, 0.28), fogLowSun);
  let sunScatter = sunTint * (0.18 * pow(fogSunCos, 2.0) + 0.28 * pow(fogSunCos, 6.0)) * (1.0 - dark * 0.94) * (1.0 - cover * 0.82);
  let dayFog = mix(clearFog + sunScatter, vec3f(0.26, 0.31, 0.38), cover * 0.85);
  let nightFog = vec3f(0.024, 0.036, 0.062) + vec3f(0.04, 0.06, 0.11) * pow(fogSunCos, 4.0) * 0.22 * (1.0 - cover * 0.75);
  let fogCol = mix(dayFog, nightFog, dark);
  return mix(rgb, fogCol, haze);
}
fn cityLightOrigin() -> vec3f { return vec3f(0.); }
fn localLighting(p: vec3f, n: vec3f) -> vec3f {
  if (dynLights.cfg.z < 0.5) { return vec3f(0.0); }
  let origin = cityFxWeather[91].xyz;
  let q = p - origin;
  let st = (q.xz + clamp(q.xz, vec2f(-32.0), vec2f(32.0))) * 0.25;
  let y = q.y * mix(0.5, 0.25, cityFxWeather[0].w);
  let k = vec3i(floor(vec3f(st.x, y, st.y))) + vec3i(24, 0, 24);
  if (any(k < vec3i(0)) || any(k >= vec3i(48, 16, 48))) { return vec3f(0.0); }
  let base = u32(k.x + 48 * k.z + 2304 * k.y) * 6u;
  var incoming = vec3f(0.0);
  for (var j: u32 = 0u; j < 6u; j = j + 1u) {
    let lamp = cityLights[base + j];
    if (lamp.w == 0.0) { break; }
    let v = lamp.xyz - p;
    let r2 = dot(v, v);
    let blue = lamp.w < 0.0;
    let range = select(19.36, 35.7, blue);
    if (!(r2 < range)) { continue; }
    let incidence = dot(n, v * inverseSqrt(0.0001 + r2));
    let toward = mix(0.15, 1.0, max(0.0, incidence));
    let shell = 1.0 - smoothstep(range * 0.312, range, r2);
    let gain = abs(lamp.w) * toward * shell / (1.0 + r2 * 0.35);
    let hue = select(vec3f(1.42, 0.79, 0.34), vec3f(0.78, 1.06, 1.28), blue);
    incoming += gain * hue;
  }
  return mix(0.16, 1.45, nightfall()) * incoming;
}
fn fieldPoint(p: vec3f) -> vec3f { return p; }
fn twigSite(axis: SprayAxis, uv: vec2f) -> vec3f { return axis.mid + axis.along * axis.len * uv.x; }
fn sprayAxis(pack: vec4u, grows: u32, size: f32) -> SprayAxis { return SprayAxis(vec3f(0.), vec3f(0.), vec3f(1.,0.,0.), vec3f(0.,1.,0.), vec3f(0.,0.,1.), 1., vec2f(0.), 0.); }
fn counts_u32() -> vec4u { return vec4u(0u); }

// Additional storage bindings (group 1, bindings 28+)
@group(1) @binding(28) var<storage, read> skinSeen: array<u32>;
@group(1) @binding(29) var<storage, read> pedestrianFrames: array<mat4x4f>;
@group(1) @binding(30) var<storage, read> fieldAction: array<vec4f>;
@group(1) @binding(31) var<storage, read> foldBasis: array<vec4f>;
// Additional texture/sampler bindings (group 2, bindings 15+)
@group(2) @binding(15) var crewTextile: texture_2d_array<f32>;
@group(2) @binding(16) var crewDetail: texture_2d<f32>;
@group(2) @binding(17) var repeatSampler: sampler;

// mainCamera is textually replaced by `camera` in preprocess().

// coverage.js:314 — pixelRay
fn pixelRay(px: vec2f) -> vec3f {
  let size = eyePixels();
  let tall = tan(camera.fov * .5);
  let at = ((px - eyeCorner(px.x)) / size * 2. - 1.) * vec2f(tall * size.x / size.y, -tall);
  return camera.forward + camera.right * at.x + camera.up * at.y;
}

// coverage.js:308 — eyeCorner (stereo split)
fn eyeCorner(x: f32) -> vec2f {
  let full = f32(textureDimensions(cityKeyDepth).x);
  let split = ceil(full * .5);
  return vec2f(select(0., split, full > eyePixels().x * 1.5 && x >= split), 0.);
}

// coverage.js:321 — keptRange
fn keptRange(px: vec2i) -> f32 {
  let a = camera.matrix * vec4f(camera.at, 1.);
  let b = camera.matrix * vec4f(camera.forward, 0.);
  let d = textureLoad(cityKeyDepth, px, 0);
  return (a.z - d * a.w) / (d * b.w - b.z);
}

// coverage.js:1034 — skinFirst
fn skinFirst(which: u32) -> u32 { return select(0u, 3u + which, which > 0u) * seenTotal[45]; }

// fronds.js:47 — shootCount
fn shootCount(w: u32) -> u32 {
  if ((w & 0x60000080u) == 0x60000080u) { return 3u; }
  let shoot = (w >> 21u) & 255u;
  let rank = (w >> 29u) & 3u;
  let habit = ((shoot * 89u) ^ (shoot >> 2u)) & 7u;
  let pairs = 1u + rank + (habit >> 2u) + select(0u, 1u, shoot >= 160u);
  return select(10u, min(10u, pairs * 2u), (w & 128u) != 0u);
}

// fronds.js:293 — sprayCorner
// @opt Spray
struct Spray { at: vec3f, uv: vec2f, baseG: vec3f, gradeG: vec2f }
// @endopt
// @opt sprayCorner
fn sprayCorner(pack: vec4u, twig: u32, grows: u32, corner: u32, size: f32) -> Spray {
  let frame = sprayFrame(pack, twig, grows, size);
  let uv = leafUV(corner, frame.axis.grade.x);
  return Spray(sprayAt(frame, uv), uv, frame.baseG, frame.axis.grade);
}
// @endopt

// sketchCoach.js:12 — quickCoach
fn quickCoach(w: u32) -> bool {
  if ((w & 128u) == 0u) { return false; }
  let m = w & 127u;
  let sheet = (w >> 21u) & 31u;
  if (m != 15u && m != 6u && m != 7u && m != 25u && m != 26u && vanStock(w >> 21u)) { return true; }
  return sheet > 0u && sheet < 29u && m != 6u && m != 7u && m != 15u && m != 25u && m != 26u &&
         !(sheet < 8u && m == 11u) && !(sheet == 28u && (m == 18u || m == 46u)) &&
         !(sheet == 26u && (m == 11u || m == 29u || m == 36u));
}

// vanFinish.js:7 — vanStock
fn vanStock(key: u32) -> bool {
  let slot = (key >> 5u) & 31u;
  return (key & 31u) == 29u && slot > 0u && slot <= 24u;
}

// launcher.js:136 — equipmentPoint
fn equipmentPoint(offset: vec3f, scale: f32) -> vec3f {
  let depth = max(0., dot(offset, camera.forward));
  return camera.at + offset * min(scale, .218 / (.156 + depth));
}

// coverage.js:246-247 — mirror storage arrays (read-only in render stages)
@group(1) @binding(26) var<storage, read> mirrorFound: array<u32>;
@group(1) @binding(27) var<storage, read> mirrorSprays: array<u32>;

// stubs for things the engine's figure.js template injects
fn crowd_row(k: Thing) -> u32 { return 0u; }
fn company_row(k: Thing) -> u32 { return 0u; }
fn walkerShade_row(k: Thing) -> u32 { return 0u; }

// stubs for fixtureStock / clothProfile / sprayFrame / leafUV / sprayAt
fn fixtureStock(wear: u32) -> bool { return wear != 0u; }
fn clothProfile(w: u32) -> u32 { return 0u; }
// @opt SprayAxis
struct SprayAxis { mid: vec3f, base: vec3f, along: vec3f, wide: vec3f, bend: vec3f, len: f32, grade: vec2f, dark: f32 }
// @endopt
// @opt SprayFrame
struct SprayFrame { axis: SprayAxis, id: u32, wave: f32, flex: vec3f, baseG: vec3f }
// @endopt
// @opt sprayFrame
fn sprayFrame(pack: vec4u, twig: u32, grows: u32, size: f32) -> SprayFrame {
  var f: SprayFrame;
  f.axis = SprayAxis(vec3f(0.), vec3f(0.), vec3f(1.,0.,0.), vec3f(0.,1.,0.), vec3f(0.,0.,1.), 1., vec2f(0.), 0.);
  f.id = 0u; f.wave = 0.; f.flex = vec3f(0.); f.baseG = vec3f(0.);
  return f;
}
// @endopt
// @opt leafUV
fn leafUV(corner: u32, grade: f32) -> vec2f { return vec2f(0.); }
// @endopt
// @opt sprayAt
fn sprayAt(frame: SprayFrame, uv: vec2f) -> vec3f { return frame.axis.mid + frame.axis.along * frame.axis.len * uv.x; }
// @endopt


// mainCamera is the same uniform as camera (alias above).

// ═══════════════════════════════════════════════════════════════════════
// PATCH 3 — complete the surface the tree's 68 tools actually touch
// ═══════════════════════════════════════════════════════════════════════

// ---------------------------------------------------------------- extra textures & samplers
@group(2) @binding(18) var patinaMap: texture_2d_array<f32>;
@group(2) @binding(19) var southGlass: texture_2d<f32>;
@group(2) @binding(20) var westGlass: texture_2d<f32>;
@group(2) @binding(21) var vaporCorners: texture_3d<f32>;
@group(2) @binding(22) var vaporCorners_next: texture_storage_3d<rgba32float, write>;
@group(2) @binding(23) var foldView: texture_2d<f32>;
@group(2) @binding(24) var districtDepth: texture_depth_2d;
@group(2) @binding(25) var districtStir: texture_depth_2d;
@group(2) @binding(26) var stirDepth: texture_depth_2d;
@group(2) @binding(27) var linearSampler: sampler;
@group(2) @binding(28) var shadowSampler: sampler_comparison;
@group(2) @binding(29) var oldTownShirt:  texture_2d<f32>;
@group(2) @binding(30) var oldTownDenim:  texture_2d<f32>;
@group(2) @binding(31) var fallenFace:    texture_2d_array<f32>;
@group(1) @binding(32) var<storage, read> stillPool: array<vec4f>;
struct StillPool { space: u32, _pad0: u32, _pad1: u32, _pad2: u32 }
@group(0) @binding(3) var<uniform> stillPoolState: StillPool;

// ---------------------------------------------------------------- extra structs
struct StreetCourse { markings: vec4f, aggregate: f32 }
struct SailPaver { color: vec3f, rough: f32, alloy: f32 }
struct BlockCorner { at: vec3f, n: vec3f, local: vec3f, axis: u32, mat: u32 }

// ---------------------------------------------------------------- noise (look.js)
fn cloudN(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let a = f * f * (3. - 2. * f);
  let scale = vec3f(.1031, .1030, .0973);
  let lo = fract(i.xyx * scale); let hi = fract((i + 1.).xyx * scale);
  let u = lo.yzx + 33.33; let v = hi.yzx + 33.33;
  let shift = vec4f(dot(lo, u), dot(vec3f(hi.x, lo.y, hi.z), vec3f(u.x, v.yz)),
                    dot(vec3f(lo.x, hi.y, lo.z), vec3f(v.x, u.yz)), dot(hi, v));
  let x = vec2f(lo.x, hi.x).xyxy + shift; let y = vec2f(lo.y, hi.y).xxyy + shift;
  let z = vec2f(lo.z, hi.z).xyxy + shift;
  let h = fract((x + y) * z);
  return mix(mix(h.x, h.y, a.x), mix(h.z, h.w, a.x), a.y);
}

// ---------------------------------------------------------------- look.js
fn skyWash(dir: vec3f) -> vec3f {
  let h = clamp(dir.y * 1.15, 0.0, 1.0);
  let day = mix(vec3f(0.62, 0.75, 0.88), vec3f(0.18, 0.38, 0.72), pow(h, 0.65));
  let night = mix(vec3f(0.05, 0.08, 0.14), vec3f(0.015, 0.03, 0.07), h);
  return mix(day, night, nightfall());
}
fn daylightIrradiance(n: vec3f) -> vec3f {
  let up = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
  let day = mix(vec3f(0.28, 0.25, 0.22), vec3f(0.48, 0.60, 0.78), up);
  let night = mix(vec3f(0.03, 0.04, 0.07), vec3f(0.06, 0.10, 0.18), up);
  return mix(day, night, nightfall());
}
fn districtSun(p: vec3f, n: vec3f) -> f32 { return sunlit(p, n); }
fn stormMirror(r: vec3f) -> vec3f { return skyWash(r); }

// ---------------------------------------------------------------- weather.js
fn cloudCover() -> f32 { return 0.; }
fn zombieNight() -> bool { return false; }
fn downpour() -> f32 { return 0.; }
fn wetFilm() -> f32 { return 0.; }
fn lightningFlash() -> f32 { return 0.; }
fn stormTime() -> f32 { return 0.; }
fn coastGold() -> f32 { return 0.; }
fn citySky() -> f32 { return 1.; }
fn aces(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}
fn exposedToSky(p: vec3f) -> f32 { return 1.; }
fn rainStrike(cell: vec2f, cycle: f32) -> vec3f { return vec3f(0.); }

// ---------------------------------------------------------------- stone.js
fn towerPaint(at: vec3f, nx: vec3f, key: u32, entry: vec4u, light: vec3f) -> vec3f { return vec3f(.5); }
fn stonePaint(at: vec3f, nx: vec3f, base: vec3f, key: u32, entry: vec4u, id: u32, light: vec3f) -> vec3f { return vec3f(.5); }
fn stockPaint(at: vec3f, base: vec3f, key: u32, entry: vec4u, id: u32, light: vec3f) -> vec3f { return vec3f(.5); }
fn stoneWear(key: u32, w: u32, id: u32) -> u32 { return w >> 21u; }
// @opt airframePad
const airframePad: vec3f = vec3f(0.);
// @endopt

// ---------------------------------------------------------------- finish.js
fn fixtureCoat(p: vec3f, n: vec3f, m: u32, key: u32, px: f32, night: f32) -> Finish {
  var f: Finish;
  f.normal = n; f.base = vec3f(.5); f.emit = vec3f(0.); f.spec = vec3f(.5); f.rough = .5;
  return f;
}
fn hullTangent(q: vec3f) -> vec3f { return vec3f(1., 0., 0.); }
fn coachRoofNormal(q: vec3f, fit: vec4f, ends: vec4f) -> vec3f { return vec3f(0., 1., 0.); }
fn surfaceVector(n: vec3f, frame: vec4f, id: u32) -> vec3f { return n; }
fn patternPoint(local: vec3f, frame: vec4f) -> vec3f { return local; }
fn miamiOpen(fit: vec4f, rim: vec4f) -> bool { return false; }
fn flightNormal(n: vec3f, id: u32) -> vec3f { return n; }
fn panePoint(q: vec3f, style: u32, dims: vec4f, ends: vec4f, rim: vec4f) -> vec3f { return q; }
fn formVector(n: vec3f, frame: vec4f) -> vec3f { return n; }
fn coachAxis(n: vec3f, eye: vec3f, nv: f32) -> f32 { return 0.; }
fn coachEye(view: vec3f, frame: vec4f, id: u32) -> vec3f { return vec3f(0.); }
fn coachGlare(n: vec3f, eye: vec3f, nv: f32) -> f32 { return 0.; }
fn coachRoof(x: f32, z: f32, fit: vec4f, ends: vec4f) -> f32 { return 0.; }
fn localReflection(at: vec3f, n: vec3f, r: vec3f, rough: f32) -> vec3f { return vec3f(.5); }

// ---------------------------------------------------------------- surfaces.js
fn grainAt(uv: vec2f, freq: f32, px: f32) -> f32 { return 0.; }
fn hotelTerrazzo(m: u32, finish: u32) -> bool { return false; }
fn atlanticCourse(p: vec2f, g: f32, broad: f32, grit: f32, px: f32, foot: vec2f) -> StreetCourse {
  var s: StreetCourse; s.markings = vec4f(0.); s.aggregate = 0.; return s;
}
fn atlanticRain(lane: vec4f, gutter: f32, broad: f32, g: f32, grit: f32) -> f32 { return 0.; }
fn atlanticSurvey(uv: vec2f, road: bool) -> vec2f { return uv; }
fn atlanticKerb(base: vec3f, q: vec3f, axis: u32, foot: vec2f, g: f32, grit: f32, chip: f32) -> vec3f { return base; }
fn atlanticQuickFilm(lit: vec3f, q: vec3f, film: f32, grit: f32) -> vec3f { return lit; }
fn avenueFace(q: vec3f, axis: u32) -> bool { return false; }
fn avenueIron(base: vec3f, q: vec2f, foot: vec2f, grit: f32) -> vec3f { return base; }
fn avenuePaint(course: StreetCourse, broad: f32, scatter: f32, split: f32, px: f32) -> vec4f { return vec4f(0.); }
fn boulevard(p: vec2f, foot: vec2f, g: f32, broad: f32) -> StreetCourse {
  var s: StreetCourse; s.markings = vec4f(0.); s.aggregate = 0.; return s;
}
fn palmBarkCoast(q: vec3f, px: f32) -> vec3f { return vec3f(.5); }
fn outerStrip(q: vec3f) -> bool { return false; }
fn hotelGlass(q: vec3f, m: u32) -> u32 { return 0u; }
fn hotelGlow(lens: u32, n: vec3f, px: f32, night: f32, z: f32) -> vec3f { return vec3f(0.); }
fn hotelPowered(p: vec3f, marks: u32) -> bool { return false; }
fn sailFloor(q: vec3f, axis: u32, m: u32) -> bool { return false; }
fn sailInlay(at: vec2f, foot: vec2f, bridge: bool, stone: vec3f, grain: f32) -> SailPaver {
  var s: SailPaver; s.color = vec3f(.5); s.rough = .5; s.alloy = 0.; return s;
}
fn saltCanvas(m: u32, tone: vec3f, joint: f32, nap: f32) -> vec3f { return tone; }
fn saltWash(dye: vec3f, swatch: u32) -> vec3f { return dye; }
fn promenadePigment(m: u32) -> vec3f { return vec3f(.5); }
fn promenadeRender(q: vec3f, m: u32) -> bool { return false; }
fn oceanAlloy(sash: bool) -> vec3f { return vec3f(.5); }
fn oceanProfile(q: vec3f, face: vec3f) -> vec3f { return face; }
fn oceanSash(q: vec3f) -> bool { return false; }
fn stripEnamel(z: f32, edge: bool) -> vec3f { return vec3f(.5); }
fn stripPiece(q: vec3f, marks: u32) -> bool { return false; }
fn stripedCloth(q: vec3f, m: u32, tone: vec3f, swatch: u32, px: f32, g: f32, small: f32) -> vec4f { return vec4f(tone, 1.); }
fn resortWeave(marks: u32) -> bool { return false; }
fn signalColour(m: u32, marks: u32, h: f32) -> vec3f { return vec3f(.5); }
fn gardenPaint(swatch: u32) -> vec3f { return vec3f(.5); }
fn linenDye(q: vec3f, m: u32, tone: vec3f, px: f32, joint: f32, nap: f32) -> vec4f { return vec4f(tone, 1.); }
fn linenFace(part: u32, normal: vec3f, fold: f32) -> vec3f { return vec3f(.5); }
fn leafFall(base: vec3f, wear: vec4f, amount: f32) -> vec3f { return base; }
fn roadRepair(q: vec2f, foot: vec2f, g: f32, grit: f32) -> vec2f { return q; }
fn streetGrain(uv: vec2f, px: f32) -> vec4f { return vec4f(0.); }
fn streetVerge(q: vec2f) -> f32 { return 0.; }
fn walkPour(q: vec3f, foot: vec2f, granite: bool, brief: bool, fines: f32) -> vec4f { return vec4f(0.); }
fn laidStripe(q: vec3f, axis: u32, yellow: bool, px: f32, broad: f32, g: f32, detail: f32) -> vec4f { return vec4f(0.); }
fn curbSediment(verge: f32, gutter: f32, g: f32, grit: f32, px: f32) -> f32 { return 0.; }
fn course(uv: vec2f, w: f32, h: f32, stagger: f32, mortar: f32, px: f32) -> vec3f { return vec3f(.5); }
fn produceCover(p: vec3f, avenue: bool) -> f32 { return 0.; }
fn wetRoadSample(p: vec3f, dir: vec3f, blur: f32) -> vec4f { return vec4f(0.); }

// ---------------------------------------------------------------- stage.js
fn coastPalmEnds(lo: vec3f, hi: vec3f, key: u32) -> mat2x4f { return mat2x4f(vec4f(0.), vec4f(0.)); }
fn clothTag(w: u32) -> u32 { return 0u; }
fn faceAt(words: vec4u, index: u32, pose: mat4x4f, posed: bool) -> BlockCorner {
  let ends = gridEnds(words.xyz);
  let lo = ends[0];
  let hi = ends[1];
  let ax = index / 6u;
  let uv = array<u32, 6>(0u, 1u, 2u, 2u, 1u, 3u)[index % 6u];
  let basis = array<vec3f, 3>(vec3f(1., 0., 0.), vec3f(0., 1., 0.), vec3f(0., 0., 1.));
  let un = basis[ax];
  let ua = basis[(ax + 1u) % 3u];
  let ub = basis[(ax + 2u) % 3u];
  var normal = un;
  var center = (lo + hi) * .5;
  if (posed) {
    normal = (pose * vec4f(normal, 0.)).xyz;
    center = (pose * vec4f(center, 1.)).xyz;
  }
  let toward = select(camera.at - center, -camera.forward, camera.fov == 0.);
  let sign = select(0., 1., dot(toward, normal) > 0.);
  let u = un * sign + ua * f32(uv & 1u) + ub * f32(uv >> 1u);
  let p = select(lo, hi, u > vec3f(.5));
  var pt = p;
  if (posed) { pt = (pose * vec4f(p, 1.)).xyz; }
  return BlockCorner(pt, normal * (sign * 2. - 1.), p, ax, words.w & 127u);
}

// ---------------------------------------------------------------- indirect.js
fn bouncedLight(field: vec4f, n: vec3f) -> vec3f { return vec3f(.5); }
fn gatheredSky(p: vec3f, n: vec3f) -> vec4f { return vec4f(.5, .6, .7, 1.); }
fn probeCorner() -> vec3f { return vec3f(0.); }
fn probeSpan() -> vec3f { return vec3f(0.); }

// ---------------------------------------------------------------- air.js
fn airborneShade(p: vec3f) -> f32 { return 0.; }
fn powderAt(p: vec3f) -> f32 { return 0.; }

// ---------------------------------------------------------------- silver.js
fn silverLookup(dir: vec3f, mask: u32) -> vec4f { return vec4f(.5); }

// ---------------------------------------------------------------- bursts.js
fn firelight(p: vec3f, n: vec3f) -> vec3f {
  if (dynLights.cfg.z < 0.5) { return vec3f(0.0); }
  let count = min(24u, u32(max(0.0, dynLights.cfg.x)));
  var acc = vec3f(0.0);
  for (var i: u32 = 0u; i < count; i = i + 1u) {
    let L = dynLights.lights[i];
    let toL = L.posRadius.xyz - p;
    let d = length(toL);
    let r = max(0.5, L.posRadius.w);
    if (!(d < r)) { continue; }
    let ldir = toL / max(d, 0.001);
    let nd = max(0.20, dot(n, ldir));
    let fall = clamp(1.0 - d / r, 0.0, 1.0);
    let att = (fall * fall) / (1.0 + 0.010 * d * d);
    var spot = 1.0;
    if (L.dirCone.w > -0.5) {
      let dl = length(L.dirCone.xyz);
      if (dl > 1e-4) {
        let c = dot(-ldir, L.dirCone.xyz / dl);
        spot = smoothstep(L.dirCone.w, min(0.999, L.dirCone.w + 0.18), c);
      }
    }
    acc += L.colorInt.rgb * L.colorInt.w * att * spot * nd;
  }
  return acc;
}
fn parasolDye(m: u32) -> vec3f { return vec3f(.5); }
fn cityFxAir(p: vec3f) -> vec3f { return vec3f(.5); }
@group(1) @binding(33) var<storage, read> cityLights: array<vec4f>;
@group(1) @binding(34) var<storage, read> paneSeen: array<u32>;
@group(1) @binding(35) var<storage, read> cityFxForms: array<vec4f>;
@group(1) @binding(36) var<storage, read> rayShift: array<vec4f>;
@group(1) @binding(37) var<storage, read> odFrames: array<vec4f>;

// ---------------------------------------------------------------- sketchCoach.js
fn quickClearcoat(p: vec3f, view: vec3f, skin: Finish, gain: vec3f, sun: f32, m: u32) -> vec3f { return vec3f(.5); }

// ---------------------------------------------------------------- lyricPress.js
fn lyricPaper(q: vec3f, axis: u32) -> bool { return false; }
fn lyricInk(q: vec3f, px: f32) -> vec3f { return vec3f(.5); }

// ---------------------------------------------------------------- vanLoad.js
fn loadedTread(p: vec3f) -> f32 { return 0.; }

// ---------------------------------------------------------------- beams.js
fn passingLight(p: vec3f, n: vec3f, viewRay: vec3f, base: vec3f, gloss: f32, water: f32, air: bool) -> vec3f { return vec3f(0.); }

// ---------------------------------------------------------------- seaway.js
fn seaGGX(n: vec3f, v: vec3f, l: vec3f, nv: f32, nl: f32, alpha: f32) -> f32 { return 0.; }
fn seaGrain(p: vec2f) -> f32 { return 0.; }
fn seaSchlick(cosine: f32) -> f32 { return cosine; }
fn seaTransmission(metres: f32) -> vec3f { return vec3f(.5); }

// ---------------------------------------------------------------- roofline.js
fn skylineRay(p: vec3f, n: vec3f, dir: vec3f) -> vec4f { return vec4f(0.); }

// ---------------------------------------------------------------- optics.js
fn ownedPixel(at: vec3f, body: u32) -> vec4f { return vec4f(0.); }

// ---------------------------------------------------------------- engine builtins
// These are injected by the engine's preprocessor; no tool defines them.
fn wayColour(q: vec3f, axis: u32, wear: u32, span: f32) -> vec3f { return vec3f(.5); }
fn company_plain(k: Thing) -> u32 { return 0u; }
fn walkerShade_whole(k: Thing) -> f32 { return 0.; }
fn scree_start(k: Thing) -> u32 { return 0u; }
fn fronds_start(t: Thing) -> u32 { return 0u; }
fn fronds_sprays(t: Thing) -> u32 { return 0u; }
fn flow_front(t: Thing) -> u32 { return hostLens.sprayRows; }
fn kitSurface(at: vec3f, n: vec3f, q: vec3f, dye: u32, wire: vec2f, px: f32, glow: vec3f) -> vec4f { return vec4f(.5); }
fn biscayneNorth(q: vec3f, uv: vec2f, bay: vec4f, n: vec3f, light: vec3f, pigment: vec3f, kind: u32, px: f32, grazing: f32, view: vec3f) -> vec3f { return pigment * light; }
fn biscaynePaint(kind: u32) -> vec3f { return vec3f(.5); }
fn miamiLamp(q: vec3f, n: vec3f, eye: vec3f, night: f32, px: f32, live: bool) -> Finish {
  var f: Finish;
  f.normal = n; f.base = vec3f(.5); f.emit = vec3f(0.); f.spec = vec3f(.5); f.rough = .5;
  return f;
}
fn burstLight(p: vec3f, n: vec3f, ray: vec3f, base: vec3f, specular: vec3f, roughness: f32, film: f32) -> vec3f { return vec3f(0.); }
fn tubeMaterial(q: vec3f, N: vec3f, at: vec3f, props: vec3f, muzzle: f32) -> vec3f { return vec3f(.4); }
fn highriseFrom(q: vec3f, axis: u32, m: u32, n: vec3f, bay: vec4f, light: vec3f, observer: vec3f) -> vec3f {
  let dark = nightfall();
  let viewDir = normalize(observer - q);
  let ndv = clamp(dot(n, viewDir), 0.0, 1.0);
  if (axis == 1u) {
    // Roof slab / penthouse trim
    let roofTint = mix(vec3f(0.42, 0.44, 0.47), vec3f(0.28, 0.30, 0.34), f32(m & 3u) * 0.33);
    return roofTint * (light + vec3f(0.18, 0.20, 0.24) * (1.0 - dark));
  }
  let u = select(q.x, q.z, axis == 0u);
  let v = q.y;
  let floorH = 3.6;
  let bayW = 2.8;
  let fy = fract(v / floorH);
  let fx = fract(u / bayW);
  let floorIdx = floor(v / floorH);
  let bayIdx = floor(u / bayW);
  let isSpandrel = fy < 0.26 || fy > 0.94;
  let isMullion = fx < 0.09 || fx > 0.91;
  let seed = vec2f(bayIdx + f32(m) * 17.0, floorIdx + f32(axis) * 11.0);
  let h1 = cityFxHash(seed);
  let h2 = cityFxHash(seed + vec2f(31.7, 13.1));
  // Architectural mullion/spandrel tone
  let frameCol = mix(vec3f(0.32, 0.35, 0.40), vec3f(0.48, 0.46, 0.43), f32((m >> 1u) & 1u));
  if (isSpandrel || isMullion) {
    return frameCol * (light + vec3f(0.14, 0.16, 0.20) * (1.0 - dark));
  }
  // Curtain-wall glass pane: sky reflection + sun glint in daylight, lit office interiors at night
  let refl = skyWash(reflect(-viewDir, n));
  let fres = 0.12 + 0.72 * pow(1.0 - ndv, 3.2);
  let glassTint = mix(vec3f(0.14, 0.24, 0.34), vec3f(0.20, 0.30, 0.36), h1);
  let sunSpec = pow(max(0.0, dot(reflect(-viewDir, n), normalize(cityFxSun[0].xyz))), 48.0) * sunlightPower() * (1.0 - dark) * 0.85;
  var col = mix(glassTint * (light * 0.85 + vec3f(0.16, 0.20, 0.26)), refl, fres * 0.78) + vec3f(1.0, 0.94, 0.84) * sunSpec;
  // Nighttime lit office bays (clustered warm/cool bands)
  let bandLit = step(0.42, cityFxHash(vec2f(floor(bayIdx * 0.25), floorIdx + f32(m) * 7.0)));
  let lit = bandLit * step(0.32, h2) * dark;
  let winCol = mix(vec3f(1.05, 0.78, 0.44), vec3f(0.68, 0.86, 1.05), step(0.72, h1));
  col += winCol * lit * (0.65 + 0.35 * (1.0 - abs(fy - 0.6) * 2.0));
  return col;
}
fn cusp(tan: f32) -> f32 { return 0.; }
// arrayLength is a WGSL builtin — no stub needed.
fn lightBank(group: vec3u) -> vec4f { return vec4f(0.); }
fn studioGroup(at: vec3f) -> vec3u { return vec3u(0u); }
fn tubeInk(d: f32, aa: f32) -> f32 { return 1. - smoothstep(-aa, aa, d); }
fn silverTrace(p: vec3f, r: vec3f, rough: f32) -> vec4f {
  let sky = skyWash(r);
  if (dynLights.cfg.y < 0.5) { return vec4f(sky, 1.0); }
  let cubeCol = textureSampleLevel(silverFace, linearSampler, r, 0.0).rgb;
  let hasEnv = step(1e-5, dot(cubeCol, cubeCol));
  let envCol = mix(sky, cubeCol, hasEnv * (1.0 - clamp(rough * 0.85, 0.0, 0.92)));
  return vec4f(envCol, 1.0);
}

// ---------------------------------------------------------------- finish.js & beams.js (sketchCoach)
// @opt LampOptics
struct LampOptics { coat: vec4f, mirror: vec4f, running: f32 }
// @endopt
fn miamiHub(q: vec3f, n: vec3f, axle: f32, aa: f32) -> Finish { var f: Finish; f.normal = n; f.base = vec3f(.5); f.emit = vec3f(0.); f.spec = vec3f(.5); f.rough = .5; return f; }
fn miamiHide(q: vec3f, n: vec3f, px: f32) -> Finish { var f: Finish; f.normal = n; f.base = vec3f(.5); f.emit = vec3f(0.); f.spec = vec3f(.5); f.rough = .5; return f; }
fn miamiMetal(n: vec3f, m: u32) -> Finish { var f: Finish; f.normal = n; f.base = vec3f(.5); f.emit = vec3f(0.); f.spec = vec3f(.5); f.rough = .5; return f; }
fn miamiEnamel(m: u32, y: f32) -> vec3f { return vec3f(.5); }
fn darkPanel(m: u32, marks: u32) -> bool { return false; }
fn skinSide(q: vec3f, dims: vec4f, rim: vec4f) -> vec3f { return vec3f(0., 0., 1.); }
fn doorCrown(q: vec3f) -> vec3f { return vec3f(0., 1., 0.); }
fn patrolDoor(q: vec3f, side: f32, px: f32) -> vec3f { return vec3f(.5); }
fn pressLine(d: f32, w: f32, a: f32) -> f32 { return 0.; }
fn cubeTerm(t: f32) -> f32 { return t * t * t; }
fn hoodSlope(v: f32) -> f32 { return 0.; }
fn wheelPhase(frame: vec4f, id: u32, axle: f32, lateral: f32) -> vec2f { return vec2f(0.); }
fn carType(p: vec2f, h: f32, px: f32, badge: bool, slot: u32, cab: bool, estate: bool) -> f32 { return 0.; }
fn miamiPlate(uv: vec2f, ink: f32, px: f32) -> vec3f { return vec3f(.8); }
fn windshield(q: vec3f, sheet: u32, fit: vec4f, ends: vec4f, rim: vec4f) -> Glaze { return Glaze(vec3f(0., 0., 1.), vec2f(0.)); }
fn airSlot(q: vec3f, a: f32) -> vec2f { return vec2f(0.); }
fn grilleBars(q: vec3f, eye: vec3f, a: f32) -> vec3f { return vec3f(0.); }
fn taxiGrille(z: f32) -> vec2f { return vec2f(.54, .69); }
fn lampCup(q: vec3f, start: f32, width: f32, taxi: bool, frame: vec4f, id: u32, view: vec3f, a: f32, night: f32, broken: bool) -> LampOptics {
  return LampOptics(vec4f(.5), vec4f(.5), 0.);
}
fn frontLampEdge(z: f32, w: f32, sill: f32) -> vec2f { return vec2f(0.); }
fn taxiLens(z: f32) -> vec2f { return vec2f(0.); }
fn markerLens(q: vec3f, w: f32, view: vec3f, frame: vec4f, id: u32, a: f32, taxi: bool) -> mat2x4f { return mat2x4f(vec4f(0.), vec4f(0.)); }
fn parkedLight(sheet: u32, index: u32) -> vec3f { return vec3f(0.); }
fn rearLens(q: vec3f, n: vec3f, view: vec3f, w: f32, left: f32, a: f32, reverse: bool) -> vec4f { return vec4f(0.); }
fn stopPower(index: u32) -> f32 { return 0.; }
fn miamiWhitewall(q: vec3f, axle: f32, width: f32, px: f32) -> f32 { return 0.; }
fn bodyReflection(base: vec3f, street: vec3f, f: vec3f, n: vec3f, r: vec3f, nv: f32, rough: f32, yellow: bool, night: f32) -> vec3f { return base; }
fn panelFinish(n: vec3f, stock: vec3f, marks: u32, m: u32) -> vec3f { return n; }
fn bodyPanel(wear: u32) -> bool { return wear != 0u; }

// ---------------------------------------------------------------- dynamic scenery helpers (odHull, odSmoke, tideFalls, gulls, outbreak)
fn rainDice(id: u32) -> vec4f {
  var v = id * vec4u(3251u, 4871u, 12829u, 17011u) + vec4u(1393u, 79591u, 1963u, 3481u);
  v = (v ^ (v >> vec4u(16u))) * vec4u(0x7feb352du);
  v = (v ^ (v >> vec4u(15u))) * vec4u(0x846ca68bu);
  return vec4f((v ^ (v >> vec4u(16u))) & vec4u(16777215u)) * (1. / 16777216.);
}
fn plumeCorner(i: u32) -> vec2f {
  return array<vec2f, 6>(vec2f(-1., -.57736), vec2f(0., -1.15472), vec2f(-1., .57736),
    vec2f(1., -.57736), vec2f(0., 1.15472), vec2f(1., .57736))[i];
}
fn draftNoise(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let a = f * f * (3. - 2. * f);
  let cell = (vec2i(i) + vec2i(32)) & vec2i(63);
  let q = textureLoad(vaporCorners, vec3i(cell, 0), 0);
  return mix(mix(q.x, q.y, a.x), mix(q.z, q.w, a.x), a.y);
}
fn odWorldDir(d: vec3f, trim: vec3f) -> vec3f {
  let up = normalize(vec3f(trim.y, 1., -trim.z));
  let east = normalize(vec3f(1., -trim.y, 0.));
  return vec3f(dot(d, east), dot(d, up), dot(d, cross(east, up)));
}
fn obGlow() -> f32 { return 1. - smoothstep(.54, .86, nightfall()); }
fn obSolar() -> vec3f { return normalize(vec3f(.49, .145 - .29 * (1. - obGlow()), -.872)); }
fn obLunar() -> vec3f {
  let climb = smoothstep(.644, 1., nightfall());
  return normalize(vec3f(-.506, -.064 + .374 * climb, -.864));
}
fn obKeyLight() -> vec3f { return normalize(mix(obSolar(), obLunar(), smoothstep(.709, .845, nightfall()))); }
fn odLagoonSky(direction: vec3f, lod: f32) -> vec3f {
  let d = vec3f(direction.x, abs(direction.y), direction.z);
  let sun = clamp(dot(d, normalize(vec3f(.58, .77, -.36))), 0., 1.);
  let air = 1. - exp(-d.y * 4.46);
  let day = mix(vec3f(.55, .78, 1.05), vec3f(.04, .22, .64), air) + vec3f(1.1, .76, .38) * pow(sun, 7.) * .35;
  let night = mix(vec3f(.04, .06, .12), vec3f(.01, .02, .05), air);
  return mix(day, night, nightfall());
}
fn odEveningSun(sink: f32) -> vec3f {
  let k = smoothstep(.1, 12., sink);
  return normalize(mix(vec3f(.58, .77, -.36), vec3f(-.197, .081, .977), k));
}
fn obShotLight(p: vec3f, n: vec3f) -> vec3f { return firelight(p, n); }
fn hash(i: u32, salt: u32) -> vec4f { return rainDice(i ^ salt); }
fn tideFalls_age(k: Thing) -> f32 { return camera.service.w; }
fn color_h(k: Thing) -> f32 { return k.local.z; }
fn at_x(k: Thing) -> f32 { return k.at.x; }
fn at_y(k: Thing) -> f32 { return k.at.y; }
fn at_z(k: Thing) -> f32 { return k.at.z; }

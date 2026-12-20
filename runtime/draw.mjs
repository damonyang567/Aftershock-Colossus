/**
 * draw.mjs — pipeline creation, bind groups, and the render pass.
 *
 * Parses the prelude's @group/@binding declarations and traces static usage
 * from each shader's entry points so every pipeline gets an exact explicit
 * GPUPipelineLayout and matching GPUBindGroups (never exceeding WebGPU's
 * per-stage storage buffer limits or mismatching layout:"auto").
 */
import { buildHeightFogWgsl } from "./render.mjs";
import { createLooseStorage } from "./colossus/looseStorage.mjs";
import { canopyRows, standingRows } from "./campus/spanBudget.mjs";
import { CITY_LIGHT_FLOATS } from "./colossus/ash.mjs";
import {cityNight,cloudLight} from "./colossus/sky.mjs";
import { harbourWGSL } from "./colossus/harbour.mjs";

/**
 * Generate seamless tileable 256x256x8 procedural HD PBR atlases:
 *   patinaMap: R = roughness variation, G = albedo patina/weathering, B = cavity/grit
 *   reliefMap: R = tangent normal dH/dx, G = tangent normal dH/dy, B = height
 * Layers 0..7 match Aftershock's material families:
 *   0 concrete pores, 1 weathered brick clay, 2 granite/limestone speckle,
 *   3 asphalt aggregate, 4 brushed steel scratches, 5 plaster/stucco,
 *   6 wood/bark fibers, 7 heavy rubble/roof gravel.
 */
function populatePbrAtlases(device, patinaTex, reliefTex) {
  const N = 512;
  const LAYERS = 8;
  const MIP_LEVELS = 10;
  // Fast deterministic tileable periodic value noise
  const hash = (ix, iy, p, seed) => {
    let x = ((ix % p) + p) % p;
    let y = ((iy % p) + p) % p;
    let h = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
    h = (h ^ (h >>> 13)) >>> 0;
    return (h & 65535) / 65535;
  };
  const vnoise = (u, v, p, seed) => {
    const fx = u * p, fy = v * p;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = hash(x0, y0, p, seed), b = hash(x0 + 1, y0, p, seed);
    const c = hash(x0, y0 + 1, p, seed), d = hash(x0 + 1, y0 + 1, p, seed);
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
  };
  const fbm = (u, v, baseP, seed, anisoX = 1, anisoY = 1) => {
    let val = 0, amp = 0.5, p = baseP;
    for (let o = 0; o < 4; o++) {
      val += amp * vnoise(u * anisoX, v * anisoY, p, seed + o * 31);
      p *= 2; amp *= 0.5;
    }
    return val;
  };

  const heightBuf = new Float32Array(N * N);
  const patinaPixels = new Uint8Array(N * N * 4);
  const reliefPixels = new Uint8Array(N * N * 4);

  for (let layer = 0; layer < LAYERS; layer++) {
    const seed = 101 + layer * 97;
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        let h = 0.5, pat = 0.5, rough = 0.5;
        if (layer === 0) {
          // Concrete pores & subtle trowel mottling
          const broad = fbm(u, v, 8, seed);
          const fine = vnoise(u, v, 64, seed + 7);
          const pit = fine < 0.14 ? (0.14 - fine) * 2.5 : 0;
          h = broad * 0.65 + fine * 0.35 - pit;
          pat = 0.48 + (broad - 0.5) * 0.55 - pit * 0.6;
          rough = 0.55 + (fine - 0.5) * 0.4;
        } else if (layer === 1) {
          // Weathered brick clay / terracotta grain
          const broad = fbm(u, v, 6, seed);
          const grit = fbm(u, v, 24, seed + 13);
          const streak = fbm(u, v, 4, seed + 59, 2, 1);
          h = broad * 0.4 + grit * 0.6;
          pat = 0.50 + (broad - 0.5) * 0.7 + (streak - 0.5) * 0.35;
          rough = 0.52 + (grit - 0.5) * 0.5;
        } else if (layer === 2) {
          // Granite / limestone mineral speckle
          const broad = fbm(u, v, 8, seed);
          const speck = hash(x, y, N, seed + 19);
          const crystal = speck > 0.86 ? 0.25 : speck < 0.12 ? -0.25 : 0;
          h = broad * 0.55 + vnoise(u, v, 48, seed + 5) * 0.45 + crystal * 0.3;
          pat = 0.52 + (broad - 0.5) * 0.4 + crystal * 0.55;
          rough = 0.5 + (speck - 0.5) * 0.45;
        } else if (layer === 3) {
          // Asphalt mineral aggregate & micro-pebbles
          const broad = fbm(u, v, 6, seed);
          const pebble = vnoise(u, v, 64, seed + 11);
          const glint = hash(x, y, N, seed + 29) > 0.92 ? 0.32 : 0;
          h = broad * 0.3 + pebble * 0.7;
          pat = 0.48 + (broad - 0.5) * 0.45 + (pebble - 0.5) * 0.45 + glint;
          rough = 0.65 + (pebble - 0.5) * 0.4 - glint * 0.5;
        } else if (layer === 4) {
          // Brushed steel / machined metal horizontal scratches
          const brush = fbm(u, v, 8, seed, 1, 8);
          const scratch = vnoise(u, v * 4, 32, seed + 17);
          h = 0.5 + (brush - 0.5) * 0.35 + (scratch - 0.5) * 0.25;
          pat = 0.52 + (brush - 0.5) * 0.42;
          rough = 0.45 + (scratch - 0.5) * 0.5;
        } else if (layer === 5) {
          // Stucco / plaster soft mottled patina
          const broad = fbm(u, v, 4, seed);
          const fine = fbm(u, v, 32, seed + 23);
          h = broad * 0.45 + fine * 0.55;
          pat = 0.50 + (broad - 0.5) * 0.55;
          rough = 0.55 + (fine - 0.5) * 0.35;
        } else if (layer === 6) {
          // Organic wood grain / bark fibers
          const warp = fbm(u, v, 4, seed) * 0.35;
          const rings = Math.sin((v * 14 + warp * 9) * Math.PI * 2) * 0.5 + 0.5;
          const fiber = fbm(u, v, 16, seed + 41, 1, 4);
          h = rings * 0.55 + fiber * 0.45;
          pat = 0.48 + (rings - 0.5) * 0.5 + (fiber - 0.5) * 0.35;
          rough = 0.55 + (1 - rings) * 0.25;
        } else {
          // Heavy gravel / rubble / roof tar
          const broad = fbm(u, v, 8, seed);
          const crag = fbm(u, v, 32, seed + 53);
          h = broad * 0.35 + crag * 0.65;
          pat = 0.46 + (broad - 0.5) * 0.65 + (crag - 0.5) * 0.45;
          rough = 0.72 + (crag - 0.5) * 0.4;
        }
        heightBuf[y * N + x] = h;
        const idx = (y * N + x) * 4;
        patinaPixels[idx + 0] = Math.max(0, Math.min(255, Math.round(rough * 255)));
        patinaPixels[idx + 1] = Math.max(0, Math.min(255, Math.round(pat * 255)));
        patinaPixels[idx + 2] = Math.max(0, Math.min(255, Math.round(h * 255)));
        patinaPixels[idx + 3] = 255;
      }
    }
    // Compute tangent-space normal map (dH/dx, dH/dy) from heightBuf
    const strength = layer === 4 ? 1.8 : 3.2;
    for (let y = 0; y < N; y++) {
      const ym = (y - 1 + N) & (N - 1), yp = (y + 1) & (N - 1);
      for (let x = 0; x < N; x++) {
        const xm = (x - 1 + N) & (N - 1), xp = (x + 1) & (N - 1);
        const dx = (heightBuf[y * N + xp] - heightBuf[y * N + xm]) * strength;
        const dy = (heightBuf[yp * N + x] - heightBuf[ym * N + x]) * strength;
        const inv = 1 / Math.hypot(dx, dy, 1);
        const nx = (-dx * inv) * 0.5 + 0.5;
        const ny = (-dy * inv) * 0.5 + 0.5;
        const idx = (y * N + x) * 4;
        reliefPixels[idx + 0] = Math.max(0, Math.min(255, Math.round(nx * 255)));
        reliefPixels[idx + 1] = Math.max(0, Math.min(255, Math.round(ny * 255)));
        reliefPixels[idx + 2] = Math.max(0, Math.min(255, Math.round(heightBuf[y * N + x] * 255)));
        reliefPixels[idx + 3] = 255;
      }
    }
    // Generate full 10-level mip chain (512 -> 1) for crisp close-up & shimmer-free distant PBR
    let curPat = patinaPixels;
    let curRel = reliefPixels;
    let curW = N;
    for (let mip = 0; mip < MIP_LEVELS; mip++) {
      device.queue.writeTexture(
        { texture: patinaTex, mipLevel: mip, origin: { x: 0, y: 0, z: layer } },
        curPat,
        { bytesPerRow: curW * 4, rowsPerImage: curW },
        { width: curW, height: curW, depthOrArrayLayers: 1 }
      );
      device.queue.writeTexture(
        { texture: reliefTex, mipLevel: mip, origin: { x: 0, y: 0, z: layer } },
        curRel,
        { bytesPerRow: curW * 4, rowsPerImage: curW },
        { width: curW, height: curW, depthOrArrayLayers: 1 }
      );
      if (curW <= 1) break;
      const nextW = curW >> 1;
      const nextPat = new Uint8Array(nextW * nextW * 4);
      const nextRel = new Uint8Array(nextW * nextW * 4);
      for (let y = 0; y < nextW; y++) {
        const sy = y * 2;
        for (let x = 0; x < nextW; x++) {
          const sx = x * 2;
          const i00 = (sy * curW + sx) * 4;
          const i10 = (sy * curW + sx + 1) * 4;
          const i01 = ((sy + 1) * curW + sx) * 4;
          const i11 = ((sy + 1) * curW + sx + 1) * 4;
          const di = (y * nextW + x) * 4;
          for (let c = 0; c < 4; c++) {
            nextPat[di + c] = (curPat[i00 + c] + curPat[i10 + c] + curPat[i01 + c] + curPat[i11 + c] + 2) >> 2;
          }
          // Re-normalize tangent normal (R, G) while box-filtering height (B)
          const rnx = ((curRel[i00] + curRel[i10] + curRel[i01] + curRel[i11]) / 1020) * 2 - 1;
          const rny = ((curRel[i00 + 1] + curRel[i10 + 1] + curRel[i01 + 1] + curRel[i11 + 1]) / 1020) * 2 - 1;
          const nz = Math.sqrt(Math.max(0.05, 1 - rnx * rnx - rny * rny));
          const inv = 1 / Math.hypot(rnx, rny, nz);
          nextRel[di + 0] = Math.max(0, Math.min(255, Math.round((rnx * inv * 0.5 + 0.5) * 255)));
          nextRel[di + 1] = Math.max(0, Math.min(255, Math.round((rny * inv * 0.5 + 0.5) * 255)));
          nextRel[di + 2] = (curRel[i00 + 2] + curRel[i10 + 2] + curRel[i01 + 2] + curRel[i11 + 2] + 2) >> 2;
          nextRel[di + 3] = 255;
        }
      }
      curPat = nextPat;
      curRel = nextRel;
      curW = nextW;
    }
  }
}

/**
 * Execute a tool's `mesh(m, lod, thing)` builder and pack its emitted vertices
 * into per-attribute WebGPU vertex buffers matching `vertexAttrs`.
 */
export function buildMeshBuffers(device, meshFn, vertexAttrs, ...args) {
  const cols = vertexAttrs.map(([, ty]) => ({
    width: ty === "vec2f" ? 2 : ty === "vec4f" ? 4 : ty === "f32" ? 1 : 3,
    data: [],
  }));
  let count = 0;
  const builder = {
    vertex(...vals) {
      let off = 0;
      for (const c of cols) {
        for (let i = 0; i < c.width; i++) c.data.push(Number(vals[off + i]) || 0);
        off += c.width;
      }
      count++;
    },
  };
  meshFn(builder, ...args);
  if (!count) return { vertexCount: 0, vertexBuffers: [] };
  const vertexBuffers = cols.map(c => {
    const arr = new Float32Array(c.data);
    const buf = device.createBuffer({
      size: Math.max(16, arr.byteLength),
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(buf, 0, arr);
    return buf;
  });
  return { vertexCount: count, vertexBuffers };
}

/** Create placeholder textures for all group-2 bindings. */
function makeTextures(device) {
  const tex = [];
  const t2d = (i, fmt = "rgba8unorm") => {
    tex[i] = device.createTexture({
      size: [1, 1, 1], dimension: "2d", format: fmt,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
  };
  const t2dArray = (i, layers, fmt = "rgba8unorm") => {
    tex[i] = device.createTexture({
      size: [1, 1, layers], dimension: "2d", format: fmt,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
  };
  const t3d = (i, fmt = "rgba16float", storage = false) => {
    tex[i] = device.createTexture({
      size: [1, 1, 1], dimension: "3d", format: fmt,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST |
             (storage ? GPUTextureUsage.STORAGE_BINDING : 0),
    });
  };
  const tdepth = (i) => {
    tex[i] = device.createTexture({
      size: [1, 1, 1], dimension: "2d", format: "depth24plus",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
    });
  };

  // binding 0: paintedCity
  t2d(0);
  // binding 1: cityKeyDepth
  tdepth(1);
  // binding 2: streetGap
  tdepth(2);
  // binding 3: dipped
  t2d(3);
  // binding 4: treeWind (texture_3d<f32>)
  t3d(4, "rgba16float");
  // bindings 5-7: developed, negative, imageOwners
  for (const i of [5, 6, 7]) t2d(i);
  // binding 8: silverFace — 256x256x6 rgba16float real-time reflection cubemap!
  tex[8] = device.createTexture({
    label: "env.silverFace",
    size: [256, 256, 6],
    dimension: "2d",
    format: "rgba16float",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
  });
  // bindings 9-10: lightSources, diffuseField (texture_3d<f32>)
  t3d(9, "rgba16float"); t3d(10, "rgba16float");
  // binding 11: wallDepth (1x1 placeholder)
  tdepth(11);
  // binding 12: cityFxDepth — real 2048x2048 directional sun shadow map!
  tex[12] = device.createTexture({
    label: "shadow.cityFxDepth",
    size: [2048, 2048, 1], dimension: "2d", format: "depth24plus",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
  });
  // binding 13: cityKeys — texture_2d<u32>
  tex[13] = device.createTexture({
    size: [1, 1, 1], dimension: "2d", format: "r32uint",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  // binding 14: reliefMap — 512x512x8 mipmapped HD normal/relief texture_2d_array<f32>
  tex[14] = device.createTexture({
    label: "pbr.reliefMap",
    size: [512, 512, 8], mipLevelCount: 10, dimension: "2d", format: "rgba8unorm",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  // binding 15: crewTextile — texture_2d_array<f32>
  t2dArray(15, 8);
  // binding 16: crewDetail
  t2d(16);
  // binding 17: repeatSampler
  // binding 18: patinaMap — 512x512x8 mipmapped HD weathering/roughness texture_2d_array<f32>
  tex[18] = device.createTexture({
    label: "pbr.patinaMap",
    size: [512, 512, 8], mipLevelCount: 10, dimension: "2d", format: "rgba8unorm",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  populatePbrAtlases(device, tex[18], tex[14]);
  // bindings 19-20: southGlass, westGlass
  t2d(19); t2d(20);
  // binding 21: vaporCorners — 64x64x1 texture_3d<f32> filled with cityFxHash noise for smoke/fire
  tex[21] = device.createTexture({
    size: [64, 64, 1], dimension: "3d", format: "rgba32float",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  {
    const hash2 = (px, py) => {
      const s = Math.sin(px * 127.1 + py * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const data = new Float32Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const ax = x - 32, ay = y - 32;
        const bx = x === 63 ? -32 : ax + 1;
        const by = y === 63 ? -32 : ay + 1;
        const idx = (y * 64 + x) * 4;
        data[idx + 0] = hash2(ax, ay);
        data[idx + 1] = hash2(bx, ay);
        data[idx + 2] = hash2(ax, by);
        data[idx + 3] = hash2(bx, by);
      }
    }
    device.queue.writeTexture(
      { texture: tex[21] },
      data,
      { bytesPerRow: 64 * 16, rowsPerImage: 64 },
      { width: 64, height: 64, depthOrArrayLayers: 1 }
    );
  }
  // binding 22: vaporCorners_next — texture_storage_3d<rgba32float, write>
  tex[22] = device.createTexture({
    size: [64, 64, 1], dimension: "3d", format: "rgba32float",
    usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  // binding 23: foldView — real 512x512 portal render-to-texture for aperture.js!
  tex[23] = device.createTexture({
    label: "portal.foldView",
    size: [512, 512, 1], dimension: "2d", format: "rgba16float",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST,
  });
  // bindings 24-26: districtDepth, districtStir, stirDepth
  tdepth(24); tdepth(25); tdepth(26);
  // bindings 27-28: linearSampler, shadowSampler
  // bindings 29-31: Zombies procedural garment & face textures (oldTownShirt, oldTownDenim, fallenFace)
  tex[29] = device.createTexture({ size: [32, 32, 1], dimension: "2d", format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  tex[30] = device.createTexture({ size: [32, 32, 1], dimension: "2d", format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  tex[31] = device.createTexture({ size: [32, 32, 4], dimension: "2d", format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  {
    const mk = (r, g, b, v) => {
      const a = new Uint8Array(32 * 32 * 4);
      for (let i = 0; i < 32 * 32; i++) {
        const n = (((i * 2654435761) >>> 24) / 255 - 0.5) * v;
        a[i * 4]     = Math.max(0, Math.min(255, Math.round((r + n) * 255)));
        a[i * 4 + 1] = Math.max(0, Math.min(255, Math.round((g + n) * 255)));
        a[i * 4 + 2] = Math.max(0, Math.min(255, Math.round((b + n) * 255)));
        a[i * 4 + 3] = 255;
      }
      return a;
    };
    device.queue.writeTexture({ texture: tex[29] }, mk(0.42, 0.36, 0.31, 0.14), { bytesPerRow: 128, rowsPerImage: 32 }, { width: 32, height: 32, depthOrArrayLayers: 1 });
    device.queue.writeTexture({ texture: tex[30] }, mk(0.18, 0.25, 0.34, 0.12), { bytesPerRow: 128, rowsPerImage: 32 }, { width: 32, height: 32, depthOrArrayLayers: 1 });
    const skins = [[0.52, 0.56, 0.45], [0.56, 0.52, 0.44], [0.34, 0.38, 0.32], [0.48, 0.44, 0.39]];
    for (let l = 0; l < 4; l++) {
      const [sr, sg, sb] = skins[l];
      device.queue.writeTexture({ texture: tex[31], origin: { x: 0, y: 0, z: l } }, mk(sr, sg, sb, 0.12), { bytesPerRow: 128, rowsPerImage: 32 }, { width: 32, height: 32, depthOrArrayLayers: 1 });
    }
  }
  return tex;
}

/** Create views matching each texture's WGSL type. */
function makeViews(tex) {
  const views = [];
  views[0]  = tex[0].createView();
  views[1]  = tex[1].createView({ dimension: "2d", aspect: "depth-only" });
  views[2]  = tex[2].createView({ dimension: "2d", aspect: "depth-only" });
  views[3]  = tex[3].createView();
  views[4]  = tex[4].createView({ dimension: "3d" });
  views[5]  = tex[5].createView();
  views[6]  = tex[6].createView();
  views[7]  = tex[7].createView();
  views[8]  = tex[8].createView({ dimension: "cube" });
  views[9]  = tex[9].createView({ dimension: "3d" });
  views[10] = tex[10].createView({ dimension: "3d" });
  views[11] = tex[11].createView({ dimension: "2d", aspect: "depth-only" });
  views[12] = tex[12].createView({ dimension: "2d", aspect: "depth-only" });
  views[13] = tex[13].createView();
  views[14] = tex[14].createView({ dimension: "2d-array" });
  views[15] = tex[15].createView({ dimension: "2d-array" });
  views[16] = tex[16].createView();
  views[18] = tex[18].createView({ dimension: "2d-array" });
  views[19] = tex[19].createView();
  views[20] = tex[20].createView();
  views[21] = tex[21].createView({ dimension: "3d" });
  views[22] = tex[22].createView({ dimension: "3d" });
  views[23] = tex[23].createView();
  views[24] = tex[24].createView({ dimension: "2d", aspect: "depth-only" });
  views[25] = tex[25].createView({ dimension: "2d", aspect: "depth-only" });
  views[26] = tex[26].createView({ dimension: "2d", aspect: "depth-only" });
  views[29] = tex[29].createView();
  views[30] = tex[30].createView();
  views[31] = tex[31].createView({ dimension: "2d-array" });
  return views;
}

/** Storage buffer names in declaration order (group 1, bindings 0-33). */
export const STORAGE_NAMES = [
  "cityFxSolids", "cityFxLoose", "cityFxPaint", "cityFxSun", "cityFxWeather",
  "cityFxShutter", "cityFxSight", "shipAboard", "seenTotal", "sunStandTotal",
  "sunStirTotal", "cityFxKeys", "seenFaces", "looseList", "sunStand", "sunStir",
  "cityFxEnclosed", "cityFxFrames", "watcher", "cityFxGreen", "cityFxHull",
  "cityFxBank", "cityFxSpalls", "cityFxGranules", "cityFxClasts", "skinTable",
  "mirrorFound", "mirrorSprays",
  "skinSeen", "pedestrianFrames", "fieldAction", "foldBasis",
  "stillPool", "cityLights", "paneSeen", "cityFxForms", "rayShift", "odFrames",
];

const STORAGE_SIZES = {
  cityFxSolids:   standingRows * 16, // Allocated to match the selected stage
  cityFxLoose:    1048576 * 16,    // Initial loose storage, grows with native page reservations
  cityFxPaint:    65536,           // material palette + panel register + alarms
  cityFxForms:    65536,           // bodyForms
  cityFxFrames:   2 * 1024 * 1024, // 2 MB: pose matrix banks
  cityFxEnclosed: 262144 * 16,     // 4 MB: enclosed/shield spans
  cityFxHull:     (16384 + 8192 * 1024) * 4, // ~33.6 MB: inlay.js fitted skin pages + bookRoom
  skinTable:      4 * 1024 * 1024, // 4 MB: skinBlocks.js block directory
  cityFxGreen:    canopyRows * 16,  // the worker packs whole leaf pages
  cityFxBank:     524288 * 12,     // 3 words per physical shelf, up to BANK_CAP
  cityFxSpalls:   256 * 1024,      // spalls mesh table
  cityFxClasts:   512 * 1024,      // complete clast table including four-face meshes
  cityFxGranules: 2 * 1024 * 1024, // gravel.js fine spinning rubble chips
  cityFxPanes:    131072 * 16,     // shatterable glass windows (crystal)
  paneSeen:       400000 * 4,      // visible pane face indices
  flecks:         2 * 1024 * 1024, // bursts.js explosion/smoke/spark records
  flashes:        65536,           // bursts.js flash lights
  armedFlight:    65536,           // ordnance.js active rockets/shells
  rocketProfile:  256 * 1024,      // ordnance.js flyer geometry from tables.js
  tubePose:       4096,            // launcher.js first-person weapon pose
  fieldAction:    4096,            // vector.js first-person beam/cutter/torch/portal/gravity pose
  capstanPose:    4096,            // winch.js first-person harpoon capstan pose
  foldWindows:    65536,           // aperture.js glowing portals & tractor beams
  foldBasis:      4096,            // aperture.js portal projection basis
  spillway:       2 * 1024 * 1024, // flow.js dam breach flood water & rain streaks
  surveyPosts:    256 * 1024,      // survey.js X-ray structural load columns
  cityFxWeather:  16384,           // weather.js sky/storm/outage uniforms
  stormFilaments: 65536,           // weather.js lightning bolts
  cityLights:     4 * 1024 * 1024, // 4 MB: weather.js 48x16x48x6 street/building lights grid
  beacon:         4096,            // rotor.js helicopter & police searchlight
  firingLamps:    4096,            // warning.js pulsing demolition beacons
  cityFxWire:     512 * 1024,      // cord.js exposed rebar & winch cables
  pigeonPlate:    512 * 1024,      // colony.js bird mesh from tables.js
  pigeonFrames:   256 * 1024,      // colony.js bird bone poses
  pedestrianPlate:1024 * 1024,     // crowd.js driver/pedestrian mesh from tables.js
  pedestrianFrames:256 * 1024,     // crowd.js driver bone poses
  companyPlate:   1024 * 1024,     // company.js passersby mesh from tables.js
  miamiBirdSkin:  256 * 1024,      // miamiGulls.js gull mesh
  miamiBirdFlight:65536,           // miamiGulls.js flight instances
  marinaBowPose:  4096,            // marinaBow.js speedboat pose
  odFrames:       4096,            // odHull.js ship/ride frame uniform
  odBatches:      512 * 1024,      // odHull.js visible batch list
  odHitGrid:      2 * 1024 * 1024, // odHull.js impact/breach grid
  odVertexInfo:   6 * 1024 * 1024, // odHull.js baked triangle attributes (444k tris = 5.33 MB)
  odTriangles:    24 * 1024 * 1024,// odHull.js baked Odyssey cruise ship mesh (475k tris!)
  odLightMap:     7 * 1024 * 1024, // odHull.js baked sun height shadow map
  odLites:        256 * 1024,      // odGlazing.js ship glass
  outbreakSuit:   2 * 1024 * 1024, // outbreak/actors.js 3D zombie suits
  outbreakBones:  256 * 1024,      // outbreak/actors.js 3D zombie skeletal bones
  obViewData:     4096,            // outbreak/combat/view.js 3D zombies firearm/knife pose
  obContactRows:  16384,           // outbreak/combat/trails.js bullet tracers & impacts
};

function makeStorage(device, name) {
  const bytes = Math.max(4096, STORAGE_SIZES[name] || 16384);
  return device.createBuffer({
    label: `storage.${name}`,
    size: bytes,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | (name==='cityFxLoose'?GPUBufferUsage.COPY_SRC:0),
  });
}

/**
 * Allocate shared uniform buffers, storage buffers, placeholder textures, and samplers.
 */
export function buildBindGroups(device) {
  const cameraBuf = device.createBuffer({ size: 176, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const portalCameraBuf = device.createBuffer({ size: 176, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const cubeCameraBuf = device.createBuffer({ size: 176, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const sunCameraBuf = device.createBuffer({ size: 176, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const lensBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const eyeBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const stillPoolBuf = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const hiddenBodiesBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const dynLightsBuf = device.createBuffer({ size: 1168+4*CITY_LIGHT_FLOATS, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const waterBuf = device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  const storages = STORAGE_NAMES.map(name => makeStorage(device, name));
  const storageByName = new Map(STORAGE_NAMES.map((name, i) => [name, storages[i]]));
  const looseStorage = createLooseStorage(device,storages,storageByName);
  const textures = makeTextures(device);
  const views = makeViews(textures);
  const silverFaceViews = [0, 1, 2, 3, 4, 5].map(f =>
    textures[8].createView({ dimension: "2d", baseArrayLayer: f, arrayLayerCount: 1 })
  );
  const silverDepthTex = device.createTexture({
    label: "env.silverDepth",
    size: [256, 256, 1], dimension: "2d", format: "depth24plus",
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  });
  const portalDepthTex = device.createTexture({
    label: "portal.foldDepth",
    size: [512, 512, 1], dimension: "2d", format: "depth24plus",
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  });
  const samplers = {
    17: device.createSampler({ addressModeU: "repeat", addressModeV: "repeat", magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", maxAnisotropy: 8 }),
    27: device.createSampler({ magFilter: "linear", minFilter: "linear" }),
    28: device.createSampler({ compare: "less", magFilter: "linear", minFilter: "linear" }),
  };

  return {
    buffers: { camera: cameraBuf, portalCamera: portalCameraBuf, cubeCamera: cubeCameraBuf, sunCamera: sunCameraBuf, lens: lensBuf, eye: eyeBuf, stillPool: stillPoolBuf, hiddenBodies: hiddenBodiesBuf, dynLights: dynLightsBuf, water: waterBuf, storages, byName: storageByName, looseStorage },
    textures,
    views,
    silverFaceViews,
    silverDepthView: silverDepthTex.createView(),
    shadowDepthView: views[12],
    portalColorView: views[23],
    portalDepthView: portalDepthTex.createView(),
    samplers,
  };
}

/**
 * Trace which @group/@binding globals in `wgslSource` are transitively
 * referenced by `entryPoints` (e.g. ["main_fixed", "frag_fixed"]).
 */
function findUsedBindings(wgslSource, entryPoints) {
  // 1. Parse all resource declarations
  const decls = new Map();
  const declRe = /@group\((\d+)\)\s*@binding\((\d+)\)\s*var(?:\s*<([^>]*)>)?\s+([A-Za-z_$][\w$]*)\s*:\s*([^;]+);/g;
  let m;
  while ((m = declRe.exec(wgslSource))) {
    decls.set(m[4], {
      group: parseInt(m[1], 10),
      binding: parseInt(m[2], 10),
      space: (m[3] || "").trim(),
      name: m[4],
      type: m[5].trim(),
    });
  }

  // 2. Parse top-level function bodies by brace-matching
  const fnBodies = new Map();
  const fnRe = /\bfn\s+([A-Za-z_$][\w$]*)\s*\(/g;
  while ((m = fnRe.exec(wgslSource))) {
    const fname = m[1];
    let i = m.index + m[0].length;
    // Skip params & return type until opening '{'
    while (i < wgslSource.length && wgslSource[i] !== "{") i++;
    if (i >= wgslSource.length) continue;
    let depth = 0, start = i;
    while (i < wgslSource.length) {
      if (wgslSource[i] === "{") depth++;
      else if (wgslSource[i] === "}") { depth--; if (depth === 0) { i++; break; } }
      i++;
    }
    fnBodies.set(fname, wgslSource.slice(start, i));
  }

  // 3. BFS from entry points
  const visited = new Set();
  const queue = [...entryPoints];
  const used = new Map();
  while (queue.length) {
    const fn = queue.shift();
    if (visited.has(fn)) continue;
    visited.add(fn);
    const body = fnBodies.get(fn);
    if (!body) continue;
    const idents = body.match(/\b[A-Za-z_$][\w$]*\b/g) || [];
    for (const id of idents) {
      if (decls.has(id)) used.set(id, decls.get(id));
      if (fnBodies.has(id) && !visited.has(id)) queue.push(id);
    }
  }
  return [...used.values()];
}

function layoutEntryFor(d) {
  const vis = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
  if (d.space.startsWith("uniform")) {
    return { binding: d.binding, visibility: vis, buffer: { type: "uniform" } };
  }
  if (d.space.startsWith("storage")) {
    const rw = /read_write/.test(d.space);
    return {
      binding: d.binding,
      visibility: rw ? GPUShaderStage.FRAGMENT : vis,
      buffer: { type: rw ? "storage" : "read-only-storage" },
    };
  }
  if (d.type === "sampler_comparison") {
    return { binding: d.binding, visibility: vis, sampler: { type: "comparison" } };
  }
  if (d.type === "sampler") {
    return { binding: d.binding, visibility: vis, sampler: { type: "filtering" } };
  }
  if (d.type.startsWith("texture_storage_3d")) {
    return { binding: d.binding, visibility: GPUShaderStage.FRAGMENT, storageTexture: { access: "write-only", format: "rgba32float", viewDimension: "3d" } };
  }
  if (d.type === "texture_depth_2d") {
    return { binding: d.binding, visibility: vis, texture: { sampleType: "depth", viewDimension: "2d" } };
  }
  if (d.type === "texture_cube<f32>") {
    return { binding: d.binding, visibility: vis, texture: { sampleType: "float", viewDimension: "cube" } };
  }
  if (d.type === "texture_2d_array<f32>") {
    return { binding: d.binding, visibility: vis, texture: { sampleType: "float", viewDimension: "2d-array" } };
  }
  if (d.type === "texture_3d<f32>") {
    const sampleType = d.name === "vaporCorners" ? "unfilterable-float" : "float";
    return { binding: d.binding, visibility: vis, texture: { sampleType, viewDimension: "3d" } };
  }
  if (d.type === "texture_2d<u32>") {
    return { binding: d.binding, visibility: vis, texture: { sampleType: "uint", viewDimension: "2d" } };
  }
  return { binding: d.binding, visibility: vis, texture: { sampleType: "float", viewDimension: "2d" } };
}

function addDrawGroup(device, resources, target, decls, layout, label) {
  const slot=target.length;
  // Existing draw calls share the array, so replace only its affected slot.
  const bind=()=>{target[slot]=device.createBindGroup({
    label,layout,entries:decls.map(d=>resourceEntryFor(d,resources,device))
  });};
  bind();
  if(decls.some(d=>d.name==='cityFxLoose'))resources.buffers.looseStorage.bind(bind);
  if(decls.some(d=>d.name==='cityFaceBuffer'))resources.onCityTarget(bind);
}

function resourceEntryFor(d, resources, device) {
  const { buffers, views, samplers } = resources;
  if (d.group === 0) {
    const map = [buffers.camera, buffers.lens, buffers.eye, buffers.stillPool, buffers.hiddenBodies, buffers.dynLights];
    return { binding: d.binding, resource: { buffer: map[d.binding] } };
  }
  if (d.group === 1) {
    return { binding: d.binding, resource: { buffer: buffers.storages[d.binding] } };
  }
  if (d.group === 2) {
    if (samplers[d.binding]) return { binding: d.binding, resource: samplers[d.binding] };
    return { binding: d.binding, resource: views[d.binding] };
  }
  if (d.group === 3) {
    let buf = buffers.byName.get(d.name);
    if (!buf) {
      const sz = Math.max(65536, STORAGE_SIZES[d.name] || 65536);
      buf = device.createBuffer({
        label: `storage.local.${d.name}`,
        size: sz,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      });
      buffers.byName.set(d.name, buf);
    }
    return { binding: d.binding, resource: { buffer: buf } };
  }
  return null;
}

/**
 * Build orthographic WebGPU ([0, 1] depth) view-projection matrix for the sun shadow map.
 */
export function computeSunOrtho(center, sunDir, halfExtent = 165) {
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Sun looks FROM light toward center along -sunDir
  const fwd = norm([-sunDir[0], -sunDir[1], -sunDir[2]]);
  const upRef = Math.abs(fwd[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
  const X = norm(cross(fwd, upRef));
  const Y = cross(X, fwd);
  // Snap center in light space to texel size to eliminate shadow edge shimmer
  const texel = (2 * halfExtent) / 2048;
  const cx = Math.round(dot(X, center) / texel) * texel;
  const cy = Math.round(dot(Y, center) / texel) * texel;
  const cz = dot(fwd, center);
  const dist = 260;
  const at = [
    X[0] * cx + Y[0] * cy + fwd[0] * (cz - dist),
    X[1] * cx + Y[1] * cy + fwd[1] * (cz - dist),
    X[2] * cx + Y[2] * cy + fwd[2] * (cz - dist),
  ];
  const near = 1, far = 620;
  const V = [
    [ X[0],   X[1],   X[2],  -dot(X, at)],
    [ Y[0],   Y[1],   Y[2],  -dot(Y, at)],
    [-fwd[0], -fwd[1], -fwd[2], dot(fwd, at)],
    [ 0,      0,      0,      1],
  ];
  const s = 1 / halfExtent;
  // WebGPU ortho: x,y in [-1,1], z in [0,1] for view_z in [-near, -far]
  const P = [
    [s, 0, 0, 0],
    [0, s, 0, 0],
    [0, 0, -1 / (far - near), -near / (far - near)],
    [0, 0, 0, 1],
  ];
  const M = [0, 1, 2, 3].map(r =>
    [0, 1, 2, 3].map(c => P[r][0] * V[0][c] + P[r][1] * V[1][c] + P[r][2] * V[2][c] + P[r][3] * V[3][c])
  );
  const buf = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) buf[c * 4 + r] = M[r][c];
  return { matrix: buf.buffer, at, forward: fwd, right: X, up: Y };
}

/**
 * Upload main camera + orthographic sun shadow camera to uniform buffers.
 */
export function uploadCamera(device, buffers, camera, lens, sunOpts = null) {
  const cam = new ArrayBuffer(176);
  const cf = new Float32Array(cam);
  const put3 = (byteOff, v) => {
    const fi = byteOff / 4;
    cf[fi] = v[0]; cf[fi + 1] = v[1]; cf[fi + 2] = v[2];
  };
  put3(0, camera.at);
  put3(16, camera.forward);
  put3(32, camera.up);
  put3(48, camera.right);
  cf[15] = camera.fov;      // byte 60
  cf[16] = camera.aspect;   // byte 64
  cf[17] = camera.near;     // byte 68
  cf[18] = camera.far;      // byte 72
  cf[19] = camera.time || 0;// time  (byte 76)
  new Uint32Array(cam)[20] = camera.northShift || 0; // offline shore offset (byte 80)
  cf[22] = camera.resolution ? camera.resolution[0] : 896;
  cf[23] = camera.resolution ? camera.resolution[1] : 504;
  const M = computeViewProjection(camera);
  const mv = new Float32Array(M);
  for (let i = 0; i < 16; i++) cf[24 + i] = mv[i];
  // service.x = nightfall (0 day .. 1 night), service.y = storm, service.z = flash, service.w = tideAge
  cf[40] = camera.nightfall || 0;
  cf[41] = camera.storm || 0;
  cf[42] = camera.flash || 0;
  cf[43] = camera.tideAge != null ? camera.tideAge : -1;
  device.queue.writeBuffer(buffers.camera, 0, cam);

  const ln = new ArrayBuffer(64);
  const lf = new Float32Array(ln);
  put3L(lf, 0, lens.right);
  put3L(lf, 4, lens.up);
  put3L(lf, 8, lens.forward);
  lf[11] = lens.aperture;
  // Pack the two live flow offsets in the unused 16-byte alignment lanes.
  const counts = new Uint32Array(ln);
  counts[3]=lens.sprayRows || 0;
  counts[7]=lens.rainRows || 0;
  device.queue.writeBuffer(buffers.lens, 0, ln);

  // Orthographic sun shadow camera + eyeMatrix (used by sunlit() for PCF shadows!)
  const sunDir = sunOpts?.sunDir || [0.45, 0.82, -0.35];
  const sunCenter = sunOpts?.center || [camera.at[0] + camera.forward[0] * 60, 0, camera.at[2] + camera.forward[2] * 60];
  const sun = computeSunOrtho(sunCenter, sunDir, sunOpts?.radius || 165);
  device.queue.writeBuffer(buffers.eye, 0, sun.matrix);

  const scam = new ArrayBuffer(176);
  const sf = new Float32Array(scam);
  const sput3 = (byteOff, v) => { const fi = byteOff / 4; sf[fi] = v[0]; sf[fi + 1] = v[1]; sf[fi + 2] = v[2]; };
  sput3(0, sun.at);
  sput3(16, sun.forward);
  sput3(32, sun.up);
  sput3(48, sun.right);
  sf[15] = 0; // fov == 0 tells faceAt() to use parallel orthographic normals!
  sf[16] = 1; sf[17] = 1; sf[18] = 620;
  sf[19] = camera.time || 0;
  sf[22] = 2048; sf[23] = 2048;
  const smv = new Float32Array(sun.matrix);
  for (let i = 0; i < 16; i++) sf[24 + i] = smv[i];
  device.queue.writeBuffer(buffers.sunCamera, 0, scam);
  sunOpts?.onPacked?.(cam,scam,sun.matrix);
}

function put3L(f, fi, v) { f[fi] = v[0]; f[fi + 1] = v[1]; f[fi + 2] = v[2]; }

/**
 * Build WebGPU (depth [0, 1]) projection * view matrix (column-major).
 */
export function computeViewProjection(camera) {
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const at = camera.at;
  const Z = norm(camera.forward);
  const X = norm(cross(Z, camera.up));
  const Y = cross(X, Z);
  const near = camera.near, far = camera.far;
  const fp = 1 / Math.tan(camera.fov / 2);
  const fa = fp / camera.aspect;
  // View matrix: maps world -> camera space where camera looks down -z, +x right, +y up
  const V = [
    [ X[0],  X[1],  X[2], -dot(X, at)],
    [ Y[0],  Y[1],  Y[2], -dot(Y, at)],
    [-Z[0], -Z[1], -Z[2],  dot(Z, at)],
    [ 0,     0,     0,     1],
  ];
  // WebGPU clip-space perspective (z in [0, 1])
  const P = [
    [fa, 0, 0, 0],
    [0, fp, 0, 0],
    [0, 0, -far / (far - near), -(far * near) / (far - near)],
    [0, 0, -1, 0],
  ];
  // M = P * V
  const M = [0, 1, 2, 3].map(r =>
    [0, 1, 2, 3].map(c => P[r][0] * V[0][c] + P[r][1] * V[1][c] + P[r][2] * V[2][c] + P[r][3] * V[3][c])
  );
  // Column-major for WGSL mat4x4f
  const buf = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) buf[c * 4 + r] = M[r][c];
  return buf.buffer;
}

/**
 * Create a render pipeline + matching bind groups for a tool using an explicit
 * pipeline layout derived from the shader's statically used bindings.
 */
export function createPipeline(device, tool, module, wgslSource, resources, format, depthFormat) {
  const fn = tool.name.replace(/[^\w]/g, "_");
  const vEntry = "main_" + fn;
  const fEntry = "frag_" + fn;
  const used = findUsedBindings(wgslSource, [vEntry, fEntry]);

  const maxGroup = used.reduce((mx, d) => Math.max(mx, d.group), -1);
  const layouts = [];
  const bindGroups = [];
  for (let g = 0; g <= maxGroup; g++) {
    const groupDecls = used.filter(d => d.group === g).sort((a, b) => a.binding - b.binding);
    const bgl = device.createBindGroupLayout({
      label: `${tool.name}.bgl${g}`,
      entries: groupDecls.map(layoutEntryFor),
    });
    layouts.push(bgl);
    addDrawGroup(device,resources,bindGroups,groupDecls,bgl,`${tool.name}.bg${g}`);
  }

  const pipelineLayout = device.createPipelineLayout({
    label: `${tool.name}.layout`,
    bindGroupLayouts: layouts,
  });

  const topology = tool.pipeline?.topology || "triangle-list";
  const depthWriteEnabled = tool.pipeline?.depthWriteEnabled !== undefined ? !!tool.pipeline.depthWriteEnabled : true;
  const blend = tool.pipeline?.blend || {
    color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
    alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
  };
  const vertexBuffers = (tool.vertexAttrs || []).map(([, ty], idx) => {
    const fmt = ty === "vec2f" ? "float32x2" : ty === "vec4f" ? "float32x4" : ty === "f32" ? "float32" : "float32x3";
    const stride = ty === "vec2f" ? 8 : ty === "vec4f" ? 16 : ty === "f32" ? 4 : 12;
    return { arrayStride: stride, attributes: [{ shaderLocation: idx, offset: 0, format: fmt }] };
  });
  const depthCompare = tool.pipeline?.depthCompare || "less";
  if(tool.instanceLayout)vertexBuffers.push(tool.instanceLayout);
  const descriptor = {
    label: `${tool.name}.pipe`,
    layout: pipelineLayout,
    vertex: { module, entryPoint: vEntry, buffers: vertexBuffers },
    fragment: {
      module,
      entryPoint: fEntry,
      targets: [tool.opaque?{format}:{format,blend}],
    },
    primitive: { topology, cullMode: "none", frontFace: "ccw" },
    depthStencil: { format: depthFormat, depthWriteEnabled, depthCompare },
  };
  const pipeline = device.createRenderPipeline(descriptor);
  // Keep the exact vertex program and bindings for both passes. These
  // extra pipelines are only needed on a device using the forward path.
  const makePrepass=tool.depthPair?()=>{
    const {fragment,...z}=descriptor;
    return {
      depth:device.createRenderPipeline({...z,label:tool.name+'.z'}),
      colour:device.createRenderPipeline({...descriptor,label:tool.name+'.front',
        depthStencil:{...descriptor.depthStencil,depthWriteEnabled:false,depthCompare:'less-equal'}})
    };
  }:null;
  return { pipeline, bindGroups, used, makePrepass };
}

/**
 * Create a depth-only shadow-casting pipeline for a tool (e.g. fixed / moving)
 * using the orthographic sunCamera buffer at group 0 binding 0.
 */
export function createShadowPipeline(device, tool, module, wgslSource, resources) {
  const fn = tool.name.replace(/[^\w]/g, "_");
  const vEntry = "main_" + fn;
  const used = findUsedBindings(wgslSource, [vEntry]);

  const maxGroup = used.reduce((mx, d) => Math.max(mx, d.group), -1);
  const layouts = [];
  const bindGroups = [];
  const sunResources = {
    ...resources,
    buffers: { ...resources.buffers, camera: resources.buffers.sunCamera },
  };
  for (let g = 0; g <= maxGroup; g++) {
    const groupDecls = used.filter(d => d.group === g).sort((a, b) => a.binding - b.binding);
    const bgl = device.createBindGroupLayout({
      label: `${tool.name}.shadow.bgl${g}`,
      entries: groupDecls.map(d => ({ ...layoutEntryFor(d), visibility: GPUShaderStage.VERTEX })),
    });
    layouts.push(bgl);
    addDrawGroup(device,sunResources,bindGroups,groupDecls,bgl,`${tool.name}.shadow.bg${g}`);
  }

  const pipelineLayout = device.createPipelineLayout({
    label: `${tool.name}.shadow.layout`,
    bindGroupLayouts: layouts,
  });

  const topology = tool.pipeline?.topology || "triangle-list";
  const pipeline = device.createRenderPipeline({
    label: `${tool.name}.shadow.pipe`,
    layout: pipelineLayout,
    vertex: { module, entryPoint: vEntry, buffers: tool.instanceLayout?[tool.instanceLayout]:[] },
    primitive: { topology, cullMode: "none", frontFace: "ccw" },
    depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less", depthBias: 2, depthBiasSlopeScale: 1.5 },
  });
  return { pipeline, bindGroups };
}

/**
 * Built-in animated ocean / bay water pipeline for Riptide, Capsize, and Miami.
 * Renders shimmering waves, Fresnel sky reflection, sun sparkle, and bridge/ship shadows.
 */
export function createWaterPipeline(device, resources, format, depthFormat) {
  const code = /* wgsl */`
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
struct WaterParams { level: f32, waveAmp: f32, tropical: f32, landDepth: f32, deep: vec4f, pulse:vec4f }
struct DynLight { posRadius: vec4f, colorInt: vec4f, dirCone: vec4f }
struct DynLights { cfg: vec4f, lights: array<DynLight, 24> }
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<uniform> eyeMatrix: mat4x4f;
@group(0) @binding(2) var<uniform> water: WaterParams;
@group(0) @binding(3) var<storage, read> cityFxSun: array<vec4f>;
@group(0) @binding(4) var cityFxDepth: texture_depth_2d;
@group(0) @binding(5) var shadowSampler: sampler_comparison;
@group(0) @binding(6) var silverFace: texture_cube<f32>;
@group(0) @binding(7) var linearSampler: sampler;
@group(0) @binding(8) var<uniform> dynLights: DynLights;

struct VOut { @builtin(position) pos: vec4f, @location(0) at: vec3f }

@vertex fn vs_water(@builtin(vertex_index) vi: u32) -> VOut {
  let c = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(-1., 1.), vec2f(1., 1.))[vi % 4u];
  let span = select(900., 2500., water.landDepth>0.);
  let p = vec3f(camera.at.x + c.x * span, water.level, camera.at.z + c.y * span);
  return VOut(camera.matrix * vec4f(p, 1.0), p);
}

${harbourWGSL}
fn waveH(p: vec2f, t: f32) -> f32 {
  let a = sin(p.x * 0.24 + p.y * 0.17 + t * 1.45) * 0.42;
  let b = sin(p.x * -0.39 + p.y * 0.51 + t * 2.10) * 0.28;
  let c = sin(p.x * 0.88 + p.y * -0.73 + t * 3.15) * 0.15;
  let d = sin(p.x * 1.75 + p.y * 1.54 - t * 4.20) * 0.08;
  let e = sin(p.x * -3.10 + p.y * 2.65 + t * 5.40) * 0.04;
  return (a + b + c + d + e) * water.waveAmp;
}

${buildHeightFogWgsl("waterFogHaze", { maxFogDay: 0.78, maxFogStorm: 0.88, compressColor: true })}

@fragment fn fs_water(o: VOut) -> @location(0) vec4f {
  // The sea surrounds the new grid. Cut out the entire land rectangle,
  // including the negative heights of all future footprints and craters.
  let port=water.landDepth>0.;
  let px=length(fwidth(o.at.xz));
  if(port && abs(o.at.x)<water.deep.w && abs(o.at.z)<water.landDepth){discard;}
  let t = camera.time;
  let p = o.at.xz;
  let e = 0.22;
  var sea=vec4f(0.);
  if(port){
    sea=harbourSea(p,t,px);
  }else{
    let h0 = waveH(p, t);
    let hx = waveH(p + vec2f(e, 0.0), t);
    let hz = waveH(p + vec2f(0.0, e), t);
    let crest = clamp(h0 / max(0.05, water.waveAmp) * 0.5 + 0.5, 0.0, 1.0);
    sea=vec4f((h0-hx)/e,(h0-hz)/e,smoothstep(.76,.96,crest),0.);
  }
  let n = normalize(vec3f(sea.x, 1.0, sea.y));

  let viewDir = normalize(camera.at - o.at);
  let sunDir = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let night = camera.service.x;

  // Shadow from bridges/buildings/ship onto the water surface
  let sc = eyeMatrix * vec4f(o.at + vec3f(0.0, 0.25, 0.0), 1.0);
  let suv = vec2f(sc.x * 0.5 + 0.5, 0.5 - sc.y * 0.5);
  var shadow = 1.0;
  if (all(suv > vec2f(0.002)) && all(suv < vec2f(0.998)) && sc.z > 0.0 && sc.z < 1.0) {
    shadow = textureSampleCompareLevel(cityFxDepth, shadowSampler, suv, sc.z);
  }

  let ndv = max(0.02, dot(n, viewDir));
  let fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);

  let r = reflect(-viewDir, n);
  let skyDay = mix(vec3f(0.58, 0.74, 0.90), vec3f(0.18, 0.40, 0.76), pow(clamp(r.y, 0.0, 1.0), 0.6));
  let skyNight = mix(vec3f(0.05, 0.09, 0.16), vec3f(0.015, 0.03, 0.08), clamp(r.y, 0.0, 1.0));
  let skyRefl = mix(skyDay, skyNight, night);
  let cubeRefl = textureSampleLevel(silverFace, linearSampler, r, 0.0).rgb;
  let hasEnv = step(1e-5, dot(cubeRefl, cubeRefl)) * step(0.5, dynLights.cfg.y);
  // The environment cube is captured at the observer. Fade its parallax
  // error at the horizon so that a nearby tower can't reflect miles out.
  let mirror=1.-smoothstep(48.,384.,length(camera.at.xz-o.at.xz));
  let refl = mix(skyRefl, cubeRefl, hasEnv * select(.85,.61*mirror,port));

  // Beer-Lambert coastal depth gradient + crest foam
  let deepCol = mix(water.deep.rgb, vec3f(0.01, 0.03, 0.06), night * 0.85);
  let shallowTint = mix(vec3f(0.05, 0.30, 0.36), vec3f(0.06, 0.52, 0.54), water.tropical) * (1.0 - night * 0.85);
  let bodyCol = mix(deepCol, shallowTint, clamp(0.30 + 0.70 * shadow, 0.0, 1.0)*(1.-sea.w));
  let foam = sea.z * (0.35 + 0.65 * shadow) * (1.0 - night * 0.80);

  let halfV = normalize(sunDir + viewDir);
  let spec = pow(max(0.0, dot(n, halfV)), select(160.,250.,port)) * shadow * mix(2.4, 0.35, night);
  let sunCol = mix(vec3f(1.0, 0.94, 0.82), vec3f(0.35, 0.48, 0.72), night);

  // Dynamic light shimmer on water (explosions, headlights, flashlight)
  var dynShimmer = vec3f(0.0);
  if (dynLights.cfg.z > 0.5) {
    let cnt = min(24u, u32(max(0.0, dynLights.cfg.x)));
    for (var i: u32 = 0u; i < cnt; i = i + 1u) {
      let L = dynLights.lights[i];
      let toL = L.posRadius.xyz - o.at;
      let d = length(toL);
      if (d >= L.posRadius.w) { continue; }
      let ld = toL / max(d, 0.001);
      let hv = normalize(ld + viewDir);
      let sp = pow(max(0.0, dot(n, hv)), 48.0);
      let fall = clamp(1.0 - d / L.posRadius.w, 0.0, 1.0);
      dynShimmer += L.colorInt.rgb * L.colorInt.w * fall * fall * sp * 0.65;
    }
  }

  var col = mix(bodyCol, refl, fresnel * 0.80) + sunCol * spec + dynShimmer;
  if(port&&night>.01){
    col+=shoreLight(o.at,r)*night*min(1.,fresnel+.19);
  }
  col = mix(col, vec3f(0.86, 0.92, 0.96), foam * 0.48);
  col = pow(clamp(waterFogHaze(col, o.at), vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
  return vec4f(col, 0.93);
}
`;
  const module = device.createShaderModule({ label: "water.builtin", code });
  const bgl = device.createBindGroupLayout({
    label: "water.bgl",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 2, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "depth", viewDimension: "2d" } },
      { binding: 5, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "comparison" } },
      { binding: 6, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float", viewDimension: "cube" } },
      { binding: 7, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
      { binding: 8, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
    ],
  });
  const bg = device.createBindGroup({
    label: "water.bg",
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: resources.buffers.camera } },
      { binding: 1, resource: { buffer: resources.buffers.eye } },
      { binding: 2, resource: { buffer: resources.buffers.water } },
      { binding: 3, resource: { buffer: resources.buffers.byName.get("cityFxSun") } },
      { binding: 4, resource: resources.views[12] },
      { binding: 5, resource: resources.samplers[28] },
      { binding: 6, resource: resources.views[8] },
      { binding: 7, resource: resources.samplers[27] },
      { binding: 8, resource: { buffer: resources.buffers.dynLights } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "water.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    vertex: { module, entryPoint: "vs_water" },
    fragment: {
      module, entryPoint: "fs_water",
      targets: [{
        format,
        blend: {
          color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
          alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
        },
      }],
    },
    primitive: { topology: "triangle-strip", cullMode: "none" },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "less" },
  });
  return { pipeline, bindGroups: [bg] };
}

/**
 * Direct WebGPU renderer for fine spinning rubble chips (gravel.js: cityFxGranules + cityFxClasts).
 * Draws each live granule as a 29-vertex faceted rock/wood/brick clast strip with sun lighting.
 */
export function createGravelPipeline(device, resources, format, depthFormat) {
  const code = `
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<storage, read> cityFxGranules: array<u32>;
@group(0) @binding(2) var<storage, read> cityFxClasts: array<vec4f>;
@group(0) @binding(3) var<storage, read> cityFxPaint: array<vec4f>;
@group(0) @binding(4) var<storage, read> cityFxSun: array<vec4f>;

struct GrOut {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) col: vec3f,
}

@vertex
fn vs_gravel(@builtin(vertex_index) vid: u32, @builtin(instance_index) inst: u32) -> GrOut {
  var o: GrOut;
  let a = cityFxGranules[inst * 3u];
  let b = cityFxGranules[inst * 3u + 1u];
  let c = cityFxGranules[inst * 3u + 2u];
  if ((c & 65535u) == 0u) {
    o.pos = vec4f(0.0, 0.0, -2.0, 1.0);
    return o;
  }
  let game = cityFxPaint[196].x;
  let origin = select(45056.0, 27648.0, game == 4.0);
  let size = f32(c & 65535u) / 16384.0;
  let m = (b >> 16u) & 63u;
  let sleep = (c >> 31u) != 0u;
  let idx = (c >> 17u) & select(16383u, 8191u, game == 102.0);
  let style = cityFxClasts[m];
  let kind = u32(style.x);
  let seed = fract(f32(idx) * 0.6180339887);
  let yaw = f32(b >> 24u) * 0.0245436926 + 6.2831853 * seed;
  let cy = cos(yaw); let sy = sin(yaw);
  let co = select(cy * cy - sy * sy, 1.0, sleep);
  let si = select(2.0 * sy * cy, 0.0, sleep);
  let axis = vec3f(cy, 0.0, -sy);
  let up = vec3f(sy * si, co, cy * si);
  let basis = mat3x3f(axis, up, cross(axis, up));
  var at = (vec3f(f32(a & 65535u), f32(b & 65535u), f32(a >> 16u)) - vec3f(32768.0, 4096.0, origin)) / 256.0;
  if (game == 102.0) {
    at.x = f32(((a & 65535u) << 2u) | ((b >> 22u) & 1u) | ((c >> 15u) & 2u)) / 256.0 - 512.0;
    at.z = f32(((a >> 16u) << 2u) | ((b >> 23u) & 1u) | ((c >> 29u) & 2u)) / 256.0 - 512.0;
  }
  let shape = 64u * kind + (idx & 63u);
  let row = 64u + shape * 29u;
  let scale = min(style.z, size * style.w);
  let lift = style.y * size;
  let q = cityFxClasts[row + (vid % 29u)];
  let wp = at + basis * (q.xyz * scale - vec3f(0.0, lift, 0.0));
  let shade = q.w - f32((u32(q.w) >> 2u) << 2u);
  let paint = select(cityFxPaint[m].rgb * shade, vec3f(0.43, 0.388, 0.336), shade > 2.0);
  o.pos = camera.matrix * vec4f(wp, 1.0);
  o.world = wp;
  o.col = paint * (0.78 + 0.44 * fract(seed * 11.71));
  return o;
}

@fragment
fn fs_gravel(i: GrOut) -> @location(0) vec4f {
  let sunDir = normalize(cityFxSun[0].xyz);
  let n = normalize(cross(dpdx(i.world), dpdy(i.world)));
  let night = camera.service.x;
  let ndl = max(0.0, abs(dot(n, sunDir))) * (1.0 - night * 0.85);
  let sky = mix(vec3f(0.36, 0.44, 0.56), vec3f(0.06, 0.09, 0.16), night);
  let lit = i.col * (sky + vec3f(1.85, 1.68, 1.45) * ndl);
  let mapped = lit / (lit + vec3f(0.85));
  return vec4f(pow(clamp(mapped, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2)), 1.0);
}
`;
  const module = device.createShaderModule({ label: "gravel.builtin", code });
  const bgl = device.createBindGroupLayout({
    label: "gravel.bgl",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
    ],
  });
  const bg = device.createBindGroup({
    label: "gravel.bg",
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: resources.buffers.camera } },
      { binding: 1, resource: { buffer: resources.buffers.byName.get("cityFxGranules") } },
      { binding: 2, resource: { buffer: resources.buffers.byName.get("cityFxClasts") } },
      { binding: 3, resource: { buffer: resources.buffers.byName.get("cityFxPaint") } },
      { binding: 4, resource: { buffer: resources.buffers.byName.get("cityFxSun") } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "gravel.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    vertex: { module, entryPoint: "vs_gravel" },
    fragment: { module, entryPoint: "fs_gravel", targets: [{ format }] },
    primitive: { topology: "triangle-strip", cullMode: "none" },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "less" },
  });
  return { pipeline, bindGroups: [bg] };
}

/**
 * Procedural atmospheric WebGPU sky dome: Rayleigh/Mie day gradient, sun disc & corona,
 * layered drifting FBM clouds, starry night sky + moon, and storm overcast + lightning flashes.
 */
export function createSkyPipeline(device, resources, format, depthFormat) {
  const code = `
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<storage, read> cityFxSun: array<vec4f>;

struct SkyOut {
  @builtin(position) pos: vec4f,
  @location(0) ndc: vec2f,
}

@vertex
fn vs_sky(@builtin(vertex_index) vid: u32) -> SkyOut {
  let pts = array<vec2f, 4>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, 1.0));
  let p = pts[vid & 3u];
  var o: SkyOut;
  o.pos = vec4f(p, 0.99999, 1.0);
  o.ndc = p;
  return o;
}

fn skyHash(p: vec2f) -> f32 {
  let h = dot(p, vec2f(127.1, 311.7));
  return fract(sin(h) * 43758.5453123);
}
fn skyNoise(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(skyHash(i), skyHash(i + vec2f(1.0, 0.0)), u.x),
    mix(skyHash(i + vec2f(0.0, 1.0)), skyHash(i + vec2f(1.0, 1.0)), u.x),
    u.y
  );
}
fn skyFbm(p0: vec2f) -> f32 {
  var p = p0; var v = 0.0; var a = 0.5;
  for (var i = 0; i < 4; i++) {
    v += a * skyNoise(p);
    p = p * 2.04 + vec2f(17.3, 9.2);
    a *= 0.5;
  }
  return v;
}

@fragment
fn fs_sky(i: SkyOut) -> @location(0) vec4f {
  let tanHalf = tan(camera.fov * 0.5);
  // Note: our right vector in buildCamera is [-cy, 0, sy], while computeViewProjection X = forward x up = -right
  let camRight = normalize(cross(camera.forward, camera.up));
  let rd = normalize(camera.forward + camRight * (i.ndc.x * tanHalf * camera.aspect) + camera.up * (i.ndc.y * tanHalf));
  let y = clamp(rd.y, -0.2, 1.0);
  let night = camera.service.x;
  let storm = camera.service.y;
  let flash = camera.service.z;
  let sunDir = normalize(cityFxSun[0].xyz);
  let sunCos = max(0.0, dot(rd, sunDir));

  // Vivid linear Rayleigh day & night sky gradients (crisp blue even near horizon!)
  let dayZenith = vec3f(0.035, 0.16, 0.58);
  let dayHorizon = vec3f(0.24, 0.50, 0.86);
  let stormZenith = vec3f(0.035, 0.05, 0.085);
  let stormHorizon = vec3f(0.14, 0.17, 0.22);
  let nightZenith = vec3f(0.006, 0.012, 0.036);
  let nightHorizon = vec3f(0.025, 0.045, 0.095);

  let lowSun = (1.0 - smoothstep(0.14, 0.58, sunDir.y)) * (1.0 - night) * (1.0 - storm * 0.82);
  let hMix = pow(1.0 - max(0.0, y), 4.2);
  let goldenZenith = vec3f(0.045, 0.12, 0.38);
  let goldenHorizon = mix(vec3f(0.88, 0.46, 0.22), vec3f(0.98, 0.56, 0.24), pow(sunCos, 2.0));
  let clearDay = mix(mix(dayZenith, goldenZenith, lowSun * 0.65), mix(dayHorizon, goldenHorizon, lowSun * 0.88), hMix);
  var skyDay = mix(clearDay, mix(stormZenith, stormHorizon, hMix), storm * 0.88);
  var skyNight = mix(nightZenith, nightHorizon, hMix);
  var col = mix(skyDay, skyNight, night);

  // Warm sun corona & crisp solar disc (fades in storm/night)
  let sunVis = select(1.-night*.96,1.-smoothstep(.0,.86,night),camera.space>0u) * (1.0 - storm * 0.85);
  col += vec3f(1.0, 0.52, 0.22) * pow(sunCos, 3.0) * 0.32 * lowSun * sunVis;
  col += vec3f(0.95, 0.68, 0.36) * pow(sunCos, 8.0) * 0.28 * sunVis;
  col += vec3f(1.0, 0.90, 0.70) * pow(sunCos, 72.0) * 0.75 * sunVis;
  col += vec3f(3.0, 2.7, 2.2) * smoothstep(0.9990, 0.9996, sunCos) * sunVis;

  // Moon & twinkling stars at night
  if (camera.space>0u && night>.003){
    ${cityNight}
  }else if (night > 0.08) {
    let moonDir = normalize(vec3f(-0.35, 0.52, 0.78));
    let moonCos = max(0.0, dot(rd, moonDir));
    col += vec3f(0.32, 0.44, 0.68) * pow(moonCos, 28.0) * 0.35 * night * (1.0 - storm * 0.8);
    col += vec3f(1.3, 1.4, 1.55) * smoothstep(0.9991, 0.99965, moonCos) * night * (1.0 - storm * 0.85);
    if (rd.y > 0.02) {
      let sp = floor(rd.xz / (rd.y + 0.14) * 180.0);
      let star = step(0.9955, skyHash(sp));
      let tw = 0.65 + 0.35 * sin(camera.time * 3.1 + skyHash(sp + 13.7) * 40.0);
      col += vec3f(0.9, 0.95, 1.0) * star * tw * smoothstep(0.02, 0.14, rd.y) * night * (1.0 - storm);
    }
  }

  // Layered drifting cumulus clouds visible all the way down near the horizon!
  if (rd.y > 0.005) {
    let uv = rd.xz / (rd.y + 0.18) * 0.48 + vec2f(camera.time * 0.005, camera.time * 0.002);
    let n1 = skyFbm(uv * 2.1);
    let n2 = skyFbm(uv * 4.5 - vec2f(camera.time * 0.008, 0.0));
    let cov = mix(0.45, 0.20, storm);
    var dens = smoothstep(cov, cov + 0.30, n1 * 0.70 + n2 * 0.30) * smoothstep(0.005, 0.055, rd.y);
    let sunlit = smoothstep(0.35, 0.78, n2 + pow(sunCos, 3.0) * 0.28);
    let cloudDay = mix(vec3f(0.48, 0.56, 0.70), vec3f(1.15, 1.13, 1.10), sunlit);
    let cloudStorm = mix(vec3f(0.08, 0.10, 0.14), vec3f(0.24, 0.27, 0.33), sunlit);
    let cloudNight = vec3f(0.035, 0.05, 0.085);
    var cloudCol = mix(mix(cloudDay, cloudStorm, storm * 0.90), cloudNight, night);
    ${cloudLight}
    cloudCol += vec3f(0.75, 0.88, 1.0) * flash * (0.45 + 0.55 * n2);
    col = mix(col, cloudCol, dens * mix(0.76, 0.95, storm));
  }

  // Storm sheet lightning glow
  col += vec3f(0.42, 0.52, 0.72) * flash * 0.65;
  // Below-horizon soft atmospheric ground mist
  if (rd.y < 0.0) {
    let groundFog = mix(mix(vec3f(0.24, 0.44, 0.72), vec3f(0.12, 0.15, 0.20), storm), vec3f(0.02, 0.035, 0.07), night);
    // Positive depth below the horizon keeps the smoothstep edges ordered.
    col = mix(col, groundFog, smoothstep(0.0, 0.18, -rd.y));
  }
  // Clean ACES-like filmic tone-map preserving vivid sky saturation
  let a = col * (2.51 * col + 0.03);
  let b = col * (2.43 * col + 0.59) + 0.14;
  return vec4f(pow(clamp(a / b, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2)), 1.0);
}
`;
  const module = device.createShaderModule({ label: "sky.builtin", code });
  const bgl = device.createBindGroupLayout({
    label: "sky.bgl",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
    ],
  });
  const bg = device.createBindGroup({
    label: "sky.bg",
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: resources.buffers.camera } },
      { binding: 1, resource: { buffer: resources.buffers.byName.get("cityFxSun") } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "sky.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    vertex: { module, entryPoint: "vs_sky" },
    fragment: { module, entryPoint: "fs_sky", targets: [{ format }] },
    primitive: { topology: "triangle-strip", cullMode: "none" },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: "less-equal" },
  });
  return { pipeline, bindGroups: [bg] };
}

/**
 * Create a portal-pass render pipeline (rgba16float target, portalCamera uniform)
 * so aperture.js portals show a live 3D view out the linked portal!
 */
export function createPortalPipeline(device, tool, module, wgslSource, resources, depthFormat) {
  const portalRes = {
    ...resources,
    buffers: { ...resources.buffers, camera: resources.buffers.portalCamera },
  };
  return createPipeline(device, tool, module, wgslSource, portalRes, "rgba16float", depthFormat);
}

export function uploadPortalCamera(device, buffers, camera) {
  const cam = new ArrayBuffer(176);
  const cf = new Float32Array(cam);
  const put3 = (byteOff, v) => { const fi = byteOff / 4; cf[fi] = v[0]; cf[fi + 1] = v[1]; cf[fi + 2] = v[2]; };
  put3(0, camera.at);
  put3(16, camera.forward);
  put3(32, camera.up);
  put3(48, camera.right);
  cf[15] = camera.fov;
  cf[16] = 1.0;
  cf[17] = 0.08;
  cf[18] = 800;
  cf[19] = camera.time || 0;
  cf[22] = 512; cf[23] = 512;
  const mv = new Float32Array(computeViewProjection({ ...camera, aspect: 1.0, near: 0.08, far: 800 }));
  for (let i = 0; i < 16; i++) cf[24 + i] = mv[i];
  cf[40] = camera.nightfall || 0;
  cf[41] = camera.storm || 0;
  device.queue.writeBuffer(buffers.portalCamera, 0, cam);
}

export function uploadHiddenBodies(device, buffers, bodyIds) {
  if (!buffers?.hiddenBodies) return;
  const arr = new Uint32Array(16);
  const n = Math.min(16, bodyIds?.length || 0);
  for (let i = 0; i < n; i++) arr[i] = bodyIds[i] >>> 0;
  device.queue.writeBuffer(buffers.hiddenBodies, 0, arr);
}

export function createSceneTarget(device, width, height) {
  const tex = device.createTexture({
    label: "scene.hdr",
    size: [width, height],
    format: "rgba16float",
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  });
  return { tex, view: tex.createView() };
}

export function createPostPipeline(device, swapchainFormat) {
  const code = /* wgsl */`
struct PostParams {
  bloom: f32,
  vignette: f32,
  hurt: f32,
  time: f32,
  texelSize: vec2f,
  night: f32,
  pad: f32,
}
@group(0) @binding(0) var<uniform> params: PostParams;
@group(0) @binding(1) var sceneTex: texture_2d<f32>;
@group(0) @binding(2) var sceneSampler: sampler;

struct PostOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex fn vs_post(@builtin(vertex_index) idx: u32) -> PostOut {
  let x = f32(idx & 1u) * 4.0 - 1.0;
  let y = f32(idx >> 1u) * 4.0 - 1.0;
  var o: PostOut;
  o.pos = vec4f(x, y, 0.0, 1.0);
  o.uv = vec2f(x * 0.5 + 0.5, 0.5 - y * 0.5);
  return o;
}

fn sanitize(c: vec3f) -> vec3f {
  let r = select(0.0, clamp(c.r, 0.0, 32.0), c.r >= 0.0 && c.r <= 65000.0);
  let g = select(0.0, clamp(c.g, 0.0, 32.0), c.g >= 0.0 && c.g <= 65000.0);
  let b = select(0.0, clamp(c.b, 0.0, 32.0), c.b >= 0.0 && c.b <= 65000.0);
  return vec3f(r, g, b);
}

fn brightKnee(c: vec3f, night: f32) -> vec3f {
  let s = sanitize(c);
  let l = max(s.r, max(s.g, s.b));
  let safeNight = clamp(select(0.0, night, night >= 0.0 && night <= 1e4), 0.0, 1.0);
  // Higher threshold in daylight so bright skies/clouds (<= 1.0) don't wash out;
  // lower quadratic soft knee at night so headlights, neon, and windows glow naturally.
  let thresh = mix(1.06, 0.88, safeNight);
  let knee = mix(0.10, 0.16, safeNight);
  let soft = clamp(l - (thresh - knee), 0.0, 2.0 * knee);
  let rq = (soft * soft) / max(4.0 * knee, 1e-4);
  let kneeAmt = max(rq, max(0.0, l - thresh));
  // Separate HDR emissive/headlight/fire glow preservation (> 1.02) with smooth compression
  let hdrGlow = max(0.0, l - 1.02);
  let weight = kneeAmt / (1.0 + kneeAmt * 0.14) + hdrGlow * 0.25 / (1.0 + hdrGlow * 0.18);
  return min(s * (weight / max(l, 1e-4)), vec3f(6.0));
}

@fragment fn fs_post(v: PostOut) -> @location(0) vec4f {
  var col = sanitize(textureSample(sceneTex, sceneSampler, v.uv).rgb);
  let safeNight = clamp(select(0.0, params.night, params.night >= 0.0 && params.night <= 1e4), 0.0, 1.0);

  // Dual-radius 13-tap bloom with quadratic soft knee & HDR emissive preservation
  if (params.bloom > 0.001) {
    let t1 = params.texelSize * 2.2;
    let t2 = params.texelSize * 5.8;
    var b = brightKnee(col, safeNight);
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f(-t1.x, -t1.y)).rgb, safeNight);
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( t1.x, -t1.y)).rgb, safeNight);
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f(-t1.x,  t1.y)).rgb, safeNight);
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( t1.x,  t1.y)).rgb, safeNight);
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( t2.x,  0.0)).rgb, safeNight) * 0.7;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f(-t2.x,  0.0)).rgb, safeNight) * 0.7;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( 0.0,  t2.y)).rgb, safeNight) * 0.7;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( 0.0, -t2.y)).rgb, safeNight) * 0.7;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f(-t2.x, -t2.y)).rgb, safeNight) * 0.5;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( t2.x, -t2.y)).rgb, safeNight) * 0.5;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f(-t2.x,  t2.y)).rgb, safeNight) * 0.5;
    b += brightKnee(textureSample(sceneTex, sceneSampler, v.uv + vec2f( t2.x,  t2.y)).rgb, safeNight) * 0.5;
    let bloomGain = mix(0.38, 0.54, safeNight);
    col += (b / 9.8) * params.bloom * bloomGain;
  }

  // Soft HDR highlight roll-off (no double gamma — scene shaders already output sRGB)
  let luma = dot(col, vec3f(0.2126, 0.7152, 0.0722));
  if (luma > 1.0) {
    col = col / (1.0 + (luma - 1.0) * 0.45);
  }

  // Subtle radial vignette
  let d = v.uv - vec2f(0.5);
  let r2 = dot(d, d);
  col *= 1.0 - r2 * 0.48 * params.vignette;

  // Zombies crimson damage / low-HP wash
  if (params.hurt > 0.001) {
    let edge = smoothstep(0.10, 0.52, r2);
    let pulse = 0.85 + 0.15 * sin(params.time * 7.0);
    let wash = clamp(edge * params.hurt * pulse * 0.85, 0.0, 0.78);
    col = mix(col, vec3f(0.62, 0.04, 0.05), wash);
  }

  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;
  const module = device.createShaderModule({ label: "post.builtin", code });
  const bgl = device.createBindGroupLayout({
    label: "post.bgl",
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "post.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    vertex: { module, entryPoint: "vs_post" },
    fragment: { module, entryPoint: "fs_post", targets: [{ format: swapchainFormat }] },
    primitive: { topology: "triangle-list" },
  });
  const uniformBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear" });
  return { pipeline, bgl, uniformBuf, sampler, bindGroup: null, code };
}

export function rebuildPostBindGroup(device, postState, sceneColorView) {
  if (!postState || !sceneColorView) return;
  postState.bindGroup = device.createBindGroup({
    label: "post.bg",
    layout: postState.bgl,
    entries: [
      { binding: 0, resource: { buffer: postState.uniformBuf } },
      { binding: 1, resource: sceneColorView },
      { binding: 2, resource: postState.sampler },
    ],
  });
}

export function uploadPostParams(device, postState, { bloom = 1, vignette = 1, hurt = 0, time = 0, width = 1280, height = 720, night = 0 }) {
  if (!postState) return;
  postState.glowing=bloom>0.001;
  const safeNight = Number.isFinite(night) ? Math.max(0, Math.min(1, night)) : 0;
  const f = new Float32Array([bloom, vignette, hurt, time, 1 / Math.max(1, width), 1 / Math.max(1, height), safeNight, 0]);
  device.queue.writeBuffer(postState.uniformBuf, 0, f);
}

export function uploadDynLights(device, buffers, { lights = [], reflectionsOn = true, dynLightsOn = true, wetness = 0, city=null }) {
  if (!buffers?.dynLights) return;
  const f = new Float32Array(292+CITY_LIGHT_FLOATS);
  if(city)f.set(city,292);
  let cnt = 0;
  for (let i = 0; i < lights.length && cnt < 24; i++) {
    const L = lights[i];
    if (!L || !L.pos || !L.color) continue;
    const px = L.pos[0], py = L.pos[1], pz = L.pos[2];
    const rad = L.radius || 16;
    const cr = L.color[0], cg = L.color[1], cb = L.color[2];
    const inten = L.intensity ?? 1.0;
    if (!Number.isFinite(px + py + pz + rad + cr + cg + cb + inten) || rad <= 0.1 || inten <= 0) continue;
    const base = 4 + cnt * 12;
    f[base + 0] = px; f[base + 1] = py; f[base + 2] = pz; f[base + 3] = rad;
    f[base + 4] = cr; f[base + 5] = cg; f[base + 6] = cb; f[base + 7] = inten;
    if (L.dir && Number.isFinite(L.dir[0] + L.dir[1] + L.dir[2])) {
      const dl = Math.hypot(L.dir[0], L.dir[1], L.dir[2]);
      if (dl > 1e-4) {
        f[base + 8] = L.dir[0] / dl; f[base + 9] = L.dir[1] / dl; f[base + 10] = L.dir[2] / dl;
        f[base + 11] = Number.isFinite(L.coneCos) ? L.coneCos : 0.75;
      } else {
        f[base + 11] = -1.0;
      }
    } else {
      f[base + 11] = -1.0;
    }
    cnt++;
  }
  f[0] = cnt;
  f[1] = reflectionsOn ? 1.0 : 0.0;
  f[2] = dynLightsOn ? 1.0 : 0.0;
  f[3] = Number.isFinite(wetness) ? Math.max(0, Math.min(1, wetness)) : 0;
  device.queue.writeBuffer(buffers.dynLights, 0, f);
  return cnt;
}

const CUBE_FACES = [
  { forward: [ 1,  0,  0], up: [0, 1,  0], right: [ 0, 0, -1] }, // +X
  { forward: [-1,  0,  0], up: [0, 1,  0], right: [ 0, 0,  1] }, // -X
  { forward: [ 0,  1,  0], up: [0, 0, -1], right: [ 1, 0,  0] }, // +Y
  { forward: [ 0, -1,  0], up: [0, 0,  1], right: [ 1, 0,  0] }, // -Y
  { forward: [ 0,  0,  1], up: [0, 1,  0], right: [ 1, 0,  0] }, // +Z
  { forward: [ 0,  0, -1], up: [0, 1,  0], right: [-1, 0,  0] }, // -Z
];

export function uploadCubeFaceCamera(device, buffers, origin, faceIdx, camMeta) {
  const b = CUBE_FACES[faceIdx % 6];
  const cam = new ArrayBuffer(176);
  const cf = new Float32Array(cam);
  const put3 = (byteOff, v) => { const fi = byteOff / 4; cf[fi] = v[0]; cf[fi + 1] = v[1]; cf[fi + 2] = v[2]; };
  put3(0, origin);
  put3(16, b.forward);
  put3(32, b.up);
  put3(48, b.right);
  cf[15] = Math.PI * 0.5;
  cf[16] = 1.0;
  cf[17] = 0.2;
  cf[18] = 800;
  cf[19] = camMeta.time || 0;
  new Uint32Array(cam)[20] = camMeta.northShift || 0;
  cf[22] = 256; cf[23] = 256;
  const mv = new Float32Array(computeViewProjection({
    at: origin, forward: b.forward, up: b.up, right: b.right,
    fov: Math.PI * 0.5, aspect: 1.0, near: 0.2, far: 800,
  }));
  for (let i = 0; i < 16; i++) cf[24 + i] = mv[i];
  cf[40] = camMeta.nightfall || 0;
  cf[41] = camMeta.storm || 0;
  device.queue.writeBuffer(buffers.cubeCamera, 0, cam);
}

/**
 * Self-contained 256x256 cubemap renderer (sky + standing city) that NEVER binds silverFace
 * so there is zero WebGPU texture read/write hazard.
 */
export function createCubeEnvPipelines(device, resources) {
  const code = /* wgsl */`
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<storage, read> cityFxSolids: array<vec4u>;
@group(0) @binding(2) var<storage, read> cityFxPaint: array<vec4f>;
@group(0) @binding(3) var<storage, read> cityFxSun: array<vec4f>;

struct SkyOut { @builtin(position) pos: vec4f, @location(0) dir: vec3f }
@vertex fn vs_csky(@builtin(vertex_index) vi: u32) -> SkyOut {
  let c = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(-1., 1.), vec2f(1., 1.))[vi % 4u];
  let rd = normalize(camera.forward + camera.right * c.x + camera.up * c.y);
  return SkyOut(vec4f(c, 0.9999, 1.0), rd);
}
@fragment fn fs_csky(i: SkyOut) -> @location(0) vec4f {
  let rd = normalize(i.dir);
  let y = clamp(rd.y, -0.2, 1.0);
  let night = camera.service.x;
  let storm = camera.service.y;
  let dayCol = mix(vec3f(0.62, 0.76, 0.92), vec3f(0.14, 0.36, 0.74), pow(max(0.0, y), 0.65));
  let nightCol = mix(vec3f(0.05, 0.08, 0.14), vec3f(0.015, 0.025, 0.06), max(0.0, y));
  var col = mix(dayCol, nightCol, night);
  col = mix(col, vec3f(0.28, 0.32, 0.38) * (1.0 - night * 0.75), storm * 0.55);
  return vec4f(col, 1.0);
}

struct CityOut {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) n: vec3f,
  @location(2) @interpolate(flat) mat: u32,
}
@vertex fn vs_ccity(@builtin(vertex_index) vi: u32, @builtin(instance_index) inst: u32) -> CityOut {
  let row = inst / 3u;
  let ax = inst % 3u;
  let entry = cityFxSolids[row];
  var o: CityOut;
  if (entry.w == 0u) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); return o; }
  let xLo = f32(entry.x & 65535u) * 0.0625 - 2048.0;
  let xHi = f32(entry.x >> 16u) * 0.0625 - 2048.0;
  let yLo = f32(entry.y & 65535u) * 0.0625 - 2048.0;
  let yHi = f32(entry.y >> 16u) * 0.0625 - 2048.0;
  let zLo = f32(entry.z & 65535u) * 0.0625 - 2048.0;
  let zHi = f32(entry.z >> 16u) * 0.0625 - 2048.0;
  var lo = vec3f(xLo, yLo, zLo);
  var hi = vec3f(xHi, yHi, zHi);
  if(camera.space!=0u){
    // The reflection pass sees the same 1/80 m grid and high-precision
    // fitted spans as the main view. Keep scale and orientation consistent.
    if(entry.y<1073741824u){
      let a=vec3f(entry.xyz&vec3u(524287u,131071u,524287u))-vec3f(262144.,65536.,262144.);
      lo=a*.0015625;
      hi=(a+vec3f(entry.xyz>>vec3u(19u,17u,19u))+1.)*.0015625;
    }else{
      lo=(vec3f(entry.xyz&vec3u(65535u))-32768.)*.0125;
      hi=(vec3f(entry.xyz>>vec3u(16u))-32768.)*.0125;
    }
  }
  let basis = array<vec3f, 3>(vec3f(1.,0.,0.), vec3f(0.,1.,0.), vec3f(0.,0.,1.));
  let un = basis[ax];
  let ua = basis[(ax + 1u) % 3u];
  let ub = basis[(ax + 2u) % 3u];
  let center = (lo + hi) * 0.5;
  let sign = select(0.0, 1.0, dot(camera.at - center, un) > 0.0);
  let j = vi % 4u;
  let u = un * sign + ua * f32(j & 1u) + ub * f32(j >> 1u);
  let pt = select(lo, hi, u > vec3f(0.5));
  o.pos = camera.matrix * vec4f(pt, 1.0);
  o.at = pt;
  o.n = un * (sign * 2.0 - 1.0);
  o.mat = entry.w & 127u;
  return o;
}
@fragment fn fs_ccity(i: CityOut) -> @location(0) vec4f {
  let night = camera.service.x;
  let sunDir = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let ndl = max(0.0, dot(i.n, sunDir));
  var base = vec3f(0.45, 0.44, 0.42);
  if (i.mat < 64u) {
    let p = cityFxPaint[i.mat].rgb;
    if (dot(p, p) > 0.001) { base = p; }
  } else {
    base = vec3f(0.24, 0.30, 0.38);
  }
  var col = base * mix(0.32 + 0.95 * ndl, 0.07 + 0.10 * ndl, night);
  if(camera.space>0u&&i.mat>=64u){
    let office=i.mat>=72u&&i.mat<76u;
    let brick=i.mat>=68u&&i.mat<72u;
    let tint=select(vec3f(.277,.264,.219),vec3f(.073,.147,.182),office);
    var surface=select(tint,vec3f(.22,.073,.045),brick);
    if(i.mat>=76u){surface=vec3f(.142,.157,.17);}
    if(i.mat>=81u&&i.mat<=84u){surface=vec3f(.056,.154,.071);}
    col=surface*mix(.47+.81*ndl,.119+.083*ndl,night);
    if(i.mat==85u||i.mat==86u){col+=mix(vec3f(1.,.61,.26),vec3f(.32,.72,.99),f32(i.mat-85u))*night;}
    if((i.mat<76u||i.mat==88u)&&abs(i.n.y)<.5){
      let q=floor((i.at.xz+vec2f(16.))/32.);
      let tone=fract(sin(dot(q+vec2f(.177,31.42),vec2f(127.1,311.7)))*43758.5453);
      let glass=select(vec3f(.97,.547,.273),vec3f(.41,.67,.894),tone>.54);
      let y=fract(i.at.y/3.325);
      let light=select(.198,.726,i.mat==88u);
      col+=glass*night*light*smoothstep(.12,.27,y)*(1.-smoothstep(.78,.92,y));
    }
  }else if (i.mat >= 64u && night > 0.05 && abs(i.n.y) < 0.5) {
    let fy = fract(i.at.y / 3.6);
    let fx = fract((i.at.x + i.at.z) / 2.8);
    let win = step(0.25, fy) * step(0.15, fx) * step(fx, 0.85);
    col += vec3f(0.95, 0.72, 0.42) * win * night * 0.55;
  }
  return vec4f(col, 1.0);
}
`;
  const module = device.createShaderModule({ label: "cubeEnv.builtin", code });
  const bgl = device.createBindGroupLayout({
    label: "cubeEnv.bgl",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
    ],
  });
  const bg = device.createBindGroup({
    label: "cubeEnv.bg",
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: resources.buffers.cubeCamera } },
      { binding: 1, resource: { buffer: resources.buffers.byName.get("cityFxSolids") } },
      { binding: 2, resource: { buffer: resources.buffers.byName.get("cityFxPaint") } },
      { binding: 3, resource: { buffer: resources.buffers.byName.get("cityFxSun") } },
    ],
  });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const skyPipe = device.createRenderPipeline({
    label: "cubeSky.pipe",
    layout,
    vertex: { module, entryPoint: "vs_csky" },
    fragment: { module, entryPoint: "fs_csky", targets: [{ format: "rgba16float" }] },
    primitive: { topology: "triangle-strip", cullMode: "none" },
    depthStencil: { format: "depth24plus", depthWriteEnabled: false, depthCompare: "less-equal" },
  });
  const cityPipe = device.createRenderPipeline({
    label: "cubeCity.pipe",
    layout,
    vertex: { module, entryPoint: "vs_ccity" },
    fragment: { module, entryPoint: "fs_ccity", targets: [{ format: "rgba16float" }] },
    primitive: { topology: "triangle-strip", cullMode: "none" },
    depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" },
  });
  const visible=device.createShaderModule({label:'Reflected district',code:code.replace('@builtin(instance_index) inst: u32','@location(0) inst: u32')});
  const reflected=device.createRenderPipeline({
    label:'Reflected city / selected walls',layout,
    vertex:{module:visible,entryPoint:'vs_ccity',buffers:[{arrayStride:4,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'uint32'}]}]},
    fragment:{module:visible,entryPoint:'fs_ccity',targets:[{format:'rgba16float'}]},
    primitive:{topology:'triangle-strip',cullMode:'none'},
    depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}
  });
  return { skyPipe, cityPipe, bg, compact:{pipeline:reflected,bindGroups:[bg]} };
}

/**
 * Render one frame: optional 256x256 cubemap face, optional 2048x2048 shadow depth pass,
 * optional 512x512 live portal pass, HDR main color+depth pass, and fullscreen post-processing pass.
 */
export function renderFrame({
  device, context, depthView, cubePass, shadowDepthView, shadowDrawCalls, prepareSpans, surface,
  portalColorView, portalDepthView, portalDrawCalls,
  sceneColorView, postPass, drawCalls, clearColor,
}) {
  const encoder = device.createCommandEncoder();
  if(prepareSpans)prepareSpans(encoder);
  if (cubePass && cubePass.colorView && cubePass.depthView && cubePass.drawCalls?.length) {
    const cpass = encoder.beginRenderPass({
      colorAttachments: [{
        view: cubePass.colorView,
        loadOp: "clear",
        storeOp: "store",
        clearValue: cubePass.clearColor || clearColor || { r: 0.45, g: 0.62, b: 0.82, a: 1 },
      }],
      depthStencilAttachment: {
        view: cubePass.depthView,
        depthLoadOp: "clear",
        depthStoreOp: "store",
        depthClearValue: 1.0,
      },
    });
    for (const dc of cubePass.drawCalls) {
      cpass.setPipeline(dc.pipeline);
      for (let i = 0; i < dc.bindGroups.length; i++) cpass.setBindGroup(i, dc.bindGroups[i]);
      if(dc.indirect){
        cpass.setVertexBuffer(0,dc.vertexBuffers[0]);
        cpass.drawIndirect(dc.indirect,dc.indirectOffset);
      }else cpass.draw(dc.vertexCount || 4, dc.instanceCount || 1, 0, 0);
    }
    cpass.end();
  }
  if (shadowDepthView && shadowDrawCalls && shadowDrawCalls.length) {
    const spass = encoder.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: {
        view: shadowDepthView,
        depthLoadOp: "clear",
        depthStoreOp: "store",
        depthClearValue: 1.0,
      },
    });
    for (const dc of shadowDrawCalls) {
      spass.setPipeline(dc.pipeline);
      for (let i = 0; i < dc.bindGroups.length; i++) spass.setBindGroup(i, dc.bindGroups[i]);
      if (dc.vertexBuffers) {
        for (let i = 0; i < dc.vertexBuffers.length; i++) spass.setVertexBuffer(i, dc.vertexBuffers[i],i===0?(dc.rowOffset||0):0);
      }
      if(dc.indexBuffer){
        spass.setIndexBuffer(dc.indexBuffer,'uint32');
        spass.drawIndexed(dc.indexCount,dc.instanceCount,0,0,dc.firstInstance||0);
      }else if(dc.indirect)spass.drawIndirect(dc.indirect,dc.indirectOffset);
      else spass.draw(dc.vertexCount || 4, dc.instanceCount || 1, 0, 0);
    }
    spass.end();
  }
  if (portalColorView && portalDepthView && portalDrawCalls && portalDrawCalls.length) {
    const ppass = encoder.beginRenderPass({
      colorAttachments: [{
        view: portalColorView,
        loadOp: "clear",
        storeOp: "store",
        clearValue: clearColor || { r: 0.45, g: 0.62, b: 0.82, a: 1 },
      }],
      depthStencilAttachment: {
        view: portalDepthView,
        depthLoadOp: "clear",
        depthStoreOp: "store",
        depthClearValue: 1.0,
      },
    });
    for (const dc of portalDrawCalls) {
      ppass.setPipeline(dc.pipeline);
      for (let i = 0; i < dc.bindGroups.length; i++) ppass.setBindGroup(i, dc.bindGroups[i]);
      ppass.draw(dc.vertexCount || 4, dc.instanceCount || 1, 0, 0);
    }
    ppass.end();
  }
  const swapTex = context.getCurrentTexture();
  if (!swapTex || swapTex.width === 0 || swapTex.height === 0) return;
  const swapView = swapTex.createView();
  const mainTarget = (sceneColorView && postPass?.bindGroup) ? sceneColorView : swapView;
  surface?.encode(encoder,depthView);
  const pass = encoder.beginRenderPass({
    colorAttachments: [{
      view: mainTarget,
      loadOp: "clear",
      storeOp: "store",
      clearValue: clearColor || { r: 0.45, g: 0.62, b: 0.82, a: 1 },
    }],
    depthStencilAttachment: {
      view: depthView,
      depthLoadOp: surface?"load":"clear",
      depthStoreOp: "store",
      depthClearValue: 1.0,
    },
  });
  for (const dc of drawCalls) {
    pass.setPipeline(dc.pipeline);
    for (let i = 0; i < dc.bindGroups.length; i++) pass.setBindGroup(i, dc.bindGroups[i]);
    if (dc.vertexBuffers) {
      for (let i = 0; i < dc.vertexBuffers.length; i++) pass.setVertexBuffer(i, dc.vertexBuffers[i],i===0?(dc.rowOffset||0):0);
    }
    if(dc.indexBuffer){
      pass.setIndexBuffer(dc.indexBuffer,'uint32');
      pass.drawIndexed(dc.indexCount,dc.instanceCount,0,0,dc.firstInstance||0);
    }else if(dc.indirect)pass.drawIndirect(dc.indirect,dc.indirectOffset);
    else pass.draw(dc.vertexCount || 4, dc.instanceCount || 1, 0, 0);
  }
  pass.end();

  if (sceneColorView && postPass?.pipeline && postPass?.bindGroup) {
    const halo=surface&&postPass.glowing&&postPass.glow?.render(encoder,swapTex.width,swapTex.height);
    const ppass = encoder.beginRenderPass({
      colorAttachments: [{
        view: swapView,
        loadOp: "clear",
        storeOp: "store",
        clearValue: { r: 0, g: 0, b: 0, a: 1 },
      }],
    });
    ppass.setPipeline(halo?.pipeline||postPass.pipeline);
    ppass.setBindGroup(0, postPass.bindGroup);
    if(halo)ppass.setBindGroup(1,halo.bindGroup);
    ppass.draw(3, 1, 0, 0);
    ppass.end();
  }
  device.queue.submit([encoder.finish()]);
}

/**
 * Forward HD PBR pipeline for fitted inlay skins (cityFxHull + skinTable),
 * rendering damaged walls, cut masonry, sloped roofs, and curbs.
 */
export function createSkinPipeline(device, resources, format, depthFormat, ids=null) {
  const code = /* wgsl */`
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
struct DynLight { posRadius: vec4f, colorInt: vec4f, dirCone: vec4f }
struct DynLights { cfg: vec4f, lights: array<DynLight, 24> }

@group(0) @binding(0)  var<uniform> camera: Camera;
@group(0) @binding(1)  var<uniform> eyeMatrix: mat4x4f;
@group(0) @binding(2)  var<uniform> hiddenBodies: array<vec4u, 4>;
@group(0) @binding(3)  var<uniform> dynLights: DynLights;
@group(0) @binding(4)  var<storage, read> skinTable: array<vec4u>;
@group(0) @binding(5)  var<storage, read> cityFxHull: array<vec4u>;
@group(0) @binding(6)  var<storage, read> cityFxFrames: array<mat4x4f>;
@group(0) @binding(7)  var<storage, read> cityFxPaint: array<vec4f>;
@group(0) @binding(8)  var<storage, read> cityFxSun: array<vec4f>;
@group(0) @binding(9)  var cityFxDepth: texture_depth_2d;
@group(0) @binding(10) var shadowSampler: sampler_comparison;
@group(0) @binding(11) var silverFace: texture_cube<f32>;
@group(0) @binding(12) var linearSampler: sampler;
@group(0) @binding(13) var patinaMap: texture_2d_array<f32>;
@group(0) @binding(14) var reliefMap: texture_2d_array<f32>;
@group(0) @binding(15) var repeatSampler: sampler;
@group(0) @binding(16) var<storage, read> cityLights: array<vec4f>;
@group(0) @binding(17) var<storage, read> cityFxWeather: array<vec4f>;

const hullBook = 4096u;
fn hullPage(slot: u32) -> u32 { return cityFxHull[slot >> 2u][slot & 3u]; }
fn hullAt(base: u32, i: u32) -> vec4u { return cityFxHull[hullBook + (hullPage(base + (i >> 8u)) & 8191u) * 256u + (i & 255u)]; }
fn hullBase(row: u32) -> u32 { return (row >> 8u) - (hullPage(row >> 8u) >> 13u); }

fn isHiddenBody(id: u32) -> bool {
  if (id == 0u) { return false; }
  for (var k: u32 = 0u; k < 4u; k = k + 1u) {
    let v = hiddenBodies[k];
    if (v.x == id || v.y == id || v.z == id || v.w == id) { return true; }
  }
  return false;
}

struct VOut {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) nx: vec3f,
  @location(2) local: vec3f,
  @location(3) tone: vec4f,
  @location(4) @interpolate(flat) skinMeta: u32,
}

fn degenVOut() -> VOut {
  var o: VOut;
  o.pos = vec4f(0.0, 0.0, -2.0, 1.0);
  return o;
}

@vertex fn vs_skin(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut {
  let blk = ii >> 5u;
  let k = ii & 31u;
  let counts = skinTable[0];
  if (blk >= counts.x) { return degenVOut(); }
  let a = skinTable[2u * (1u + blk)];
  let extra = a.w >> 22u;
  if (k > extra) { return degenVOut(); }
  let key = (a.w & 0x3fffffu) + k;

  let plate = hullAt(0u, key);
  let hdr = plate.x >> 20u;
  let side = (hdr >> 7u) & 7u;
  let axis = side >> 1u;
  if (axis > 2u) { return degenVOut(); }
  let high = (side & 1u) != 0u;
  let mat = hdr & 127u;
  let body = (plate.y >> 20u) | ((hdr & 2048u) << 1u);
  if (body > 0u && isHiddenBody(body)) { return degenVOut(); }

  let fresh = (hdr & 1024u) != 0u;
  let curved = (plate.w & 2147483648u) != 0u;
  let profile = (plate.w & 536870912u) != 0u;
  let wear = plate.z >> 20u;

  let corner = plate & vec4u(1048575u);
  let cIdx = array<u32, 4>(1u, 2u, 0u, 3u)[vi % 4u];
  let point = hullAt(hullBase(key), corner[cIdx]);
  let local = bitcast<vec3f>(point.xyz);

  let nBase = select(vec3f(0.0), vec3f(1.0), vec3u(0u, 1u, 2u) == vec3u(axis)) * select(-1.0, 1.0, high);
  let pNorm = unpack4x8snorm(point.w).xyz;
  var nx = nBase;
  if ((curved || profile) && dot(pNorm, pNorm) > 0.025) {
    nx = normalize(pNorm);
  } else if (!curved && fresh && dot(pNorm, pNorm) > 0.32 && dot(pNorm, nBase) > -0.25) {
    nx = normalize(pNorm + nBase * 0.103);
  }

  var at = local;
  if (body > 0u) {
    let frame = cityFxFrames[body];
    if (frame[3].w < 0.5) { return degenVOut(); }
    at = (frame * vec4f(local, 1.0)).xyz;
    nx = (frame * vec4f(nx, 0.0)).xyz;
  }

  var tone = vec4f(0.0);
  if (curved) {
    let other = mat ^ ((point.w >> 24u) & 63u);
    let w = array<f32, 4>(0.167, 0.333, 0.5, 0.708)[point.w >> 30u];
    tone = mix(cityFxPaint[max(mat, other)], cityFxPaint[min(mat, other)], w);
  }

  let skinMeta = (mat & 127u)
    | ((axis & 3u) << 7u)
    | (select(0u, 1u, fresh) << 9u)
    | (select(0u, 1u, curved) << 10u)
    | (select(0u, 1u, profile) << 11u)
    | ((wear & 63u) << 12u)
    | (select(0u, 1u, body > 0u) << 18u);

  var o: VOut;
  o.pos = camera.matrix * vec4f(at, 1.0);
  o.at = at;
  o.nx = nx;
  o.local = local;
  o.tone = tone;
  o.skinMeta = skinMeta;
  return o;
}

fn skinHash(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn skinPuddleRing(uv: vec2f, t: f32, scale: f32, seedOff: vec2f) -> vec2f {
  let rp = uv * scale;
  let rcell = floor(rp);
  let rf = fract(rp) - 0.5;
  let rh1 = skinHash(rcell + seedOff);
  let rh2 = skinHash(rcell + seedOff + vec2f(37.2, 17.9));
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
fn skinNoise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(skinHash(i), skinHash(i + vec2f(1.0, 0.0)), u.x),
    mix(skinHash(i + vec2f(0.0, 1.0)), skinHash(i + vec2f(1.0, 1.0)), u.x),
    u.y
  );
}
fn skinAces(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}
${buildHeightFogWgsl("skinFogHaze", { returnVec4: true })}
fn skinSunlit(p: vec3f, n: vec3f) -> f32 {
  let sunDir = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let ndlRaw = max(0.0, dot(n, sunDir));
  let bias = mix(0.11, 0.035, ndlRaw);
  let sc = eyeMatrix * vec4f(p + n * bias + sunDir * 0.04, 1.0);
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
fn skinFirelight(p: vec3f, n: vec3f) -> vec3f {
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
fn skinLocalLighting(p: vec3f, n: vec3f, night: f32) -> vec3f {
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
  return mix(0.16, 1.45, night) * incoming;
}

@fragment fn fs_skin(o: VOut) -> @location(0) vec4f {
  let night = camera.service.x;
  let nLen = length(o.nx);
  let nGeo = select(vec3f(0.0, 1.0, 0.0), o.nx / nLen, nLen > 1e-5);
  let mp = o.local;
  let mat = o.skinMeta & 127u;
  let axis = (o.skinMeta >> 7u) & 3u;
  let fresh = ((o.skinMeta >> 9u) & 1u) != 0u;
  let curved = ((o.skinMeta >> 10u) & 1u) != 0u;
  let profile = ((o.skinMeta >> 11u) & 1u) != 0u;
  let soot = (o.skinMeta >> 12u) & 63u;
  let movingBody = ((o.skinMeta >> 18u) & 1u) != 0u;

  let uv = select(select(mp.xy, mp.yz, axis == 0u), mp.xz, axis == 1u);
  let dist = length(o.at - camera.at);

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
      layer = 1; uvScale = 0.72;
      if (!fresh) {
        let cell = vec2f(uv.x * 4.35, uv.y * 13.5);
        let row = floor(cell.y);
        let st = vec2f(cell.x + 0.5 * (row - 2.0 * floor(row * 0.5)), cell.y);
        let f = fract(st);
        let mortar = smoothstep(0.0, 0.075, f.x) * smoothstep(0.0, 0.075, 1.0 - f.x) *
                     smoothstep(0.0, 0.14, f.y) * smoothstep(0.0, 0.14, 1.0 - f.y);
        let brickVar = 0.84 + 0.32 * skinHash(floor(st) + vec2f(f32(mat), 3.1));
        let fade = 1.0 - smoothstep(28.0, 110.0, dist);
        let brickCol = col * brickVar;
        let mortarCol = mix(col * 0.55, vec3f(0.48, 0.46, 0.42), 0.65);
        col = mix(col, mix(mortarCol, brickCol, mortar), fade * select(0.92, 0.35, axis == 1u));
      }
    } else if (mat == 4u || mat == 1u || mat == 16u || mat == 44u) {
      layer = 3; uvScale = 0.85;
    } else if (mat == 5u || mat == 6u || mat == 20u || mat == 21u || mat == 28u || mat == 45u || mat == 51u) {
      layer = select(0, 2, mat == 20u || mat == 21u || mat == 28u || mat == 51u);
      uvScale = 0.42;
      if (!fresh) {
        let pGrid = select(vec2f(0.42, 0.36), vec2f(0.85, 0.85), mat == 21u || mat == 45u);
        let pf = fract(uv * pGrid);
        let seam = smoothstep(0.0, 0.025, pf.x) * smoothstep(0.0, 0.025, 1.0 - pf.x) *
                   smoothstep(0.0, 0.025, pf.y) * smoothstep(0.0, 0.025, 1.0 - pf.y);
        let pVar = 0.92 + 0.16 * skinHash(floor(uv * pGrid));
        let fade = 1.0 - smoothstep(35.0, 140.0, dist);
        col = mix(col, col * pVar * (0.82 + 0.18 * seam), fade);
      }
    } else if (mat == 8u || mat == 9u || mat == 15u || mat == 40u) {
      layer = 6; uvScale = 0.90;
      if (!fresh) {
        let pf = fract(uv.y * 5.5);
        let seam = smoothstep(0.0, 0.05, pf) * smoothstep(0.0, 0.05, 1.0 - pf);
        col *= (0.86 + 0.14 * seam);
      }
    } else if (mat == 11u || mat == 24u || mat == 29u || mat == 30u || mat == 36u || mat == 54u || mat == 55u) {
      layer = 4; uvScale = 1.15; metal = 0.78; rough = min(rough, 0.42);
    } else if ((mat >= 31u && mat <= 35u) || mat == 56u) {
      layer = 4; uvScale = 0.8; metal = 0.18; rough = min(rough, 0.24);
    } else if (mat == 18u || mat == 50u || mat == 52u || mat == 53u) {
      layer = 5; rough = 0.2;
      emit = col * mix(0.65, 2.8, night);
    } else if (mat == 12u || mat == 27u || mat == 49u) {
      layer = 5; uvScale = 0.55;
    } else {
      layer = 7; uvScale = 0.65;
    }
  }

  if (curved) {
    col = o.tone.rgb;
    rough = clamp(select(0.78, o.tone.a, o.tone.a > 0.01), 0.06, 0.99);
  }
  if (fresh) {
    rough = max(rough, 0.88);
    metal *= 0.25;
  }
  if (!curved && !profile && soot > 0u) {
    let sAmt = f32(soot) / 63.0;
    col *= 1.0 - sAmt * 0.72;
    rough = mix(rough, 0.95, sAmt);
    metal *= 1.0 - sAmt * 0.85;
  }

  let pat = textureSample(patinaMap, repeatSampler, uv * uvScale, layer).rgb;
  let rel = textureSample(reliefMap, repeatSampler, uv * uvScale, layer).rgb;
  let texFade = 1.0 - smoothstep(55.0, 240.0, dist);
  col *= mix(1.0, 0.78 + 0.44 * pat.g, texFade * 0.85);
  rough = clamp(rough + (pat.r - 0.5) * 0.22 * texFade, 0.05, 0.99);

  let refUp = select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(nGeo.y) > 0.92);
  let tAxis = normalize(cross(refUp, nGeo));
  let bAxis = cross(nGeo, tAxis);
  let bumpStr = select(0.32, 0.42, fresh) * texFade;
  var n = normalize(nGeo + (tAxis * (rel.r * 2.0 - 1.0) + bAxis * (rel.g * 2.0 - 1.0)) * bumpStr);

  if (dynLights.cfg.w > 0.01 && nGeo.y > 0.82 && mat != 10u) {
    let wet = clamp(dynLights.cfg.w, 0.0, 1.0);
    let pNoise = skinNoise(mp.xz * 0.11) * 0.65 + skinNoise(mp.xz * 0.34) * 0.35;
    let dampMask = wet * mix(0.42, 0.82, smoothstep(0.18, 0.44, pNoise));
    let puddleMask = smoothstep(0.36, 0.62, pNoise) * wet;
    col *= 1.0 - dampMask * 0.16 - puddleMask * 0.18;
    rough = mix(rough, mix(0.30, 0.18, dampMask), dampMask * 0.65);
    rough = mix(rough, 0.045, puddleMask);
    var nWet = normalize(mix(n, nGeo, clamp(dampMask * 0.32 + puddleMask * 0.90, 0.0, 0.94)));
    let rippleFade = (1.0 - smoothstep(14.0, 52.0, dist)) * smoothstep(0.12, 0.55, puddleMask);
    if (rippleFade > 0.005) {
      let safeT = select(0.0, camera.time - 1000.0 * floor(camera.time * 0.001), camera.time >= -1e6 && camera.time <= 1e6);
      let r1 = skinPuddleRing(mp.xz, safeT * 1.15, 1.9, vec2f(0.0, 0.0));
      let uvRot = vec2f(mp.x * 0.8 - mp.z * 0.6, mp.x * 0.6 + mp.z * 0.8);
      let r2 = skinPuddleRing(uvRot, safeT * 1.45, 2.85, vec2f(19.3, 47.1));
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

  let toEye = camera.at - o.at;
  let eyeDist = length(toEye);
  let viewDir = select(vec3f(0.0, 1.0, 0.0), toEye / eyeDist, eyeDist > 1e-4);
  let sunDir = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let ndl = max(0.0, dot(n, sunDir));
  let ndv = clamp(dot(n, viewDir), 0.02, 1.0);
  let shadow = select(1.0, skinSunlit(o.at, nGeo), ndl > 0.01);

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
  let groundContact = mix(0.54, 1.0, groundRise);
  let underMask = smoothstep(0.05, 0.75, -nGeo.y) * (1.0 - smoothstep(0.02, 0.55, max(0.0, o.at.y)));
  let underAO = 1.0 - underMask * 0.26;
  let microAO = mix(1.0, clamp(0.86 + 0.28 * pat.b, 0.78, 1.0), texFade * 0.70);
  let debrisAO = select(1.0, 1.0 - (1.0 - smoothstep(0.0, 0.28, max(0.0, o.at.y))) * 0.16, movingBody || fresh);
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
  let fresnel = f0 + (1.0 - f0) * pow(max(0.0, 1.0 - ndv), 5.0);
  let directSpec = fresnel * specD * 0.35 * ndl * (0.08 + 0.92 * shadow) * sunCol * directAO;

  var envRefl = vec3f(0.0);
  if (dynLights.cfg.y > 0.5) {
    let cube = textureSampleLevel(silverFace, linearSampler, reflect(-viewDir, n), rough * 4.0).rgb;
    if (dot(cube, cube) > 1e-5) {
      envRefl = cube * fresnel * (1.0 - rough * 0.78) * envAO;
    }
  }
  let dyn = skinFirelight(o.at, n) + skinLocalLighting(o.at, n, night);
  let dynSpec = fresnel * dyn * (0.35 + (1.0 - rough) * 1.1) * dynAO;

  let diffuse = col * (1.0 - metal * 0.85) * ((mix(hemiDay, hemiNight, night) + bounce + flashBoost) * contactAO + sunCol * ndl * (0.05 + 0.95 * shadow) * directAO + dyn * dynAO);
  let lit = clamp(diffuse + directSpec + envRefl + dynSpec + emit, vec3f(0.0), vec3f(64.0));
  let fogged = skinFogHaze(lit, o.at);
  let safeEmit = clamp(emit, vec3f(0.0), vec3f(16.0));
  let hdrEmit = max(vec3f(0.0), safeEmit - vec3f(0.95)) * 0.55 * (1.0 - clamp(fogged.a, 0.0, 1.0) * 0.75);
  return vec4f(pow(max(vec3f(0.0), skinAces(fogged.rgb)), vec3f(1.0 / 2.2)) + hdrEmit, 1.0);
}
`;
  const mod = device.createShaderModule({ label: "skin.pbr", code:ids?code.replace('@builtin(instance_index) ii: u32','@location(0) ii: u32'):code });
  const bgl = device.createBindGroupLayout({
    label: "skin.pbr.bgl",
    entries: [
      { binding: 0,  visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1,  visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 2,  visibility: GPUShaderStage.VERTEX,   buffer: { type: "uniform" } },
      { binding: 3,  visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 4,  visibility: GPUShaderStage.VERTEX,   buffer: { type: "read-only-storage" } },
      { binding: 5,  visibility: GPUShaderStage.VERTEX,   buffer: { type: "read-only-storage" } },
      { binding: 6,  visibility: GPUShaderStage.VERTEX,   buffer: { type: "read-only-storage" } },
      { binding: 7,  visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      { binding: 8,  visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      { binding: 9,  visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "depth", viewDimension: "2d" } },
      { binding: 10, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "comparison" } },
      { binding: 11, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float", viewDimension: "cube" } },
      { binding: 12, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
      { binding: 13, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float", viewDimension: "2d-array" } },
      { binding: 14, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float", viewDimension: "2d-array" } },
      { binding: 15, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
      { binding: 16, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      { binding: 17, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
    ],
  });
  const bg = device.createBindGroup({
    label: "skin.pbr.bg",
    layout: bgl,
    entries: [
      { binding: 0,  resource: { buffer: resources.buffers.camera } },
      { binding: 1,  resource: { buffer: resources.buffers.eye } },
      { binding: 2,  resource: { buffer: resources.buffers.hiddenBodies } },
      { binding: 3,  resource: { buffer: resources.buffers.dynLights } },
      { binding: 4,  resource: { buffer: resources.buffers.byName.get("skinTable") } },
      { binding: 5,  resource: { buffer: resources.buffers.byName.get("cityFxHull") } },
      { binding: 6,  resource: { buffer: resources.buffers.byName.get("cityFxFrames") } },
      { binding: 7,  resource: { buffer: resources.buffers.byName.get("cityFxPaint") } },
      { binding: 8,  resource: { buffer: resources.buffers.byName.get("cityFxSun") } },
      { binding: 9,  resource: resources.views[12] },
      { binding: 10, resource: resources.samplers[28] },
      { binding: 11, resource: resources.views[8] },
      { binding: 12, resource: resources.samplers[27] },
      { binding: 13, resource: resources.views[18] },
      { binding: 14, resource: resources.views[14] },
      { binding: 15, resource: resources.samplers[17] },
      { binding: 16, resource: { buffer: resources.buffers.byName.get("cityLights") } },
      { binding: 17, resource: { buffer: resources.buffers.byName.get("cityFxWeather") } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "skin.pbr.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    vertex: { module: mod, entryPoint: "vs_skin",buffers:ids?[ids]:[] },
    fragment: { module: mod, entryPoint: "fs_skin", targets: [{ format }] },
    primitive: { topology: "triangle-strip", cullMode: "none", frontFace: "ccw" },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "less" },
  });
  return { pipeline, bindGroups: [bg] };
}

/**
 * Depth-only sun shadow pipeline for fitted inlay skins (cityFxHull + skinTable).
 */
export function createSkinShadowPipeline(device, resources,ids=null) {
  const code = /* wgsl */`
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
@group(0) @binding(0) var<uniform> sunCamera: Camera;
@group(0) @binding(1) var<uniform> hiddenBodies: array<vec4u, 4>;
@group(0) @binding(2) var<storage, read> skinTable: array<vec4u>;
@group(0) @binding(3) var<storage, read> cityFxHull: array<vec4u>;
@group(0) @binding(4) var<storage, read> cityFxFrames: array<mat4x4f>;

const hullBook = 4096u;
fn hullPage(slot: u32) -> u32 { return cityFxHull[slot >> 2u][slot & 3u]; }
fn hullAt(base: u32, i: u32) -> vec4u { return cityFxHull[hullBook + (hullPage(base + (i >> 8u)) & 8191u) * 256u + (i & 255u)]; }
fn hullBase(row: u32) -> u32 { return (row >> 8u) - (hullPage(row >> 8u) >> 13u); }

fn isHiddenBody(id: u32) -> bool {
  if (id == 0u) { return false; }
  for (var k: u32 = 0u; k < 4u; k = k + 1u) {
    let v = hiddenBodies[k];
    if (v.x == id || v.y == id || v.z == id || v.w == id) { return true; }
  }
  return false;
}

@vertex fn vs_skin_shadow(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  let blk = ii >> 5u;
  let k = ii & 31u;
  let counts = skinTable[0];
  if (blk >= counts.x) { return vec4f(0.0, 0.0, -2.0, 1.0); }
  let a = skinTable[2u * (1u + blk)];
  if (k > (a.w >> 22u)) { return vec4f(0.0, 0.0, -2.0, 1.0); }
  let key = (a.w & 0x3fffffu) + k;

  let plate = hullAt(0u, key);
  let hdr = plate.x >> 20u;
  let axis = (hdr >> 8u) & 3u;
  if (axis > 2u) { return vec4f(0.0, 0.0, -2.0, 1.0); }
  let body = (plate.y >> 20u) | ((hdr & 2048u) << 1u);
  if (body > 0u && isHiddenBody(body)) { return vec4f(0.0, 0.0, -2.0, 1.0); }

  let corner = plate & vec4u(1048575u);
  let cIdx = array<u32, 4>(1u, 2u, 0u, 3u)[vi % 4u];
  let point = hullAt(hullBase(key), corner[cIdx]);
  var at = bitcast<vec3f>(point.xyz);
  if (body > 0u) {
    let frame = cityFxFrames[body];
    if (frame[3].w < 0.5) { return vec4f(0.0, 0.0, -2.0, 1.0); }
    at = (frame * vec4f(at, 1.0)).xyz;
  }
  return sunCamera.matrix * vec4f(at, 1.0);
}
`;
  const mod = device.createShaderModule({ label: "skin.shadow", code:ids?code.replace('@builtin(instance_index) ii: u32','@location(0) ii: u32'):code });
  const bgl = device.createBindGroupLayout({
    label: "skin.shadow.bgl",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
    ],
  });
  const bg = device.createBindGroup({
    label: "skin.shadow.bg",
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: resources.buffers.sunCamera } },
      { binding: 1, resource: { buffer: resources.buffers.hiddenBodies } },
      { binding: 2, resource: { buffer: resources.buffers.byName.get("skinTable") } },
      { binding: 3, resource: { buffer: resources.buffers.byName.get("cityFxHull") } },
      { binding: 4, resource: { buffer: resources.buffers.byName.get("cityFxFrames") } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "skin.shadow.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
    vertex: { module: mod, entryPoint: "vs_skin_shadow",buffers:ids?[ids]:[] },
    primitive: { topology: "triangle-strip", cullMode: "none", frontFace: "ccw" },
    depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less", depthBias: 2, depthBiasSlopeScale: 1.5 },
  });
  return { pipeline, bindGroups: [bg] };
}

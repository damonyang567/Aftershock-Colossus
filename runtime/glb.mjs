/**
 * glb.mjs — Zero-dependency WebGPU GLB (glTF 2.0 binary) PBR Car Loader & Renderer.
 *
 * Parses standard uncompressed .glb files (node hierarchy, TRS/matrix transforms,
 * POSITION/NORMAL/TEXCOORD_0, u16/u32 indices, embedded PNG/JPEG/WebP textures,
 * PBR metallic-roughness + clearcoat sheen), auto-grounds & scales to real-world
 * vehicle dimensions (~4.6 m), and renders with Aftershock's sun, shadows, & sky.
 */
import { buildHeightFogWgsl } from "./render.mjs";

// ---- Minimal 4x4 column-major matrix helpers ----
function mat4Identity() {
  return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
}
function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}
function mat4FromTRS(t, q, s) {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  const sx = s[0], sy = s[1], sz = s[2];
  return new Float32Array([
    (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
    (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
    (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
    t[0], t[1], t[2], 1,
  ]);
}
function transformPoint(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8]  * z + m[12],
    m[1] * x + m[5] * y + m[9]  * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}
function transformNormal(m, x, y, z) {
  const nx = m[0] * x + m[4] * y + m[8]  * z;
  const ny = m[1] * x + m[5] * y + m[9]  * z;
  const nz = m[2] * x + m[6] * y + m[10] * z;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

// ---- GLB Binary Parser ----
const COMP_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COUNT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function readAccessor(gltf, bin, accIdx) {
  const acc = gltf.accessors[accIdx];
  const bv = gltf.bufferViews[acc.bufferView];
  const numComp = TYPE_COUNT[acc.type] || 1;
  const compBytes = COMP_BYTES[acc.componentType] || 4;
  const stride = bv.byteStride || (numComp * compBytes);
  const baseOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count;
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const out = acc.componentType === 5125 || acc.componentType === 5123
    ? new Uint32Array(count * numComp)
    : new Float32Array(count * numComp);

  for (let i = 0; i < count; i++) {
    const rowOff = baseOff + i * stride;
    for (let c = 0; c < numComp; c++) {
      const o = rowOff + c * compBytes;
      let v = 0;
      if (acc.componentType === 5126) v = dv.getFloat32(o, true);
      else if (acc.componentType === 5125) v = dv.getUint32(o, true);
      else if (acc.componentType === 5123) v = dv.getUint16(o, true);
      else if (acc.componentType === 5122) v = dv.getInt16(o, true);
      else if (acc.componentType === 5121) v = dv.getUint8(o);
      else if (acc.componentType === 5120) v = dv.getInt8(o);
      out[i * numComp + c] = v;
    }
  }
  return { data: out, count, numComp };
}

export async function parseGLB(arrayBuffer, targetLength = 4.6) {
  const dv = new DataView(arrayBuffer);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("Not a valid .glb binary");
  const totalLen = dv.getUint32(8, true);
  let off = 12, gltf = null, bin = null;
  while (off < totalLen) {
    const chunkLen = dv.getUint32(off, true);
    const chunkType = dv.getUint32(off + 4, true);
    off += 8;
    if (chunkType === 0x4e4f534a) {
      gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(arrayBuffer, off, chunkLen)));
    } else if (chunkType === 0x004e4942) {
      bin = new Uint8Array(arrayBuffer, off, chunkLen);
    }
    off += chunkLen;
  }
  if (!gltf || !bin) throw new Error("GLB missing JSON or BIN chunk");
  if (gltf.extensionsRequired?.includes("KHR_draco_mesh_compression")) {
    throw new Error("Draco-compressed GLB is not supported yet — please use an uncompressed .glb");
  }

  // Decode embedded baseColor textures
  const images = [];
  for (const img of (gltf.images || [])) {
    if (img.bufferView != null) {
      const bv = gltf.bufferViews[img.bufferView];
      const slice = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
      const blob = new Blob([slice], { type: img.mimeType || "image/png" });
      try { images.push(await createImageBitmap(blob)); }
      catch { images.push(null); }
    } else {
      images.push(null);
    }
  }

  // Collect all mesh primitives with their composed world transforms
  const rawPrims = [];
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  function visitNode(nodeIdx, parentMat) {
    const node = gltf.nodes[nodeIdx];
    let local = mat4Identity();
    if (node.matrix) {
      local = new Float32Array(node.matrix);
    } else if (node.translation || node.rotation || node.scale) {
      local = mat4FromTRS(
        node.translation || [0, 0, 0],
        node.rotation || [0, 0, 0, 1],
        node.scale || [1, 1, 1]
      );
    }
    const world = mat4Mul(parentMat, local);
    if (node.mesh != null) {
      const mesh = gltf.meshes[node.mesh];
      for (const prim of (mesh.primitives || [])) {
        if (prim.mode != null && prim.mode !== 4) continue; // TRIANGLES only
        if (prim.attributes?.POSITION == null) continue;
        const pos = readAccessor(gltf, bin, prim.attributes.POSITION);
        const norm = prim.attributes.NORMAL != null ? readAccessor(gltf, bin, prim.attributes.NORMAL) : null;
        const uv = prim.attributes.TEXCOORD_0 != null ? readAccessor(gltf, bin, prim.attributes.TEXCOORD_0) : null;
        const idx = prim.indices != null ? readAccessor(gltf, bin, prim.indices).data : null;

        const triVerts = idx ? idx.length : pos.count;
        const verts = new Float32Array(triVerts * 8); // pos3 + norm3 + uv2
        for (let i = 0; i < triVerts; i++) {
          const vi = idx ? idx[i] : i;
          const p = transformPoint(world, pos.data[vi * 3], pos.data[vi * 3 + 1], pos.data[vi * 3 + 2]);
          if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
          if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
          if (p[2] < minZ) minZ = p[2]; if (p[2] > maxZ) maxZ = p[2];
          const n = norm
            ? transformNormal(world, norm.data[vi * 3], norm.data[vi * 3 + 1], norm.data[vi * 3 + 2])
            : [0, 1, 0];
          const u = uv ? uv.data[vi * 2] : 0;
          const v = uv ? uv.data[vi * 2 + 1] : 0;
          const o = i * 8;
          verts[o] = p[0]; verts[o + 1] = p[1]; verts[o + 2] = p[2];
          verts[o + 3] = n[0]; verts[o + 4] = n[1]; verts[o + 5] = n[2];
          verts[o + 6] = u; verts[o + 7] = v;
        }
        // Compute flat face normals if missing
        if (!norm) {
          for (let i = 0; i < triVerts; i += 3) {
            const a = i * 8, b = (i + 1) * 8, c = (i + 2) * 8;
            const e1x = verts[b] - verts[a], e1y = verts[b + 1] - verts[a + 1], e1z = verts[b + 2] - verts[a + 2];
            const e2x = verts[c] - verts[a], e2y = verts[c + 1] - verts[a + 1], e2z = verts[c + 2] - verts[a + 2];
            let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
            const l = Math.hypot(nx, ny, nz) || 1;
            nx /= l; ny /= l; nz /= l;
            for (const k of [a, b, c]) { verts[k + 3] = nx; verts[k + 4] = ny; verts[k + 5] = nz; }
          }
        }
        const matDef = prim.material != null ? gltf.materials?.[prim.material] : null;
        const pbr = matDef?.pbrMetallicRoughness || {};
        const texIdx = pbr.baseColorTexture?.index;
        const imgIdx = texIdx != null ? gltf.textures?.[texIdx]?.source : null;
        rawPrims.push({
          verts,
          vertCount: triVerts,
          baseColor: pbr.baseColorFactor || [0.85, 0.85, 0.88, 1.0],
          metallic: pbr.metallicFactor ?? 0.5,
          roughness: pbr.roughnessFactor ?? 0.25,
          emissive: matDef?.emissiveFactor || [0, 0, 0],
          bitmap: imgIdx != null ? images[imgIdx] : null,
        });
      }
    }
    for (const ch of (node.children || [])) visitNode(ch, world);
  }

  const scene = gltf.scenes?.[gltf.scene || 0];
  for (const root of (scene?.nodes || [])) visitNode(root, mat4Identity());
  if (!rawPrims.length) throw new Error("GLB contained no triangle meshes");

  // Auto-normalize: center X/Z, ground minY at 0, scale longest horizontal axis to targetLength, orient length along +Z
  const sx = Math.max(0.001, maxX - minX);
  const sz = Math.max(0.001, maxZ - minZ);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const rotateY90 = sx > sz * 1.05;
  const scale = targetLength / Math.max(sx, sz);

  let totalVerts = 0;
  for (const pr of rawPrims) {
    const v = pr.verts;
    totalVerts += pr.vertCount;
    for (let i = 0; i < pr.vertCount; i++) {
      const o = i * 8;
      let px = (v[o] - cx) * scale;
      const py = (v[o + 1] - minY) * scale;
      let pz = (v[o + 2] - cz) * scale;
      let nx = v[o + 3], ny = v[o + 4], nz = v[o + 5];
      if (rotateY90) {
        const tx = px; px = -pz; pz = tx;
        const tnx = nx; nx = -nz; nz = tnx;
      }
      v[o] = px; v[o + 1] = py; v[o + 2] = pz;
      v[o + 3] = nx; v[o + 4] = ny; v[o + 5] = nz;
    }
  }
  return { prims: rawPrims, totalVerts };
}

// ---- WebGPU PBR Car Renderer ----
const GLB_WGSL = /* wgsl */`
struct Service { x: f32, y: f32, z: f32, w: f32 }
struct Camera {
  at: vec3f, forward: vec3f, up: vec3f, right: vec3f,
  fov: f32, aspect: f32, near: f32, far: f32, time: f32, space: u32,
  resolution: vec2f, matrix: mat4x4f, service: Service,
}
struct CarUniform {
  model: mat4x4f,
  baseColor: vec4f,
  pbr: vec4f,      // x=metallic, y=roughness, z=hasTex, w=nightfall
  emissive: vec4f, // rgb=emissive, w=braking
}
struct DynLight { posRadius: vec4f, colorInt: vec4f, dirCone: vec4f }
struct DynLights { cfg: vec4f, lights: array<DynLight, 24> }
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<uniform> eyeMatrix: mat4x4f;
@group(0) @binding(2) var<storage, read> cityFxSun: array<vec4f>;
@group(0) @binding(3) var shadowMap: texture_depth_2d;
@group(0) @binding(4) var shadowSamp: sampler_comparison;
@group(0) @binding(5) var silverFace: texture_cube<f32>;
@group(0) @binding(6) var envSamp: sampler;
@group(0) @binding(7) var<uniform> dynLights: DynLights;

@group(1) @binding(0) var<uniform> car: CarUniform;
@group(1) @binding(1) var baseTex: texture_2d<f32>;
@group(1) @binding(2) var baseSamp: sampler;

struct Vin {
  @location(0) pos: vec3f,
  @location(1) norm: vec3f,
  @location(2) uv: vec2f,
}
struct Vout {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) norm: vec3f,
  @location(2) uv: vec2f,
  @location(3) localPos: vec3f,
}

@vertex
fn vs_car(v: Vin) -> Vout {
  let wp = (car.model * vec4f(v.pos, 1.0)).xyz;
  let wn = normalize((car.model * vec4f(v.norm, 0.0)).xyz);
  var o: Vout;
  o.pos = camera.matrix * vec4f(wp, 1.0);
  o.world = wp;
  o.norm = wn;
  o.uv = v.uv;
  o.localPos = v.pos;
  return o;
}

@vertex
fn vs_car_shadow(v: Vin) -> @builtin(position) vec4f {
  let wp = (car.model * vec4f(v.pos, 1.0)).xyz;
  return camera.matrix * vec4f(wp, 1.0);
}

fn carShadow(wp: vec3f, n: vec3f) -> f32 {
  let lp = eyeMatrix * vec4f(wp + n * 0.05, 1.0);
  let ndc = lp.xyz / lp.w;
  let uv = vec2f(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  let inB = uv.x > 0.01 && uv.x < 0.99 && uv.y > 0.01 && uv.y < 0.99 && ndc.z > 0.0 && ndc.z < 1.0;
  let cuv = clamp(uv, vec2f(0.01), vec2f(0.99));
  let t = 1.0 / 2048.0;
  let z = ndc.z - 0.0008;
  var s = 0.0;
  s += textureSampleCompare(shadowMap, shadowSamp, cuv + vec2f(-t, -t), z);
  s += textureSampleCompare(shadowMap, shadowSamp, cuv + vec2f( t, -t), z);
  s += textureSampleCompare(shadowMap, shadowSamp, cuv + vec2f(-t,  t), z);
  s += textureSampleCompare(shadowMap, shadowSamp, cuv + vec2f( t,  t), z);
  return select(1.0, 0.25 + 0.75 * (s * 0.25), inB);
}

${buildHeightFogWgsl("carFogHaze", { returnVec4: true })}

@fragment
fn fs_car(i: Vout) -> @location(0) vec4f {
  let texCol = textureSample(baseTex, baseSamp, i.uv);
  let albedo = car.baseColor.rgb * select(vec3f(1.0), texCol.rgb, car.pbr.z > 0.5);
  let alpha = car.baseColor.a * select(1.0, texCol.a, car.pbr.z > 0.5);
  let nLen = length(i.norm);
  let n = select(vec3f(0.0, 1.0, 0.0), i.norm / nLen, nLen > 1e-5);
  let toEye = camera.at - i.world;
  let eyeDist = length(toEye);
  let v = select(vec3f(0.0, 1.0, 0.0), toEye / eyeDist, eyeDist > 1e-4);
  let l = normalize(cityFxSun[0].xyz + vec3f(0.0001, 0.0001, 0.0));
  let hvSum = l + v;
  let hvLen = length(hvSum);
  let h = select(n, hvSum / hvLen, hvLen > 1e-4);
  let ndl = max(0.0, dot(n, l));
  let ndv = clamp(dot(n, v), 0.02, 1.0);
  let ndh = max(0.0, dot(n, h));

  let night = camera.service.x;
  let storm = camera.service.y;
  let met = clamp(car.pbr.x, 0.0, 1.0);
  let rough = clamp(car.pbr.y, 0.06, 0.95);
  let sh = carShadow(i.world, n);

  // Environment reflection (live street cubemap + automotive clearcoat)
  let r = reflect(-v, n);
  let skyTop = mix(vec3f(0.14, 0.36, 0.78), vec3f(0.02, 0.04, 0.09), night);
  let skyHor = mix(vec3f(0.55, 0.72, 0.92), vec3f(0.08, 0.11, 0.18), night);
  let skyFallback = mix(vec3f(0.12, 0.13, 0.15), mix(skyHor, skyTop, pow(max(0.0, r.y), 0.6)), smoothstep(-0.1, 0.15, r.y)) * (1.0 - storm * 0.45);
  let cubeCol = textureSampleLevel(silverFace, envSamp, r, 0.0).rgb;
  let hasCube = step(1e-5, dot(cubeCol, cubeCol)) * step(0.5, dynLights.cfg.y);
  let envCol = mix(skyFallback, cubeCol, hasCube * (1.0 - rough * 0.75));

  // Dynamic lights (explosions, nearby headlights, flashlight)
  var dyn = vec3f(0.0);
  if (dynLights.cfg.z > 0.5) {
    let cnt = min(24u, u32(max(0.0, dynLights.cfg.x)));
    for (var idx: u32 = 0u; idx < cnt; idx = idx + 1u) {
      let L = dynLights.lights[idx];
      let toL = L.posRadius.xyz - i.world;
      let d = length(toL);
      if (!(d < L.posRadius.w)) { continue; }
      let ld = toL / max(d, 0.001);
      let fall = clamp(1.0 - d / L.posRadius.w, 0.0, 1.0);
      let att = (fall * fall) / (1.0 + 0.010 * d * d);
      var spot = 1.0;
      if (L.dirCone.w > -0.5) {
        let dl = length(L.dirCone.xyz);
        if (dl > 1e-4) {
          spot = smoothstep(L.dirCone.w, min(0.999, L.dirCone.w + 0.18), dot(-ld, L.dirCone.xyz / dl));
        }
      }
      dyn += L.colorInt.rgb * L.colorInt.w * att * spot * max(0.15, dot(n, ld));
    }
  }

  let f0 = mix(vec3f(0.04), albedo, met);
  let fresnel = f0 + (1.0 - f0) * pow(max(0.0, 1.0 - ndv), 5.0);
  let shininess = mix(180.0, 12.0, rough * rough);
  let spec = pow(ndh, shininess) * (0.35 + 1.4 * (1.0 - rough));
  let clearcoat = pow(ndh, 220.0) * 0.65 * (1.0 - rough * 0.7);

  let sunCol = vec3f(2.1, 1.92, 1.65) * (1.0 - night * 0.88) * (1.0 - storm * 0.65) * sh;
  let amb = mix(vec3f(0.28, 0.34, 0.44), vec3f(0.06, 0.08, 0.14), night) * (0.65 + 0.35 * n.y);
  let ao = 0.55 + 0.45 * smoothstep(0.0, 0.55, i.localPos.y);
  let diff = albedo * (1.0 - met * 0.85) * (amb + sunCol * ndl + dyn) * ao;
  let refl = envCol * (fresnel * (1.15 - rough * 0.65) + 0.18 * (1.0 - rough)) * ao;
  var col = diff + refl + sunCol * (fresnel * spec + vec3f(clearcoat)) + fresnel * dyn * 0.6;
  let fogged = carFogHaze(col, i.world);
  col = fogged.rgb;
  let fogAmt = fogged.a;

  // ACES filmic tone-map on lit body before adding HDR automotive lamps
  let a = col * (2.51 * col + 0.03);
  let b = col * (2.43 * col + 0.59) + 0.14;
  var outCol = pow(clamp(a / b, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));

  // HDR emissive lamps (headlights on +Z at night, taillights/brake lights on -Z), softly attenuated by distance haze
  let lampVis = 1.0 - fogAmt * 0.55;
  let braking = car.emissive.w;
  let lampBand = smoothstep(0.35, 0.55, i.localPos.y) * (1.0 - smoothstep(0.95, 1.25, i.localPos.y));
  let sidePair = smoothstep(0.32, 0.58, abs(i.localPos.x)) * (1.0 - smoothstep(0.88, 1.05, abs(i.localPos.x)));
  let frontLamp = smoothstep(1.75, 2.08, i.localPos.z) * lampBand * sidePair * (0.25 + 1.55 * max(night, car.pbr.w));
  let rearLamp = smoothstep(1.75, 2.08, -i.localPos.z) * lampBand * sidePair * (0.20 + 0.70 * night + 1.85 * braking);
  outCol += car.emissive.rgb * (1.2 + night * 1.8) * lampVis;
  outCol += vec3f(1.55, 1.48, 1.28) * frontLamp * lampVis;
  outCol += vec3f(1.85, 0.12, 0.08) * rearLamp * lampVis;

  return vec4f(outCol, clamp(alpha, 0.25, 1.0));
}
`;

export function createGlbCarRenderer(device, resources, format, depthFormat) {
  const module = device.createShaderModule({ label: "glb.car", code: GLB_WGSL });
  const bgl0 = device.createBindGroupLayout({
    label: "glb.bgl0",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "depth", viewDimension: "2d" } },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "comparison" } },
      { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float", viewDimension: "cube" } },
      { binding: 6, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
      { binding: 7, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
    ],
  });
  const bgl1 = device.createBindGroupLayout({
    label: "glb.bgl1",
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float", viewDimension: "2d" } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
    ],
  });
  const bg0 = device.createBindGroup({
    label: "glb.bg0",
    layout: bgl0,
    entries: [
      { binding: 0, resource: { buffer: resources.buffers.camera } },
      { binding: 1, resource: { buffer: resources.buffers.eye } },
      { binding: 2, resource: { buffer: resources.buffers.byName.get("cityFxSun") } },
      { binding: 3, resource: resources.views[12] },
      { binding: 4, resource: resources.samplers[28] },
      { binding: 5, resource: resources.views[8] },
      { binding: 6, resource: resources.samplers[27] },
      { binding: 7, resource: { buffer: resources.buffers.dynLights } },
    ],
  });
  const pipeline = device.createRenderPipeline({
    label: "glb.car.pipe",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl0, bgl1] }),
    vertex: {
      module,
      entryPoint: "vs_car",
      buffers: [{
        arrayStride: 32,
        attributes: [
          { shaderLocation: 0, offset: 0,  format: "float32x3" },
          { shaderLocation: 1, offset: 12, format: "float32x3" },
          { shaderLocation: 2, offset: 24, format: "float32x2" },
        ],
      }],
    },
    fragment: {
      module,
      entryPoint: "fs_car",
      targets: [{
        format,
        blend: {
          color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
          alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
        },
      }],
    },
    primitive: { topology: "triangle-list", cullMode: "none" },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "less" },
  });

  const bgl0Shadow = device.createBindGroupLayout({
    label: "glb.bgl0.shadow",
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } }],
  });
  const bg0Shadow = device.createBindGroup({
    label: "glb.bg0.shadow",
    layout: bgl0Shadow,
    entries: [{ binding: 0, resource: { buffer: resources.buffers.sunCamera } }],
  });
  const shadowPipeline = device.createRenderPipeline({
    label: "glb.car.shadow",
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgl0Shadow, bgl1] }),
    vertex: {
      module,
      entryPoint: "vs_car_shadow",
      buffers: [{
        arrayStride: 32,
        attributes: [
          { shaderLocation: 0, offset: 0,  format: "float32x3" },
          { shaderLocation: 1, offset: 12, format: "float32x3" },
          { shaderLocation: 2, offset: 24, format: "float32x2" },
        ],
      }],
    },
    primitive: { topology: "triangle-list", cullMode: "none" },
    depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" },
  });
  const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear", addressModeU: "repeat", addressModeV: "repeat" });
  const whiteTex = device.createTexture({ size: [1, 1, 1], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  device.queue.writeTexture({ texture: whiteTex }, new Uint8Array([255, 255, 255, 255]), { bytesPerRow: 4, rowsPerImage: 1 }, { width: 1, height: 1, depthOrArrayLayers: 1 });
  const whiteView = whiteTex.createView();

  async function uploadModel(parsed, label = "car") {
    const gpuPrims = [];
    for (const pr of parsed.prims) {
      const vbuf = device.createBuffer({
        size: Math.max(32, pr.verts.byteLength),
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      });
      device.queue.writeBuffer(vbuf, 0, pr.verts);

      let texView = whiteView;
      let hasTex = 0;
      if (pr.bitmap) {
        try {
          const tex = device.createTexture({
            size: [pr.bitmap.width, pr.bitmap.height, 1],
            format: "rgba8unorm",
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
          });
          device.queue.copyExternalImageToTexture({ source: pr.bitmap }, { texture: tex }, [pr.bitmap.width, pr.bitmap.height]);
          texView = tex.createView();
          hasTex = 1;
        } catch {}
      }
      // Allocate up to 8 car instance uniform slots per primitive so multiple cars can share one model
      const slots = [];
      for (let s = 0; s < 8; s++) {
        const ubuf = device.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        const bg1 = device.createBindGroup({
          layout: bgl1,
          entries: [
            { binding: 0, resource: { buffer: ubuf } },
            { binding: 1, resource: texView },
            { binding: 2, resource: sampler },
          ],
        });
        slots.push({ ubuf, bg1 });
      }
      gpuPrims.push({
        vbuf,
        vertCount: pr.vertCount,
        baseColor: pr.baseColor,
        metallic: pr.metallic,
        roughness: pr.roughness,
        emissive: pr.emissive,
        hasTex,
        slots,
      });
    }
    return { label, prims: gpuPrims, totalVerts: parsed.totalVerts, slotCursor: 0 };
  }

  return {
    async loadBuffer(arrayBuffer, label = "custom.glb", targetLength = 4.6) {
      const parsed = await parseGLB(arrayBuffer, targetLength);
      return uploadModel(parsed, label);
    },
    async loadUrl(url, label = "car.glb", targetLength = 4.6) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
      const ab = await resp.arrayBuffer();
      const parsed = await parseGLB(ab, targetLength);
      return uploadModel(parsed, label);
    },
    beginFrame(models) {
      for (const m of models) if (m) m.slotCursor = 0;
    },
    emitDrawCalls(model, pos, headingRad, pitchRad, drawCalls, shadowDrawCalls = null, lightFlags = null, opts = null) {
      if (!model || model.slotCursor >= 8) return false;
      const slotIdx = model.slotCursor++;
      const h = headingRad + (opts?.yawOffsetRad || 0);
      const sc = opts?.scale || 1.0;
      const tint = opts?.tint || [1, 1, 1];
      const cy = Math.cos(h), sy = Math.sin(h);
      const cp = Math.cos(pitchRad || 0), sp = Math.sin(pitchRad || 0);
      // Local +Z forward -> world [sy*cp, sp, cy*cp], +X right -> [cy, 0, -sy], +Y up -> [-sy*sp, cp, -cy*sp]
      const mat = new Float32Array([
        cy * sc,       0,       -sy * sc,     0,
        -sy * sp * sc, cp * sc, -cy * sp * sc, 0,
        sy * cp * sc,  sp * sc,  cy * cp * sc, 0,
        pos[0],        pos[1],   pos[2],       1,
      ]);
      const data = new Float32Array(28);
      data.set(mat, 0);
      const nightFlag = lightFlags?.night ? 1.0 : 0.0;
      const brakeFlag = lightFlags?.braking ? 1.0 : 0.0;
      for (const pr of model.prims) {
        const sl = pr.slots[slotIdx];
        data[16] = pr.baseColor[0] * tint[0]; data[17] = pr.baseColor[1] * tint[1]; data[18] = pr.baseColor[2] * tint[2]; data[19] = pr.baseColor[3];
        data[20] = pr.metallic; data[21] = pr.roughness; data[22] = pr.hasTex; data[23] = nightFlag;
        data[24] = pr.emissive[0]; data[25] = pr.emissive[1]; data[26] = pr.emissive[2]; data[27] = brakeFlag;
        device.queue.writeBuffer(sl.ubuf, 0, data);
        drawCalls.push({
          pipeline,
          bindGroups: [bg0, sl.bg1],
          vertexBuffers: [pr.vbuf],
          vertexCount: pr.vertCount,
          instanceCount: 1,
        });
        if (shadowDrawCalls) {
          shadowDrawCalls.push({
            pipeline: shadowPipeline,
            bindGroups: [bg0Shadow, sl.bg1],
            vertexBuffers: [pr.vbuf],
            vertexCount: pr.vertCount,
            instanceCount: 1,
          });
        }
      }
      return true;
    },
  };
}

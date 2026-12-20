/**
 * gpu.mjs — the surface Spawn's engine owes every tool.
 *
 * Measured from the tree, the game makes exactly ONE direct call into the host:
 *     gpu.writeBuffer(table, offset, count, words)      // send.js, shapes.js
 * Everything else is asked for declaratively, by the descriptors:
 *     schema · attributes · buffers · textures · pipeline · vertexCount
 */

/** Engine texture format -> WebGPU texture format. All 8 observed in the tree. */
export const TEXTURE_FORMATS = {
  rgba8unorm:   "rgba8unorm",
  rgba16float:  "rgba16float",
  rgba32float:  "rgba32float",
  r32float:     "r32float",
  r32uint:      "r32uint",
  depth16unorm: "depth16unorm",
  depth24plus:  "depth24plus",
  depth32float: "depth32float",
};

/** Attribute / schema column types. `bytes` drives the SoA stride. */
export const ATTR = {
  u8:         { bytes: 1,  wgsl: "u32",       vec: 1 },
  u16:        { bytes: 2,  wgsl: "u32",       vec: 1 },
  i32:        { bytes: 4,  wgsl: "i32",       vec: 1 },
  u32:        { bytes: 4,  wgsl: "u32",       vec: 1 },
  f32:        { bytes: 4,  wgsl: "f32",       vec: 1 },
  bool:       { bytes: 4,  wgsl: "u32",       vec: 1 },   // a column; `schema:"bool"` is a bitset
  float32x2:  { bytes: 8,  wgsl: "vec2<f32>", vec: 2 },
  float32x3:  { bytes: 12, wgsl: "vec3<f32>", vec: 3 },
  float32x4:  { bytes: 16, wgsl: "vec4<f32>", vec: 4 },
  rgba8unorm: { bytes: 4,  wgsl: "vec4<f32>", vec: 4 },
  rgba16float:{ bytes: 8,  wgsl: "vec4<f32>", vec: 4 },
};

export const bytesOf = t => (ATTR[t] || ATTR.u32).bytes;

/** A schema is either the bitstring "bool" or a column map -> struct of arrays. */
export function schemaLayout(schema) {
  if (schema === "bool" || schema === true) return { bitset: true, columns: [], stride: 1 };
  if (!schema || typeof schema !== "object") return { bitset: false, columns: [], stride: 0 };
  let off = 0; const columns = [];
  for (const [name, type] of Object.entries(schema)) {
    const a = ATTR[type] || ATTR.u32;
    columns.push({ name, type, offset: off, wgsl: a.wgsl, vec: a.vec });
    off += a.bytes;
  }
  return { bitset: false, columns, stride: off };
}

export class Host {
  constructor(device) {
    this.device = device || null;
    this.gpu = device || null;
    this.tables = new Map();     // name -> table record
    this.textures = new Map();   // name -> texture record
    this.pipelines = new Map();
    this.writes = 0;             // gpu.writeBuffer calls
    this.writtenWords = 0;
    this.queue = [];             // pending GPU writes
    this.mirror = {};            // CPU-side tables when there is no device
    this.stats = { tableBytes: 0, textureBytes: 0 };
  }

  /** A table: a GPU array with no length in JS. `spec` may be a number, a
   *  Float32Array, or a schema layout. */
  table(name, spec) {
    if (this.tables.has(name)) return this.tables.get(name);
    let rec;
    if (spec && typeof spec === "object" && spec.columns) {
      rec = { name, kind: "schema", columns: spec.columns, stride: spec.stride, count: spec.count || 0 };
    } else if (typeof spec === "number") {
      rec = { name, kind: "array", format: "f32", count: Math.max(0, spec | 0), stride: 4 };
    } else if (spec && typeof spec.length === "number") {
      rec = { name, kind: "array", format: "f32", count: spec.length, stride: 4, view: spec };
    } else {
      rec = { name, kind: "opaque", count: 0, stride: 0, src: spec };
    }
    rec.bytes = rec.count * (rec.stride || 4);
    this.stats.tableBytes += rec.bytes;
    if (this.device) {
      rec.buffer = this.device.createBuffer({
        size: Math.max(16, rec.bytes || 16),
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.VERTEX,
      });
    }
    this.tables.set(name, rec);
    return rec;
  }

  /** The one call the game makes directly. send.js chunks large transfers down
   *  to 1 KiB on RangeError; we keep the same contract. */
  writeBuffer(name, offset, count, words) {
    this.writes++;
    this.writtenWords += count | 0;
    const rec = this.tables.get(name);
    if (!rec) { this.writes += 0; return (this.tables.set(name + "?orphan", { orphan: true }), 0); }
    if (this.device && rec.buffer) {
      const bytes = (count | 0) * 4;
      this.device.queue.writeBuffer(rec.buffer, (offset | 0) * 4, words.buffer ?? words, words.byteOffset ?? 0, bytes);
    } else if (rec.view) {
      rec.view.set(words, offset | 0);
    } else {
      (this.mirror[name] ||= new Float32Array(rec.count || 1024)).set(words.subarray ? words.subarray(0, count) : words, offset | 0);
    }
    return count;
  }

  texture(name, desc) {
    if (this.textures.has(name)) return this.textures.get(name);
    const d = typeof desc === "number" ? { format: "rgba8unorm", size: [desc, desc, 1] } : (desc || {});
    const format = TEXTURE_FORMATS[d.format] || "rgba8unorm";
    // A descriptor's `size` is a number, an array, or a pair of numbers with
    // a separate third axis. cityPaint uses {format:'rgba16float', size:1} and
    // {…, size:.5}; look.js uses [256, canopyRows/256, 1]. Normalise all three.
    let size = d.size ?? [1, 1, 1];
    if (typeof size === "number") size = [size, size, 1];
    else if (!Array.isArray(size)) size = [1, 1, 1];
    size = size.map(n => Math.max(1, Math.ceil(n)));
    const bytes = size[0] * size[1] * (size[2] || 1) * 4;
    const rec = { name, format, size, bytes, dims: size.length >= 3 ? "3d" : "2d" };
    this.stats.textureBytes += bytes;
    if (this.device) {
      const usage = /depth/.test(format)
        ? GPUTextureUsage.RENDER_ATTACHMENT
        : GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT;
      // WebGPU: a depth/stencil format may only be TextureDimension::2D,
      // whatever the row count. The tree asks for 3D shadow volumes
      // (depth16unorm/depth24plus/depth32float) and the driver rejects them,
      // so a depth format is always created 2D at its largest face.
      const depth = /depth/.test(format);
      const dims  = depth ? "2d" : (size.length >= 3 ? "3d" : "2d");
      const tsize = depth ? [size[0], size[1], 1] : size;
      rec.texture = this.device.createTexture({
        size: tsize, format, dimension: dims,
        usage: size.length >= 3 ? usage | GPUTextureUsage.TEXTURE_BINDING : usage,
      });
    }
    this.textures.set(name, rec);
    return rec;
  }
}

/** The global the game expects. Shapes.js and send.js reach for `gpu` bare. */
export function installGlobal(host) {
  globalThis.gpu = {
    writeBuffer: (t, o, c, w) => host.writeBuffer(t, o, c, w),
    readBuffer: () => Promise.resolve(new Uint32Array(0)),
    dirty: () => {},
  };
  globalThis.time ||= { now: 0 };
  return globalThis.gpu;
}

/**
 * scheduler.mjs — the pass graph.
 *
 * A pass is  {label, shader, target, ahead, count, times, camera}.
 * Two details the tree forces on us:
 *   • count() is a THUNK evaluated every frame, and returns 0 to skip the pass
 *   • the shaders read `passes[0].ran`, so `ran` must be writable on the object
 *   • target may be one texture or an array (multiple render targets)
 */
export class Scheduler {
  constructor(host) { this.host = host; this.passes = []; this.byTool = new Map(); this.frames = 0; this.dispatched = 0; this.skipped = 0; }

  add(tool, p) {
    if (!p || typeof p !== "object") return;
    const rec = { tool, ran: false, n: 0, targets: [].concat(p.target || []),
                  label: p.label, shader: p.shader, ahead: !!p.ahead, times: p.times, camera: p.camera, count: p.count };
    this.passes.push(rec);
    (this.byTool.get(tool) || this.byTool.set(tool, []).get(tool)).push(rec);
  }

  /** ahead passes first (declaration order), then the main ones. */
  order() { return [...this.passes.filter(p => p.ahead), ...this.passes.filter(p => !p.ahead)]; }

  frame(dt = 1 / 60) {
    this.frames++;
    let ran = 0, skipped = 0;
    for (const p of this.order()) {
      let n = 0;
      try { n = p.count ? p.count() : (p.times ? p.times() : 0); }
      catch (e) { p.error = String(e.message || e); n = 0; }
      n = Number(n) || 0;
      p.ran = n > 0;          // <- the shaders read this
      p.n = n;
      if (!p.ran) { skipped++; continue; }
      this.dispatch(p, n, dt);
      ran++;
    }
    this.dispatched += ran; this.skipped += skipped;
    return { ran, skipped, total: this.passes.length };
  }

  dispatch(p, n, dt) {
    const d = this.host.device;
    if (!d) return;                                  // report mode: counts are enough
    // Resolve each target to a real texture when the host allocated one.
    p.views = p.targets.map(t => this.host.textures.get(t)?.texture || null);
    p.program = this.host.pipelines.get(p.shader) || null;
  }
}

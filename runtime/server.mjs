/**
 * server.mjs — serves the whole tree so the browser harness can fetch and
 * import real modules. Pass --lan to bind 0.0.0.0 and print LAN / Tailscale URLs.
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MT = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".wgsl": "text/plain",
  ".yml": "text/plain",
  ".yaml": "text/plain",
  ".json": "application/json",
  ".css": "text/css",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
  ".wav": "audio/wav",
  ".sql": "text/plain",
  ".md": "text/plain",
  ".txt": "text/plain",
};

const PORT = Number(process.env.PORT) || 8736;
const LAN = process.argv.includes("--lan");
const HOST = LAN ? "0.0.0.0" : "127.0.0.1";

export const server=http.createServer((q, s) => {
  s.setHeader("X-Aftershock-Edition","colossus-60m");
  let f;
  try { f = path.normalize(path.join(root, decodeURIComponent(q.url.split("?")[0]))); }
  catch { s.writeHead(400); return s.end("400"); }
  if (f !== root && !f.startsWith(root + path.sep)) { s.writeHead(403); return s.end("403"); }
  if(q.url==='/' || q.url==='/index.html'){s.writeHead(302,{Location:'/runtime/index.html'});return s.end();}
  if(q.url==='/favicon.ico'){s.writeHead(204);return s.end();}
  let st = fs.statSync(f, { throwIfNoEntry: false });
  if (st && st.isDirectory()) { f = path.join(f, "index.html"); st = fs.statSync(f, { throwIfNoEntry: false }); }
  if (!st?.isFile()) { s.writeHead(404, { "content-type": "text/plain" }); return s.end("404"); }
  const ext = path.extname(f).toLowerCase();
  // Both supplied cues are for the loopback game, even with --lan.
  if(["transform.wav","rumble.wav"].includes(path.basename(f).toLowerCase()) &&
    !["127.0.0.1","::1","::ffff:127.0.0.1"].includes(q.socket.remoteAddress)){
    s.writeHead(403);return s.end();
  }
  const cacheControl = ext === ".glb" ? "public, max-age=3600" : "no-store";
  s.writeHead(200, {
    "content-type": MT[ext] || "application/octet-stream",
    "content-length": st.size,
    "cache-control": cacheControl,
    "cross-origin-resource-policy": "same-origin",
  });
  fs.createReadStream(f).on("error",()=>s.destroy()).pipe(s);
}).listen(PORT, HOST, () => {
  console.log(`serving ${root}`);
  console.log(`  -> http://127.0.0.1:${PORT}/runtime/index.html`);
  if (HOST === "0.0.0.0") {
    const nets = os.networkInterfaces();
    for (const [iface, addrs] of Object.entries(nets)) {
      for (const a of (addrs || [])) {
        if (a.family === "IPv4" && !a.internal) {
          console.log(`  -> http://${a.address}:${PORT}/runtime/index.html (${iface})`);
        }
      }
    }
  }
});

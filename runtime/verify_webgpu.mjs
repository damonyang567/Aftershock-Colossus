/**
 * verify_webgpu.mjs — Headless Chrome CDP WebGPU verifier for Aftershock Offline.
 * Works in unattended background / cron automations without needing a Hub window.
 *
 * Usage:
 *   node runtime/verify_webgpu.mjs [--map=2] [--storm] [--wait=4500] [--screenshot=path.png]
 *
 * Exits 0 if WebGPU initializes, renders the city, and reports 0 console/GPU/WGSL/404 errors.
 */
import fs from "node:fs";
import os from "node:os";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const runtimeDir = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const opts = {
    map: "2",
    storm: false,
    waitMs: 4500,
    port: 8736,
    screenshot: path.join(os.tmpdir(), "aftershock_webgpu_verify.png"),
  };
  for (const arg of argv) {
    if (arg === "--storm") opts.storm = true;
    else if (arg.startsWith("--map=")) opts.map = arg.slice(6);
    else if (arg.startsWith("--wait=")) opts.waitMs = Math.max(1000, Number(arg.slice(7)) || 4500);
    else if (arg.startsWith("--port=")) opts.port = Number(arg.slice(7)) || 8735;
    else if (arg.startsWith("--screenshot=")) opts.screenshot = arg.slice(13);
  }
  return opts;
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Could not find Chrome or Edge executable. Set CHROME_PATH.");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function isServerUp(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/runtime/index.html`, { signal: AbortSignal.timeout(1500) });
    return r.ok;
  } catch {
    return false;
  }
}

async function ensureServer(port) {
  if (await isServerUp(port)) return null;
  const child = spawn(process.execPath, [path.join(runtimeDir, "server.mjs")], {
    env: { ...process.env, PORT: String(port) },
    stdio: "ignore",
  });
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`server.mjs exited early with code ${child.exitCode}`);
    if (await isServerUp(port)) return child;
    await new Promise(r => setTimeout(r, 150));
  }
  child.kill();
  throw new Error(`Timed out waiting for server.mjs on port ${port}`);
}

async function waitForCdpTarget(cdpPort, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${cdpPort}/json/list`, { signal: AbortSignal.timeout(1000) });
      if (r.ok) {
        const list = await r.json();
        const page = list.find(t => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for Chrome DevTools Protocol on port ${cdpPort}`);
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej, method });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(event, fn) {
          if (!listeners.has(event)) listeners.set(event, []);
          listeners.get(event).push(fn);
        },
        close() {
          try { ws.close(); } catch {}
        },
      });
    });

    ws.addEventListener("error", e => reject(new Error(`CDP WebSocket error: ${e.message || e}`)));
    ws.addEventListener("message", ev => {
      let msg;
      try { msg = JSON.parse(String(ev.data)); } catch { return; }
      if (msg.id && pending.has(msg.id)) {
        const { res, rej, method } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(`CDP ${method}: ${msg.error.message}`));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params);
      }
    });
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const chromePath = findChrome();
  const cdpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "aftershock-cdp-"));

  let serverProc = null;
  let chromeProc = null;
  let cdp = null;

  try {
    serverProc = await ensureServer(opts.port);

    const chromeArgs = [
      "--headless=new",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      "--window-size=1280,720",
      "--enable-unsafe-webgpu",
      "--ignore-gpu-blocklist",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "about:blank",
    ];
    chromeProc = spawn(chromePath, chromeArgs, { stdio: "ignore" });

    const wsUrl = await waitForCdpTarget(cdpPort);
    cdp = await createCdpClient(wsUrl);

    const consoleErrors = [];
    const pageExceptions = [];
    const gpuErrors = [];
    const httpErrors = [];

    const isExpectedProbeUrl = url =>
      /\/favicon\.ico(\?|$)/i.test(url) ||
      /\/aftershock-src\/lib\/(sky|tone)(\/index)?\.js(\?|$)/i.test(url);

    const classifyText = text => {
      const s = String(text || "");
      if (/\b(wgsl|webgpu|gpuvalidationerror|gpuerror|shader|pipeline|createShaderModule|uncapturederror)\b/i.test(s)) {
        gpuErrors.push(s);
      }
    };

    cdp.on("Runtime.consoleAPICalled", p => {
      const text = (p.args || []).map(a => a.value ?? a.description ?? "").join(" ").trim();
      if (p.type === "error") {
        consoleErrors.push(text);
        classifyText(text);
      } else if (p.type === "warning" && /\b(wgsl|webgpu|validation|shader)\b/i.test(text)) {
        gpuErrors.push(`[warn] ${text}`);
      }
    });

    cdp.on("Runtime.exceptionThrown", p => {
      const ex = p.exceptionDetails || {};
      const text = ex.exception?.description || ex.text || "Uncaught exception";
      pageExceptions.push(text);
      classifyText(text);
    });

    cdp.on("Log.entryAdded", p => {
      const entry = p.entry || {};
      if (entry.level === "error") {
        if (entry.source === "network" && isExpectedProbeUrl(entry.url || "")) return;
        const text = `${entry.source || "log"}: ${entry.text || ""}${entry.url ? ` (${entry.url})` : ""}`;
        consoleErrors.push(text);
        classifyText(text);
      }
    });

    cdp.on("Network.responseReceived", p => {
      const status = p.response?.status || 0;
      const url = p.response?.url || "";
      if (status >= 400 && !isExpectedProbeUrl(url)) {
        httpErrors.push(`${status} ${url}`);
      }
    });

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("Network.enable");

    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `(() => {
        window.__verifyGpuErrors = [];
        if (navigator.gpu && navigator.gpu.requestAdapter) {
          const origReq = navigator.gpu.requestAdapter.bind(navigator.gpu);
          navigator.gpu.requestAdapter = async (...args) => {
            const adapter = await origReq(...args);
            if (adapter && adapter.requestDevice) {
              const origDev = adapter.requestDevice.bind(adapter);
              adapter.requestDevice = async (...dArgs) => {
                const dev = await origDev(...dArgs);
                dev.addEventListener("uncapturederror", ev => {
                  const msg = ev?.error?.message || String(ev?.error || "GPU uncapturederror");
                  window.__verifyGpuErrors.push(msg);
                  console.error("[WebGPU uncapturederror]", msg);
                });
                return dev;
              };
            }
            return adapter;
          };
        }
      })();`,
    });

    const targetUrl = `http://127.0.0.1:${opts.port}/runtime/index.html?map=${encodeURIComponent(opts.map)}`;
    await cdp.send("Page.navigate", { url: targetUrl });

    // Wait for initial load + city boot + WebGPU frames
    const deadline = Date.now() + Math.max(opts.waitMs, 4000) + 12000;
    let state = null;
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 500));
      const evalRes = await cdp.send("Runtime.evaluate", {
        returnByValue: true,
        expression: `(() => {
          const canvas = document.querySelector("canvas");
          const fpsTxt = document.getElementById("stFps")?.textContent?.trim() || "";
          const slabsTxt = document.getElementById("stSlabs")?.textContent?.trim() || "";
          const log = document.getElementById("log")?.textContent || "";
          const fpsNum = /^[0-9]+$/.test(fpsTxt) ? Number(fpsTxt) : null;
          return {
            readyState: document.readyState,
            hasCanvas: !!canvas && canvas.width > 0 && canvas.height > 0,
            canvasSize: canvas ? [canvas.width, canvas.height] : [0, 0],
            cityLoaded: /REAL CITY LOADED/i.test(log) || (slabsTxt !== "" && slabsTxt !== "--" && slabsTxt !== "0"),
            fps: fpsNum,
            slabs: slabsTxt,
            gpuErrors: window.__verifyGpuErrors || [],
          };
        })()`,
      });
      state = evalRes.result?.value;
      if (state?.hasCanvas && state?.cityLoaded && state?.fps !== null) break;
    }

    if (opts.storm) {
      await cdp.send("Runtime.evaluate", {
        returnByValue: true,
        expression: `(() => {
          const btn = document.getElementById("btnStorm");
          if (btn && !btn.classList.contains("on")) btn.click();
          return !!btn;
        })()`,
      });
      await new Promise(r => setTimeout(r, 2800));
    } else {
      await new Promise(r => setTimeout(r, 1200));
    }

    const finalEval = await cdp.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const fpsTxt = document.getElementById("stFps")?.textContent?.trim() || "";
        const fpsNum = /^[0-9]+$/.test(fpsTxt) ? Number(fpsTxt) : null;
        const btnStorm = document.getElementById("btnStorm");
        return {
          fps: fpsNum,
          stormOn: !!btnStorm?.classList.contains("on"),
          gpuErrors: window.__verifyGpuErrors || [],
        };
      })()`,
    });
    const fin = finalEval.result?.value || {};
    for (const ge of (fin.gpuErrors || [])) {
      if (!gpuErrors.includes(ge)) gpuErrors.push(ge);
    }

    const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync(path.dirname(path.resolve(opts.screenshot)), { recursive: true });
    fs.writeFileSync(opts.screenshot, Buffer.from(shot.data, "base64"));

    const summary = {
      url: targetUrl,
      storm: fin.stormOn ?? opts.storm,
      canvasSize: state?.canvasSize || [0, 0],
      cityLoaded: !!state?.cityLoaded,
      fps: fin.fps ?? state?.fps ?? null,
      consoleErrors: consoleErrors.length,
      pageExceptions: pageExceptions.length,
      gpuErrors: gpuErrors.length,
      httpErrors: httpErrors.length,
      screenshot: path.resolve(opts.screenshot),
    };

    console.log(JSON.stringify(summary, null, 2));
    if (consoleErrors.length) console.error("Console errors:", consoleErrors);
    if (pageExceptions.length) console.error("Page exceptions:", pageExceptions);
    if (gpuErrors.length) console.error("GPU/WGSL errors:", gpuErrors);
    if (httpErrors.length) console.error("HTTP >=400 errors:", httpErrors);

    const passed = summary.cityLoaded
      && summary.canvasSize[0] > 0
      && consoleErrors.length === 0
      && pageExceptions.length === 0
      && gpuErrors.length === 0
      && httpErrors.length === 0;

    if (!passed) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    if (chromeProc) {
      try { chromeProc.kill(); } catch {}
    }
    if (serverProc) {
      try { serverProc.kill(); } catch {}
    }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => {
  console.error("verify_webgpu.mjs failed:", err.message || err);
  process.exit(1);
});

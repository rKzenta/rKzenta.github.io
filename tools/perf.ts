/*
 * Load and frame-time measurements of the built site: `npm run build`, then `node tools/perf.ts [desktop|phone]
 * [closeup|entrance]` (`closeup`: only the counter close-ups, opened and left one after another; `entrance`: only the
 * first way into the bar on a fresh load, from the door straight in).
 * It serves `dist/` with `vite preview` and drives an installed Chrome over the DevTools protocol (Node's own
 * WebSocket, no extra dependencies). The window is visible on purpose: headless Chrome paints in software, so its frame
 * times say nothing. Leave it in front while it runs. `CHROME` overrides the browser's path.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { preview } from "vite";

type Profile = {
  name: string;
  width: number;
  height: number;
  dpr: number;
  mobile: boolean;
  cpu: number;
  /** Latency in ms and download speed in bytes per second; null: unthrottled. */
  net: { latency: number; down: number } | null;
};

const PROFILES: Profile[] = [
  { name: "desktop", width: 1536, height: 864, dpr: 1.25, mobile: false, cpu: 1, net: null },
  // a mid-range phone on slow 4G
  { name: "phone", width: 375, height: 812, dpr: 3, mobile: true, cpu: 4, net: { latency: 150, down: (1.6e6 / 8) | 0 } },
];

const CHROME = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));

/** How long a scene is left alone before its frames are measured. */
const SETTLE_MS = 25000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A DevTools connection to one page. */
async function connect(ws: string) {
  const socket = new WebSocket(ws);
  await new Promise((ok, fail) => {
    socket.onopen = ok;
    socket.onerror = fail;
  });
  let id = 0;
  let session: string | undefined;
  const pending = new Map<number, { ok: (v: any) => void; fail: (e: Error) => void }>();
  const listeners: ((method: string, params: any) => void)[] = [];
  socket.onmessage = (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.id) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p?.fail(new Error(msg.error.message));
      else p?.ok(msg.result);
    } else listeners.forEach((fn) => fn(msg.method, msg.params));
  };
  const send = <T = any>(method: string, params: object = {}) =>
    new Promise<T>((ok, fail) => {
      pending.set(++id, { ok, fail });
      socket.send(JSON.stringify({ id, method, params, sessionId: session }));
    });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  session = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  return { send, on: (fn: (method: string, params: any) => void) => listeners.push(fn), close: () => socket.close() };
}

/**
 * Runs in the page before anything else: notes when the first scene is fully drawn, and records frame gaps while asked
 * to. A loop that asks for every frame makes the browser recalculate every CSS animation in each, so it stops as soon
 * as it has nothing to note.
 */
const PROBE = `
  window.__perf = { frames: [], long: [], why: [], ready: 0, recording: false };
  try {
    new PerformanceObserver((list) => {
      if (__perf.recording)
        for (const e of list.getEntries()) {
          __perf.long.push(e.duration);
          __perf.why.push([Math.round(e.duration), "@" + Math.round(e.startTime), Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), ...(e.scripts || [])
            .filter((s) => s.duration > 20)
            .map((s) => (s.sourceFunctionName || s.invoker) + ":" + Math.round(s.duration))].join(" "));
        }
    }).observe({ type: "long-animation-frame" });
  } catch {}
  let last = 0, running = false;
  const tick = (now) => {
    if (__perf.recording && last) __perf.frames.push(now - last);
    last = now;
    if (!__perf.ready) {
      const imgs = [...document.querySelectorAll("img")].filter((i) => /street-/.test(i.src));
      if (imgs.length >= 3 && imgs.every((i) => i.complete && i.naturalWidth) && !document.querySelector("[data-loader]"))
        __perf.ready = now;
    }
    running = !__perf.ready || __perf.recording;
    if (running) requestAnimationFrame(tick);
  };
  __perf.record = (on) => {
    __perf.recording = on;
    last = 0;
    if (on) { __perf.frames = []; __perf.long = []; __perf.why = []; }
    if (on && !running) { running = true; requestAnimationFrame(tick); }
  };
  running = true;
  requestAnimationFrame(tick);
`;

async function run(profile: Profile, url: string, scenario?: string) {
  const dir = mkdtempSync(join(tmpdir(), "perf-"));
  const chrome = spawn(CHROME!, [
    "--remote-debugging-port=0",
    `--user-data-dir=${dir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    `--window-size=${Math.max(500, profile.width)},${profile.height + 120}`,
    "about:blank",
  ]);
  const portFile = join(dir, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  await sleep(200);
  const [port, path] = readFileSync(portFile, "utf8").split("\n");
  const page = await connect(`ws://127.0.0.1:${port}${path}`);
  const { send } = page;

  let bytes = 0;
  let requests = 0;
  page.on((method, p) => {
    if (method === "Network.requestWillBeSent" && !p.request.url.startsWith("data:")) requests++;
    if (method === "Network.loadingFinished") bytes += p.encodedDataLength;
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Performance.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: profile.width,
    height: profile.height,
    deviceScaleFactor: profile.dpr,
    mobile: profile.mobile,
  });
  if (profile.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
  if (profile.net)
    await send("Network.emulateNetworkConditions", {
      offline: false,
      latency: profile.net.latency,
      downloadThroughput: profile.net.down,
      uploadThroughput: profile.net.down,
    });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: PROBE });

  const js = async <T = any>(expression: string) =>
    (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value as T;
  const metrics = async () => {
    const { metrics } = await send("Performance.getMetrics");
    return Object.fromEntries(metrics.map((m: { name: string; value: number }) => [m.name, m.value])) as Record<string, number>;
  };
  const until = async (expression: string, ms = 90000) => {
    for (let t = 0; t < ms; t += 100) {
      if (await js(expression).catch(() => false)) return;
      await sleep(100);
    }
    throw new Error(`timed out waiting for ${expression}`);
  };
  /**
   * Frame gaps and main-thread load while `action` runs. A `still` scene runs it twice, the load first and without the
   * frame recorder, which would add its own.
   */
  const measure = async (name: string, action: () => Promise<unknown>, still = false) => {
    if (!still) await js(`__perf.record(true)`);
    const before = await metrics();
    await action();
    const after = await metrics();
    if (still) {
      await js(`__perf.record(true)`);
      await action();
    }
    await js(`__perf.record(false)`);
    const frames = (await js<number[]>(`__perf.frames`)).sort((a, b) => a - b);
    const long = await js<number[]>(`__perf.long`);
    const at = (q: number) => frames[Math.min(frames.length - 1, Math.floor(frames.length * q))]?.toFixed(1);
    const busy = (after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp);
    console.log(
      `  ${name.padEnd(8)} frame p50 ${at(0.5)} ms, p95 ${at(0.95)} ms, max ${frames.at(-1)?.toFixed(0)} ms, ` +
        `${frames.filter((f) => f > 34).length}/${frames.length} over 34 ms, ` +
        `${long.length} long frames (max ${Math.max(0, ...long).toFixed(0)} ms), main thread ${(busy * 100).toFixed(0)}%, ` +
        `heap ${(after.JSHeapUsedSize / 1e6).toFixed(0)} MB`,
    );
  };
  const load = async (name: string, to: string) => {
    bytes = 0;
    requests = 0;
    await send("Page.navigate", { url: to });
    await until(`window.__perf?.ready > 0`);
    const ready = await js<number>(`__perf.ready`);
    const atReady = { bytes, requests };
    await sleep(profile.net ? 8000 : 2500);
    console.log(
      `  ${name.padEnd(8)} first scene ${(ready / 1000).toFixed(2)} s with ${(atReady.bytes / 1e6).toFixed(2)} MB in ${atReady.requests} requests, ` +
        `${(bytes / 1e6).toFixed(2)} MB in ${requests} after settling`,
    );
    // the loading's steps, if boot.ts marks them (performance.mark("boot:..."))
    const marks = await js<string>(
      `performance.getEntriesByType("mark").filter((m) => m.name.startsWith("boot:")).map((m) => m.name.slice(5) + " " + Math.round(m.startTime)).join(", ")`,
    );
    if (marks) console.log(`           steps ${marks}`);
  };

  console.log(`${profile.name} (${profile.width}x${profile.height} @${profile.dpr}, CPU x${profile.cpu})`);
  await load("first", url);
  if (scenario === "entrance") {
    // the first way into the bar on a fresh load: to the door, then straight in, as a quick visitor does
    await sleep(profile.net ? 20000 : 6000);
    await js(`(() => {
      const sec = document.querySelector("[data-story]");
      window.__mark = (y) => scrollTo({ top: sec.getBoundingClientRect().top + scrollY + (y * sec.offsetHeight) / 355, behavior: "instant" });
      window.__mark(150);
    })()`);
    await sleep(1500);
    await measure("entrance", () =>
      js(`new Promise((done) => {
        const t0 = performance.now();
        const bar = () => document.querySelector("[data-bar-wall]")?.closest("[inert]");
        window.__mark(195);
        setTimeout(() => {
          const t1 = performance.now();
          window.__t1 = Math.round(t1);
          window.__mark(235);
          const poll = () => {
            if (document.querySelector("[data-bar-wall]") && !bar()) {
              window.__entered = { at: window.__t1, scrolledIn: Math.round(t1 - t0), toBar: Math.round(performance.now() - t1) };
              setTimeout(done, 1000);
            } else requestAnimationFrame(poll);
          };
          poll();
        }, 120);
      })`),
    );
    console.log(`  entered  ${JSON.stringify(await js(`window.__entered`))} (the dissolve and HUD take 500 ms)`);
    for (const w of await js<string[]>(`__perf.why.filter((w) => +w.split(" ")[0] > 100)`)) console.log(`    long   ${w}`);
    await send("Browser.close").catch(() => {});
    page.close();
    chrome.kill();
    await sleep(500);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    return;
  }
  if (scenario === "closeup") {
    // the counter close-ups: each opened from its hash and left by Esc, the way in and the way out measured apart
    await js(`scrollTo({ top: innerHeight * 3, behavior: "instant" })`);
    await sleep(SETTLE_MS);
    for (const [name, hash] of [["card", "contact"], ["menu", "on-tap"], ["shots", "last-call"]]) {
      await measure(`${name} in`, async () => {
        await js(`location.hash = "${hash}"`);
        await sleep(3000);
      });
      await sleep(1500);
      await measure(`${name} out`, async () => {
        for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await sleep(2500);
      });
      await js(`history.replaceState(null, "", location.pathname + location.search)`);
      await sleep(1500);
    }
    await send("Browser.close").catch(() => {});
    page.close();
    chrome.kill();
    await sleep(500);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    return;
  }
  await measure("walk", () =>
    js(`new Promise((done) => {
      const end = innerHeight * 1.9, t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 4000);
        scrollTo({ top: end * k, behavior: "instant" });
        k < 1 ? requestAnimationFrame(step) : done();
      };
      step();
    })`),
  );
  await measure("enter", async () => {
    await js(`scrollTo({ top: innerHeight * 3, behavior: "instant" })`);
    await sleep(2000);
  });
  // a scene is only comparable once it has settled: the greeting typed, the background loading done
  await sleep(SETTLE_MS);
  await measure("bar", () => sleep(5000), true);
  // on a phone the views are walked one key at a time
  for (let i = 0; i < (profile.width < 768 ? 5 : 1); i++) {
    await js(`dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }))`);
    await sleep(600);
  }
  await sleep(3000);
  await measure("arcade", () => sleep(5000), true);
  await load("repeat", url);
  await js(`sessionStorage.setItem("bar.tipsy", JSON.stringify({ bac: 0.75, drinks: 4, at: Date.now(), effect: null }))`);
  await load("again", url);
  await js(`scrollTo({ top: innerHeight * 3, behavior: "instant" })`);
  await sleep(SETTLE_MS);
  await measure("drunk", () => sleep(5000), true);

  await send("Browser.close").catch(() => {});
  page.close();
  chrome.kill();
  await sleep(500);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

if (!CHROME) throw new Error("no Chrome or Edge found; set CHROME to its path");
const server = await preview({ preview: { port: 4178, strictPort: false }, logLevel: "warn" });
const url = server.resolvedUrls!.local[0];
for (const p of PROFILES.filter((p) => !process.argv[2] || p.name === process.argv[2])) await run(p, url, process.argv[3]);
await server.close();

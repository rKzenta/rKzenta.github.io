/*
 * The link preview picture: `node tools/og.ts` starts the dev server, opens the `?og` page (src/dev/OgCard.tsx) in a
 * headless Chrome at 1200x630 and saves its screenshot as `public/og.png` (committed; outside `public/art`, so the
 * build leaves it a PNG under its own name, the stable URL link previews want). `CHROME` overrides the browser's path. Run it again
 * when the street art, the name or the role changes.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "vite";

const CHROME = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));

const OUT = resolve("public/og.png");

if (!CHROME) {
  console.error("No Chrome found; set CHROME to its path.");
  process.exit(1);
}

const server = await createServer({ server: { port: 0 }, logLevel: "error" });
await server.listen();
const url = `${server.resolvedUrls!.local[0]}?og`;
const dir = mkdtempSync(join(tmpdir(), "og-"));
try {
  await new Promise<void>((done, fail) => {
    const chrome = spawn(CHROME, [
      "--headless=new",
      `--user-data-dir=${dir}`,
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=1200,630",
      // time for the fonts and the street's pictures to come in and be drawn
      "--virtual-time-budget=8000",
      `--screenshot=${OUT}`,
      url,
    ]);
    chrome.on("error", fail);
    chrome.on("exit", (code) => (code === 0 ? done() : fail(new Error(`Chrome exited with ${code}`))));
  });
  console.log(`${OUT}: ${statSync(OUT).size} bytes`);
} finally {
  await server.close();
  rmSync(dir, { recursive: true, force: true });
}

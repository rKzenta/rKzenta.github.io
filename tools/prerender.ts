/*
 * The quick read's static HTML (roadmap phase 11c), the last step of `npm run build`: imports the page's SSR build
 * (`vite build --ssr src/cv/render.tsx` into `node_modules/.cache/cv`) and writes its markup and JSON-LD into
 * `dist/cv/index.html` in place of `<!--cv-->` and `<!--cv-head-->`, so the page reads with scripts off and search
 * engines see it whole.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
const page = resolve(root, "dist/cv/index.html");
const { render } = (await import(pathToFileURL(resolve(root, "node_modules/.cache/cv/render.js")).href)) as {
  render: () => { html: string; head: string };
};

const { html, head } = render();
let out = readFileSync(page, "utf8");
for (const [mark, text] of [["<!--cv-->", html], ["<!--cv-head-->", head]]) {
  if (!out.includes(mark)) throw new Error(`dist/cv/index.html has no ${mark}`);
  out = out.replace(mark, () => text);
}
writeFileSync(page, out);
console.log(`prerendered dist/cv/index.html (${(out.length / 1024).toFixed(1)} kB)`);

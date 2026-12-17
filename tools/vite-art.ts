/*
 * The site's pictures for the build: every PNG in `public/art` goes out as lossless WebP (same pixels, under half the
 * bytes) with a content hash in its name, so it can be cached for good. The sources and the art pipeline keep writing
 * PNG, and `npm run dev` serves them as they are. Code names a picture by a plain string literal ("/art/x.png"): the
 * build rewrites it, so never put such a path together from pieces.
 *
 * `virtual:art` exports `ART_SIZES`, the bytes of every picture by the URL the code ends up with (for the loader).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import sharp from "sharp";
import type { Plugin } from "vite";

/** Kept as PNG under its own name: the social preview links to it from outside. */
const KEEP = new Set(["/art/avatar.png"]);
const ID = "virtual:art";
const WEBP = { lossless: true, quality: 100, effort: 6, exact: true };
/** Changes with anything besides the picture that changes the bytes, so a cached WebP is never a stale one. */
const ENCODER = JSON.stringify([WEBP, sharp.versions]);

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** RGBA pixels, the colour of fully transparent ones zeroed (nothing ever shows it). */
async function pixels(image: Buffer) {
  const { data } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 0) data.fill(0, i, i + 3);
  return data;
}

export function art(): Plugin {
  let root = "";
  let outDir = "";
  let build = false;
  /** Source URL ("/art/x.png") to what the build serves instead. */
  const out = new Map<string, { url: string; bytes: number; data?: Buffer }>();

  return {
    name: "art",
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
      build = config.command === "build";
    },
    async buildStart() {
      out.clear();
      const dir = join(root, "public/art");
      const cache = join(root, "node_modules/.cache/art");
      mkdirSync(cache, { recursive: true });
      // encoded side by side: the small-output settings take seconds a picture (the deploy keeps the cache)
      const files = walk(dir).filter((f) => f.endsWith(".png"));
      await Promise.all(
        files.map(async (file) => {
          const url = `/art/${relative(dir, file).replaceAll("\\", "/")}`;
          if (!build || KEEP.has(url)) {
            out.set(url, { url, bytes: statSync(file).size });
            return;
          }
          const png = readFileSync(file);
          const hash = createHash("sha256").update(ENCODER).update(png).digest("hex").slice(0, 10);
          const cached = join(cache, `${hash}.webp`);
          let data: Buffer;
          if (existsSync(cached)) data = readFileSync(cached);
          else {
            data = await sharp(png).webp(WEBP).toBuffer();
            if (!(await pixels(png)).equals(await pixels(data))) this.error(`${url}: the WebP changed pixels`);
            writeFileSync(cached, data);
          }
          out.set(url, { url: url.replace(/\.png$/, `-${hash}.webp`), bytes: data.length, data });
        }),
      );
      for (const { url, data } of out.values()) if (data) this.emitFile({ type: "asset", fileName: url.slice(1), source: data });
    },
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return;
      return `export const ART_SIZES = ${JSON.stringify(Object.fromEntries([...out.values()].map((a) => [a.url, a.bytes])))};`;
    },
    transform(code, id) {
      if (!build || id.startsWith("\0") || !id.replaceAll("\\", "/").includes("/src/") || !code.includes("/art/")) return;
      if (/["'`]\/art\/[^"'`\s]*\$\{/.test(code)) this.error(`${id}: a picture's path must be a plain literal`);
      return {
        code: code.replace(/(["'`])(\/art\/[^"'`\s]+\.png)\1/g, (_, q: string, url: string) => {
          const to = out.get(url);
          if (!to) this.error(`${id}: no such picture ${url}`);
          return `${q}${to!.url}${q}`;
        }),
        map: null,
      };
    },
    // `public/` is copied as it is: take back the PNGs that went out as WebP
    closeBundle() {
      if (!build) return;
      for (const [url, to] of out) if (to.url !== url) rmSync(join(outDir, url.slice(1)), { force: true });
    },
  };
}

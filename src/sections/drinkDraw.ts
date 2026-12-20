import type { CocktailSpec } from "../bar/Cocktail";
import { GARNISH_ART, GLASS_ART, type GlassSprite as Art } from "../data/glassArt";

/*
 * A project's drink on the rendered glassware: the empty glass of its type, the liquid poured into the glass's mask in
 * the drink's own colors (drained from the top by `level`), ice, the salt or sugar rim and the garnish. A new project
 * only needs its CocktailSpec. Every drink stands bottom-center in one box of `GLASS_W`x`GLASS_H` sprite px (wall px on
 * the shelf), so it can be set down on a plank or the counter as it is.
 */

export const GLASS_W = 28;
export const GLASS_H = 36;

const images = new Map<string, Promise<HTMLImageElement>>();
function load(src: string): Promise<HTMLImageElement> {
  let p = images.get(src);
  if (!p) {
    const im = new Image();
    im.src = src;
    images.set(src, (p = im.decode().then(() => im)));
  }
  return p;
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const CRUST = { salt: ["#f4f0ff", "#c9c0e0"], sugar: ["#fff1d6", "#e8c89a"] };

/** A sprite's pixels, read once. */
function pixels(im: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(im, 0, 0);
  return ctx.getImageData(0, 0, im.width, im.height);
}

/** The drink drawn as a data URL. No React here: the quick read's client (`src/cv/client.ts`) uses it too. */
export async function drinkUrl(spec: CocktailSpec, level: number): Promise<string> {
  const art: Art = GLASS_ART[spec.glass];
  const garnish = spec.garnish && spec.garnish !== "none" && level > 0.5 ? spec.garnish : null;
  const iced = spec.glass === "rocks" || spec.glass === "highball";
  const [glass, liquid, extra, ice] = await Promise.all([
    load(art.src),
    load(art.liquid),
    garnish ? load(GARNISH_ART[garnish].src) : null,
    iced ? load(GARNISH_ART.ice.src) : null,
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = GLASS_W;
  canvas.height = GLASS_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const x0 = Math.floor((GLASS_W - art.w) / 2);
  const y0 = GLASS_H - art.h;
  ctx.drawImage(glass, x0, y0);

  // the liquid: its shading (128 = the drink's own color) over the gradient, top to bottom
  const stops = spec.liquid.map(hex);
  const at = (t: number) =>
    stops.length === 2 ? lerp(stops[0], stops[1], t) : t < 0.5 ? lerp(stops[0], stops[1], t * 2) : lerp(stops[1], stops[2]!, t * 2 - 1);
  const mask = pixels(liquid);
  const rows = Array.from({ length: mask.height }, (_, y) => y).filter((y) =>
    Array.from({ length: mask.width }, (_, x) => mask.data[(y * mask.width + x) * 4 + 3]).some(Boolean),
  );
  const top = rows[0] ?? 0;
  const bottom = rows[rows.length - 1] ?? 0;
  const surface = top + Math.round((1 - level) * (bottom - top + 1));
  const out = ctx.getImageData(x0, y0, art.w, art.h);
  for (let y = surface; y <= bottom; y++)
    for (let x = 0; x < mask.width; x++) {
      const i = (y * mask.width + x) * 4;
      if (!mask.data[i + 3]) continue;
      const shade = mask.data[i] / 128;
      let c = at(bottom > top ? (y - top) / (bottom - top) : 0).map((v) => v * Math.min(shade, 1));
      if (shade > 1) c = lerp(c, [255, 255, 255], Math.min(1, shade - 1));
      if (y === surface) c = lerp(c, [255, 255, 255], 0.35);
      out.data.set([...c, 255], i);
    }
  ctx.putImageData(out, x0, y0);

  if (ice && level > 0) ctx.drawImage(ice, x0 + Math.floor((art.w - ice.width) / 2), y0 + Math.min(surface - 1, art.h - ice.height - 2));
  const [rimX, rimY] = art.rim;
  if (spec.rim) {
    const [a, b] = CRUST[spec.rim];
    const edge = pixels(glass);
    for (let x = 0; x < art.w; x++)
      if (edge.data[(rimY * art.w + x) * 4 + 3]) {
        ctx.fillStyle = x % 2 ? a : b;
        ctx.fillRect(x0 + x, y0 + rimY, 1, 1);
      }
  }
  if (garnish && extra) {
    // a straw and an umbrella stand in the drink, the rest sit on the rim
    const inside = garnish === "straw" || garnish === "umbrella";
    const gx = x0 + rimX - Math.round(extra.width * (inside ? 0.7 : 0.5));
    const gy = y0 + rimY - Math.round(extra.height * (inside ? 0.6 : 0.7));
    ctx.drawImage(extra, Math.min(gx, GLASS_W - extra.width), Math.max(0, gy));
  }
  return canvas.toDataURL();
}

/*
 * Palette swaps for sprites: the same figure with another rim light. Only the colourful pixels (the neon rim, an
 * umbrella, a lit accent) turn to the new hue, keeping their own saturation and lightness; the dark body stays as it
 * is, so a crowd of a few drawn figures reads as more people.
 */

import { loadImage } from "./loadImage";

const cache = new Map<string, Promise<string>>();

/** Pixels at least this saturated (HSL, 0..1) and this light take the new hue: the neon rim, not a purple coat. */
const MIN_SAT = 0.45;
const MIN_LIGHT = 0.3;

function hueOf(color: string): number {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (!m) throw new Error(`tint: "${color}" is not #rrggbb`);
  return rgbToHsl(parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16))[0];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ch = (t: number) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(ch(h + 1 / 3) * 255), Math.round(ch(h) * 255), Math.round(ch(h - 1 / 3) * 255)];
}

/** The sprite at `src` with its colourful pixels moved to the hue of `color` (#rrggbb), as a cached data URL. */
export function tintRim(src: string, color: string): Promise<string> {
  const key = `${src}|${color}`;
  let done = cache.get(key);
  if (!done) {
    done = (async () => {
      const im = await loadImage(src);
      const c = document.createElement("canvas");
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(im, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const d = data.data;
      const hue = hueOf(color);
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const [, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        if (s < MIN_SAT || l < MIN_LIGHT) continue;
        [d[i], d[i + 1], d[i + 2]] = hslToRgb(hue, s, l);
      }
      ctx.putImageData(data, 0, 0);
      return c.toDataURL();
    })();
    cache.set(key, done);
    done.catch(() => cache.delete(key));
  }
  return done;
}

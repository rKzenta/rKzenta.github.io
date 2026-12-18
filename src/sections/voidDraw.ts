/*
 * The dark left of the street, where the site opens (no React: the loading screen draws the same). Each picture is a
 * strip of a dark layer (`trainPlace.ts` `DARK`), from `left` street px left of the street's x=0 to `right` px into it
 * (never on screen once the camera stops), the street's full height, everything dithered with a Bayer matrix:
 * - `drawDarkMid` (still): the city's glow at the edge of the dark, the canal's surface with the lamps' glints, the
 *   viaduct's tail dissolving into the fog behind the train (its pillars fading into the low fog), catenary poles;
 * - `drawFog` (moving, half the street's grid): fog bands drifting, a low bank over the water, the signals blinking;
 * - `drawSkyline` (still): a band of city silhouettes in the fog, denser and brighter toward the city.
 */
import { seeded } from "../bar/random";
import { VIADUCT } from "../data/trainArt";
import { MID_DROP, STREET_H, streetBox, WATER_Y } from "../data/trainPlace";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The threshold at a pixel; half a step up, so a density of nearly nothing draws nothing. */
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
/** Frames a second for the fog. */
export const FOG_FPS = 6;

export interface Span {
  /** Street px left of x=0 and right of it. */
  left: number;
  right: number;
  /** Where the train stands (its left edge, street px): the viaduct fades out behind it. */
  x0: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const abgr = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0xff << 24) | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16);
};

/** The viaduct's deck stays whole from a little behind the train; it is gone this far behind it. */
const TAIL_IN = 30;
const TAIL_OUT = -170;
/** The catenary: a pole every this many street px, its top this far over the deck, a signal on every third. */
const POLE_GAP = 64;
const POLE_H = 30;

/** Where the catenary's poles stand (street px, below 0), with whether each has a signal. */
export function poles(span: Span) {
  const out: { x: number; signal: boolean; n: number }[] = [];
  for (let n = 0, x = -36; x > -span.left; x -= POLE_GAP, n++) out.push({ x, signal: n % 3 === 1, n });
  return out;
}

/** How much of the viaduct shows at `x` (0..1): whole from just behind the train, fading out into the fog. */
const tailShown = (span: Span, x: number) => smooth(span.x0 + TAIL_OUT, span.x0 + TAIL_IN, x);

/** The still part of the dark's mid layer into a canvas of `left + right` x `STREET_H`. */
export function drawDarkMid(ctx: CanvasRenderingContext2D, span: Span, tile: HTMLImageElement) {
  const W = span.left + span.right;
  const H = STREET_H;
  const img = new ImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  const X = (i: number) => i - span.left;
  // the city's glow, out from its edge into the dark
  const glow = abgr("#2a1c46");
  const glow2 = abgr("#3a2858");
  for (let y = 110; y < H; y++) {
    const band = smooth(110, 230, y) * (1 - 0.5 * smooth(300, H, y));
    for (let i = 0; i < W; i++) {
      const x = X(i);
      const g = (x >= 0 ? 1 : Math.exp(x / 110)) * band * 0.3;
      if (g * 16 > bayer(i, y)) px[y * W + i] = g > 0.55 && (i + y) % 3 === 0 ? glow2 : glow;
    }
  }
  // the canal: its surface line and the viaduct's lamps glinting in it
  const line = abgr("#0b0618");
  for (let i = 0; i < W; i++) if (bayer(i, WATER_Y) < 10) px[WATER_Y * W + i] = line;
  // the viaduct's tail: the tiles lined up on x=0, dissolving behind the train, the pillars into the low fog
  const t = document.createElement("canvas");
  t.width = span.left;
  t.height = VIADUCT.h;
  const tc = t.getContext("2d")!;
  for (let x = span.left - VIADUCT.w; x > -VIADUCT.w; x -= VIADUCT.w) tc.drawImage(tile, x, 0);
  const tp = new Uint32Array(tc.getImageData(0, 0, span.left, VIADUCT.h).data.buffer);
  const lamps: number[] = [];
  for (let r = 0; r < VIADUCT.h; r++) {
    const down = r < VIADUCT.deck ? 1 : 1 - 0.95 * ((r - VIADUCT.deck) / (VIADUCT.h - VIADUCT.deck)) ** 0.8;
    for (let i = 0; i < span.left; i++) {
      const c = tp[r * span.left + i];
      if (c >>> 24 === 0) continue;
      const shown = tailShown(span, X(i)) * down;
      if (shown * 16 <= bayer(i, r)) continue;
      px[(VIADUCT.y + r) * W + i] = c;
      // a lamp (bright pink) on the deck: remember it for the glints
      if (r < VIADUCT.deck && (c & 0xff) > 200 && ((c >> 16) & 0xff) > 120) lamps.push(i);
    }
  }
  const glint = abgr("#7a2a6a");
  for (const i of new Set(lamps)) {
    for (let r = 2; r < 26; r++) {
      const y = WATER_Y + r;
      const x = i + Math.round(Math.sin(r * 1.3) * 1.5);
      if ((1 - r / 26) * 0.7 * 16 > bayer(x, y) && x >= 0 && x < W) px[y * W + x] = glint;
    }
  }
  // the catenary: poles on the deck with a cross-arm, two wires between them
  const pole = abgr("#34264e");
  const wire = abgr("#3a2c56");
  const top = VIADUCT.y - POLE_H;
  const list = poles(span);
  list.forEach((p, n) => {
    const i = p.x + span.left;
    const shown = tailShown(span, p.x);
    for (let y = top; y < VIADUCT.y + 2; y++) if (shown * 16 > bayer(i, y)) px[y * W + i] = pole;
    for (let a = -3; a <= 3; a++) if (shown * 16 > bayer(i + a, top)) px[top * W + i + a] = pole;
    const next = list[n + 1];
    if (!next) return;
    for (let x = next.x + 1; x < p.x; x++) {
      const j = x + span.left;
      const sag = Math.round(Math.sin(((p.x - x) / POLE_GAP) * Math.PI) * 2);
      const s = tailShown(span, x);
      for (const dy of [3, 6]) if (s * 16 > bayer(j, top + dy + sag)) px[(top + dy + sag) * W + j] = wire;
    }
  });
  ctx.putImageData(img, 0, 0);
}

/** The moving fog of the dark's mid layer at `t` seconds, into a canvas of half the street's grid. */
export function drawFog(ctx: CanvasRenderingContext2D, span: Span, t: number, buf?: { img: ImageData }) {
  const W = Math.ceil((span.left + span.right) / 2);
  const H = STREET_H / 2;
  const img = buf?.img && buf.img.width === W ? buf.img : new ImageData(W, H);
  if (buf) buf.img = img;
  const px = new Uint32Array(img.data.buffer);
  px.fill(0);
  const fog = abgr("#22183a");
  const thick = abgr("#2a1f46");
  // the drift is sin(a + b)·sin(c - d) with a, c per column and b, d per row: worked out once each, so a pixel costs a
  // few multiplications (this runs on every frame of the loading screen)
  const sa = new Float32Array(W), ca = new Float32Array(W), sc = new Float32Array(W), cc = new Float32Array(W), far = new Float32Array(W);
  for (let i = 0; i < W; i++) {
    const x = i * 2 - span.left;
    const a = x * 0.021 + t * 0.32;
    const c = x * 0.0087 - t * 0.17;
    sa[i] = Math.sin(a);
    ca[i] = Math.cos(a);
    sc[i] = Math.sin(c);
    cc[i] = Math.cos(c);
    // thicker away from the city; nothing over the city itself
    far[i] = smooth(40, -260, x);
  }
  const shiftX = Math.floor(t * 2);
  for (let y = 70; y < H; y++) {
    const Y = y * 2;
    // a band through the deck and the train's height, a low bank over the water and the pillars' feet
    const band = 0.16 * Math.exp(-(((Y - 215) / 34) ** 2));
    const bank = 0.34 * smooth(262, 318, Y);
    if (band + bank < 0.01) continue;
    const b = Y * 0.013;
    const d = Y * 0.021;
    const sb = Math.sin(b), cb = Math.cos(b), sd = Math.sin(d), cd = Math.cos(d);
    const row = (y & 3) * 4;
    for (let i = 0; i < W; i++) {
      const n = 0.55 + 0.45 * (sa[i] * cb + ca[i] * sb) * (sc[i] * cd - cc[i] * sd);
      const v = (band * (0.35 + 0.65 * far[i]) + bank * (0.5 + 0.5 * far[i])) * n;
      if (v * 16 > BAYER[row + ((i + shiftX) & 3)] + 0.5) px[y * W + i] = v > 0.25 ? thick : fog;
    }
  }
  // the signals on the catenary, red or green, blinking slowly
  for (const p of poles(span)) {
    if (!p.signal) continue;
    const on = ((t / 2.4 + p.n * 0.37) % 1) < 0.6;
    if (!on) continue;
    const i = Math.floor((p.x + span.left) / 2);
    const y = Math.floor((VIADUCT.y - POLE_H + 1) / 2);
    if (i >= 0 && i < W) px[y * W + i] = abgr(p.n % 2 ? "#ff3b4a" : "#3bff9a");
  }
  ctx.putImageData(img, 0, 0);
}

/** The street's background gradient (`Story.tsx`, `#05030c → #140a26 60% → #1d0f33` over the screen). */
const BG: [number, [number, number, number]][] = [
  [0, [5, 3, 12]],
  [0.6, [20, 10, 38]],
  [1, [29, 15, 51]],
];

/** The dark's own colour at a row of the mid layer (street px) on this screen: the background behind it. */
export function darkTone(vw: number, vh: number) {
  const { sh, px } = streetBox(vw, vh);
  const top = vh - sh + MID_DROP * sh;
  return (Y: number) => {
    const f = Math.max(0, Math.min(1, (top + Y * px) / vh));
    const i = f <= BG[1][0] ? 0 : 1;
    const [f0, c0] = BG[i];
    const [f1, c1] = BG[i + 1];
    const u = (f - f0) / (f1 - f0);
    const [r, g, b] = c0.map((v, k) => Math.round(v + (c1[k] - v) * u));
    return (0xff << 24) | (b << 16) | (g << 8) | r;
  };
}

/** How far the fog over the city's edge reaches out into the dark and into the city (street px). */
export const CITY_FOG = { left: 160, right: 420 };

/**
 * The fog over the city's left edge, so the dark turns into the city instead of meeting it: the street's own dark tones
 * dithered over it, thickest at the edge, thinning out into the dark and `CITY_FOG.right` px into the city, thinner
 * over the viaduct's deck so the train's track runs on through it. Half the street's grid.
 */
export function drawCityFog(ctx: CanvasRenderingContext2D, vw: number, vh: number) {
  const { left, right } = CITY_FOG;
  const W = Math.ceil((left + right) / 2);
  const H = STREET_H / 2;
  const img = new ImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  const tone = darkTone(vw, vh);
  for (let y = 0; y < H; y++) {
    const Y = y * 2;
    const c = tone(Y);
    const deck = Y >= VIADUCT.y && Y < VIADUCT.y + VIADUCT.deck ? 0.45 : 1;
    for (let i = 0; i < W; i++) {
      const x = i * 2 - left;
      const d = smooth(-left, -20, x) * (1 - smooth(-20, right, x)) ** 1.3 * deck;
      if (d * 16 > bayer(i, y)) px[y * W + i] = c;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** A band of city silhouettes in the fog (`near`: the closer, darker band), into a canvas of `left + right` x `STREET_H`. */
export function drawSkyline(ctx: CanvasRenderingContext2D, span: Span, near: boolean) {
  const W = span.left + span.right;
  const H = STREET_H;
  const img = new ImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  const r = seeded(near ? 41 : 17);
  const body = abgr(near ? "#1a0f2e" : "#170d29");
  const edge = abgr(near ? "#241839" : "#1f1435");
  const lit = [abgr("#4a2f2c"), abgr("#3c2c4e"), abgr("#55343a")];
  const ground = near ? 300 : 292;
  for (let x = span.right; x > -span.left; ) {
    const w = r.int(near ? 14 : 10, near ? 34 : 26);
    const dist = Math.max(0, -x);
    const toCity = Math.exp(-dist / (near ? 320 : 480));
    const h = Math.round((near ? 34 : 60) + (near ? 110 : 150) * toCity * r.range(0.45, 1) + r.int(0, 18));
    const shown = 0.25 + 0.75 * toCity;
    const windows = 0.02 + 0.16 * toCity;
    for (let bx = x - w; bx < x; bx++) {
      const i = bx + span.left;
      if (i < 0 || i >= W) continue;
      for (let y = ground - h; y < ground; y++) {
        // the foot of every building sinks into the fog
        const d = shown * (1 - 0.85 * smooth(ground - 40, ground, y));
        if (d * 16 <= bayer(i, y)) continue;
        px[y * W + i] = y === ground - h ? edge : body;
      }
    }
    for (let wy = ground - h + 4; wy < ground - 20; wy += 4)
      for (let wx = x - w + 2; wx < x - 2; wx += 3) {
        const i = wx + span.left;
        if (i >= 0 && i < W && r.next() < windows) px[wy * W + i] = r.pick(lit);
      }
    x -= w + r.int(0, 3);
  }
  ctx.putImageData(img, 0, 0);
}

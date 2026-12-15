import type { ImgHTMLAttributes } from "react";
import { seeded } from "./random";

/*
 * Procedural pixel bottles, v3. A bottle is a silhouette (rows of widths from the cap down, bottom aligned on a
 * BOTTLE_W x BOTTLE_H grid, one scene pixel per pixel) lit like the bar's own bottles: tinted glass with the liquid
 * seen through it, a pink rim light on the left and a dark right side, a specular streak, a fill line under the
 * shoulder, a thick base. Each shape has a cap of its own kind (crown, foil, wax with drips, ribbed screw cap, cork,
 * glass stopper) and a label (wrap, oval, shield; a neck band on some) with an emblem and broken rows of "print"
 * instead of text. The strength reads from the shape: a beer, a wine, a liqueur, a spirit and a cask-strength bottle
 * are told apart at a glance; the exact ABV is the name plate's job. Every shape has a few silhouettes; `seed` picks
 * one and the emblem, so a shelf never repeats one template. A dark outline is traced around it (neon when `lit`).
 */
export type BottleShape =
  | "beer"
  | "wine"
  | "liqueur"
  | "spirit"
  | "whisky"
  | "absinthe"
  | "decanter"
  /** The signature decanters of the display shelf (pinned projects), not used for skills. */
  | "carafe"
  | "crystal";

export type BottleSpec = {
  shape: BottleShape;
  /** Liquid colors, top to bottom. */
  liquid: [string, string];
  /** Label color. */
  label: string;
  /** Cap, foil, wax or wooden stopper color. */
  cap: string;
  /** Glass tint; the shape's own when left out (brown or green beer glass, clear spirit glass...). */
  glass?: string;
  /** The label's trim and emblem color; gold on the strong ones when left out. */
  trim?: string;
  /** Picks the emblem and the print (a skill's id), and the silhouette unless `variant` is given. */
  seed?: string;
  /** Which of the shape's silhouettes (wraps around), so bottles of one shape on a shelf can differ for sure. */
  variant?: number;
};

export const BOTTLE_W = 18;
export const BOTTLE_H = 54;

/*
 * A silhouette is a stack of rows from the top: `k` cap rows, `l` a lip or neck ring, `n` neck (empty glass), `s`
 * shoulder (glass, the liquid starts one row in), `b` body, `B` base; each with its width (even, centered) and a count.
 * `label` is the share of the body rows it covers; `neck` puts a band on the neck too; `facets` are columns (from the
 * body's left edge) cut into the glass.
 */
type RowKind = "k" | "l" | "n" | "s" | "b" | "B";
type Part = [kind: RowKind, width: number, count?: number];
type Cap = "crown" | "foil" | "wax" | "screw" | "cork" | "stopper";
type LabelShape = "wrap" | "oval" | "shield";
type Silhouette = {
  parts: Part[];
  cap: Cap;
  label: [number, number];
  labelShape: LabelShape;
  neck?: boolean;
  facets?: number[];
  emboss?: boolean;
};

const S = (parts: Part[], cap: Cap, label: [number, number], labelShape: LabelShape, extra: Partial<Silhouette> = {}): Silhouette => ({
  parts,
  cap,
  label,
  labelShape,
  ...extra,
});

const SHAPES: Record<BottleShape, Silhouette[]> = {
  beer: [
    S([["k", 6], ["k", 4], ["l", 6], ["n", 4, 8], ["s", 6, 2], ["s", 8, 2], ["b", 10, 18], ["B", 10, 2]], "crown", [0.3, 0.8], "oval", { neck: true }),
    S([["k", 6], ["k", 4], ["l", 6], ["n", 4, 5], ["s", 6], ["s", 8], ["s", 10], ["b", 12, 16], ["B", 12, 2]], "crown", [0.25, 0.8], "wrap"),
  ],
  wine: [
    S([["k", 6, 7], ["n", 4, 4], ["s", 6], ["s", 8], ["s", 10], ["b", 12, 24], ["B", 12, 2]], "foil", [0.38, 0.86], "wrap"),
    S([["k", 6, 6], ["n", 4, 3], ["s", 6, 2], ["s", 8, 2], ["s", 10, 2], ["s", 12], ["b", 12, 21], ["B", 12, 2]], "foil", [0.4, 0.88], "oval"),
  ],
  liqueur: [
    S([["k", 8, 3], ["n", 4, 3], ["s", 8], ["s", 12], ["s", 14], ["b", 16, 12], ["b", 14], ["b", 12], ["B", 12, 2]], "wax", [0.1, 0.82], "shield"),
    S([["k", 8, 3], ["l", 6], ["n", 4, 5], ["s", 10], ["s", 12], ["b", 12, 24], ["B", 12, 2]], "wax", [0.2, 0.75], "shield"),
    S([["k", 6, 4], ["n", 4, 6], ["s", 8], ["s", 10], ["s", 12], ["b", 14, 17], ["B", 14, 2]], "wax", [0.22, 0.8], "oval"),
  ],
  spirit: [
    S([["k", 8, 4], ["l", 6], ["n", 4, 3], ["s", 10], ["s", 12], ["b", 14, 28], ["B", 14, 2]], "screw", [0.22, 0.78], "wrap", { neck: true }),
    S([["k", 6, 4], ["n", 4, 9], ["s", 6], ["s", 8], ["s", 10], ["b", 12, 28], ["B", 12, 2]], "screw", [0.3, 0.8], "wrap"),
    S([["k", 8, 2], ["k", 6], ["l", 6], ["n", 4, 5], ["s", 10], ["s", 12], ["s", 14], ["b", 16, 21], ["B", 16, 2]], "cork", [0.2, 0.8], "oval", { neck: true }),
  ],
  whisky: [
    S([["k", 10, 2], ["k", 6], ["l", 8], ["n", 6, 4], ["s", 12], ["s", 14], ["b", 16, 25], ["B", 16, 2]], "cork", [0.25, 0.8], "wrap", { neck: true, emboss: true }),
    S([["k", 8, 2], ["k", 6], ["l", 8], ["n", 4, 6], ["s", 10], ["s", 12], ["s", 14], ["b", 14, 26], ["B", 14, 2]], "cork", [0.28, 0.78], "shield", { emboss: true }),
  ],
  absinthe: [
    S([["k", 8, 3], ["l", 6], ["n", 4, 8], ["s", 8], ["s", 10], ["s", 12], ["b", 12, 27], ["B", 12, 2]], "wax", [0.3, 0.78], "shield", { emboss: true }),
    S([["k", 8, 4], ["n", 4, 11], ["s", 6], ["s", 8], ["s", 10], ["b", 12, 29], ["B", 12, 2]], "wax", [0.32, 0.8], "oval", { neck: true, emboss: true }),
  ],
  decanter: [
    S([["k", 4], ["k", 6, 2], ["k", 4], ["n", 4, 3], ["l", 8], ["s", 12], ["s", 14], ["b", 16, 22], ["s", 14], ["B", 14, 2]], "stopper", [0.3, 0.7], "shield", {
      facets: [4, 11],
      emboss: true,
    }),
  ],
  carafe: [
    S([["k", 6], ["k", 4], ["l", 6], ["n", 4, 9], ["s", 6], ["s", 8], ["s", 10, 2], ["b", 12, 12], ["b", 10, 2], ["b", 8], ["B", 8, 2]], "stopper", [0.12, 0.6], "oval"),
  ],
  crystal: [
    S([["k", 2], ["k", 4, 2], ["k", 2], ["n", 4, 2], ["l", 8], ["s", 12], ["b", 14, 20], ["s", 12], ["B", 14, 2]], "stopper", [0.25, 0.65], "shield", {
      facets: [3, 6, 10],
    }),
  ],
};

/** The glass tint of each shape (`spec.glass` overrides), and how much of it colors the liquid behind it. */
const GLASS: Record<BottleShape, { tint: string[]; k: number }> = {
  beer: { tint: ["#6b3a14", "#1f5a2c"], k: 0.55 },
  wine: { tint: ["#1d4030", "#3a1830"], k: 0.5 },
  liqueur: { tint: ["#d8c8f0"], k: 0.12 },
  spirit: { tint: ["#d8e8f8", "#c8f0e0"], k: 0.1 },
  whisky: { tint: ["#e8dcc8"], k: 0.1 },
  absinthe: { tint: ["#2a6a3a"], k: 0.35 },
  decanter: { tint: ["#e9dcff"], k: 0.05 },
  carafe: { tint: ["#e9dcff"], k: 0.05 },
  crystal: { tint: ["#e9dcff"], k: 0.05 },
};

/** The strong shapes get a gold trim and embossing. */
const STRONG = new Set<BottleShape>(["spirit", "whisky", "absinthe", "decanter", "carafe", "crystal"]);

// Emblems on the label (even widths, centered).
const EMBLEMS = [
  ["..##..", ".####.", "##..##", ".####.", "..##.."],
  ["####", "#..#", "#..#", ".##."],
  [".####.", "#....#", "#....#", ".####."],
  ["#.##.#", "######", ".####."],
  [".##.", "####", ".##.", "#..#"],
  ["##..##", ".####.", "..##.."],
];

const OUTLINE = "#140a22";
const LIT = "#ff7ac8";
const NIGHT = "#140a22";
const RIM = "#ff5fb8";
const GOLD = "#d8a84e";
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function mix(a: string, b: string, t: number) {
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
/** Lit like a cylinder: lighter on the left, darker to the right; `u` is 0..1 across the row. */
function shade(c: string, u: number) {
  if (u < 0.2) return mix(c, "#ffffff", 0.16);
  if (u > 0.86) return mix(c, NIGHT, 0.5);
  if (u > 0.68) return mix(c, NIGHT, 0.28);
  return c;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * The bottle as a BOTTLE_H x BOTTLE_W grid of colors (null = transparent), outline included; `lit` draws the outline
 * in neon (the hover look). Grids are cached: don't write into them.
 */
export function bottleGrid(spec: BottleSpec, lit = false): (string | null)[][] {
  const key = cacheKey(spec, lit);
  let grid = grids.get(key);
  if (!grid) grids.set(key, (grid = buildGrid(spec, lit)));
  return grid;
}

function buildGrid(spec: BottleSpec, lit: boolean): (string | null)[][] {
  const rnd = seeded(hash(spec.seed ?? `${spec.shape}${spec.liquid.join()}${spec.label}`));
  const shapes = SHAPES[spec.shape];
  const picked = rnd.pick(shapes);
  const shape = spec.variant === undefined ? picked : shapes[spec.variant % shapes.length];
  const glassOf = GLASS[spec.shape];
  const tint = spec.glass ?? rnd.pick(glassOf.tint);
  const strong = STRONG.has(spec.shape);
  const trim = spec.trim ?? (strong ? GOLD : mix(spec.label, "#ffffff", 0.4));
  const emblem = rnd.pick(EMBLEMS);
  const capRim = rnd.next() < 0.5;

  const rows = shape.parts.flatMap(([kind, w, n = 1]) => Array.from({ length: n }, () => ({ kind, w })));
  const top = BOTTLE_H - 1 - rows.length;
  const grid: (string | null)[][] = Array.from({ length: BOTTLE_H }, () => Array<string | null>(BOTTLE_W).fill(null));
  const set = (x: number, y: number, c: string) => {
    if (y >= 0 && y < BOTTLE_H && x >= 0 && x < BOTTLE_W) grid[y][x] = c;
  };
  const span = (y: number) => {
    const w = rows[y - top]?.w ?? 0;
    return [(BOTTLE_W - w) / 2, (BOTTLE_W + w) / 2 - 1] as const;
  };

  // where the liquid is: from one row under the first shoulder row (or the body's top) down to the base
  const ys = (k: RowKind) => rows.flatMap((r, i) => (r.kind === k ? [top + i] : []));
  const body = ys("b");
  const shoulder = ys("s");
  const base = ys("B");
  const fill = shoulder.length ? shoulder[Math.min(1, shoulder.length - 1)] : body[0];
  const liquidEnd = base[0] - 1;
  // four close steps from the top color to the bottom one, dithered only where one step meets the next
  const liquidAt = (x: number, y: number) => {
    const t = liquidEnd > fill ? ((y - fill) / (liquidEnd - fill)) * 3 : 0;
    const i = Math.min(3, Math.floor(t) + (t - Math.floor(t) > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0));
    const c = mix(spec.liquid[0], spec.liquid[1], 0.25 + (i / 3) * 0.75);
    return mix(mix(c, tint, glassOf.k), NIGHT, 0.24);
  };
  const empty = mix(tint, NIGHT, 0.72);

  // the glass: tinted, the liquid behind it, lit from the left
  rows.forEach(({ kind, w }, i) => {
    const y = top + i;
    if (kind === "k") return;
    const left = (BOTTLE_W - w) / 2;
    for (let x = left; x < left + w; x++) {
      const u = (x - left + 0.5) / w;
      let c: string;
      if (kind === "B") c = y === base[base.length - 1] ? mix(tint, NIGHT, 0.6) : mix(liquidAt(x, y - 1), NIGHT, 0.35);
      else if (kind === "l") c = mix(tint, NIGHT, 0.3);
      else if (y >= fill && (kind === "s" || kind === "b")) c = liquidAt(x, y);
      else c = empty;
      if (y === fill && kind !== "B") c = mix(c, "#ffffff", 0.22);
      c = shade(c, u);
      if (x === left) c = mix(c, RIM, 0.5);
      else if (x === left + w - 1) c = mix(c, NIGHT, 0.45);
      set(x, y, c);
    }
    // a specular streak down the glass, broken now and then; a catch on the shoulder
    if (w >= 6 && kind !== "B") {
      const sx = left + (w >= 12 ? 2 : 1);
      if ((y + 2) % 9 !== 0) set(sx, y, mix(grid[y][sx]!, "#ffffff", kind === "l" ? 0.6 : 0.42));
    }
    if (kind === "s" && w >= 8) set(left + 1, y, mix(grid[y][left + 1]!, "#ffffff", 0.55));
    // the punt: a light line on the base
    if (kind === "B" && y === base[0]) for (let x = left + 2; x < left + w - 2; x++) set(x, y, mix(grid[y][x]!, "#ffffff", 0.12));
    // facets cut in the glass
    if (shape.facets && (kind === "b" || kind === "s") && w >= 12) {
      for (const f of shape.facets) {
        const fx = left + f;
        if (fx < left + w - 1) set(fx, y, mix(grid[y][fx]!, "#ffffff", 0.22));
      }
    }
  });

  // embossing on the glass above the label
  const labelRows = body.slice(Math.round(shape.label[0] * body.length), Math.round(shape.label[1] * body.length) + 1);
  if (shape.emboss && labelRows.length) {
    const ey = labelRows[0] - 3;
    if (ey > fill + 1) for (const dx of [-3, -1, 0, 2]) set(BOTTLE_W / 2 + dx, ey + (dx === -1 || dx === 0 ? -1 : 0), mix(grid[ey][BOTTLE_W / 2 + dx] ?? empty, "#ffffff", 0.3));
  }

  // the label: cylindrical shading, a trim row at each end, an emblem and broken rows of print
  if (labelRows.length >= 3) {
    const field = mix(mix(spec.label, "#e8dcc8", 0.15), NIGHT, 0.34);
    const ink = mix(spec.label, NIGHT, 0.72);
    const n = labelRows.length;
    labelRows.forEach((y, k) => {
      const [l, r] = span(y);
      let inset = 1;
      if (shape.labelShape === "oval" && (k === 0 || k === n - 1)) inset = 2;
      if (shape.labelShape === "shield" && k >= n - 3) inset = 1 + (k - (n - 4));
      const x0 = l + inset;
      const x1 = r - inset + (shape.labelShape === "wrap" ? 1 : 0);
      for (let x = x0; x <= x1; x++) {
        const u = (x - l + 0.5) / (r - l + 1);
        const edge = k === 0 || k === n - 1 || (shape.labelShape === "shield" && (x === x0 || x === x1) && k >= n - 3);
        set(x, y, shade(edge ? trim : field, u));
      }
    });
    // the emblem, two rows in
    const ew = emblem[0].length;
    const ex = BOTTLE_W / 2 - ew / 2;
    const ey = labelRows[0] + 2;
    const room = n - 4;
    const color = strong ? trim : ink;
    if (room >= emblem.length + 1 && span(ey)[1] - span(ey)[0] - 2 >= ew) {
      emblem.forEach((row, j) => [...row].forEach((c, i) => c === "#" && set(ex + i, ey + j, color)));
    }
    // print: short broken rows under the emblem (or over the whole label if there's no room for one)
    const printFrom = room >= emblem.length + 1 ? ey + emblem.length + 1 : labelRows[0] + 2;
    for (let y = printFrom; y < labelRows[n - 1] - 1; y += 2) {
      const [l, r] = span(y);
      const half = Math.max(1, Math.floor((r - l + 1) / 2) - 3 - (y === printFrom ? 0 : rnd.int(0, 1)));
      for (let x = BOTTLE_W / 2 - half; x < BOTTLE_W / 2 + half; x++) if (rnd.next() < 0.8) set(x, y, ink);
    }
  }

  // a band on the neck
  const neck = ys("n");
  if (shape.neck && neck.length >= 4) {
    const y0 = neck[Math.floor(neck.length / 2) - 1];
    for (const y of [y0, y0 + 1]) {
      const [l, r] = span(y);
      for (let x = l; x <= r; x++) set(x, y, shade(y === y0 ? trim : mix(spec.label, NIGHT, 0.2), (x - l + 0.5) / (r - l + 1)));
    }
  }

  // the cap
  const capRows = rows.flatMap((r, i) => (r.kind === "k" ? [top + i] : []));
  const cap = spec.cap;
  capRows.forEach((y, k) => {
    const [l, r] = span(y);
    for (let x = l; x <= r; x++) {
      const u = (x - l + 0.5) / (r - l + 1);
      let c = cap;
      switch (shape.cap) {
        case "crown":
          c = k === 0 && (x - l) % 2 === 1 ? mix(cap, NIGHT, 0.4) : cap;
          break;
        case "foil":
          c = k === 1 ? mix(cap, "#ffffff", 0.3) : k === capRows.length - 1 ? mix(cap, NIGHT, 0.35) : cap;
          break;
        case "screw":
          c = (x - l) % 2 === 1 ? mix(cap, NIGHT, 0.3) : cap;
          if (k === 0) c = mix(cap, "#ffffff", 0.25);
          break;
        case "cork":
          // the wooden top over a pale cork
          c = rows[y - top].w === rows[capRows[0] - top].w ? (k === 0 ? mix(cap, "#ffffff", 0.25) : cap) : "#c8a070";
          break;
        case "stopper":
          c = mix(tint, NIGHT, 0.15);
          break;
        case "wax":
          c = k === 0 ? mix(cap, "#ffffff", 0.2) : cap;
          break;
      }
      c = shade(c, u);
      if (x === l && shape.cap !== "stopper" && capRim) c = mix(c, RIM, 0.35);
      if (shape.cap === "stopper" && x === l + 1) c = mix(c, "#ffffff", 0.5);
      set(x, y, c);
    }
  });
  // wax runs down the neck
  if (shape.cap === "wax") {
    const y0 = capRows[capRows.length - 1] + 1;
    const [l, r] = span(y0);
    for (let x = l; x <= r; x++) {
      const len = rnd.int(0, 3);
      for (let d = 0; d < len && y0 + d < fill; d++) if (span(y0 + d)[0] <= x && x <= span(y0 + d)[1]) set(x, y0 + d, shade(spec.cap, (x - l + 0.5) / (r - l + 1)));
    }
  }

  // trace the outline around everything drawn
  const line = lit ? LIT : OUTLINE;
  return grid.map((row, y) =>
    row.map((c, x) => {
      if (c) return c;
      return [grid[y - 1]?.[x], grid[y + 1]?.[x], row[x - 1], row[x + 1]].some(Boolean) ? line : null;
    }),
  );
}

const grids = new Map<string, (string | null)[][]>();
const urls = new Map<string, string>();
const cacheKey = (spec: BottleSpec, lit: boolean) =>
  `${spec.shape} ${spec.liquid.join()} ${spec.label} ${spec.cap} ${spec.glass ?? ""} ${spec.trim ?? ""} ${spec.seed ?? ""} ${lit ? 1 : 0}`;

/** The bottle as a BOTTLE_W x BOTTLE_H PNG data URL, drawn once per look. */
export function bottleUrl(spec: BottleSpec, lit = false) {
  const key = cacheKey(spec, lit);
  let url = urls.get(key);
  if (!url) {
    const canvas = document.createElement("canvas");
    canvas.width = BOTTLE_W;
    canvas.height = BOTTLE_H;
    const ctx = canvas.getContext("2d")!;
    bottleGrid(spec, lit).forEach((row, y) =>
      row.forEach((c, x) => {
        if (!c) return;
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }),
    );
    urls.set(key, (url = canvas.toDataURL()));
  }
  return url;
}

type Props = {
  spec: BottleSpec;
  /** Size of one sprite pixel in CSS px. */
  px?: number;
  /** The neon outline (hover). */
  lit?: boolean;
  glow?: boolean;
  title?: string;
} & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "title">;

export function Bottle({ spec, px = 4, lit = false, glow = false, title, style, className = "", ...img }: Props) {
  return (
    <img
      src={bottleUrl(spec, lit)}
      width={BOTTLE_W * px}
      height={BOTTLE_H * px}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      decoding="sync"
      draggable={false}
      className={`pixelated ${className}`}
      style={{ filter: glow ? `drop-shadow(0 0 ${px * 1.5}px ${spec.liquid[0]}88)` : undefined, ...style }}
      {...img}
    />
  );
}

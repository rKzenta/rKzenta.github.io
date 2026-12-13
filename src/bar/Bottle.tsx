import type { ImgHTMLAttributes } from "react";

/*
 * Procedural pixel bottles, built like `Cocktail` v2: a bottle template on a fixed BOTTLE_W x BOTTLE_H grid (bottom
 * aligned), the liquid as a dithered gradient, a label in its own color with the strength in a tiny 3x5 digit font, a
 * cap or foil, and a dark outline traced automatically (a neon one when `lit`). A new skill only needs a BottleSpec.
 */
export type BottleShape =
  | "longneck"
  | "wine"
  | "liqueur"
  | "gin"
  | "whisky"
  | "decanter"
  | "absinthe"
  | "flask"
  /** The signature decanters of the display shelf (pinned projects), not used for skills. */
  | "carafe"
  | "crystal";

export type BottleSpec = {
  shape: BottleShape;
  /** Liquid colors, top to bottom. */
  liquid: [string, string];
  /** Label color. */
  label: string;
  /** Cap, foil or stopper color. */
  cap: string;
  /** Printed on the label (whole percent). */
  abv?: number;
};

export const BOTTLE_W = 14;
export const BOTTLE_H = 44;

/*
 * A template is a stack of rows from the top: `c` cap rows, `n` neck rows (empty glass), `b` body rows (liquid) and a
 * `B` base, each with its width (even, centered). `label` is the body rows [from, to] the label covers; `facets` are
 * columns (from the body's left edge) cut into the glass, drawn as light lines down the liquid.
 */
type Part = [kind: "c" | "n" | "b" | "B", width: number, count?: number];
const SHAPES: Record<BottleShape, { parts: Part[]; label: [number, number]; facets?: number[] }> = {
  longneck: { parts: [["c", 4, 2], ["n", 4, 8], ["b", 6], ["b", 8, 16], ["B", 8]], label: [5, 11] },
  wine: { parts: [["c", 4, 6], ["n", 4, 5], ["b", 6], ["b", 8], ["b", 10, 24], ["B", 10]], label: [11, 19] },
  liqueur: { parts: [["c", 6, 3], ["n", 4, 4], ["b", 8], ["b", 10], ["b", 12, 19], ["b", 10], ["B", 10]], label: [8, 16] },
  gin: { parts: [["c", 6, 3], ["n", 4, 3], ["b", 10], ["b", 12, 25], ["B", 12]], label: [7, 17] },
  whisky: { parts: [["c", 6, 3], ["n", 4, 6], ["b", 8], ["b", 10], ["b", 12, 20], ["B", 12]], label: [8, 16] },
  decanter: {
    parts: [["c", 2], ["c", 4], ["c", 6, 2], ["c", 4], ["n", 4, 3], ["b", 8], ["b", 10], ["b", 12, 16], ["b", 10], ["B", 10]],
    label: [8, 14],
  },
  absinthe: { parts: [["c", 4, 3], ["n", 4, 9], ["b", 6], ["b", 8], ["b", 10, 26], ["B", 10]], label: [10, 18] },
  flask: { parts: [["c", 4, 2], ["n", 4, 8], ["b", 6, 3], ["b", 8, 3], ["b", 10, 3], ["b", 12, 8], ["B", 12]], label: [10, 16] },
  carafe: {
    parts: [["c", 6], ["c", 4], ["n", 4, 9], ["b", 6], ["b", 8], ["b", 10, 2], ["b", 12, 9], ["b", 10, 2], ["b", 8], ["B", 8]],
    label: [5, 11],
  },
  crystal: {
    parts: [["c", 2], ["c", 4, 2], ["c", 2], ["n", 4, 2], ["b", 8], ["b", 12, 18], ["b", 10], ["B", 12]],
    label: [5, 13],
    facets: [3, 8],
  },
};

// 3x5 digits for the label, one string of 15 bits per digit
const DIGITS = [
  "111101101101111", "010110010010111", "111001111100111", "111001011001111", "101101111001001",
  "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111",
];

const OUTLINE = "#140a22";
const LIT = "#ff7ac8";
const INK = "#1a0e22";
const EMPTY = "#241634";
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function mix(a: string, b: string, t: number) {
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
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
  const { parts, label, facets = [] } = SHAPES[spec.shape];
  const rows = parts.flatMap(([kind, w, n = 1]) => Array.from({ length: n }, () => ({ kind, w })));
  // the last template row sits one above the bottom, leaving the bottom row for the outline
  const top = BOTTLE_H - 1 - rows.length;
  const grid: (string | null)[][] = Array.from({ length: BOTTLE_H }, () => Array<string | null>(BOTTLE_W).fill(null));
  const glass = mix(spec.liquid[1], "#e9dcff", 0.45);
  const base = mix(spec.liquid[1], "#140a22", 0.4);
  const bodyRows = rows.flatMap((r, i) => (r.kind === "b" ? [top + i] : []));
  const [y0, y1] = [bodyRows[0], bodyRows[bodyRows.length - 1]];
  const labelRows = new Set(bodyRows.slice(label[0], label[1] + 1));

  const liquidAt = (x: number, y: number) => {
    const t = y1 > y0 ? (y - y0) / (y1 - y0) : 0;
    return t > BAYER[(y % 4) * 4 + (x % 4)] ? spec.liquid[1] : spec.liquid[0];
  };

  rows.forEach(({ kind, w }, i) => {
    const y = top + i;
    const left = (BOTTLE_W - w) / 2;
    for (let x = left; x < left + w; x++) {
      const edge = x === left || x === left + w - 1;
      let c: string;
      if (kind === "c") c = x === left && w > 2 ? mix(spec.cap, "#ffffff", 0.35) : spec.cap;
      else if (kind === "B") c = base;
      else if (edge) c = glass;
      else if (kind === "n") c = EMPTY;
      else if (labelRows.has(y)) {
        const border = y === Math.min(...labelRows) || y === Math.max(...labelRows);
        c = border ? mix(spec.label, "#140a22", 0.35) : spec.label;
      } else if (x === left + 1) c = mix(liquidAt(x, y), "#ffffff", 0.5);
      else if (kind === "b" && w >= 12 && facets.includes(x - left)) c = mix(liquidAt(x, y), "#ffffff", 0.25);
      else c = liquidAt(x, y);
      grid[y][x] = c;
    }
  });

  // the strength on the label, centered in it
  if (spec.abv !== undefined && labelRows.size >= 7) {
    const digits = String(Math.round(spec.abv)).split("").map(Number);
    const ly = [...labelRows];
    const w = rows[ly[0] - top].w - 2;
    const tw = digits.length * 4 - 1;
    if (tw <= w) {
      const dx = (BOTTLE_W - tw) / 2;
      const x0 = Math.floor(dx);
      const yTop = ly[0] + Math.floor((ly.length - 5) / 2);
      digits.forEach((d, k) =>
        [...DIGITS[d]].forEach((bit, j) => {
          if (bit === "1") grid[yTop + Math.floor(j / 3)][x0 + k * 4 + (j % 3)] = INK;
        }),
      );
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
  `${spec.shape} ${spec.liquid.join()} ${spec.label} ${spec.cap} ${spec.abv ?? ""} ${lit ? 1 : 0}`;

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

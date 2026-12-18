import { useLayoutEffect, useRef } from "react";
import type { Pt } from "../../bar/perspective";
import { clamp01, type Quad } from "./stage";

/*
 * Dev only (roadmap phase 21): a paper leaf turning round a hinge. It is cut into narrow strips along the hinge, each a
 * piece of the real page laid on its own quad; neighbours share an edge, so together they bend like paper. A strip is
 * drawn as two triangles, each flat: a flat map keeps every edge evenly spaced, so the writing runs on unbroken from
 * strip to strip (one perspective map per strip stretched the shared edge differently on either side). The two faces are
 * pictures (`pageShot.ts`) and the whole leaf is one canvas with its own clock: nothing else on the page changes while
 * it is in the air.
 */

const STRIPS = 12;
/** How far a strip runs under the next one, base px, so no hairline shows between them. */
const OVER = 1.5;
/** The least a strip is wide on the screen, px. */
const MIN_W = 1.5;
/** How much the free edge runs ahead of the hinge side at the most, radians. */
const BEND = 1.5;
/** How much the leading corner is ahead of the other one, as a part of the turn. */
const CORNER = 0.07;

/**
 * The leaf's cross-section `turn` (0..1) of the way over: each point's distance from the hinge along the page and its
 * height off it. The free edge leads and the middle bulges behind it; near the end it trails a little and settles.
 * `dir` is -1 when the same leaf is coming back.
 */
function curve(turn: number, dir: 1 | -1, inner: number, length: number) {
  const t = Math.min(1, Math.max(0, turn));
  const way = dir === 1 ? t : 1 - t;
  const bend = dir * BEND * Math.sin(Math.PI * t) * (1 - 1.1 * way);
  const angle = (s: number) => Math.min(Math.PI, Math.max(0, Math.PI * t + bend * (s ** 1.5 - 0.45)));
  const start = angle(0);
  const points = [{ a: inner * Math.cos(start), z: inner * Math.sin(start) }];
  const angles: number[] = [];
  const step = length / STRIPS;
  for (let i = 0; i < STRIPS; i++) {
    const theta = angle((i + 0.5) / STRIPS);
    const last = points[i];
    points.push({ a: last.a + step * Math.cos(theta), z: last.z + step * Math.sin(theta) });
    angles.push(theta);
  }
  return { points, angles };
}

export type LeafShape = {
  /** "x": pages of a book, hinged upright; "y": sheets of a clipboard, hinged along their top. */
  axis: "x" | "y";
  /** Where the hinge is on that axis, and how far from it the page starts, as the leaf is `turn` of the way over. */
  hinge: number;
  inner(turn: number): number;
  /** The page's size from the hinge out, and its start and size along the hinge, screen px. */
  length: number;
  across: [number, number];
  /** The size the two faces are laid out at. */
  size: { w: number; h: number };
  /** The box the leaf swings over, screen px. */
  book: { w: number; h: number };
};

/** One drawing of the leaf, `turn` (0..1) of the way over; `dir` is -1 on the way back. */
function draw(ctx: CanvasRenderingContext2D, { axis, hinge, inner, length, across, size }: LeafShape, turn: number, dir: 1 | -1, front: HTMLCanvasElement, back: HTMLCanvasElement) {
  const [from, extent] = across;
  const lag = CORNER * Math.sin(Math.PI * turn) * dir;
  const start = inner(turn);
  // the two ends of the hinge: the leading corner (bottom, or right) runs a little ahead
  const ends = [curve(turn - lag, dir, start, length), curve(turn + lag, dir, start, length)];
  const middle = from + extent / 2;
  const far = length * 5;
  const project = (end: 0 | 1, { a, z }: { a: number; z: number }): Pt => {
    const f = 1 + z / far;
    const side = middle + (from + end * extent - middle) * f;
    return axis === "x" ? [hinge + a * f, side] : [side, hinge + a * f];
  };

  // which side each strip shows, the same at both ends of the hinge
  const faces = Array.from({ length: STRIPS }, (_, i) => ends[0].angles[i] + ends[1].angles[i] <= Math.PI);
  // the strips on the screen. A strip close to edge-on may turn inside out by the perspective and throw its picture
  // across the screen, so each keeps a sliver of width the way its side faces
  const u = axis === "x" ? 0 : 1;
  const lines = ([0, 1] as const).map((end) => {
    const line = ends[end].points.map((point) => project(end, point));
    faces.forEach((face, i) => {
      const way = face ? 1 : -1;
      if ((line[i + 1][u] - line[i][u]) * way < MIN_W) {
        const moved: [number, number] = [line[i + 1][0], line[i + 1][1]];
        moved[u] = line[i][u] + way * MIN_W;
        line[i + 1] = moved;
      }
    });
    return line;
  });

  const seg = (axis === "x" ? size.w : size.h) / STRIPS;
  const full = axis === "x" ? size.w : size.h;
  const height = Math.sin(Math.PI * turn);

  // shadows fall where the leaf hangs over the page under it
  const reach = ends.flatMap((e) => e.points.map((p) => p.a * (1 + p.z / far)));
  for (const to of [Math.max(0, ...reach), Math.min(0, ...reach)]) {
    const run = Math.abs(to) * 1.12;
    // on the clipboard there is no page above the hinge to fall on
    if (run < 2 || (axis === "y" && to < 0)) continue;
    const edge = hinge + Math.sign(to) * run;
    const fade = axis === "x" ? ctx.createLinearGradient(hinge, 0, edge, 0) : ctx.createLinearGradient(0, hinge, 0, edge);
    fade.addColorStop(0.55, `rgb(3 1 10 / ${0.55 * height})`);
    fade.addColorStop(1, "rgb(3 1 10 / 0)");
    ctx.fillStyle = fade;
    if (axis === "x") ctx.fillRect(Math.min(hinge, edge), from + extent * 0.01, run, extent * 0.98);
    else ctx.fillRect(from, hinge, extent, run);
  }

  // the higher a strip, the later it is drawn
  const rise = (i: number) => ends[0].points[i].z + ends[0].points[i + 1].z;
  for (const i of Array.from({ length: STRIPS }, (_, i) => i).sort((a, b) => rise(a) - rise(b))) {
    const tip = i === STRIPS - 1;
    const over = tip ? 0 : OVER;
    const [a0, a1] = [lines[0][i], lines[0][i + 1]];
    const [b0, b1] = [lines[1][i], lines[1][i + 1]];
    const stretch = (p: Pt, q: Pt): Pt => [q[0] + ((q[0] - p[0]) * over) / seg, q[1] + ((q[1] - p[1]) * over) / seg];
    const [a2, b2] = [stretch(a0, a1), stretch(b0, b1)];
    const theta = (ends[0].angles[i] + ends[1].angles[i]) / 2;
    const face = faces[i];
    // which way round the corners go, so the writing always reads
    const quad: Quad = axis === "x" ? (face ? [a0, a2, b2, b0] : [a2, a0, b0, b2]) : face ? [a0, b0, b2, a2] : [a2, b2, b0, a0];
    const offset = face ? i * seg : full - (i + 1) * seg - over;
    const dark = Math.sin(theta) * (face ? 0.46 : 0.34);
    // the light catches the paper where it starts to rise, and again where it lies back
    const glint = Math.max(0, 0.13 - Math.abs(theta - (face ? 0.45 : 2.6)) * 0.3);
    const w = axis === "x" ? seg + over : size.w;
    const h = axis === "y" ? seg + over : size.h;
    const image = face ? front : back;
    const k = image.width / size.w;

    flat(ctx, quad, w, h, () => {
      ctx.drawImage(image, (axis === "x" ? offset : 0) * k, (axis === "y" ? offset : 0) * k, w * k, h * k, 0, 0, w, h);
      ctx.fillStyle = `rgb(5 2 12 / ${dark})`;
      ctx.fillRect(0, 0, w, h);
      if (glint > 0) {
        ctx.fillStyle = `rgb(255 217 242 / ${glint})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (tip && height > 0) {
        ctx.fillStyle = `rgb(255 217 168 / ${Math.min(1, height * 3)})`;
        if (axis === "x") ctx.fillRect(face ? w - 3 : 0, 0, 3, h);
        else ctx.fillRect(0, face ? h - 3 : 0, w, 3);
      }
    });
  }
}

/**
 * `paint`, which works on a `w` x `h` box, onto the two halves of the quad it stands for, each mapped flat. The first
 * runs a little under the second, so no hairline shows along the diagonal.
 */
function flat(ctx: CanvasRenderingContext2D, [p0, p1, p2, p3]: Quad, w: number, h: number, paint: () => void) {
  const half = (clip: [number, number][], map: [number, number, number, number, number, number]) => {
    ctx.save();
    ctx.transform(...map);
    ctx.beginPath();
    clip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    paint();
    ctx.restore();
  };
  half(
    [[0, 0], [w, 0], [w, 1.5], [1.5, h], [0, h]],
    [(p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w, (p3[0] - p0[0]) / h, (p3[1] - p0[1]) / h, p0[0], p0[1]],
  );
  const low = [(p2[0] - p3[0]) / w, (p2[1] - p3[1]) / w];
  half(
    [[w, 0], [w, h], [0, h]],
    [low[0], low[1], (p2[0] - p1[0]) / h, (p2[1] - p1[1]) / h, p1[0] - low[0] * w, p1[1] - low[1] * w],
  );
}

/**
 * A leaf from the moment it is put on the page until it has landed: `ms` long in `steps` drawn steps, then `done`. It
 * sets off at once (its first drawing is already a step in) and lands softly.
 */
export function Leaf({
  shape,
  forward,
  front,
  back,
  ms,
  steps,
  done,
}: {
  shape: LeafShape;
  forward: boolean;
  front: HTMLCanvasElement;
  back: HTMLCanvasElement;
  ms: number;
  steps: number;
  done(): void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ shape, done });
  latest.current = { shape, done };
  // room round the book for what swings past its edges: a sheet goes up well above the clipboard
  const side = shape.book.h * 0.2;
  const above = shape.axis === "y" ? shape.book.h * 0.8 : side;
  const width = shape.book.w + side * 2;
  const height = shape.book.h + above + side;
  const ratio = Math.min(2, devicePixelRatio);

  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const start = performance.now();
    let shown = 0;
    let raf = 0;
    const frame = (now: number) => {
      const part = clamp01((now - start) / ms);
      const step = Math.max(1, Math.round((1 - (1 - part) ** 1.7) * steps));
      if (part >= 1 || step >= steps) return latest.current.done();
      if (step !== shown) {
        shown = step;
        const turn = forward ? step / steps : 1 - step / steps;
        const { shape } = latest.current;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        // over the clip and out of sight behind the board
        if (shape.axis === "x" || turn < 0.75) {
          ctx.setTransform(ratio, 0, 0, ratio, side * ratio, above * ratio);
          draw(ctx, shape, turn, forward ? 1 : -1, front, back);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    frame(start);
    return () => cancelAnimationFrame(raf);
  }, [forward, front, back, ms, steps, ratio, side, above]);

  return <canvas ref={ref} width={Math.round(width * ratio)} height={Math.round(height * ratio)} className="pointer-events-none absolute max-w-none" style={{ left: -side, top: -above, width, height }} aria-hidden />;
}

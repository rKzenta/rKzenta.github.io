import { memo, useEffect, useRef } from "react";
import contributions from "../../data/contributions.json";
import { quadToUnit, type Pt } from "../perspective";
import { composeLayers, type SceneLayers } from "../SceneLayer";
import { useReducedMotion } from "../useScrollProgress";

/*
 * Attract mode: what an arcade cabinet's screen shows while nobody plays, drawn in code (a 56x88 picture, twice the
 * screen's size in wall pixels, like the 2x sprites) and mapped onto the screen's glass pixel by pixel. Cheap demo loops only: the games
 * themselves load when someone plays (`games.ts`).
 */

/** Picture size in canvas pixels, about one wall pixel each: a portrait monitor. */
const W = 56;
const H = 88;
/** Canvas pixels across a whole wall: like the bartender's sprite, twice as fine as a 512 px wall (a 1024 px one is 1:1). */
const WALL_PX = 1024;
/** The picture keeps off the glass's edges by this share of its width and height: a tube's image never fills it. */
const INSET_U = 0.1;
const INSET_V = 0.08;
const FPS = 10;
/** Tick drawn as the still frame under reduced motion. */
const STILL = 7;
/** Art pixels darker than this (every channel) are the screen's glass. */
const GLASS = 30;

type Draw = (ctx: CanvasRenderingContext2D, tick: number) => void;


// The glass is ~26x42 wall px, skewed: too small for a font, and nearest sampling would break letters. So no text, only
// shapes in cells of 2-3 px that survive the mapping whole; the game's name is in the hotspot's tag and on the marquee.

// ---- Memory Leak: a snake winding through the last weeks of the contribution graph -------------------------------

const LEVEL = ["#10201a", "#0d3d26", "#0f5e30", "#1f8c3a", "#2fb34a"];
const COLS = 18;
const ROWS = 29;
const levels: number[] = (() => {
  const days = (contributions as unknown as { days?: [string, number][] }).days ?? [];
  const tail = days.slice(-COLS * ROWS).map(([, l]) => l);
  // no data: a believable pattern
  return tail.length === COLS * ROWS ? tail : Array.from({ length: COLS * ROWS }, (_, i) => [0, 1, 2, 0, 3, 1, 4, 0, 2][i % 9]);
})();
/** The snake's path: down one column, up the next (a boustrophedon over the grid). */
const PATH = Array.from({ length: COLS * ROWS }, (_, i) => {
  const x = Math.floor(i / ROWS);
  const y = x % 2 ? ROWS - 1 - (i % ROWS) : i % ROWS;
  return [x, y] as const;
});
const SNAKE = 10;

const memoryLeak: Draw = (ctx, t) => {
  ctx.fillStyle = "#03100a";
  ctx.fillRect(0, 0, W, H);
  const ox = 1;
  const oy = 1;
  const head = (t * 2) % (PATH.length + 20);
  PATH.forEach(([x, y], i) => {
    ctx.fillStyle = LEVEL[i < head - SNAKE ? 0 : levels[i]];
    ctx.fillRect(ox + x * 3, oy + y * 3, 2, 2);
  });
  for (let k = 0; k < SNAKE; k++) {
    const i = head - k;
    if (i < 0 || i >= PATH.length) continue;
    const [x, y] = PATH[i];
    ctx.fillStyle = k === 0 ? "#ffd6ec" : k % 2 ? "#e0559f" : "#b93d80";
    ctx.fillRect(ox + x * 3, oy + y * 3, 2, 2);
  }
};

// ---- Merge Conflict (not playable yet): two branches' blocks falling, a conflict marker blinking -------------------

const OURS = "#4fc9b6";
const THEIRS = "#e0559f";
const COLUMNS = [1, 7, 4, 2, 8, 5, 0, 3, 6, 1, 7, 4];
const STACK = [5, 3, 6, 4, 7, 3, 5, 6, 4];

const mergeConflict: Draw = (ctx, t) => {
  ctx.fillStyle = "#0a0612";
  ctx.fillRect(0, 0, W, H);
  const cell = 6;
  const ox = 1;
  const floor = H - 2;
  // a settled stack at the bottom, ours and theirs mixed, each block with a lighter top edge
  const block = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, cell - 1, cell - 1);
    ctx.fillStyle = "rgb(255 255 255 / 0.25)";
    ctx.fillRect(x, y, cell - 1, 1);
  };
  STACK.forEach((h, c) => {
    for (let r = 0; r < h; r++) block(ox + c * cell, floor - (r + 1) * cell, (c + r) % 3 ? OURS : THEIRS);
  });
  // one block falling at a time
  const n = Math.floor(t / 20);
  const c = COLUMNS[n % COLUMNS.length];
  const y = Math.min(floor - (STACK[c] + 1) * cell, (t % 20) * 3);
  block(ox + c * cell, y, n % 2 ? THEIRS : OURS);
  // the conflict marker line, blinking
  if (Math.floor(t / 4) % 2) {
    ctx.fillStyle = "#d9a326";
    for (let x = 0; x < W; x += 4) ctx.fillRect(x, 16, 2, 2);
  }
};

export const ATTRACT: Record<string, Draw> = { "memory-leak": memoryLeak, "merge-conflict": mergeConflict };

/** A box in scene pixels. */
type Box = { x: number; y: number; w: number; h: number };

/**
 * A cabinet's screen, drawn on the scene's own pixel grid: a canvas over the screen's bounding box (in scene pixels,
 * placed in percent of `frame`, the box of its positioned parent), where every pixel of the art's black glass inside
 * `quad` (corners clockwise from top-left, scene pixels) takes the attract picture sampled through the screen's
 * perspective, nearest neighbour. So the picture fills exactly the glass and never the bezel, pixel for pixel with
 * the wall. Runs at 10 fps only while on screen and the tab is visible; one still frame under reduced motion.
 * `className` goes on the canvas (a hover look from a parent `group`).
 */
export const AttractScreen = memo(function AttractScreen({
  scene,
  quad,
  frame,
  game,
  className = "",
}: {
  scene: SceneLayers;
  quad: readonly [Pt, Pt, Pt, Pt];
  frame: Box;
  game: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Canvas pixels per scene pixel. */
  const fine = Math.max(1, Math.round(WALL_PX / scene.grid.w));
  const xs = quad.map(([x]) => x);
  const ys = quad.map(([, y]) => y);
  const box: Box = { x: Math.floor(Math.min(...xs)), y: Math.floor(Math.min(...ys)), w: 0, h: 0 };
  box.w = Math.ceil(Math.max(...xs)) - box.x + 1;
  box.h = Math.ceil(Math.max(...ys)) - box.y + 1;
  const key = `${box.x},${box.y},${box.w},${box.h},${quad.flat().join(",")}`;

  useEffect(() => {
    const draw = ATTRACT[game];
    const out = canvas.current?.getContext("2d");
    if (!draw || !out) return;
    let live = true;
    let timer = 0;
    let io: IntersectionObserver | null = null;
    let update = () => {};

    composeLayers(scene, box)
      .then((wall) => {
        if (!live) return;
        // the glass: the art's black pixels inside the quad, each with the picture pixel it shows
        const art = wall.getContext("2d")!.getImageData(0, 0, box.w, box.h).data;
        const toUnit = quadToUnit(quad);
        const dst: number[] = [];
        const src: number[] = [];
        const cw = box.w * fine;
        for (let y = 0; y < box.h * fine; y++)
          for (let x = 0; x < cw; x++) {
            const a = (Math.floor(y / fine) * box.w + Math.floor(x / fine)) * 4;
            if (Math.max(art[a], art[a + 1], art[a + 2]) >= GLASS) continue;
            const [u, v] = toUnit(box.x + (x + 0.5) / fine, box.y + (y + 0.5) / fine);
            // the border of the glass stays the art's own black
            const pu = (u - INSET_U) / (1 - 2 * INSET_U);
            const pv = (v - INSET_V) / (1 - 2 * INSET_V);
            if (pu < 0 || pu >= 1 || pv < 0 || pv >= 1) continue;
            dst.push((y * cw + x) * 4);
            src.push((Math.floor(pv * H) * W + Math.floor(pu * W)) * 4);
          }
        const pic = document.createElement("canvas");
        pic.width = W;
        pic.height = H;
        const pctx = pic.getContext("2d")!;
        const img = out.createImageData(box.w * fine, box.h * fine);
        let tick = 0;
        const step = () => {
          draw(pctx, reduced ? STILL : tick++);
          const p = pctx.getImageData(0, 0, W, H).data;
          for (let k = 0; k < dst.length; k++) {
            const d = dst[k], s = src[k];
            img.data[d] = p[s];
            img.data[d + 1] = p[s + 1];
            img.data[d + 2] = p[s + 2];
            img.data[d + 3] = 255;
          }
          out.putImageData(img, 0, 0);
        };
        step();
        if (reduced) return;
        let onScreen = false;
        update = () => {
          const on = onScreen && document.visibilityState === "visible";
          if (on && !timer) timer = window.setInterval(step, 1000 / FPS);
          else if (!on && timer) {
            clearInterval(timer);
            timer = 0;
          }
        };
        io = new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          update();
        });
        io.observe(canvas.current!);
        document.addEventListener("visibilitychange", update);
      })
      .catch((e) => console.error(e));
    return () => {
      live = false;
      io?.disconnect();
      document.removeEventListener("visibilitychange", update);
      clearInterval(timer);
    };
    // the box and quad are values; `key` stands for them
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, game, reduced, key]);

  return (
    <canvas
      ref={canvas}
      width={box.w * fine}
      height={box.h * fine}
      aria-hidden
      className={`pixelated pointer-events-none absolute opacity-90 [filter:brightness(0.8)_saturate(0.8)_drop-shadow(0_0_1px_rgb(120_255_180/0.35))] ${className}`}
      style={{
        left: `${((box.x - frame.x) / frame.w) * 100}%`,
        top: `${((box.y - frame.y) / frame.h) * 100}%`,
        width: `${(box.w / frame.w) * 100}%`,
        height: `${(box.h / frame.h) * 100}%`,
      }}
    />
  );
});

import { memo, useEffect, useRef, useState } from "react";
import { Cocktail, cocktailGrid, SPRITE_H, SPRITE_W, type CocktailSpec } from "../bar/Cocktail";
import { ditherStyle } from "../bar/DitherDissolve";
import { Glow } from "../bar/Glow";
import { Hotspot } from "../bar/Hotspot";
import { composeLayers } from "../bar/SceneLayer";
import { drawText, textWidth } from "../bar/pixelFont";
import { useReducedMotion } from "../bar/useScrollProgress";
import { Bottle, BOTTLE_H, BOTTLE_W } from "../bar/Bottle";
import { REMARK, toolNode } from "../data/dialog";
import { barTools, bottleOf, shelves, TOOL_NAMES, type BarToolKind, type Skill } from "../data/skills";
import { projects, type Project } from "../data/projects";
import { barBack, barWall } from "../data/scenes";
import { useHub, type BlindsState } from "./BarHub";
import { BrassPlate } from "./BrassPlate";

/*
 * The interactive parts of the bar's back wall, drawn at the wall's own pixel size inside its box (so they zoom with
 * it): the project glasses on the lit display shelf, the skill bottles on the cabinet shelves with their strength
 * legend, the window blinds, the chalkboard, the jukebox radio, and (over the counter) the bar tools and the cards.
 */

const G = barBack.grid;
const D = barBack.display;
/** The glasses on the display shelf; the full list is in the projects panel. */
export const shelfProjects = projects.slice(0, D.slots);
export const shelfOverflow = projects.length > D.slots;

/** Clean, empty glasses keep the free slots: room for the next projects. */
const SPARE: CocktailSpec[] = [
  { glass: "coupe", liquid: ["#c084fc", "#9d4edd"] },
  { glass: "rocks", liquid: ["#fb923c", "#c2410c"] },
  { glass: "highball", liquid: ["#22d3ee", "#0e7490"] },
  { glass: "flute", liquid: ["#fde68a", "#f59e0b"] },
  { glass: "snifter", liquid: ["#ff5fb8", "#c2185b"] },
];

/** Steps a value toward `target` in 16 frames over `ms`, like the dither reveals. */
function useTween(target: number, ms: number) {
  const reduced = useReducedMotion();
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return setV(target);
    const start = performance.now();
    const v0 = from.current;
    let timer = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / ms);
      const x = v0 + (target - v0) * t;
      from.current = x;
      setV(x);
      if (t < 1) timer = window.setTimeout(tick, ms / 16);
    };
    tick();
    return () => clearTimeout(timer);
  }, [target, ms, reduced]);
  return v;
}

/** Empty sprite rows under a glass's foot, so it can be set down onto a plank instead of floating above it. */
const pads = new WeakMap<CocktailSpec, number>();
function footPad(spec: CocktailSpec | null): number {
  if (!spec) return 0;
  let n = pads.get(spec);
  if (n === undefined) {
    const rows = cocktailGrid(spec);
    n = 0;
    for (let y = rows.length - 1; y >= 0 && rows[y].every((c) => !c); y--) n++;
    pads.set(spec, n);
  }
  return n;
}
/** The glass in slot `i`: a project's cocktail, or the spare glass that keeps a free slot. */
const slotSpec = (i: number): CocktailSpec | null => {
  const p = projects[i];
  if (!p) return SPARE[i % SPARE.length];
  return "art" in p.cocktail ? null : p.cocktail;
};

function slotRect(i: number) {
  const w = (SPRITE_W / G.w) * 100;
  const h = (SPRITE_H / G.h) * 100;
  const cx = D.x0 + ((i + 0.5) * (D.x1 - D.x0)) / D.slots;
  const pad = (footPad(slotSpec(i)) / G.h) * 100;
  return { x: cx - w / 2, y: D.y - h + pad, w, h };
}

export function GlassArt({ project, fill = 1 }: { project: Project; fill?: number }) {
  return "art" in project.cocktail ? (
    <img src={project.cocktail.art} alt="" className="pixelated block h-full w-full" draggable={false} />
  ) : (
    <Cocktail spec={project.cocktail} level={fill} glow={false} style={{ width: "100%", height: "100%", display: "block" }} />
  );
}

function ProjectGlass({ project, i, live }: { project: Project; i: number; live: boolean }) {
  const { served, serve } = useHub();
  const away = useTween(served === project.slug ? 1 : 0, 420);
  return (
    <Hotspot
      rect={slotRect(i)}
      label={`${project.name}: ${project.drink}. Ask the bartender about it.`}
      tag={<BrassPlate>{project.name}</BrassPlate>}
      onClick={() => (served === project.slug ? undefined : serve(project.slug))}
      live={live && served !== project.slug}
    >
      <span
        className="absolute inset-0 transition-[translate,filter] duration-150 group-hover:-translate-y-[4.2%] group-hover:drop-shadow-[0_0_6px_#ff5fb8] group-focus-visible:-translate-y-[4.2%] group-focus-visible:drop-shadow-[0_0_6px_#ff5fb8]"
        style={ditherStyle(1 - away, 2)}
      >
        <GlassArt project={project} />
      </span>
    </Hotspot>
  );
}

const C = barBack.cabinet;
const pct = (x: number, y: number, w: number, h: number) => ({ x: (x / G.w) * 100, y: (y / G.h) * 100, w: (w / G.w) * 100, h: (h / G.h) * 100 });

/** Bottle `i` of `n` on a cabinet shelf: spread evenly along it, standing on its plank, one wall pixel per sprite pixel. */
function bottleRect(shelf: number, i: number, n: number) {
  const step = (C.x1 - C.x0) / n;
  const x = Math.round(C.x0 + (i + 0.5) * step - BOTTLE_W / 2);
  return pct(x, C.planks[shelf] - BOTTLE_H, BOTTLE_W, BOTTLE_H);
}

function SkillBottle({ skill, rect, live }: { skill: Skill; rect: ReturnType<typeof pct>; live: boolean }) {
  const { bottle, takeBottle } = useHub();
  const taken = bottle === skill.id;
  const away = useTween(taken ? 1 : 0, 420);
  const spec = bottleOf(skill);
  return (
    <Hotspot
      rect={rect}
      label={`${skill.name}, ${skill.abv}% ABV. Take it down and read the label.`}
      tag={
        <BrassPlate>
          {skill.name} · {skill.abv}%
        </BrassPlate>
      }
      onClick={() => takeBottle(skill.id)}
      live={live && !taken}
    >
      <span
        className="absolute inset-0 transition-[translate] duration-150 group-hover:-translate-y-[2.2%] group-focus-visible:-translate-y-[2.2%]"
        style={ditherStyle(1 - away, 2)}
      >
        <Bottle spec={spec} style={{ width: "100%", height: "100%", display: "block" }} />
        <Bottle
          spec={spec}
          lit
          className="absolute inset-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{ width: "100%", height: "100%", filter: "drop-shadow(0 0 4px #ff5fb8)" }}
        />
      </span>
    </Hotspot>
  );
}

/** The strength legend: a small brass plate on the cabinet's left drawer. */
const LEGEND = { w: 26, h: 5 };
function drawLegend(ctx: CanvasRenderingContext2D) {
  const { w, h } = LEGEND;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#1a0e08";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#e0b25a";
  ctx.fillRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = "#ffe7a3";
  ctx.fillRect(1, 1, w - 2, 1);
  // engraving: a row of bottles growing stronger, left to right
  ctx.fillStyle = "#6b4a1c";
  for (let i = 0; i < 6; i++) ctx.fillRect(3 + i * 4, 3 - Math.min(1, i >> 1), 2, 1 + Math.min(1, i >> 1));
}

function StrengthLegend({ live }: { live: boolean }) {
  const { say } = useHub();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawLegend(ctx);
  }, []);
  return (
    <Hotspot
      rect={pct(C.legend.x, C.legend.y, LEGEND.w, LEGEND.h)}
      label="Brass plate: the stronger, the more fundamental"
      tag={<BrassPlate>the stronger, the more fundamental</BrassPlate>}
      tagAt="bottom"
      onClick={() => say(REMARK.abv)}
      live={live}
    >
      <canvas ref={ref} width={LEGEND.w} height={LEGEND.h} className="pixelated pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
    </Hotspot>
  );
}

/** The skill bottles on both cabinet shelves, and the legend under them. */
const SkillShelves = memo(function SkillShelves({ live }: { live: boolean }) {
  return (
    <>
      {shelves.map((row, shelf) =>
        row.map((skill, i) => <SkillBottle key={skill.id} skill={skill} rect={bottleRect(shelf, i, row.length)} live={live} />),
      )}
      <StrengthLegend live={live} />
    </>
  );
});

/** Blinds poses: `drop` is the share of the window covered, `tilt` 0 = slats open (city between), 1 = shut. */
const POSES: Record<BlindsState, { drop: number; tilt: number }> = {
  half: { drop: 0.42, tilt: 0.25 },
  down: { drop: 1, tilt: 1 },
  up: { drop: 0, tilt: 0 },
};
const PITCH = 5;
/** A lifted slat lying in the stack on the bottom rail. */
const STACKED = 0.25;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** One frame of venetian blinds in the window's own pixels: hanging slats, the lifted ones stacked on the rail. */
function drawBlinds(ctx: CanvasRenderingContext2D, w: number, h: number, drop: number, tilt: number, sway: number) {
  ctx.clearRect(0, 0, w, h);
  const n = Math.floor(h / PITCH);
  const rail = Math.min(h - 2, Math.max(n * STACKED, drop * h) + sway);
  const hanging = Math.max(0, Math.min(n, Math.floor((rail - n * STACKED) / (PITCH - STACKED))));
  const thick = 1 + Math.round(tilt * 3);
  const pinkTo = w * 0.4;
  for (let i = 0; i < hanging; i++) {
    const y = i * PITCH;
    for (let r = 0; r < thick; r++) {
      if (r === 0) {
        // the top edge catches the pink neon from the left, fading out across the slat in a dither
        for (let x = 0; x < w; x++) {
          const pink = x < pinkTo * 0.6 || (x < pinkTo && (x + i) % 2 === 0);
          ctx.fillStyle = pink ? "#ff7ac8" : "#7a5aa0";
          ctx.fillRect(x, y, 1, 1);
        }
      } else {
        ctx.fillStyle = r === thick - 1 ? "#22132f" : "#3e2658";
        ctx.fillRect(0, y + r, w, 1);
      }
    }
  }
  // the lifted slats, stacked on the rail
  const stackTop = Math.round(hanging * PITCH);
  for (let y = stackTop; y < Math.round(rail); y++) {
    ctx.fillStyle = (y - stackTop) % 2 ? "#2a183a" : "#4a2e68";
    ctx.fillRect(0, y, w, 1);
  }
  // ladder cords down the hanging part
  ctx.fillStyle = "rgba(170,140,210,0.55)";
  for (const x of [Math.round(w * 0.18), Math.round(w * 0.82)]) ctx.fillRect(x, 0, 1, stackTop);
  // the bottom rail and the pull cord with its tassel
  const ry = Math.round(rail);
  ctx.fillStyle = "#8a68b0";
  ctx.fillRect(0, ry, w, 1);
  ctx.fillStyle = "#170c22";
  ctx.fillRect(0, ry + 1, w, 1);
  const cx = w - 7;
  const len = Math.min(12, h - ry - 6);
  if (len > 0) {
    ctx.fillStyle = "#c8a6e8";
    ctx.fillRect(cx, ry + 2, 1, len);
    ctx.fillRect(cx - 1, ry + 2 + len, 3, 3);
  }
}

/** The part of the back wall around the window: what is opaque in it (frame, sill, the jukebox's dome) stands in front
 * of the blinds. */
function useWallMask(x: number, y: number, w: number, h: number) {
  const [mask, setMask] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let live = true;
    composeLayers(barWall, { x, y, w, h })
      .then((c) => live && setMask(c))
      .catch((e) => console.error(e));
    return () => {
      live = false;
    };
  }, [x, y, w, h]);
  return mask;
}

/** Venetian blinds over the window, animated between poses: lowering moves the rail, then turns the slats; raising
 * opens the slats first, then lifts. The rail sways a pixel when it stops. */
function Blinds({ state, onCover }: { state: BlindsState; onCover: (cover: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const pose = useRef(POSES[state]);
  // whole wall pixels around the window, so the mask below lines up with the art one to one
  const win = barBack.window;
  const x = Math.floor((win.left / 100) * G.w);
  const y = Math.floor((win.top / 100) * G.h);
  const w = Math.ceil((win.right / 100) * G.w) - x;
  const h = Math.ceil((win.bottom / 100) * G.h) - y;
  const mask = useWallMask(x, y, w, h);
  const cover = useRef(onCover);
  cover.current = onCover;
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const from = { ...pose.current };
    const to = POSES[state];
    const paint = (drop: number, tilt: number, sway = 0) => {
      pose.current = { drop, tilt };
      drawBlinds(ctx, w, h, drop, tilt, sway);
      // erase what is behind the wall: the slats only show through the window's hole
      if (mask) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(mask, 0, 0);
        ctx.globalCompositeOperation = "source-over";
      }
      cover.current(Math.round(drop * (0.35 + 0.65 * tilt) * 20) / 20); // coarse, so the glow re-renders rarely
    };
    if (reduced || (from.drop === to.drop && from.tilt === to.tilt)) return paint(to.drop, to.tilt);
    const lowering = to.drop >= from.drop;
    const DUR = 1100;
    const SWAY = 260;
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / DUR);
      // lowering: rail first (0..0.7), then the slats turn; raising: slats open first (0..0.3), then the rail
      const [d0, d1, t0, t1] = lowering ? [0, 0.7, 0.7, 1] : [0.3, 1, 0, 0.3];
      const dk = ease(Math.min(1, Math.max(0, (t - d0) / (d1 - d0))));
      const tk = ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
      const stopped = (now - start - d1 * DUR) / SWAY;
      const sway = stopped > 0 && stopped < 1 ? 1.5 * Math.sin(stopped * Math.PI * 2) * (1 - stopped) : 0;
      paint(from.drop + (to.drop - from.drop) * dk, from.tilt + (to.tilt - from.tilt) * tk, sway);
      if (t < 1 || stopped < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [state, w, h, reduced, mask]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      className="pixelated pointer-events-none absolute"
      style={{ left: `${(x / G.w) * 100}%`, top: `${(y / G.h) * 100}%`, width: `${(w / G.w) * 100}%`, height: `${(h / G.h) * 100}%` }}
      aria-hidden
    />
  );
}

/** "MENU" in chalk on the blank board, with a few scribbled lines under it. */
function Chalkboard() {
  const ref = useRef<HTMLCanvasElement>(null);
  const b = barBack.board;
  const w = Math.round((b.w / 100) * G.w);
  const h = Math.round((b.h / 100) * G.h);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    const word = "MENU";
    drawText(ctx, word, Math.round((w - textWidth(word)) / 2), 5, "rgba(240,232,250,0.85)");
    ctx.fillStyle = "rgba(240,232,250,0.4)";
    const lines = [[6, 24, 30], [6, 31, 22], [6, 38, 34]] as const;
    for (const [x, y, len] of lines) {
      for (let i = 0; i < len; i++) if ((i * 7) % 5 !== 0) ctx.fillRect(x + i, y + ((i >> 2) % 2), 1, 1);
      ctx.fillRect(w - 14, y, 6, 1); // a "price" at the end of each line
    }
  }, [w, h]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      className="pixelated pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}

/** The card holder's look in its 16x11 wall pixels: a few cards (a pink stripe, lines of print) in a brass stand. */
function drawCardHolder(ctx: CanvasRenderingContext2D) {
  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  ctx.clearRect(0, 0, 16, 11);
  // the cards behind, then the front one
  px("#1a0e1e", 3, 0, 11, 7);
  px("#b9a6c8", 4, 1, 9, 5);
  px("#1a0e1e", 2, 1, 12, 7);
  px("#f3e9f7", 3, 2, 10, 5);
  px("#ff5fb8", 3, 2, 1, 5);
  px("#9d4edd", 5, 3, 5, 1);
  px("#c9b3d6", 5, 5, 6, 1);
  // the brass stand and its shadow on the counter
  px("#1a0e08", 1, 7, 14, 4);
  px("#ffe7a3", 2, 7, 12, 1);
  px("#e0b25a", 2, 8, 12, 1);
  px("#a8732c", 2, 9, 12, 1);
  px("rgba(5,2,12,0.6)", 0, 10, 16, 1);
}

/** Business cards on the counter: a click takes one (the contacts card). Drawn over the counter, so it is its own part. */
export const CardHolder = memo(function CardHolder({ live }: { live: boolean }) {
  const { openPanel, say } = useHub();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawCardHolder(ctx);
  }, []);
  return (
    <Hotspot
      rect={barBack.cardHolder}
      label="Business cards: take one"
      tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ take a card</span>}
      onClick={() => {
        say(REMARK.cards);
        openPanel("contacts");
      }}
      live={live}
    >
      <canvas ref={ref} width={16} height={11} className="pixelated pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
    </Hotspot>
  );
});

/** The bar tools' sprites, in wall pixels: [width, height, draw at (x, y) = top-left]. */
type Px = (color: string, x: number, y: number, w?: number, h?: number) => void;
const TOOL_ART: Record<BarToolKind, { w: number; h: number; draw(px: Px): void }> = {
  // a Boston shaker: steel tin, glass on top
  shaker: {
    w: 7, h: 16,
    draw(px) {
      px("#bfe9ff", 1, 0, 5, 1);
      px("#8fb3c8", 1, 1, 5, 5);
      px("#dff4ff", 2, 1, 1, 5);
      px("#4a5a6a", 0, 6, 7, 1);
      px("#c9d3dc", 0, 7, 7, 8);
      px("#ffffff", 1, 7, 1, 8);
      px("#7a8794", 5, 7, 2, 8);
      px("#4a5a6a", 0, 15, 7, 1);
    },
  },
  // a bar spoon standing in a mixing glass
  spoon: {
    w: 7, h: 16,
    draw(px) {
      px("#e9dcff", 4, 0, 2, 1);
      px("#c9bdf0", 4, 1, 1, 7);
      px("#c9bdf0", 0, 7, 7, 1);
      px("#7a6aa8", 0, 8, 1, 8);
      px("#7a6aa8", 6, 8, 1, 8);
      px("#3a2650", 1, 8, 5, 7);
      px("#c9bdf0", 4, 8, 1, 6);
      px("#7a6aa8", 0, 15, 7, 1);
    },
  },
  // a double jigger
  jigger: {
    w: 5, h: 9,
    draw(px) {
      px("#e0e6ee", 0, 0, 5, 1);
      px("#aab6c2", 1, 1, 3, 2);
      px("#7a8794", 2, 3, 1, 2);
      px("#aab6c2", 1, 5, 3, 3);
      px("#e0e6ee", 0, 8, 5, 1);
    },
  },
  // a Hawthorne strainer lying flat, its spring showing
  strainer: {
    w: 9, h: 4,
    draw(px) {
      px("#aab6c2", 0, 1, 6, 2);
      px("#e0e6ee", 1, 1, 4, 1);
      px("#7a8794", 6, 2, 3, 1);
      for (let x = 0; x < 6; x += 2) px("#ffffff", x, 3, 1, 1);
    },
  },
  // a tip jar with a few coins
  tipjar: {
    w: 8, h: 11,
    draw(px) {
      px("#c9bdf0", 1, 0, 6, 1);
      px("#7a6aa8", 0, 1, 1, 9);
      px("#7a6aa8", 7, 1, 1, 9);
      px("#241634", 1, 1, 6, 9);
      px("#ffe7a3", 2, 7, 4, 3);
      px("#e0b25a", 3, 6, 2, 1);
      px("#f3e9f7", 2, 3, 4, 2);
      px("#7a6aa8", 0, 10, 8, 1);
    },
  },
  // an ice bucket with ice peeking out
  bucket: {
    w: 11, h: 10,
    draw(px) {
      px("#e8f6ff", 2, 0, 3, 2);
      px("#bfe9ff", 5, 0, 3, 2);
      px("#5a6a7a", 0, 2, 11, 1);
      px("#aab6c2", 1, 3, 9, 6);
      px("#e0e6ee", 2, 3, 1, 6);
      px("#7a8794", 8, 3, 2, 6);
      px("#5a6a7a", 1, 9, 9, 1);
    },
  },
};

/** One bar tool drawn on its own, for the shelves panel. */
export function BarToolArt({ tool, px = 4 }: { tool: BarToolKind; px?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const art = TOOL_ART[tool];
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, art.w, art.h);
    art.draw((color, x, y, w = 1, h = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    });
  }, [art]);
  return <canvas ref={ref} width={art.w} height={art.h} className="pixelated" style={{ width: art.w * px, height: art.h * px }} aria-hidden />;
}

/** The tools on the mat, left to right, each standing on the mat's top (x in mat pixels). */
const MAT = barBack.barTools;
const TOOL_SPOTS = (() => {
  let x = 3;
  return barTools.map((t) => {
    const art = TOOL_ART[t.tool];
    const spot = { tool: t, x, y: MAT.h - 3 - art.h };
    x += art.w + 2;
    return spot;
  });
})();

/** The bar mat and its tools in one small canvas (MAT.w x MAT.h). */
function drawBarTools(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, MAT.w, MAT.h);
  const at = (ox: number, oy: number): Px => (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, w, h);
  };
  // the rubber mat
  const m = at(0, MAT.h - 3);
  m("#0c0614", 0, 0, MAT.w, 3);
  m("#2a1838", 1, 0, MAT.w - 2, 2);
  for (let x = 2; x < MAT.w - 2; x += 3) m("#3e2658", x, 0, 1, 1);
  for (const s of TOOL_SPOTS) TOOL_ART[s.tool.tool].draw(at(s.x, s.y));
}

/** The bar tools (the dev tools) on a mat on the back counter: a name tag on hover, a line from her on click. */
const BarTools = memo(function BarTools({ live }: { live: boolean }) {
  const { say } = useHub();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawBarTools(ctx);
  }, []);
  return (
    <>
      <canvas
        ref={ref}
        width={MAT.w}
        height={MAT.h}
        className="pixelated pointer-events-none absolute"
        style={{ left: `${(MAT.x / G.w) * 100}%`, top: `${(MAT.y / G.h) * 100}%`, width: `${(MAT.w / G.w) * 100}%`, height: `${(MAT.h / G.h) * 100}%` }}
        aria-hidden
      />
      {TOOL_SPOTS.map(({ tool, x, y }) => {
        const art = TOOL_ART[tool.tool];
        return (
          <Hotspot
            key={tool.id}
            rect={pct(MAT.x + x, MAT.y + y, art.w, art.h)}
            label={`${tool.name}, the ${TOOL_NAMES[tool.tool]}`}
            tag={<BrassPlate>{tool.name}</BrassPlate>}
            onClick={() => say(toolNode(tool.id))}
            live={live}
          />
        );
      })}
    </>
  );
});

/** Everything clickable on the wall. `live`: the HUD is up and the room can be clicked. */
export const BackBar = memo(function BackBar({ live }: { live: boolean }) {
  const { blinds, toggleBlinds, radio, say, served, putBack, bottle, shelveBottle } = useHub();
  // Leaving the bar (scrolling back out), the glass or the bottle goes back on its shelf.
  useEffect(() => {
    if (!live && served) putBack();
    if (!live && bottle) shelveBottle();
  }, [live, served, putBack, bottle, shelveBottle]);
  const [cover, setCover] = useState(0);
  const next = { half: "close", down: "raise", up: "lower" }[blinds];
  const win = barBack.window;
  const hr = barBack.headrail;
  return (
    <>
      <Glow spots={[{ ...barBack.windowGlow, strength: (barBack.windowGlow.strength ?? 0.12) * (1 - 0.8 * cover) }]} />
      <Blinds state={blinds} onCover={setCover} />
      <Hotspot
        // down to the jukebox, which stands in front of the sill
        rect={{ x: hr.x, y: hr.y, w: hr.w, h: Math.min(win.bottom, barBack.radio.y) - hr.y }}
        label={`${next[0].toUpperCase()}${next.slice(1)} the blinds`}
        tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ {next} blinds</span>}
        tagAt="inside"
        onClick={toggleBlinds}
        live={live}
      />
      <Hotspot
        rect={barBack.radio}
        label="Jukebox"
        onClick={radio}
        live={live}
        data-sound-toggle=""
      />
      <Hotspot rect={barBack.board} label="Menu board" tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ menu</span>} onClick={() => say(REMARK.board)} live={live}>
        <Chalkboard />
      </Hotspot>
      <SkillShelves live={live} />
      <BarTools live={live} />
      {Array.from({ length: D.slots }, (_, i) => {
        const p = shelfProjects[i];
        if (p) return <ProjectGlass key={p.slug} project={p} i={i} live={live} />;
        const r = slotRect(i);
        return (
          <span
            key={`spare-${i}`}
            className="pointer-events-none absolute"
            style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
            aria-hidden
          >
            <Cocktail spec={SPARE[i % SPARE.length]} level={0.15} glow={false} style={{ width: "100%", height: "100%", display: "block" }} />
          </span>
        );
      })}
    </>
  );
});

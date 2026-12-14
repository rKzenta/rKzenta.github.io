import { memo, useEffect, useRef, useState } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { Cocktail, cocktailGrid, SPRITE_H, SPRITE_W, type CocktailSpec } from "../bar/Cocktail";
import { ditherStyle } from "../bar/DitherDissolve";
import { Glow } from "../bar/Glow";
import { Hotspot } from "../bar/Hotspot";
import { composeLayers, PropLight } from "../bar/SceneLayer";
import { Tv, type TvHandle } from "../bar/Tv";
import { drawSmall, smallWidth } from "../bar/pixelFont";
import { seeded } from "../bar/random";
import { useReducedMotion } from "../bar/useScrollProgress";
import { Bottle, BOTTLE_H, BOTTLE_W, type BottleSpec } from "../bar/Bottle";
import { REMARK, toolNode } from "../data/dialog";
import { signatures, topOrdered } from "../data/popularity";
import { barTools, bottleOf, cocktailAbv, shelves, TOOL_NAMES, type BarToolKind, type Skill } from "../data/skills";
import { projects, type Project } from "../data/projects";
import { barBack, barWall, propRect, propShown } from "../data/scenes";
import { useHub, type BlindsState } from "./BarHub";
import { BrassPlate } from "./BrassPlate";

/*
 * The interactive parts of the bar's back wall, drawn at the wall's own pixel size inside its box (so they zoom with
 * it): the signature decanters and project glasses on the lit display shelf, the skill bottles on the cabinet shelves
 * with their strength legend, the window blinds, the chalkboard, the jukebox radio, the bar tools, and (over the
 * counter) the menu booklet and the cards. Clicking a decanter or a glass orders the drink (`BarHub.order`).
 */

const G = barBack.grid;
const D = barBack.display;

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
export function footPad(spec: CocktailSpec | null): number {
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
/**
 * The display shelf, left to right: the house signatures (pinned projects) as decanters, the other projects as their
 * glasses, then clean spare glasses in the free slots. Projects past the slots are only in the menu.
 */
type Slot = { kind: "decanter"; project: Project } | { kind: "glass"; project: Project } | { kind: "spare"; spec: CocktailSpec };
const signed = signatures(D.slots);
const SLOTS: Slot[] = (() => {
  const taken: Slot[] = [
    ...signed.map((project) => ({ kind: "decanter" as const, project })),
    ...projects.filter((p) => !signed.includes(p)).map((project) => ({ kind: "glass" as const, project })),
  ].slice(0, D.slots);
  return Array.from({ length: D.slots }, (_, i) => taken[i] ?? { kind: "spare", spec: SPARE[i % SPARE.length] });
})();

const slotCenter = (i: number) => D.x0 + ((i + 0.5) * (D.x1 - D.x0)) / D.slots;

/** A glass in slot `i`, set down on the plank by its foot. */
function slotRect(i: number, spec: CocktailSpec | null) {
  const w = (SPRITE_W / G.w) * 100;
  const h = (SPRITE_H / G.h) * 100;
  const pad = (footPad(spec) / G.h) * 100;
  return { x: slotCenter(i) - w / 2, y: D.y - h + pad, w, h };
}

/** A decanter in slot `i`: one wall pixel per sprite pixel, standing on the plank like the skill bottles. */
function decanterRect(i: number) {
  const w = (BOTTLE_W / G.w) * 100;
  const h = (BOTTLE_H / G.h) * 100;
  return { x: slotCenter(i) - w / 2, y: D.y - h, w, h };
}

const decanters = new WeakMap<Project, BottleSpec>();
/** A signature's decanter: its cocktail's colors, a gold label with the cocktail's strength, overrides from the project. */
export function decanterOf(p: Project): BottleSpec {
  let spec = decanters.get(p);
  if (!spec) {
    const liquid: [string, string] = "art" in p.cocktail ? ["#ff5fb8", "#c2185b"] : [p.cocktail.liquid[0], p.cocktail.liquid[1]];
    spec = { shape: "carafe", liquid, label: "#e0b25a", cap: "#ffe7a3", abv: cocktailAbv(p), ...p.decanter };
    decanters.set(p, spec);
  }
  return spec;
}

export function GlassArt({ project, fill = 1 }: { project: Project; fill?: number }) {
  return "art" in project.cocktail ? (
    <img src={project.cocktail.art} alt="" className="pixelated block h-full w-full" draggable={false} />
  ) : (
    <Cocktail spec={project.cocktail} level={fill} glow={false} style={{ width: "100%", height: "100%", display: "block" }} />
  );
}

function ProjectGlass({ project, i, live }: { project: Project; i: number; live: boolean }) {
  const { served, making, order } = useHub();
  const away = useTween(served === project.slug ? 1 : 0, 420);
  const busy = served === project.slug || making?.slug === project.slug;
  return (
    <Hotspot
      rect={slotRect(i, "art" in project.cocktail ? null : project.cocktail)}
      label={`${project.name}: ${project.drink}. Order it.`}
      tag={<BrassPlate>{project.name}</BrassPlate>}
      onClick={() => order(project.slug)}
      live={live && !busy}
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

/**
 * A house signature: a decanter with glowing liquid that stays on the shelf (she pours from it). It rises while she
 * pours, and its light behind it (`DecanterGlows`) burns brighter.
 */
function Decanter({ project, i, live }: { project: Project; i: number; live: boolean }) {
  const { making, order } = useHub();
  const spec = decanterOf(project);
  const busy = making?.slug === project.slug;
  const pouring = busy && making.step === "pour";
  return (
    <Hotspot
      rect={decanterRect(i)}
      label={`${project.name}: ${project.drink}, a house signature. Order it.`}
      tag={<BrassPlate>{project.name}</BrassPlate>}
      onClick={() => order(project.slug)}
      live={live && !busy}
    >
      <span
        className="absolute inset-0 transition-[translate] duration-300 group-hover:-translate-y-[2.2%] group-focus-visible:-translate-y-[2.2%]"
        style={pouring ? { translate: "0 -7%" } : undefined}
      >
        <Bottle spec={spec} glow style={{ width: "100%", height: "100%", display: "block" }} />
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

/** The light each decanter's liquid throws on the shelf. */
function DecanterGlows() {
  const { making } = useHub();
  const spots = SLOTS.flatMap((s, i) => {
    if (s.kind !== "decanter") return [];
    const r = decanterRect(i);
    const pouring = making?.slug === s.project.slug && making.step === "pour";
    return [
      {
        x: slotCenter(i),
        y: r.y + r.h * 0.62,
        w: r.w * 3.2,
        h: r.h * 0.9,
        color: decanterOf(s.project).liquid[0],
        mode: pouring ? ("steady" as const) : ("pulse" as const),
        delay: i * 0.9,
        strength: pouring ? 0.85 : 0.4,
      },
    ];
  });
  return <Glow spots={spots} />;
}

const C = barBack.cabinet;
const pct = (x: number, y: number, w: number, h: number) => ({ x: (x / G.w) * 100, y: (y / G.h) * 100, w: (w / G.w) * 100, h: (h / G.h) * 100 });

/** Bottle `i` of `n` on a cabinet shelf: spread evenly along it, standing on its plank, one wall pixel per sprite pixel. */
function bottleRect(shelf: number, i: number, n: number) {
  const step = (C.x1 - C.x0) / n;
  const x = Math.round(C.x0 + (i + 0.5) * step - BOTTLE_W / 2);
  return pct(x, C.planks[shelf] - BOTTLE_H, BOTTLE_W, BOTTLE_H);
}

/** How far apart the ingredient bottles light up when she reaches for them, in ms. */
const REACH_STAGGER = 220;

function SkillBottle({ skill, rect, live }: { skill: Skill; rect: ReturnType<typeof pct>; live: boolean }) {
  const { bottle, takeBottle, making } = useHub();
  const taken = bottle === skill.id;
  const away = useTween(taken ? 1 : 0, 420);
  const spec = bottleOf(skill);
  // an order in the making: its ingredients light up and lift, one after another in recipe order
  const k = making ? (projects.find((p) => p.slug === making.slug)?.ingredients.indexOf(skill.id) ?? -1) : -1;
  const reached = k >= 0;
  const delay = reached && making?.step === "reach" ? `${k * REACH_STAGGER}ms` : "0ms";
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
        style={{ ...ditherStyle(1 - away, 2), ...(reached ? { translate: "0 -4%", transitionDelay: delay } : {}) }}
      >
        <Bottle spec={spec} style={{ width: "100%", height: "100%", display: "block" }} />
        <Bottle
          spec={spec}
          lit
          className="absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{
            width: "100%",
            height: "100%",
            filter: "drop-shadow(0 0 4px #ff5fb8)",
            ...(reached ? { opacity: 1, transitionDelay: delay } : {}),
          }}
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

const CHALK = "rgba(240,232,250,0.85)";
const CHALK_DIM = "rgba(240,232,250,0.5)";

/** Chalk on a board: most pixels take, some are faint, a few skipped. Seeded, so the board looks the same each visit. */
function chalk(seed: number) {
  const rng = seeded(seed);
  return () => {
    const r = rng.next();
    return r < 0.1 ? false : r < 0.32 ? CHALK_DIM : true;
  };
}

/** A drink's name for the board: capitals that fit `chars`, cut with a dot. */
function boardName(name: string, chars: number) {
  const n = name.toUpperCase();
  return n.length <= chars ? n : `${n.slice(0, chars - 1).trimEnd()}.`;
}

/**
 * The chalkboard in its own wall pixels: the house signatures (pinned drinks) under a wavy underline, then, with two
 * or more drinks, the most ordered ones, numbered. With a single drink there's no ranking: a chalk martini instead.
 */
function drawBoard(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const dot = chalk(7);
  const line = (text: string, y: number, x?: number) => drawSmall(ctx, text, x ?? Math.round((w - smallWidth(text)) / 2), y, CHALK, dot);
  const sign = signatures(barBack.display.slots);
  const top = topOrdered();
  const chars = Math.floor((w - 4 + 1) / 4);
  let y = 2;
  line(sign.length === 1 ? "SIGNATURE" : "SIGNATURES", y);
  y += 6;
  // a wavy underline
  for (let x = 12; x < w - 12; x++) if (dot() !== false) ctx.fillRect(x, y + ((x >> 1) % 2), 1, 1);
  y += 4;
  const sigRows = top.length ? Math.min(sign.length, 2) : sign.length;
  for (const p of sign.slice(0, sigRows)) {
    line(boardName(p.drink, chars), y);
    y += 6;
  }
  if (top.length) {
    y += 1;
    ctx.fillStyle = CHALK_DIM;
    for (let x = 4; x < w - 4; x += 2) ctx.fillRect(x, y, 1, 1);
    y += 3;
    line("MOST ORDERED", y);
    y += 7;
    top.forEach((p, i) => {
      if (y + 5 > h - 1) return;
      line(`${i + 1} ${boardName(p.drink, chars - 2)}`, y, 3);
      y += 6;
    });
    return;
  }
  // a chalk martini glass with a cherry, under the single signature
  const cx = Math.round(w / 2);
  const g = Math.max(y + 2, h - 18);
  const px = (x: number, yy: number) => dot() !== false && ctx.fillRect(x, yy, 1, 1);
  ctx.fillStyle = CHALK;
  for (let x = -7; x <= 7; x++) px(cx + x, g);
  for (let i = 1; i <= 7; i++) {
    px(cx - 7 + i, g + i);
    px(cx + 7 - i, g + i);
  }
  for (let i = 8; i <= 13; i++) px(cx, g + i);
  for (let x = -4; x <= 4; x++) px(cx + x, g + 14);
  ctx.fillStyle = "rgba(255,122,200,0.8)";
  ctx.fillRect(cx + 4, g - 3, 2, 2);
  ctx.fillRect(cx + 3, g - 5, 1, 2);
}

/** The board's chalk, drawn once; it brightens under the pointer. */
function Chalkboard() {
  const ref = useRef<HTMLCanvasElement>(null);
  const b = barBack.board;
  const w = Math.round((b.w / 100) * G.w);
  const h = Math.round((b.h / 100) * G.h);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawBoard(ctx, w, h);
  }, [w, h]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      className="pixelated pointer-events-none absolute inset-0 h-full w-full transition-[filter] duration-150 group-hover:brightness-150 group-focus-visible:brightness-150"
      aria-hidden
    />
  );
}

/** A small thing on the counter rises a wall pixel under the pointer (its box is 9-11 px tall). */
const LIFT = "transition-[translate] duration-150 group-hover:-translate-y-[10%] group-focus-visible:-translate-y-[10%]";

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
      label="The owner's business cards: take one"
      tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ take a card</span>}
      onClick={() => {
        say(REMARK.cards);
        openPanel("contacts");
      }}
      live={live}
    >
      <canvas ref={ref} width={16} height={11} className={`pixelated pointer-events-none absolute inset-0 h-full w-full ${LIFT}`} aria-hidden />
    </Hotspot>
  );
});

/** The closed menu booklet lying on the counter (24x9 wall px): a plum cover with gold corners and "MENU" in pink, the
 * page edges in front, its shadow on the lacquer. */
const BOOKLET = { w: 24, h: 9 };
function drawBooklet(ctx: CanvasRenderingContext2D) {
  const { w } = BOOKLET;
  const px = (color: string, x: number, y: number, ww = 1, hh = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, ww, hh);
  };
  ctx.clearRect(0, 0, w, BOOKLET.h);
  px("#140a1e", 0, 0, w, 7);
  px("#3e1f52", 1, 1, w - 2, 5);
  px("#5a2e74", 1, 1, w - 2, 1);
  for (const [x, y] of [[1, 1], [w - 2, 1], [1, 5], [w - 2, 5]]) px("#e0b25a", x, y);
  drawSmall(ctx, "MENU", Math.round((w - smallWidth("MENU")) / 2), 1, "#ff7ac8");
  // the page edges, and a ribbon hanging out
  px("#140a1e", 0, 7, w, 1);
  px("#e8dcc8", 1, 7, w - 2, 1);
  for (let x = 2; x < w - 2; x += 3) px("#b9a6c8", x, 7);
  px("#ff5fb8", w - 6, 7, 1, 2);
  px("rgba(5,2,12,0.6)", 0, 8, w - 6, 1);
  px("rgba(5,2,12,0.6)", w - 5, 8, 5, 1);
}

/** The menu booklet on the counter: opens the menu (every drink). Drawn over the counter, like the card holder. */
export const MenuBooklet = memo(function MenuBooklet({ live }: { live: boolean }) {
  const { openPanel, say } = useHub();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawBooklet(ctx);
  }, []);
  return (
    <Hotspot
      rect={barBack.booklet}
      label="The menu: every drink in the house"
      tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ menu</span>}
      onClick={() => {
        say(REMARK.booklet);
        openPanel("projects");
      }}
      live={live}
    >
      <canvas ref={ref} width={BOOKLET.w} height={BOOKLET.h} className={`pixelated pointer-events-none absolute inset-0 h-full w-full ${LIFT}`} aria-hidden />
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

/** The bar mat and its tools in one small canvas (MAT.w x MAT.h); `shake` moves the shaker off its spot. */
function drawBarTools(ctx: CanvasRenderingContext2D, shake = { dx: 0, dy: 0 }) {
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
  for (const s of TOOL_SPOTS) {
    const moved = s.tool.tool === "shaker";
    TOOL_ART[s.tool.tool].draw(at(s.x + (moved ? shake.dx : 0), s.y + (moved ? shake.dy : 0)));
  }
}

/** The shaker's path while she shakes: up, over, down, back. */
const SHAKE = [
  { dx: 0, dy: -2 },
  { dx: 1, dy: -1 },
  { dx: 0, dy: 0 },
  { dx: -1, dy: -1 },
];

/** The bar tools (the dev tools) on a mat on the back counter: a name tag on hover, a line from her on click. */
const BarTools = memo(function BarTools({ live }: { live: boolean }) {
  const { say, making } = useHub();
  const reduced = useReducedMotion();
  const shaking = making?.step === "shake" && !reduced;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    drawBarTools(ctx);
    if (!shaking) return;
    let n = 0;
    const t = window.setInterval(() => drawBarTools(ctx, SHAKE[n++ % SHAKE.length]), 80);
    return () => {
      clearInterval(t);
      drawBarTools(ctx);
    };
  }, [shaking]);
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

const EQ = barBack.jukebox.eq;
/** Bars in the window, 1 px wide and 1 px apart, and the spectrum bins each one reads (low to high). */
const EQ_BANDS = [[0, 1], [1, 3], [3, 6], [6, 10], [10, 18]] as const;
/** The low end of a lofi mix is loud: the higher bands are lifted so every bar moves (measured on the mix). */
const EQ_LIFT = [1, 1.05, 1.3, 1.7, 2.3];
const EQ_FPS = 12;
/** Bottom to top: amber, orange, pink. */
const eqColor = (row: number) => (row < 2 ? "#fbbf24" : row < 4 ? "#fb923c" : "#ff5fb8");
/** One frame of bars (levels 0..1) with their falling peaks, in the window's own pixels. */
function drawEq(ctx: CanvasRenderingContext2D, levels: number[], peaks: number[]) {
  ctx.fillStyle = "#1a0812"; // the window's dark glass behind the bars, so they read
  ctx.fillRect(0, 0, EQ.w, EQ.h);
  levels.forEach((v, i) => {
    const x = i * 2;
    const n = Math.round(v * EQ.h);
    for (let r = 0; r < n; r++) {
      ctx.fillStyle = eqColor(r);
      ctx.fillRect(x, EQ.h - 1 - r, 1, 1);
    }
    const p = Math.min(EQ.h - 1, Math.round(peaks[i] * EQ.h));
    if (p >= n) {
      ctx.fillStyle = "#ffe7a3";
      ctx.fillRect(x, EQ.h - 1 - p, 1, 1);
    }
  });
}
/** A still frame for reduced motion: a song caught mid-bar. */
const EQ_STILL = [0.8, 0.95, 0.6, 0.4, 0.2];

/** The jukebox's equalizer in its little window, from the music's spectrum while it plays (`EQ_FPS`, paused in a hidden tab). */
function Equalizer() {
  const { spectrum } = useMixer();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    if (reduced) return drawEq(ctx, EQ_STILL, EQ_STILL);
    const bins = new Uint8Array(32);
    const peaks = EQ_BANDS.map(() => 0);
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 1000 / EQ_FPS || document.hidden) return;
      last = now;
      if (!spectrum(bins)) bins.fill(0);
      const levels = EQ_BANDS.map(([a, b], i) => {
        let sum = 0;
        for (let k = a; k < b; k++) sum += bins[k];
        return Math.max(0, Math.min(1, ((sum / (b - a) / 255) * EQ_LIFT[i] - 0.35) / 0.6));
      });
      levels.forEach((v, i) => (peaks[i] = Math.max(v, peaks[i] - 0.06)));
      drawEq(ctx, levels, peaks);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [spectrum, reduced]);
  return (
    <canvas
      ref={ref}
      width={EQ.w}
      height={EQ.h}
      className="pixelated pointer-events-none absolute"
      style={{ left: `${(EQ.x / G.w) * 100}%`, top: `${(EQ.y / G.h) * 100}%`, width: `${(EQ.w / G.w) * 100}%`, height: `${(EQ.h / G.h) * 100}%` }}
      aria-hidden
    />
  );
}

/**
 * The wall's lights over the layered wall (which is drawn with them off), under the room's shading: the jukebox, lit
 * while the music plays (a faint warm-up under the pointer while it doesn't), with its equalizer and its light.
 */
export const WallLights = memo(function WallLights() {
  const { on } = useMixer();
  const jukebox = propShown("jukebox");
  return (
    <>
      {jukebox && (
        <PropLight
          scene={barWall}
          id="jukebox"
          on={on}
          dim={0}
          className={on ? "" : "[[data-bar-wall]:has([data-jukebox]:is(:hover,:focus-visible))_&]:opacity-35!"}
        />
      )}
      {jukebox && on && <Equalizer />}
      {jukebox && on && <Glow spots={barBack.jukebox.glow} />}
    </>
  );
});

/** The TV set as a hotspot: the picture brightens under the pointer and a click switches the channel. */
const TV_RECT = propShown("tv") ? propRect("tv") : null;
const TV_QUAD = TV_RECT
  ? (barBack.tv.map(([x, y]) => [((x - TV_RECT.x) / TV_RECT.w) * 100, ((y - TV_RECT.y) / TV_RECT.h) * 100] as const) as unknown as typeof barBack.tv)
  : null;
function TvSet({ live }: { live: boolean }) {
  const tv = useRef<TvHandle>(null);
  if (!TV_RECT || !TV_QUAD) return null;
  return (
    <Hotspot
      rect={TV_RECT}
      label="Switch the TV channel"
      tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ switch channel</span>}
      tagAt="bottom"
      onClick={() => tv.current?.next()}
      live={live}
    >
      <Tv quad={TV_QUAD} interactive={false} handle={tv} className="transition-[filter] duration-150 group-hover:brightness-125 group-focus-visible:brightness-125" />
    </Hotspot>
  );
}

/** Everything clickable on the wall. `live`: the HUD is up and the room can be clicked. */
export const BackBar = memo(function BackBar({ live }: { live: boolean }) {
  const { blinds, toggleBlinds, radio, say, served, making, putBack, bottle, shelveBottle, openPanel } = useHub();
  const { on } = useMixer();
  // Leaving the bar (scrolling back out), the glass or the bottle goes back on its shelf, and an order is called off.
  useEffect(() => {
    if (!live && (served || making)) putBack();
    if (!live && bottle) shelveBottle();
  }, [live, served, making, putBack, bottle, shelveBottle]);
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
        label={on ? "Jukebox: stop the music" : "Jukebox: play some music"}
        tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ {on ? "stop" : "play"} music</span>}
        onClick={radio}
        live={live}
        pressed={on}
        data-sound-toggle=""
        data-jukebox=""
      />
      <TvSet live={live} />
      <Hotspot
        rect={barBack.board}
        label="Chalkboard: house signatures and the most ordered drinks"
        tag={<span className="pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] text-hot">▸ specials</span>}
        onClick={() => {
          say(REMARK.board);
          openPanel("board");
        }}
        live={live}
      >
        <Chalkboard />
      </Hotspot>
      <SkillShelves live={live} />
      <BarTools live={live} />
      <DecanterGlows />
      {SLOTS.map((s, i) => {
        if (s.kind === "decanter") return <Decanter key={s.project.slug} project={s.project} i={i} live={live} />;
        if (s.kind === "glass") return <ProjectGlass key={s.project.slug} project={s.project} i={i} live={live} />;
        const r = slotRect(i, s.spec);
        return (
          <span
            key={`spare-${i}`}
            className="pointer-events-none absolute"
            style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
            aria-hidden
          >
            <Cocktail spec={s.spec} level={0.15} glow={false} style={{ width: "100%", height: "100%", display: "block" }} />
          </span>
        );
      })}
    </>
  );
});

import { memo, useEffect, useRef, useState } from "react";
import { Cocktail, cocktailGrid, SPRITE_H, SPRITE_W, type CocktailSpec } from "../bar/Cocktail";
import { ditherStyle } from "../bar/DitherDissolve";
import { Glow } from "../bar/Glow";
import { Hotspot } from "../bar/Hotspot";
import { drawText, textWidth } from "../bar/pixelFont";
import { useReducedMotion } from "../bar/useScrollProgress";
import { REMARK } from "../data/dialog";
import { projects, type Project } from "../data/projects";
import { barBack } from "../data/scenes";
import { useHub, type BlindsState } from "./BarHub";
import { BrassPlate } from "./BrassPlate";

/*
 * The interactive parts of the bar's back wall, drawn at the wall's own pixel size inside its box (so they zoom with
 * it): the project glasses on the lit display shelf, the window blinds, the chalkboard, and the jukebox radio.
 */

const G = barBack.grid;
const D = barBack.display;
/** The glasses on the display shelf; the rest of the projects are on the shelf downstairs. */
export const shelfProjects = projects.slice(0, D.slots);
export const shelfOverflow = projects.length > D.slots;

/** Clean, empty glasses keep the free slots: room for the next projects. */
export const SPARE: CocktailSpec[] = [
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

/** A glass in wall pixels: 20x24 art px, standing on the display plank at slot `i`. */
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
/** The glass in slot `i`: a project's cocktail, or the spare glass that keeps a free slot. */
export const slotSpec = (i: number): CocktailSpec | null => {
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
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")?.drawImage(img, x, y, w, h, 0, 0, w, h);
      setMask(c);
    };
    img.src = "/art/bar-back.png";
    return () => {
      img.onload = null;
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

/** Everything clickable on the wall. `live`: the HUD is up and the camera is at rest; `still`: the camera is moving. */
export const BackBar = memo(function BackBar({ live, hideGlasses = false, still = false }: { live: boolean; hideGlasses?: boolean; still?: boolean }) {
  const { blinds, toggleBlinds, radio, say, served, putBack } = useHub();
  // Leaving the bar (scrolling on), the glass goes back on the shelf, so the zoom finds it there.
  useEffect(() => {
    if (!live && served) putBack();
  }, [live, served, putBack]);
  const [cover, setCover] = useState(0);
  const next = { half: "close", down: "raise", up: "lower" }[blinds];
  const win = barBack.window;
  const hr = barBack.headrail;
  return (
    <>
      <Glow still={still} spots={[{ ...barBack.windowGlow, strength: (barBack.windowGlow.strength ?? 0.12) * (1 - 0.8 * cover) }]} />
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
      {/* once the shelf starts widening, `ShelfStage` draws these same glasses at the same place on screen */}
      {!hideGlasses && Array.from({ length: D.slots }, (_, i) => {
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

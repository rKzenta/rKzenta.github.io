import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ticker } from "../bar/ticker";
import { whenScreenGone } from "../ready";
import { VIADUCT } from "../data/trainArt";
import { DARK, darkSpan, layoutViewport, MID_DROP, opening, PARALLAX, SHIFT_K, STREET_H, STREET_W, type DarkLayer, type Opening } from "../data/trainPlace";
import { SPEED_UP, useTrain } from "./Train";
import { loadTile } from "./trainDraw";
import { CITY_FOG, drawCityFog, drawDarkMid, drawFog, drawSkyline, FOG_FPS, type Span } from "./voidDraw";

/*
 * The opening camera move on the street (`trainPlace.ts`): the layers' shift out into the dark and back, the dark itself
 * (`voidDraw.ts`: the viaduct's tail in the fog, the catenary, the silhouettes, the drifting fog), the far skyline, the
 * rain and the title coming in. Every animation here starts on the timetable's clock with the train's, so the
 * compositor keeps the train still on screen while the camera follows it. The dark is only mounted while the opening
 * holds or runs; once the camera stops all of it is off screen.
 */

/** 1-(1-t)², exactly: the camera slowing down to a stop. */
const EASE_OUT = "cubic-bezier(0.333, 0.667, 0.667, 1)";

/**
 * The viewport the street is laid out in (`layoutViewport`: CSS 100vh, not `innerHeight`), so the opening's numbers
 * match the street's CSS and the loading screen's shot; it doesn't change while a phone's address bar comes and goes.
 */
export function useLayoutViewport() {
  const [v, setV] = useState(layoutViewport);
  useEffect(() => {
    const on = () => {
      const next = layoutViewport();
      setV((old) => (old[0] === next[0] && old[1] === next[1] ? old : next));
    };
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return v;
}

/** The opening now: its numbers (fixed once under way, else this screen's) and whether it is waiting or moving. */
export function useOpening(): { phase: "hold" | "run"; o: Opening; start: number } | null {
  const { intro } = useTrain();
  const [vw, vh] = useLayoutViewport();
  if (!intro) return null;
  if (intro.phase === "run") return intro;
  return { phase: "hold", o: opening(vw, vh), start: 0 };
}

function shiftFrames(o: Opening, k: number): Keyframe[] {
  const x = (s: number) => ({ transform: `translateX(${(k * s).toFixed(2)}px)` });
  const { S, v, accel, steady, total } = o;
  return [
    { ...x(S), easing: SPEED_UP },
    { ...x(S - (v * accel) / 2), offset: accel / total, easing: "linear" },
    { ...x((v * o.ease) / 2), offset: (accel + steady) / total, easing: EASE_OUT },
    x(0),
  ];
}

/** A box moved by the opening, `k` times the mid layer's shift (a street layer's `layer`, or a number). */
export function OpeningShift({ layer, k: given, children }: { layer?: keyof typeof SHIFT_K; k?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const op = useOpening();
  const k = given ?? SHIFT_K[layer ?? "mid"];
  const run = op?.phase === "run" ? op : null;
  useEffect(() => {
    if (!run || !ref.current) return;
    const anim = ref.current.animate(shiftFrames(run.o, k), { duration: run.o.total * 1000, fill: "both" });
    anim.startTime = run.start;
    return () => anim.cancel();
  }, [run, k]);
  const style: CSSProperties | undefined = op?.phase === "hold" ? { transform: `translateX(${(k * op.o.S).toFixed(2)}px)` } : undefined;
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 [&>*]:pointer-events-auto" style={style}>
      {children}
    </div>
  );
}

/** In and out, smoothly: the camera's zoom from the whole train to the street's scale. */
const ZOOM_IN = "cubic-bezier(0.45, 0, 0.4, 1)";

/**
 * The street's layers and the dark, zoomed out around the train while a screen is too narrow for all of it (a phone),
 * and zooming in to the street's own scale over the move; nothing on a screen the train fits.
 */
export function OpeningZoom({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const op = useOpening();
  const run = op?.phase === "run" && op.o.zoom < 1 ? op : null;
  useEffect(() => {
    if (!run || !ref.current) return;
    const anim = ref.current.animate([{ transform: `scale(${run.o.zoom})`, easing: ZOOM_IN }, { transform: "scale(1)" }], {
      duration: run.o.total * 1000,
      fill: "both",
    });
    anim.startTime = run.start;
    return () => anim.cancel();
  }, [run]);
  const zoom = op && op.o.zoom < 1 ? op.o : null;
  return (
    <div
      ref={ref}
      className="absolute inset-0"
      style={zoom ? { transformOrigin: `${zoom.ox}px ${zoom.oy}px`, transform: op?.phase === "hold" ? `scale(${zoom.zoom})` : undefined } : undefined}
    >
      {children}
    </div>
  );
}

/**
 * Something that isn't there out in the dark and comes in on the way: the `rain` once the train has its speed (it
 * enters the city in the rain), the far skyline while the camera is `slowing` (like haze lifting), the title at the
 * `end`.
 */
export function OpeningFade({
  when,
  out = false,
  className,
  children,
}: {
  when: "rain" | "slowing" | "end";
  /** Goes instead of coming (the fog over the city's edge lifting). */
  out?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const op = useOpening();
  const run = op?.phase === "run" ? op : null;
  const [a, b] = out ? [1, 0] : [0, 1];
  useEffect(() => {
    if (!run || !ref.current) return;
    const { accel, steady, total } = run.o;
    const [from, to] =
      when === "rain" ? [accel / total, Math.min(1, (accel + 1.2) / total)] : when === "slowing" ? [(accel + steady) / total, 1] : [Math.max(0, 1 - 1 / total), 1];
    const anim = ref.current.animate([{ opacity: a }, { opacity: a, offset: from }, { opacity: b, offset: to }, { opacity: b }], {
      duration: run.o.total * 1000,
      fill: "both",
    });
    anim.startTime = run.start;
    return () => anim.cancel();
  }, [run, when, a, b]);
  return (
    <div ref={ref} className={className ?? "absolute inset-0"} style={op?.phase === "hold" ? { opacity: a } : undefined}>
      {children}
    </div>
  );
}

/**
 * The fade of a layer's left edge into the dark while the opening runs (`edge` street px; none of it is on screen once
 * the camera stops), keeping the viaduct's deck whole on the mid layer so it joins its tail.
 */
export function useEdgeMask(layer: "mid" | "near"): CSSProperties | undefined {
  const op = useOpening();
  if (!op) return undefined;
  const edge = op.o.edge[layer];
  if (!edge) return undefined;
  const fade = `linear-gradient(to right, transparent, #000 ${((edge / STREET_W) * 100).toFixed(3)}%)`;
  if (layer === "near") return { maskImage: fade, WebkitMaskImage: fade };
  const deck = "linear-gradient(#000, #000)";
  const size = `100% 100%, 100% ${((VIADUCT.deck / STREET_H) * 100).toFixed(3)}%`;
  const pos = `0 0, 0 ${((VIADUCT.y / (STREET_H - VIADUCT.deck)) * 100).toFixed(3)}%`;
  return {
    maskImage: `${fade}, ${deck}`,
    WebkitMaskImage: `${fade}, ${deck}`,
    maskSize: size,
    WebkitMaskSize: size,
    maskPosition: pos,
    WebkitMaskPosition: pos,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
}

/** A strip of the dark in its layer's box: from `span.left` street px left of x=0 to `span.right` right of it. */
function stripStyle(span: Span): CSSProperties {
  return {
    left: `${(-span.left / STREET_W) * 100}%`,
    top: 0,
    width: `${((span.left + span.right) / STREET_W) * 100}%`,
    height: "100%",
  };
}

/** This screen's span of a dark layer (fixed once the opening is under way). */
function useSpan(layer: DarkLayer): Span {
  const [vw, vh] = useLayoutViewport();
  const { intro } = useTrain();
  const fixed = useRef<{ key: string; span: Span } | null>(null);
  // while waiting it follows the screen; under way it keeps the numbers the move started with
  const key = intro?.phase === "run" ? "run" : `${vw}x${vh}`;
  if (fixed.current?.key !== key && !(key === "run" && fixed.current)) fixed.current = { key, span: darkSpan(vw, vh, layer) };
  return fixed.current.span;
}

/**
 * The dark's own mid-layer things, inside the mid layer: the still picture (glow, canal, the viaduct's tail and the
 * catenary) and over it the drifting fog, redrawn at `FOG_FPS` while the opening is on.
 */
export const DarkMid = memo(function DarkMid() {
  const still = useRef<HTMLCanvasElement>(null);
  const fog = useRef<HTMLCanvasElement>(null);
  const span = useSpan("mid");
  useEffect(() => {
    let live = true;
    loadTile().then((tile) => {
      const ctx = live && still.current?.getContext("2d");
      if (ctx) drawDarkMid(ctx, span, tile);
    }, () => {});
    return () => void (live = false);
  }, [span]);
  useEffect(() => {
    const ctx = fog.current?.getContext("2d");
    if (!ctx) return;
    const buf = { img: undefined as unknown as ImageData };
    const draw = () => drawFog(ctx, span, performance.now() / 1000, buf);
    draw();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // still under the loading screen (it draws its own), drifting from its last frame once it is gone
    const loop = ticker(1000 / FOG_FPS, draw);
    let live = true;
    whenScreenGone().then(() => {
      if (!live) return;
      draw();
      loop.start();
    });
    return () => {
      live = false;
      loop.stop();
    };
  }, [span]);
  const box = stripStyle(span);
  const w = span.left + span.right;
  return (
    <>
      <canvas ref={still} width={w} height={STREET_H} data-void="mid" aria-hidden className="pixelated pointer-events-none absolute" style={box} />
      <canvas ref={fog} width={Math.ceil(w / 2)} height={STREET_H / 2} data-void="fog" aria-hidden className="pixelated pointer-events-none absolute" style={box} />
    </>
  );
});

/** The fog over the city's left edge, inside the mid layer, lifting while the camera slows down. */
export const CityFog = memo(function CityFog() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [vw, vh] = useLayoutViewport();
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawCityFog(ctx, vw, vh);
  }, [vw, vh]);
  return (
    <OpeningFade when="slowing" out className="pointer-events-none absolute inset-0">
      <canvas
        ref={ref}
        width={Math.ceil((CITY_FOG.left + CITY_FOG.right) / 2)}
        height={STREET_H / 2}
        data-void="cityfog"
        aria-hidden
        className="pixelated absolute"
        style={stripStyle({ left: CITY_FOG.left, right: CITY_FOG.right, x0: 0 })}
      />
    </OpeningFade>
  );
});

/** A band of silhouettes in the fog, in a box of its own that follows the camera at its parallax. */
export const DarkSkyline = memo(function DarkSkyline({ layer, cam, sw, sh }: { layer: "far" | "near"; cam: string; sw: string; sh: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const span = useSpan(layer);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawSkyline(ctx, span, layer === "near");
  }, [span, layer]);
  const p = PARALLAX.mid * DARK[layer];
  return (
    <OpeningShift k={DARK[layer]}>
      <div
        className="pointer-events-none absolute bottom-0 left-0"
        style={{ width: sw, height: sh, transform: `translate3d(calc(-${p} * ${cam}), ${MID_DROP * 100}%, 0)` }}
      >
        <canvas
          ref={ref}
          width={span.left + span.right}
          height={STREET_H}
          data-void={layer}
          aria-hidden
          className="pixelated absolute"
          style={stripStyle(span)}
        />
      </div>
    </OpeningShift>
  );
});

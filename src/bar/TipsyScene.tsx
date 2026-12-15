import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { useSignatureEffect } from "./effects";
import { composeLayers, type SceneLayers } from "./SceneLayer";
import { useTipsy } from "./tipsy";
import { useReducedMotion } from "./useScrollProgress";

/*
 * The drinks act on the scene only: it sways, darkens at the edges, sees double and plays signature effects, while
 * the dialog, the drawer and the panels around it stay put and sharp. All of it is driven by `data-tipsy` and `--bac`
 * on <html> (bar.css), so the level wearing off re-renders nothing.
 */

/** A scene that the drinks get to: wrap the scene, not the HUD. */
export function TipsyScene({ children, className = "" }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useSignatureEffect(root);
  return (
    <div ref={root} className={`tipsy-target absolute inset-0 ${className}`}>
      {children}
      <div className="tipsy-vignette pointer-events-none absolute inset-0" aria-hidden />
    </div>
  );
}

const composites = new WeakMap<SceneLayers, Promise<HTMLCanvasElement>>();
function composite(scene: SceneLayers) {
  let c = composites.get(scene);
  if (!c) {
    c = composeLayers(scene);
    composites.set(scene, c);
  }
  return c;
}

/** The composite tinted with `color`, its alpha kept. */
function tinted(base: HTMLCanvasElement, into: HTMLCanvasElement, color: string | null) {
  into.width = base.width;
  into.height = base.height;
  const ctx = into.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0);
  if (!color) return;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, base.width, base.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = "source-over";
}

/**
 * Seeing double, over a layered scene (put it right over its `SceneLayer`, in the same box): from tipsy on, a red and
 * a cyan copy a scene pixel to each side (chromatic aberration); from drunk on, a whole copy drifting slowly beside it.
 * Static canvases moved by CSS; nothing under reduced motion or in sober mode.
 */
export const TipsyGhost = memo(function TipsyGhost({ scene }: { scene: SceneLayers }) {
  const { tier, sober } = useTipsy();
  const reduced = useReducedMotion();
  const level = sober || reduced ? 0 : tier;
  const on = level >= 2;
  const red = useRef<HTMLCanvasElement>(null);
  const cyan = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!on) return;
    let live = true;
    composite(scene)
      .then((base) => {
        if (!live || !red.current || !cyan.current || !ghost.current) return;
        tinted(base, red.current, "#ff3a7a");
        tinted(base, cyan.current, "#3ae0ff");
        tinted(base, ghost.current, null);
        setReady(true);
      })
      .catch((e) => console.error(e));
    return () => {
      live = false;
    };
  }, [on, scene]);

  if (!on) return null;
  // one pixel of a 512 px wall (two on a 1024 px one), in percent of the canvas's own width
  const px = `${((100 * Math.max(1, Math.round(scene.grid.w / 512))) / scene.grid.w).toFixed(4)}%`;
  const cls = "pixelated pointer-events-none absolute inset-0 h-full w-full";
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity: ready ? 1 : 0 }} aria-hidden>
      <canvas ref={red} className={`${cls} mix-blend-screen`} style={{ opacity: 0.22, translate: `${px} 0` }} />
      <canvas ref={cyan} className={`${cls} mix-blend-screen`} style={{ opacity: 0.22, translate: `calc(-1 * ${px}) 0` }} />
      <canvas
        ref={ghost}
        className={`${cls} tipsy-ghost transition-opacity duration-1000`}
        style={{ opacity: level >= 3 ? 0.3 : 0, ["--px" as string]: px }}
      />
    </div>
  );
});

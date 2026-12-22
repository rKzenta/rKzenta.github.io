import { loadImage } from "./loadImage";
import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSignatureEffect } from "./effects";
import { composeLayers, type SceneLayers } from "./SceneLayer";
import { useLite } from "./lite";
import { useTipsy } from "./tipsy";
import { useReducedMotion } from "./useScrollProgress";

/*
 * The drinks act on the scene only: it sways, darkens at the edges, sees double, plays signature effects and goes
 * flat with a hangover, while the dialog, the drawer and the panels around it stay put and sharp. All of it is driven
 * by `data-tipsy`, `--bac` and `data-hangover` on <html> (bar.css), so the level wearing off re-renders nothing.
 */

/** A scene that the drinks get to: wrap the scene, not the HUD, in a positioned box of the scene's size. */
export function TipsyScene({ children, className = "" }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useSignatureEffect(root);
  // every scene sways in the same phase: a close-up laid over the bar (or the bar again once it leaves) carries on from
  // where the other one is, instead of starting from its middle
  const { tier, sober } = useTipsy();
  useLayoutEffect(() => {
    for (const a of root.current?.getAnimations() ?? []) if ((a as CSSAnimation).animationName === "sway") a.startTime = 0;
  }, [tier, sober]);
  return (
    <>
      <div ref={root} className={`tipsy-target absolute inset-0 ${className}`}>
        {children}
      </div>
      {/* beside what sways, not in it: they stay on the screen's edges, so no edge of theirs shows */}
      <div className="tipsy-vignette pointer-events-none absolute inset-0" aria-hidden />
      <div className="hangover-veil pointer-events-none absolute inset-0" aria-hidden />
    </>
  );
}

/** A scene that is one picture, at its own pixel size. */
export type ScenePicture = { src: string; grid: { w: number; h: number } };

async function drawn({ src, grid }: ScenePicture) {
  const im = await loadImage(src);
  const c = document.createElement("canvas");
  c.width = grid.w;
  c.height = grid.h;
  c.getContext("2d")?.drawImage(im, 0, 0);
  return c;
}

const composites = new WeakMap<SceneLayers | ScenePicture, Promise<HTMLCanvasElement>>();
function composite(scene: SceneLayers | ScenePicture) {
  let c = composites.get(scene);
  if (!c) {
    c = "src" in scene ? drawn(scene) : composeLayers(scene);
    composites.set(scene, c);
    c.catch(() => composites.delete(scene));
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
 * Seeing double, over a layered scene or a picture (put it right over its `SceneLayer` or image, in the same box): from tipsy on, a red and
 * a cyan copy a scene pixel to each side (chromatic aberration); from drunk on, a whole copy drifting slowly beside it.
 * Static canvases moved by CSS; nothing under reduced motion or in sober mode.
 */
export const TipsyGhost = memo(function TipsyGhost({ scene }: { scene: SceneLayers | ScenePicture }) {
  const { tier, sober } = useTipsy();
  const reduced = useReducedMotion();
  // three copies of the scene blended over it: not in lite mode
  const lite = useLite();
  const level = sober || reduced || lite ? 0 : tier;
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

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "./useScrollProgress";

/**
 * One pose of a character sprite: the image, and if it blinks, its closed eyes on a transparent canvas of the same
 * size.
 */
export type PoseArt = { src: string; blink?: string };

const FADE_MS = 240;
const BLINK_MS = 130;
// 4x4 Bayer matrix, the order in which a pose's pixels give way to the next one (like `DitherDissolve`)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const images = new Map<string, HTMLImageElement>();
function image(src: string): HTMLImageElement {
  let im = images.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    images.set(src, im);
  }
  return im;
}

/**
 * A character standing in a scene, alive without animation frames: a pose change dithers the old pose out over the new
 * one, and she blinks now and then (the pose's closed-eyes layer). Everything is drawn into one canvas at the sprite's
 * own size, scaled up with `pixelated`: the element never moves or changes, so its pixel grid stays put (a transformed
 * element, or a second image shown over it, made the browser re-raster the sprite on another grid, and she seemed to
 * twitch). There is no breathing: at a non-integer scale some sprite rows are drawn twice, and shifting the picture by
 * one row moves those doubled rows across her face, which reads as the same twitch. Every pose shares one canvas size
 * (`size`), so swapping them never moves her. `className`/`style` place the box; its width follows the canvas' aspect.
 * Under reduced motion poses swap at once and she doesn't blink.
 */
export function PoseSprite({
  poses,
  pose,
  size: [w, h],
  alt,
  className = "",
  style,
}: {
  poses: Record<string, PoseArt>;
  pose: string;
  size: readonly [number, number];
  alt: string;
  className?: string;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const [shown, setShown] = useState(pose);
  const [prev, setPrev] = useState<string | null>(null);
  const [p, setP] = useState(1);
  const [loaded, setLoaded] = useState(0);
  const current = useRef(pose);
  const blinking = useBlink(!reduced);

  // every pose is fetched up front, so the first switch to one doesn't flash an empty box; redraw as they arrive
  useEffect(() => {
    let live = true;
    for (const art of Object.values(poses))
      for (const src of [art.src, art.blink]) {
        if (!src) continue;
        const im = image(src);
        if (!im.complete) im.decode().then(() => live && setLoaded((n) => n + 1), () => {});
      }
    return () => {
      live = false;
    };
  }, [poses]);

  useEffect(() => {
    if (pose === current.current) return;
    const from = current.current;
    current.current = pose;
    setShown(pose);
    if (reduced) return setPrev(null);
    setPrev(from);
    setP(0);
    const start = performance.now();
    let timer = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / FADE_MS);
      setP(t);
      if (t < 1) timer = window.setTimeout(tick, FADE_MS / 16);
      else setPrev(null);
    };
    timer = window.setTimeout(tick, FADE_MS / 16);
    return () => clearTimeout(timer);
  }, [pose, reduced]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const ready = (src?: string) => (src ? image(src) : null);
    const art = poses[shown];
    const base = ready(art?.src);
    ctx.clearRect(0, 0, w, h);
    if (base?.complete) ctx.drawImage(base, 0, 0);
    const old = prev ? ready(poses[prev]?.src) : null;
    if (old?.complete) {
      // the old pose, minus the Bayer cells the new one has already taken
      const s = (scratch.current ??= document.createElement("canvas"));
      s.width = w;
      s.height = h;
      const sc = s.getContext("2d", { willReadFrequently: true })!;
      sc.drawImage(old, 0, 0);
      const data = sc.getImageData(0, 0, w, h);
      const level = Math.round(p * 16);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) if (BAYER[(y & 3) * 4 + (x & 3)] < level) data.data[(y * w + x) * 4 + 3] = 0;
      sc.putImageData(data, 0, 0);
      ctx.drawImage(s, 0, 0);
    } else if (blinking && art?.blink) {
      const eyes = ready(art.blink);
      if (eyes?.complete) ctx.drawImage(eyes, 0, 0);
    }
  }, [poses, shown, prev, p, blinking, loaded, w, h]);

  return (
    <div className={className} style={{ aspectRatio: `${w} / ${h}`, ...style }}>
      <canvas ref={canvas} width={w} height={h} role="img" aria-label={alt} className="pixelated absolute inset-0 h-full w-full" />
    </div>
  );
}

/** True for a moment every few seconds (a blink), now and then twice; never in a hidden tab. */
function useBlink(enabled: boolean): boolean {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (!enabled) return setClosed(false);
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(close, 2500 + Math.random() * 3500);
    };
    const close = (again = Math.random() < 0.2) => {
      if (document.hidden) return wait();
      setClosed(true);
      timer = window.setTimeout(() => {
        setClosed(false);
        if (again) timer = window.setTimeout(() => close(false), 160);
        else wait();
      }, BLINK_MS);
    };
    wait();
    return () => clearTimeout(timer);
  }, [enabled]);
  return closed;
}

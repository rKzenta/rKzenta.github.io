import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "./useScrollProgress";

/**
 * One pose of a character sprite: the image, and if it blinks, its closed eyes on a transparent canvas of the same
 * size.
 */
export type PoseArt = { src: string; blink?: string };

const FADE_MS = 240;
const BLINK_MS = 130;
/** In-breath and out-breath, in ms. */
const BREATH_MS = [1700, 2500];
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
 * one, she blinks now and then (the pose's closed-eyes layer) and breathes (the whole figure about one sprite px up).
 * Each frame is put together at sprite size and scaled up here, nearest neighbour, into a canvas as big as its box in
 * device pixels, which the browser shows 1:1 and never rescales: a breath draws the same scaled picture whole device
 * pixels higher, a rigid shift on one fixed grid. (Letting the browser scale it, every change re-rastered her on
 * another grid at the non-integer scale, through a CSS transform, a second image over the sprite, or a 1.3 px shift,
 * and she seemed to twitch.) Every pose shares one canvas size
 * (`size`), so swapping them never moves her. `className`/`style` place the box; its width follows the canvas' aspect.
 * Under reduced motion poses swap at once and she neither blinks nor breathes; `still` stops the blinks and breaths
 * too (a sprite in a room that isn't on screen).
 */
export function PoseSprite({
  poses,
  pose,
  size: [w, h],
  alt,
  className = "",
  style,
  still = false,
  name,
}: {
  poses: Record<string, PoseArt>;
  pose: string;
  size: readonly [number, number];
  alt: string;
  className?: string;
  style?: CSSProperties;
  still?: boolean;
  /** Who this is, as `data-sprite` on the canvas, for a stylesheet to find. */
  name?: string;
}) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef<HTMLCanvasElement | null>(null);
  const [shown, setShown] = useState(pose);
  const [prev, setPrev] = useState<string | null>(null);
  const [p, setP] = useState(1);
  const [loaded, setLoaded] = useState(0);
  const current = useRef(pose);
  const blinking = useBlink(!reduced && !still);
  const inhaled = useBreath(!reduced && !still);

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

  // The canvas gets whole device pixels: its box rounded, and its CSS size exactly that many device pixels, so the
  // browser shows it 1:1 and never rescales it (a fraction of a pixel of stretch re-rasters it at every change).
  const box = useRef<HTMLDivElement>(null);
  const [dev, setDev] = useState<[number, number, number] | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const dpr = window.devicePixelRatio || 1;
      const cw = Math.round(e.contentRect.width * dpr);
      const ch = Math.round(e.contentRect.height * dpr);
      if (cw && ch) setDev((d) => (d && d[0] === cw && d[1] === ch && d[2] === dpr ? d : [cw, ch, dpr]));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !dev) return;
    // the frame at sprite size: the pose, then the old pose dithering out or the closed eyes
    const f = (frame.current ??= document.createElement("canvas"));
    f.width = w;
    f.height = h;
    const fc = f.getContext("2d", { willReadFrequently: true })!;
    const ready = (src?: string) => (src ? image(src) : null);
    const art = poses[shown];
    const base = ready(art?.src);
    if (base?.complete) fc.drawImage(base, 0, 0);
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
      fc.drawImage(s, 0, 0);
    } else if (blinking && art?.blink) {
      const eyes = ready(art.blink);
      if (eyes?.complete) fc.drawImage(eyes, 0, 0);
    }
    // scaled up here, nearest neighbour, into device pixels; a breath draws the same picture whole device pixels higher
    const [cw, ch] = dev;
    if (el.width !== cw || el.height !== ch) {
      el.width = cw;
      el.height = ch;
    }
    const lift = inhaled ? Math.max(1, Math.round(ch / h)) : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(f, 0, -lift, cw, ch);
  }, [poses, shown, prev, p, blinking, inhaled, loaded, dev, w, h]);

  return (
    <div ref={box} className={className} style={{ aspectRatio: `${w} / ${h}`, ...style }}>
      <canvas
        ref={canvas}
        data-sprite={name}
        role="img"
        aria-label={alt}
        className="absolute bottom-0 left-0"
        style={dev ? { width: `${dev[0] / dev[2]}px`, height: `${dev[1] / dev[2]}px` } : { width: "100%", height: "100%" }}
      />
    </div>
  );
}

/** True for a moment every few seconds (a blink), now and then twice; never in a hidden tab. */
export function useBlink(enabled: boolean): boolean {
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

/** Breathing: true while she breathes in; never in a hidden tab. */
function useBreath(enabled: boolean): boolean {
  const [inhaled, setInhaled] = useState(false);
  useEffect(() => {
    if (!enabled) return setInhaled(false);
    let timer = 0;
    const step = (now: boolean) => {
      if (!document.hidden) setInhaled(now);
      timer = window.setTimeout(() => step(!now), BREATH_MS[now ? 0 : 1]);
    };
    timer = window.setTimeout(() => step(true), BREATH_MS[1]);
    return () => clearTimeout(timer);
  }, [enabled]);
  return inhaled;
}

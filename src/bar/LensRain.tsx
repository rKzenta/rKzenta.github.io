import { memo, useEffect, useRef } from "react";
import { useReducedMotion } from "./useScrollProgress";

const STEP_MS = 1000 / 30;

/** A drop on the lens: it sits a while, then runs down, leaving a short wet trail. */
type Drop = { x: number; y: number; r: number; wait: number; speed: number; trail: number };

/**
 * Rain on the "camera": drops landing on the screen and sliding down, on a low-res canvas over a positioned parent
 * (each drop a light core with a dark rim, like a lens). Pauses in a hidden tab; one still frame under reduced motion.
 */
export const LensRain = memo(function LensRain({ pixel = 4, count = 26, className = "" }: { pixel?: number; count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let w = 1;
    let h = 1;
    let drops: Drop[] = [];
    let frame = 0;
    let last = 0;

    const spawn = (anywhere: boolean): Drop => ({
      x: Math.floor(Math.random() * w),
      y: anywhere ? Math.floor(Math.random() * h) : Math.floor(Math.random() * h * 0.7),
      r: Math.random() < 0.25 ? 2 : 1,
      wait: Math.floor(Math.random() * (anywhere ? 200 : 90)),
      speed: 0.4 + Math.random() * 1.1,
      trail: 0,
    });

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width / pixel));
      h = Math.max(1, Math.round(r.height / pixel));
      canvas.width = w;
      canvas.height = h;
      drops = Array.from({ length: count }, () => spawn(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const d of drops) {
        const x = Math.round(d.x);
        const y = Math.round(d.y);
        // the trail: a faint wet streak above a moving drop
        ctx.fillStyle = "rgba(200, 220, 255, 0.12)";
        if (d.trail > 0) ctx.fillRect(x, y - d.trail, 1, d.trail);
        // rim, then the bright core a pixel up and left
        ctx.fillStyle = "rgba(8, 4, 20, 0.45)";
        ctx.fillRect(x - d.r, y - d.r + 1, d.r * 2 + 1, d.r * 2);
        ctx.fillStyle = "rgba(220, 235, 255, 0.35)";
        ctx.fillRect(x - d.r + 1, y - d.r, Math.max(1, d.r * 2 - 1), Math.max(1, d.r * 2 - 1));
        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.fillRect(x - d.r + 1, y - d.r, 1, 1);
      }
    };

    const step = (now: number) => {
      frame = document.hidden ? 0 : requestAnimationFrame(step);
      if (now - last < STEP_MS - 2) return;
      last = now;
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        if (d.wait > 0) {
          d.wait--;
          continue;
        }
        d.y += d.speed;
        d.x += Math.random() < 0.05 ? (Math.random() < 0.5 ? -1 : 1) : 0;
        d.trail = Math.min(10, d.trail + d.speed);
        if (d.y - d.trail > h) drops[i] = spawn(false);
      }
      draw();
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);
    const onVis = () => {
      if (!document.hidden && !frame && !reduced) frame = requestAnimationFrame(step);
    };
    document.addEventListener("visibilitychange", onVis);
    if (!reduced) frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [pixel, count, reduced]);

  return <canvas ref={ref} aria-hidden className={`pixelated pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
});

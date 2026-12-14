import { useEffect, useId, useRef, useState, type HTMLAttributes, type RefObject } from "react";
import { useReducedMotion } from "../useScrollProgress";
import { SCREEN_H, SCREEN_W } from "./useGameLoop";

const BEZEL = 14; // CSS px of plastic around the glass

/**
 * An arcade CRT around a 160x120 canvas: a rounded bezel, the canvas scaled by a whole number of device pixels per
 * game pixel (`pixelated`), scanlines one per game row, a soft bloom (a drop-shadow of the lit pixels: games leave
 * the background transparent and the glass behind is dark), a 1 px red/blue split (an SVG filter) and a radial
 * vignette for the curve. Under reduced motion the split goes. Fills its parent; the rest of the props go on the
 * glass (pointer handlers for swipes). `bezel={false}` leaves the plastic out, for a screen set into a drawn cabinet.
 */
export function Crt({
  canvasRef,
  className = "",
  bezel = true,
  ...glass
}: { canvasRef: RefObject<HTMLCanvasElement | null>; className?: string; bezel?: boolean } & HTMLAttributes<HTMLDivElement>) {
  const pad = bezel ? BEZEL : 0;
  const reduced = useReducedMotion();
  const filterId = `crt-split-${useId().replace(/:/g, "")}`;
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = (el.clientWidth - pad * 2) * dpr;
      const h = (el.clientHeight - pad * 2) * dpr;
      // whole device pixels per game pixel, then back to CSS px
      setScale(Math.max(1, Math.floor(Math.min(w / SCREEN_W, h / SCREEN_H))) / dpr);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pad]);

  const w = SCREEN_W * scale;
  const h = SCREEN_H * scale;
  const filter = `${reduced ? "" : `url(#${filterId}) `}drop-shadow(0 0 ${Math.max(1, scale * 1.5)}px rgb(170 255 200 / 0.45))`;

  return (
    <div ref={box} className={`flex min-h-0 min-w-0 items-center justify-center ${className}`}>
      {!reduced && (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id={filterId} x="-2%" y="-2%" width="104%" height="104%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feOffset in="r" dx="-1" result="r1" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feOffset in="b" dx="1" result="b1" />
            <feBlend in="r1" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b1" mode="screen" />
          </filter>
        </svg>
      )}
      {scale > 0 && (
        <div
          className="relative shrink-0"
          style={
            bezel
              ? {
                  padding: BEZEL,
                  borderRadius: 18,
                  background: "linear-gradient(160deg, #2a1d36, #140c1d 55%, #0b0610)",
                  boxShadow: "inset 0 2px 0 rgb(255 255 255 / 0.08), inset 0 -3px 0 rgb(0 0 0 / 0.5), 0 10px 30px rgb(0 0 0 / 0.6)",
                }
              : undefined
          }
        >
          <div
            {...glass}
            className="relative overflow-hidden"
            style={{
              width: w,
              height: h,
              borderRadius: Math.round(scale * 6),
              background: "radial-gradient(ellipse at center, #0c1410 0%, #050806 75%)",
              touchAction: "none",
              ...glass.style,
            }}
          >
            <canvas
              ref={canvasRef}
              width={SCREEN_W}
              height={SCREEN_H}
              className="pixelated block"
              style={{ width: w, height: h, filter }}
            />
            {/* scanlines: a dark band in the lower half of every game row */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: "linear-gradient(to bottom, transparent 55%, rgb(0 0 0 / 0.28) 55%)",
                backgroundSize: `100% ${scale}px`,
              }}
            />
            {/* the curve: dark corners and a faint glare */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                borderRadius: "inherit",
                background:
                  "radial-gradient(ellipse 120% 110% at 50% 50%, transparent 55%, rgb(0 0 0 / 0.55) 100%)," +
                  "radial-gradient(ellipse 60% 35% at 30% 12%, rgb(255 255 255 / 0.06), transparent 70%)",
                boxShadow: "inset 0 0 18px rgb(0 0 0 / 0.8)",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

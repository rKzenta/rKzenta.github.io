import { useEffect, useRef, useState } from "react";
import { useBlink } from "../bar/PoseSprite";
import { TipsyGhost, TipsyScene } from "../bar/TipsyScene";
import { useReducedMotion } from "../bar/useScrollProgress";
import { counterArt as art } from "../data/counterArt";

/*
 * The counter from the guest's stool, Vesper behind it: the view the close-up panels share. The art is one picture
 * covering the screen (its files are 2x the scene px and drawn smoothed, unlike the rest of the site: plain nearest
 * neighbour at a non-integer scale looked over-sharpened) with her closed eyes over it when she blinks. The camera has two places:
 * "seat" (her and the counter) and "counter" (tilted down to the counter top, her gloves at the top edge); asked for
 * "counter" it starts at the seat and slides down, or jumps there under reduced motion. The drinks act on the picture
 * (`TipsyScene`), never on the text over it.
 */

export type CounterView = "seat" | "counter";

/** Scene px: the column kept in the middle when the screen is narrower than the picture (her). */
const FOCUS_X = 595;
/** The tilted camera: how much closer, and the scene row at the top of the screen. */
const DOWN = { zoom: 1.5, top: 285 };
/** The tilt starts a little before the view has fully dissolved in, and runs this long (ms). */
const TILT_DELAY = 180;
const TILT_MS = 420;

/** The picture the drinks see double. */
const PICTURE = { src: art.scene, grid: { w: art.w, h: art.h } };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function CounterScene({ view = "seat", items = [] }: {
  view?: CounterView;
  /** Things standing on the counter, in scene px. */
  items?: { src: string; x: number; y: number; w: number; h: number }[];
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [at, setAt] = useState<CounterView>(reduced ? view : "seat");
  const blinking = useBlink(!reduced);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // a beat at the seat first, so the tilt is seen
    const timer = window.setTimeout(() => setAt(view), reduced ? 0 : TILT_DELAY);
    return () => clearTimeout(timer);
  }, [view, reduced]);

  let transform = "";
  if (size) {
    const [w, h] = size;
    const s = Math.max(w / art.w, h / art.h) * (at === "counter" ? DOWN.zoom : 1);
    const x = clamp(w / 2 - FOCUS_X * s, w - art.w * s, 0);
    const y = at === "counter" ? clamp(-DOWN.top * s, h - art.h * s, 0) : 0;
    transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${s})`;
  }

  return (
    <div ref={box} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <TipsyScene className="[&_canvas]:[image-rendering:auto]">
        {size && (
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{ width: art.w, height: art.h, transform, transition: reduced ? undefined : `transform ${TILT_MS}ms ease-in-out` }}
          >
            <img src={art.scene} alt="" draggable={false} className="block h-full w-full" />
            {blinking && (
              <img
                src={art.blink.src}
                alt=""
                draggable={false}
                className="absolute"
                style={{ left: art.blink.x, top: art.blink.y, width: art.blink.w, height: art.blink.h }}
              />
            )}
            <TipsyGhost scene={PICTURE} />
            {items.map((i) => (
              <img
                key={i.src}
                src={i.src}
                alt=""
                draggable={false}
                className="absolute"
                style={{ left: i.x, top: i.y, width: i.w, height: i.h }}
              />
            ))}
          </div>
        )}
      </TipsyScene>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_55%,rgba(5,2,12,0.65))]" />
    </div>
  );
}

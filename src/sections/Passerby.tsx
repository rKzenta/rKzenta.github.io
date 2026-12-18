import { memo, useEffect, useRef } from "react";
import { tintRim } from "../bar/tint";
import { useLite } from "../bar/lite";
import { useReducedMotion } from "../bar/useScrollProgress";
import { crowdArt } from "../data/crowdArt";
import { barBack, street } from "../data/scenes";

/*
 * Someone passing the bar's window now and then: a figure under an umbrella walking along the gallery outside (the
 * street of the intro, `barBack.windowView`), on its wet floor in front of the railing, behind the rain on the glass. One canvas over the window at twice the wall's grid (the 2x sprite rule),
 * stretched by CSS with `pixelated`; it draws only while someone crosses (12 fps), stays clear between, waits while the
 * window is off screen or the tab hidden. The blinds' slats are drawn over the window, so they hide a passer-by too.
 * Nothing under reduced motion.
 */

const { size, art } = crowdArt.walker;
const win = barBack.window;
/** The canvas: the window in sprite px (2x the wall's 512x341 grid). */
const CW = Math.round(((win.right - win.left) / 100) * barBack.grid.w * 2);
const CH = Math.round(((win.bottom - win.top) / 100) * barBack.grid.h * 2);
/** The gallery's floor in the canvas (sprite px): the street's walkway line, the street `windowView.scale` of the
 * window's height and standing on its sill. */
const VIEW = barBack.windowView.scale * CH;
const FLOOR = Math.round(CH - VIEW + (street.floorY / street.grid.h) * VIEW);
/** The umbrella's colour: as drawn (magenta), or moved to cyan or amber. */
const TINTS = [null, "#22d3ee", "#fbbf24"] as const;
const FPS = 12;
/**
 * The walk cycle: four frames (contact, passing, contact, passing), each `FRAME_S` long, so a step is two frames; the
 * figure moves `SPEED` sprite px a second (a stroll: at 96 px a person, about 1.1 m/s, a step of about half a metre),
 * so the feet don't slide.
 */
const FRAMES = [art.step1, art.step2, art.step3, art.step4];
const FRAME_S = 0.26;
const SPEED = 60;
/** The wait between two passers-by, and before the first (ms). */
const WAIT = [25000, 60000];
const FIRST = [4000, 12000];

const between = ([a, b]: readonly number[]) => a + Math.random() * (b - a);

function load(src: string) {
  const im = new Image();
  im.src = src;
  return im.decode().then(() => im);
}

export const Passerby = memo(function Passerby() {
  // nobody walks by in lite mode either
  const still = useReducedMotion();
  const lite = useLite();
  const reduced = still || lite;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (reduced || !el || !ctx) return;
    let alive = true;
    let timer = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const wait = (ms = between(WAIT)) => {
      timer = window.setTimeout(cross, ms);
    };
    const cross = async () => {
      if (!alive) return;
      if (document.hidden || !visible) return wait(5000);
      const tint = TINTS[Math.floor(Math.random() * TINTS.length)];
      let frames: HTMLImageElement[];
      try {
        frames = await Promise.all(FRAMES.map(({ src }) => (tint ? tintRim(src, tint) : Promise.resolve(src)).then(load)));
      } catch {
        return wait();
      }
      if (!alive) return;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const speed = SPEED * (0.85 + Math.random() * 0.3);
      const [w, h] = size;
      const from = dir > 0 ? -w : CW;
      const y = FLOOR - h;
      const start = performance.now();
      const frame = () => {
        if (!alive) return;
        const t = (performance.now() - start) / 1000;
        const x = Math.round(from + dir * speed * t);
        ctx.clearRect(0, 0, CW, CH);
        if (x > CW || x < -w) return wait();
        // the frames carry the walk's bob themselves (the passing frames stand a little taller)
        const step = Math.floor(t / FRAME_S) % FRAMES.length;
        ctx.save();
        if (dir < 0) {
          ctx.translate(x + w, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(frames[step], 0, y);
        } else ctx.drawImage(frames[step], x, y);
        ctx.restore();
        timer = window.setTimeout(frame, 1000 / FPS);
      };
      frame();
    };
    wait(between(FIRST));
    return () => {
      alive = false;
      clearTimeout(timer);
      io.disconnect();
      ctx.clearRect(0, 0, CW, CH);
    };
  }, [reduced]);

  if (reduced) return null;
  // darker than the guests inside: backlit by the city, only the bar's neon catching the rim
  return <canvas ref={canvas} width={CW} height={CH} aria-hidden className="pixelated pointer-events-none absolute inset-0 h-full w-full brightness-[0.8]" />;
});

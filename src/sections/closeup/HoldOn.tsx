import { useEffect, useRef, useState } from "react";
import { useMixer } from "../../bar/audio/useMixer";
import { useTipsy } from "../../bar/tipsy";
import { useReducedMotion } from "../../bar/useScrollProgress";
import { clamp01, lerp } from "./stage";

/*
 * Holding on after the spiked shot: the rim of the glass seen from above, a ring of neon cells with the drink inside,
 * and a cocktail stick going round it, one turn a check. Press while it is on the amber; the pink start of the amber is
 * the sweet spot. Enough hits keep you in, a second miss puts you out; your eyelids show the misses. The drunker you
 * are, the faster the stick, the narrower the amber and the more hits it takes.
 */

/** The ring and the amber show this long before the stick sets off, ms. */
const SHOW = 500;
/** How early or late a press may be and still catch the amber, ms. */
const GRACE = 30;
/** The sweet spot: the first degrees of the amber. */
const SWEET = 14;
/** Reduced motion: the stick jumps by this many degrees, and everything on the ring is aligned to it. */
const STEP = 15;
/** The result stays on screen this long before the next check, ms. */
const PAUSE = 450;
/** The picture's side, its own pixels. */
const SIDE = 120;
const MID = SIDE / 2;

declare global {
  interface Window {
    /** Dev only: the check now running, ms: the stick sets off at `sweepAt`, the amber is `from`..`to` after it. */
    __holdOn?: { sweepAt: number; from: number; to: number; turn: number };
  }
}

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** The glass and its ring for one check, without the stick. Angles in degrees, 0 at the top, clockwise. */
function face(ctx: CanvasRenderingContext2D, start: number, width: number, sweet: number, [light, dark]: [string, string]) {
  const img = ctx.createImageData(SIDE, SIDE);
  const d = img.data;
  const set = (i: number, c: string, a = 255) => d.set([...rgb(c), a], i);
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const dx = x + 0.5 - MID;
      const dy = y + 0.5 - MID;
      const r = Math.hypot(dx, dy);
      const i = (y * SIDE + x) * 4;
      if (r >= 56) continue;
      // the dark glass, its outer edge
      set(i, r >= 54.5 ? "#4a2d66" : "#0a0510", r >= 54.5 ? 255 : 224);
      if (r < 31) {
        // the drink, lighter at its edge, with a glint
        set(i, r >= 29 ? "#4a2d66" : r >= 23 || dy < -r * 0.6 ? light : dark);
        if (r > 17 && r < 21 && dx < -6 && dy < -8) set(i, "#fff4fb");
        continue;
      }
      const a = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      // screen pixels to the nearest gap between the 48 cells
      const cell = (a % 7.5) / 7.5;
      const gap = Math.min(cell, 1 - cell) * ((7.5 * Math.PI) / 180) * r;
      const zone = a >= start && a < start + width;
      const [from, to, colour] = zone && a < start + sweet ? [38, 53, "#ff5fb8"] : zone ? [40, 51, "#fde68a"] : [42, 49, "#4a2d66"];
      if (r >= (from as number) && r < (to as number) && gap > 0.6) set(i, colour as string);
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** The cocktail stick at `angle`: from a short tail through the middle past the rim, a bead on its end. */
function stick(ctx: CanvasRenderingContext2D, angle: number) {
  const a = (angle * Math.PI) / 180;
  const at = (r: number) => [Math.round(MID + Math.sin(a) * r), Math.round(MID - Math.cos(a) * r)];
  for (const [size, colour] of [[4, "#0a0510"], [2, "#e9d5ff"]] as const) {
    ctx.fillStyle = colour;
    for (let r = -10; r <= 54; r += 0.5) {
      const [x, y] = at(r);
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
  const [x, y] = at(54);
  ctx.fillStyle = "#e9d5ff";
  ctx.fillRect(x - 4, y - 2, 8, 4);
  ctx.fillRect(x - 2, y - 4, 4, 8);
  ctx.fillRect(x - 3, y - 3, 6, 6);
  ctx.fillStyle = "#fff4fb";
  ctx.fillRect(x - 2, y - 2, 2, 2);
}

export function HoldOn({
  W,
  H,
  drink,
  over,
  onEnd,
}: {
  W: number;
  H: number;
  /** The shot's colours, light and dark. */
  drink: [string, string];
  /** It is lost: only the eyelids stay. */
  over: boolean;
  onEnd: (won: boolean) => void;
}) {
  const { bac } = useTipsy();
  const { clink, slam, ratchet } = useMixer();
  const reduced = useReducedMotion();
  // read once: it wears off while you play
  const [level] = useState(() => clamp01(bac()));
  const need = level < 0.55 ? 3 : 4;
  const turn = lerp(1600, 1100, level) * (reduced ? 1.5 : 1);
  const wide = lerp(80, 46, level);
  const width = reduced ? Math.ceil(wide / STEP) * STEP : wide;
  const sweet = reduced ? STEP : SWEET;
  // the latest of these for the loop, without restarting it
  const cfg = useRef({ turn, width, sweet, reduced, drink, onEnd });
  cfg.current = { turn, width, sweet, reduced, drink, onEnd };

  const [score, setScore] = useState({ hits: 0, misses: 0 });
  const [note, setNote] = useState("");
  const game = useRef({ phase: "off" as "off" | "show" | "sweep" | "pause" | "done", start: 0, sweepAt: 0, until: 0, angle: 0, hits: 0, misses: 0 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const base = useRef<HTMLCanvasElement | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const lastPress = useRef(-Infinity);

  const angleAt = (t: number) => {
    const a = clamp01(t / cfg.current.turn) * 360;
    return cfg.current.reduced ? Math.min(360 / STEP - 1, Math.floor(a / STEP)) * STEP + STEP / 2 : a;
  };
  const draw = () => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !base.current) return;
    ctx.clearRect(0, 0, SIDE, SIDE);
    ctx.drawImage(base.current, 0, 0);
    stick(ctx, game.current.angle);
  };
  /** A new check: the amber somewhere the one turn reaches all of. */
  const begin = () => {
    const c = game.current;
    const { turn, width, sweet, reduced, drink } = cfg.current;
    let start = 120 + Math.random() * (Math.min(300, 360 - width) - 120);
    if (reduced) start = Math.round(start / STEP) * STEP;
    c.start = start;
    c.sweepAt = performance.now() + SHOW;
    c.phase = "show";
    c.angle = angleAt(0);
    base.current ??= Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
    face(base.current.getContext("2d")!, start, width, sweet, drink);
    if (import.meta.env.DEV) window.__holdOn = { sweepAt: c.sweepAt, from: (start / 360) * turn, to: ((start + width) / 360) * turn, turn };
  };
  const judge = (caught: boolean, dead: boolean) => {
    const c = game.current;
    let line = "Missed.";
    if (caught) {
      c.hits++;
      const back = dead && c.misses > 0;
      if (back) c.misses--;
      line = back ? "Dead centre, a miss taken back." : `Caught, ${need - c.hits} to go.`;
      clink({ vel: dead ? 1 : 0.6 });
    } else {
      c.misses++;
      slam(0.25);
    }
    setScore({ hits: c.hits, misses: c.misses });
    setNote(line);
    if (c.hits >= need || c.misses >= 2) {
      c.phase = "done";
      cfg.current.onEnd(c.hits >= need);
    } else {
      c.phase = "pause";
      c.until = performance.now() + PAUSE;
    }
  };
  /** A press at `at` (the event's own time): judged by where the stick was then, not by the frame on screen. */
  const press = (at: number) => {
    lastPress.current = at;
    const c = game.current;
    const t = at - c.sweepAt;
    if ((c.phase !== "show" && c.phase !== "sweep") || t < 0) return;
    const { turn, width, sweet } = cfg.current;
    const ms = (deg: number) => (deg / 360) * turn;
    const from = ms(c.start);
    c.angle = angleAt(t);
    draw();
    judge(t >= from - GRACE && t <= ms(c.start + width) + GRACE, t >= from && t <= ms(c.start + sweet));
  };
  const tick = () => {
    const c = game.current;
    const now = performance.now();
    if (c.phase === "pause" && now >= c.until) begin();
    if (c.phase === "show" && now >= c.sweepAt) {
      c.phase = "sweep";
      ratchet(0.3);
    }
    if (c.phase === "show" || c.phase === "sweep") {
      c.angle = angleAt(now - c.sweepAt);
      // the turn went by with no press
      if (now - c.sweepAt >= cfg.current.turn + 80) judge(false, false);
    }
    draw();
  };

  // the loop; a hidden page stops it, and the check under way starts again
  useEffect(() => {
    if (over) return;
    let raf = 0;
    const loop = () => {
      tick();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (game.current.phase === "done") return;
      if (document.hidden) {
        game.current.phase = "off";
        return;
      }
      begin();
      raf = requestAnimationFrame(loop);
    };
    document.addEventListener("visibilitychange", start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", start);
    };
  }, [over]);
  useEffect(() => {
    button.current?.focus();
  }, []);

  const lid = score.misses ? "26%" : "0%";
  // the blackout's eyes close on from where yours are (`eyes-close` in bar.css)
  useEffect(() => {
    if (over && !reduced) document.documentElement.style.setProperty("--lids", lid);
  }, [over, reduced, lid]);

  const size = SIDE * Math.max(2, Math.floor(Math.min(W * 0.8, H * 0.46) / SIDE));
  // a phone on its side: the pips and "let go" go beside the ring, not under it
  const short = H < 520 && W > H;
  const top = Math.max(8, short ? Math.round((H - 64 - size) / 2) : Math.min(Math.round(H * 0.42 - size / 2), H - 170 - size));

  return (
    <>
      {!over && (
        <button
          ref={button}
          type="button"
          data-check
          aria-label="Hold on: press when the stick is on the amber"
          className="pointer-events-auto absolute inset-0 cursor-pointer touch-none bg-bg/55 outline-none select-none"
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0) press(e.timeStamp);
          }}
          onKeyDown={(e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            if (!e.repeat) press(e.timeStamp);
          }}
          onKeyUp={(e) => e.key === " " && e.preventDefault()}
          // a click with no press before it: assistive tech
          onClick={(e) => e.detail === 0 && e.timeStamp - lastPress.current > 500 && press(e.timeStamp)}
        />
      )}
      {!reduced &&
        (["top-0", "bottom-0"] as const).map((side) => (
          <div key={side} aria-hidden className={`absolute inset-x-0 ${side} bg-black`} style={{ height: lid, transition: "height 240ms steps(3, end)" }} />
        ))}
      {!over && (
        <>
          <canvas ref={canvas} width={SIDE} height={SIDE} aria-hidden className="pixelated absolute max-w-none" style={{ left: Math.round((W - size) / 2), top, width: size, height: size }} />
          <div aria-hidden className={`absolute flex ${short ? "top-1/2 left-6" : "inset-x-0 justify-center"}`} style={short ? undefined : { top: top + size + 8 }}>
            {/* on a dark slip, to be read over the glasses on the tray */}
            <div className="flex gap-2 rounded bg-bg/90 p-2">
              {Array.from({ length: need }, (_, i) => (
                <span key={i} className={`size-3 border-2 ${i < score.hits ? "border-[#fde68a] bg-[#fde68a]" : "border-[#4a2d66] bg-bg"}`} />
              ))}
              {reduced &&
                [0, 1].map((i) => <span key={`miss${i}`} className={`size-3 rounded-full border-2 ${i === 0 ? "ml-3" : ""} ${i < score.misses ? "border-pink bg-pink" : "border-[#4a2d66] bg-bg"}`} />)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              game.current.phase = "done";
              onEnd(false);
            }}
            className={`pixel-bevel pointer-events-auto absolute cursor-pointer bg-cell px-3 py-2 font-pixel text-xs text-text hover:text-pink ${
              short ? "top-1/2 right-6 -translate-y-1/2" : "bottom-24 left-1/2 -translate-x-1/2"
            }`}
          >
            let go
          </button>
        </>
      )}
      <p className="sr-only" aria-live="polite">
        {note}
      </p>
    </>
  );
}

import { memo, useEffect, useRef, useSyncExternalStore } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { TRAIN } from "../data/trainArt";
import { ACCEL_S, opening, STREET_H, STREET_W, TRAIN_BOX } from "../data/trainPlace";
import { useViewport } from "./Rooms";
import { ticker } from "../bar/ticker";
import { whenScreenGone } from "../ready";
import { CANVAS_H, CANVAS_W, drawTrain, loadTrainArt, TRAIN_FPS } from "./trainDraw";
import { onTrainRun, runX, subscribeTrain, trainState, type Run } from "./trainRuns";

/** The canvas's offset for the train's left edge at `x` (street px), as a share of its own width. */
const shift = (x: number) => `translateX(${(((x - TRAIN.x) / TRAIN_BOX.w) * 100).toFixed(3)}%)`;
/** t², exactly: the train speeding up from standing (and the camera with it). */
export const SPEED_UP = "cubic-bezier(0.333, 0, 0.667, 0.333)";

export function useTrain() {
  return useSyncExternalStore(subscribeTrain, trainState);
}

/**
 * The train on the viaduct, inside the street's mid layer (`view="street"`) or the bar window's copy of it
 * (`"window"`): one canvas drawn once, moved by a Web Animation on the timetable's clock (`trainRuns.ts`), so it runs
 * on the compositor, in step with the opening camera move and with the other view. Before the move it stands out in
 * the dark where the loading screen drew it; under reduced motion it stays where the art had it.
 */
export const Train = memo(function Train({ view }: { view: "street" | "window" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { parked, run, intro } = useTrain();
  const [vw, vh] = useViewport();
  const hold = intro?.phase === "hold";
  const waitAt = hold ? opening(vw, vh).x0 : TRAIN.x;
  const waitRef = useRef(waitAt);
  waitRef.current = waitAt;

  // drawn now and then redrawn at `TRAIN_FPS` (windows, lamps, the reflection's ripples) while it is on screen
  const showing = parked || hold || !!run;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    let loop: ReturnType<typeof ticker> | null = null;
    let io: IntersectionObserver | null = null;
    loadTrainArt().then(async (art) => {
      const ctx = live && el.getContext("2d");
      if (!ctx) return;
      // where the train is now, for the reflection (which belongs to the dark and fades on the street's canal)
      const draw = () => {
        const now = performance.now();
        const { run, intro } = trainState();
        // the bar's name on the board only on the opening run, the one the loading screen showed
        const board = intro || run?.accel ? true : null;
        drawTrain(ctx, art, { board }, now / 1000, run ? runX(run, now - run.start) : waitRef.current);
      };
      draw();
      if (!showing || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // under the loading screen it stays still (the screen draws its own); then on from the screen's last frame
      await whenScreenGone();
      if (!live) return;
      draw();
      loop = ticker(1000 / TRAIN_FPS, draw);
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? loop?.start() : loop?.stop()));
      io.observe(el);
    }, () => {});
    return () => {
      live = false;
      loop?.stop();
      io?.disconnect();
    };
  }, [showing]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !run) return;
    const anim = el.animate(keyframes(run), { duration: run.ms, fill: "both", easing: "linear" });
    // on the timetable's clock: a view that mounts mid-run picks the train up where it is
    anim.startTime = run.start;
    return () => anim.cancel();
  }, [run]);

  return (
    <canvas
      ref={ref}
      width={CANVAS_W}
      height={CANVAS_H}
      data-train={view}
      aria-hidden
      className="pixelated pointer-events-none absolute"
      style={{
        left: `${(TRAIN.x / STREET_W) * 100}%`,
        top: `${(TRAIN.y / STREET_H) * 100}%`,
        width: `${(TRAIN_BOX.w / STREET_W) * 100}%`,
        height: `${(TRAIN_BOX.h / STREET_H) * 100}%`,
        transform: shift(waitAt),
        visibility: parked || hold || run ? "visible" : "hidden",
      }}
    />
  );
});

/** A run as keyframes: speeding up as t² from standing, then steady. */
function keyframes(run: Run): Keyframe[] {
  const end = { transform: shift(runX(run, run.ms)) };
  if (!run.accel) return [{ transform: shift(run.from) }, end];
  const ramp = (ACCEL_S * 1000) / run.ms;
  return [{ transform: shift(run.from), easing: SPEED_UP }, { transform: shift(runX(run, ACCEL_S * 1000)), offset: ramp }, end];
}

/** Rail joints, street px apart; a car's two wheel sets cross each one this far apart (seconds). */
const JOINT = 40;
const BOGIES_S = 0.1;
const HORN_ODDS = 0.35;

/** Each train's sound: far off, panned with it across the street, louder the more of it is in sight. */
export function useTrainSound() {
  const { passBy } = useMixer();
  useEffect(
    () =>
      onTrainRun((run) => {
        const t0 = Math.max(0, performance.now() - run.start);
        const seconds = (run.ms - t0) / 1000;
        if (seconds < 1) return;
        const at = (s: number) => runX(run, t0 + s * 1000);
        const N = 48;
        const pan: number[] = [];
        const level: number[] = [];
        for (let i = 0; i < N; i++) {
          const x = at((i / (N - 1)) * seconds);
          const seen = Math.max(0, Math.min(STREET_W, x + TRAIN.w) - Math.max(0, x)) / TRAIN.w;
          pan.push(Math.max(-0.8, Math.min(0.8, ((x + TRAIN.w / 2) / STREET_W) * 1.6 - 0.8)));
          // the opening run starts out in the dark, where it is all there is to hear
          level.push(run.accel ? Math.max(0.6, 0.15 + 0.85 * seen) : 0.15 + 0.85 * seen);
        }
        // the front wheels over each joint, then the rear ones
        const clacks: number[] = [];
        let next = Math.ceil(at(0) / JOINT) * JOINT;
        for (let s = 0; s < seconds; s += 0.01) {
          if (at(s) < next) continue;
          clacks.push(s, s + BOGIES_S);
          next += JOINT;
        }
        passBy({ seconds, pan, level, clacks, horn: Math.random() < HORN_ODDS ? 2 + Math.random() * 4 : undefined });
      }),
    [passBy],
  );
}

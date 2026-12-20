/*
 * When the train runs, one timetable for the whole page, so the street and the bar's window always agree. Positions
 * are the train's left edge in street px; times are `performance.now()` ms, the document timeline's clock, so the
 * views can start their animations right on it.
 *
 * A page that opens on the street starts with the opening move (`trainPlace.ts`): `holdTrain` (from `boot.ts`, before
 * the app mounts) keeps the camera out in the dark with the train standing on the viaduct, as the loading screen draws
 * it; `departTrain` (once the screen is gone) starts the train and the camera together, and the end of the move is
 * remembered (`openingSeen`). A quick load of someone who has seen it skips it: `skipOpening` puts a train on the
 * street already crossing it, the camera never moves. Otherwise the first train comes
 * by after a while. After each run the next one comes 1-2 minutes later; none starts in a hidden tab, and none at all
 * under reduced motion (the train then stays parked where the art had it).
 */
import { TRAIN } from "../data/trainArt";
import { ACCEL_S, BEAM, layoutViewport, opening, PARALLAX, SPEED, STREET_W, streetBox, type Opening } from "../data/trainPlace";

/** A run that doesn't start on the viaduct comes in from past the left edge and leaves past the right one. */
const FROM = -TRAIN.w - BEAM - 8;
const TO = STREET_W + 8;
const GAP_MS: [number, number] = [60_000, 120_000];
const FIRST_MS: [number, number] = [25_000, 50_000];

export interface Run {
  /** When it starts (ms). */
  start: number;
  from: number;
  /** Starts standing and speeds up. */
  accel: boolean;
  /** Its length in ms. */
  ms: number;
}

/** Where a run's train is `t` ms into it. */
export function runX(run: Run, t: number) {
  const s = Math.max(0, Math.min(run.ms, t)) / 1000;
  if (!run.accel) return run.from + SPEED * s;
  const a = SPEED / ACCEL_S;
  return s < ACCEL_S ? run.from + 0.5 * a * s * s : run.from + (SPEED * ACCEL_S) / 2 + SPEED * (s - ACCEL_S);
}

function makeRun(start: number, from: number, accel: boolean): Run {
  const ramp = accel ? (SPEED * ACCEL_S) / 2 : 0;
  const ms = ((accel ? ACCEL_S : 0) + (TO - from - ramp) / SPEED) * 1000;
  return { start, from, accel, ms };
}

/** The opening move: waiting for the loading screen, or under way since `start` with these numbers. */
export type Intro = { phase: "hold" } | { phase: "run"; start: number; o: Opening } | null;

export interface TrainState {
  /** Parked where the art had it, for good (reduced motion). */
  parked: boolean;
  /** The run on now. */
  run: Run | null;
  intro: Intro;
}

let state: TrainState = { parked: false, run: null, intro: null };
let timer = 0;
let started = false;
const listeners = new Set<() => void>();
const runListeners = new Set<(run: Run) => void>();

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

function set(next: Partial<TrainState>) {
  const fresh = next.run && next.run !== state.run;
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
  if (fresh) runListeners.forEach((fn) => fn(state.run!));
}

function begin(run: Run) {
  set({ run });
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    set({ run: null });
    plan(between(GAP_MS));
  }, run.ms);
}

/** The next train in `ms`; a hidden tab waits until it is seen again. */
function plan(ms: number) {
  clearTimeout(timer);
  timer = window.setTimeout(function due() {
    if (document.hidden) {
      document.addEventListener("visibilitychange", () => (timer = window.setTimeout(due, 3000)), { once: true });
      return;
    }
    begin(makeRun(performance.now(), FROM, false));
  }, ms);
}

function startOnce() {
  if (started) return;
  started = true;
  if (reduced()) set({ parked: true });
  else plan(between(FIRST_MS));
}

/** The page opens on the street: the camera waits out in the dark with the train. Call before the app mounts. */
export function holdTrain() {
  if (reduced()) return;
  started = true;
  set({ intro: { phase: "hold" } });
}

/** The loading screen is gone: the train and the camera set off (the viewport's size fixes the move's numbers). */
export function departTrain(vw: number, vh: number) {
  if (state.intro?.phase !== "hold") return;
  const o = opening(vw, vh);
  const start = performance.now();
  set({ intro: { phase: "run", start, o } });
  begin(makeRun(start, o.x0, true));
  window.setTimeout(() => {
    set({ intro: null });
    try {
      localStorage.setItem(SEEN, "1");
    } catch {
      // storage blocked: `openingSeen` says yes anyway
    }
  }, o.total * 1000);
}

const SEEN = "bar.opening";

/** Whether this browser has watched the opening to its end; with storage blocked, yes (no one waits for it every time). */
export function openingSeen() {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return true;
  }
}

/**
 * A quick load of a visitor who has seen the opening: no camera move, the street in its own shot with a train already
 * crossing it at its cruising speed, its tail just in from the screen's left edge (all of it in view where it fits).
 */
export function skipOpening(vw: number, vh: number) {
  if (reduced()) return;
  started = true;
  const { px, cam } = streetBox(vw, vh);
  const from = Math.round((vw * 0.03 + PARALLAX.mid * cam) / px);
  set({ intro: null });
  begin(makeRun(performance.now(), from, false));
}

if (import.meta.env.DEV) {
  // a train now, to see or hear one: `__train.run()` in the console
  (window as unknown as { __train: object }).__train = {
    run: () => begin(makeRun(performance.now(), FROM, false)),
    // the opening again: `__train.hold()` puts the camera back out in the dark, `__train.go()` sets off
    hold: () => set({ intro: { phase: "hold" }, run: null }),
    go: () => departTrain(...layoutViewport()),
    // the quick load's train: `__train.skip()`
    skip: () => skipOpening(...layoutViewport()),
    state: () => state,
  };
}

export function subscribeTrain(fn: () => void) {
  startOnce();
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export const trainState = () => state;

/** Called at the start of every run (for its sound). */
export function onTrainRun(fn: (run: Run) => void) {
  runListeners.add(fn);
  return () => void runListeners.delete(fn);
}

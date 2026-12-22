import { useEffect, useRef, type PointerEvent } from "react";

/** The arcade's buttons: a d-pad, one action button (A: Space/Enter) and pause. */
export type Button = "up" | "down" | "left" | "right" | "a" | "pause";
export const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** A running game. `update` runs at a fixed 60 Hz, `draw` once per screen frame into the 160x120 canvas. */
export interface Game {
  update(): void;
  draw(): void;
  /** The current score, read by the screen around the game. */
  readonly score: number;
  /** True while a round is on (the kit pauses only then). */
  readonly playing: boolean;
  destroy?(): void;
}

/** What a game file exports; `onEnd(score)` ends a round (the kit then asks for initials and restarts the game). */
export type GameModule = {
  create(ctx: CanvasRenderingContext2D, input: GameInput, onEnd: (score: number) => void): Game;
};

export const SCREEN_W = 160;
export const SCREEN_H = 120;
export const STEP_MS = 1000 / 60;

const KEYS: Record<string, Button> = {
  ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  Space: "a", Enter: "a", NumpadEnter: "a",
  KeyP: "pause",
};

/**
 * Buttons from every source (keys, swipes, the d-pad). `events` lists the presses since the last update in order
 * (a snake turning twice within one tick needs both), `held` what is down right now.
 */
export class GameInput {
  events: Button[] = [];
  held = new Set<Button>();
  press(b: Button) {
    if (!this.held.has(b)) this.events.push(b);
    this.held.add(b);
  }
  release(b: Button) {
    this.held.delete(b);
  }
  /** A press and release at once (a swipe, a tap). */
  tap(b: Button) {
    this.events.push(b);
  }
  pressed(b: Button) {
    return this.events.includes(b);
  }
  /** Called by the loop after each update: the presses have been seen. */
  endStep() {
    this.events.length = 0;
  }
  reset() {
    this.events.length = 0;
    this.held.clear();
  }
}

/** Keyboard on the window while mounted: arrows/WASD, Space/Enter, P. Typing in a field is left alone, and so are Space
 * and Enter on a focused button or link: they press it. */
export function useKeyboard(input: GameInput) {
  useEffect(() => {
    const target = (e: KeyboardEvent) =>
      e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
    const down = (e: KeyboardEvent) => {
      const b = KEYS[e.code];
      if (!b || target(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (b === "a" && e.target instanceof HTMLElement && e.target.closest("button, a")) return;
      e.preventDefault();
      if (!e.repeat) input.press(b);
    };
    const up = (e: KeyboardEvent) => {
      const b = KEYS[e.code];
      if (b) input.release(b);
    };
    const blur = () => input.reset();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [input]);
}

/** Controls inside the swipe area that keep their own taps (the d-pad, links, the close button). */
const OWN_TAPS = "button, a, input, [data-hud]";
/** The larger axis of a swipe must beat the other by this much, so a diagonal flick doesn't pick a random turn... */
const AXIS_LOCK = 1.3;
/** ...unless it has gone this many thresholds: then the larger axis wins. */
const AXIS_GIVE_UP = 3;

/** How far a finger goes before it is a swipe (CSS px): short on a phone, never a twitch. */
const swipeThreshold = () => Math.min(20, Math.max(12, Math.min(innerWidth, innerHeight) * 0.035));

/**
 * Pointer handlers for a swipe area: a swipe is a direction, a tap is A. Spread them on an element with
 * `touch-action: none` (the whole game view on a phone, so a thumb can swipe anywhere). A drag keeps coming after it
 * leaves the element (pointer capture), and a long drag turns again from where the last turn was taken. Presses that
 * start on a control (`OWN_TAPS`) are left to it; with `tapOn`, only a tap inside that element counts as A.
 */
export function swipeHandlers(input: GameInput, tapOn?: () => Element | null) {
  let start: { x: number; y: number; id: number; moved: boolean; tap: boolean } | null = null;
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest(OWN_TAPS)) return;
      const area = tapOn?.();
      const tap = !tapOn || (!!area && e.target instanceof Node && area.contains(e.target));
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, tap };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // the pointer is gone already
      }
    },
    onPointerMove: (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
      const big = Math.max(ax, ay);
      const step = swipeThreshold();
      if (big < step) return;
      if (big < AXIS_LOCK * Math.min(ax, ay) && big < AXIS_GIVE_UP * step) return;
      input.tap(ax > ay ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
      start = { ...start, x: e.clientX, y: e.clientY, moved: true };
    },
    onPointerUp: (e: PointerEvent) => {
      if (start && e.pointerId === start.id && !start.moved && start.tap) input.tap("a");
      start = null;
    },
    onPointerCancel: () => {
      start = null;
    },
  };
}

/**
 * Runs `update` at a fixed 60 Hz and `draw` once per animation frame while mounted. Stops while the tab is hidden
 * (and calls `onHidden`, so a game can pause), and never catches up more than a few steps after a stall.
 */
export function useGameLoop(update: () => void, draw: () => void, onHidden?: () => void) {
  const fns = useRef({ update, draw, onHidden });
  fns.current = { update, draw, onHidden };
  useEffect(() => {
    let frame = 0;
    let last = 0;
    let acc = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!last) last = now;
      acc = Math.min(acc + now - last, STEP_MS * 5);
      last = now;
      while (acc >= STEP_MS) {
        fns.current.update();
        acc -= STEP_MS;
      }
      fns.current.draw();
    };
    const start = () => {
      if (frame || document.hidden) return;
      last = 0;
      acc = STEP_MS; // one step right away, so the first frame isn't empty
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const vis = () => {
      if (document.hidden) {
        stop();
        fns.current.onHidden?.();
      } else start();
    };
    start();
    document.addEventListener("visibilitychange", vis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
}

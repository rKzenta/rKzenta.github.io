import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/*
 * The way into the bar and out of it. The street is walked by scrolling; going in and coming back out play on their own
 * clock, the scroll only starts them. The stage is pinned, so the page is moved to where the transition ends as it
 * begins, and held there until it is over: it can't be left halfway or scrolled past.
 *
 * Positions are in `vh` of the section, not of the window, so a phone's address bar doesn't move them.
 */

export type Phase = "street" | "entering" | "bar" | "leaving";

type Options = {
  /** Where the camera pauses in front of the door. */
  door: number;
  /** Where the page rests while you are in the bar. */
  bar: number;
  /** The section's height. */
  total: number;
  /** A scroll going down that stops past this mark settles on the door. */
  snapFrom: number;
  enterMs: number;
  leaveMs: number;
  /** A panel is open over the bar: nothing takes you out. */
  held: boolean;
  disabled: boolean;
};

/** Past the door by this much goes in, even without the pause. */
const PAST_DOOR = 30;
/** After the pause at the door this much further down is enough. */
const NUDGE = 4;
/** How long the scroll has to hold still to count as stopped, in ms. */
const REST_MS = 140;
/** After a transition the page stays held until the wheel is quiet this long, but no longer than `RELEASE_MAX_MS`. */
const QUIET_MS = 120;
const RELEASE_MAX_MS = 600;
/** The transition's clock moves at most this much per frame. */
const MAX_STEP_MS = 50;

export function useEntrance(ref: RefObject<HTMLElement | null>, options: Options) {
  const opts = useRef(options);
  opts.current = options;
  const [state, setState] = useState<{ phase: Phase; ms: number }>({ phase: "street", ms: 0 });
  const [y, setY] = useState(0);
  const start = useRef(() => {});
  const enter = useCallback(() => start.current(), []);
  const { disabled } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    const root = document.documentElement;
    let phase: Phase = "street";
    let overflow: string | null = null;
    let frame = 0;
    let anim = 0;
    let rest = 0;
    let release = 0;
    let inputAt = 0;
    /** The last wheel or touch was over the drawer or a panel, which scroll on their own. */
    let overPanel = false;
    /** Where the scroll came to rest at the door, if it has. */
    let rested: number | null = null;
    let down = false;

    const measure = () => {
      const vh = el.offsetHeight / opts.current.total;
      const top = el.getBoundingClientRect().top + scrollY;
      return { vh, top, y: (scrollY - top) / vh };
    };
    let { vh: lastVh, y: lastY } = measure();
    const scrollToMark = (mark: number, behavior: ScrollBehavior = "instant") => {
      const m = measure();
      scrollTo({ top: m.top + mark * m.vh, behavior });
    };
    const set = (to: Phase, ms = 0) => {
      phase = to;
      setState({ phase: to, ms });
    };

    const lock = () => {
      clearTimeout(release);
      overflow ??= root.style.overflow;
      root.style.overflow = "hidden";
    };
    const unlock = () => {
      clearTimeout(release);
      if (overflow !== null) root.style.overflow = overflow;
      overflow = null;
    };
    // the rest of the gesture that started the transition would carry the page on from where it was put
    const unlockWhenQuiet = () => {
      const t0 = performance.now();
      const check = () => {
        const now = performance.now();
        if (now - inputAt >= QUIET_MS || now - t0 >= RELEASE_MAX_MS) unlock();
        else release = window.setTimeout(check, 40);
      };
      release = window.setTimeout(check, 40);
    };

    const play = (during: "entering" | "leaving", duration: number) => {
      clearTimeout(rest);
      rested = null;
      lock();
      scrollToMark(during === "entering" ? opts.current.bar : opts.current.door);
      set(during);
      // its own clock, a frame at most MAX_STEP_MS ahead: a stalled frame holds the transition back instead of eating it
      let ms = 0;
      let last = performance.now();
      const tick = () => {
        const now = performance.now();
        ms += Math.min(now - last, MAX_STEP_MS);
        last = now;
        if (ms < duration) {
          set(during, ms);
          anim = requestAnimationFrame(tick);
          return;
        }
        set(during === "entering" ? "bar" : "street");
        if (during === "leaving") {
          lastY = measure().y;
          rested = Math.abs(lastY - opts.current.door) <= 2 ? lastY : null;
          setY(lastY);
        }
        unlockWhenQuiet();
      };
      anim = requestAnimationFrame(tick);
    };
    start.current = () => {
      if (phase === "street") play("entering", opts.current.enterMs);
    };
    /** A link or a restored scroll put the page on the bar: be there at once. */
    const arrive = () => {
      cancelAnimationFrame(anim);
      clearTimeout(rest);
      unlock();
      set("bar");
    };

    // the scroll has stopped on the street
    const settle = () => {
      if (phase !== "street") return;
      const { door, snapFrom } = opts.current;
      const at = measure().y;
      if ((down && at > snapFrom && at < door - 0.5) || at > door + 0.5) scrollToMark(door, "smooth");
      else if (Math.abs(at - door) <= 2) rested = at;
    };

    const update = () => {
      frame = 0;
      const { door, bar, held } = opts.current;
      const m = measure();
      const resized = Math.abs(m.vh - lastVh) > 0.01;
      const prev = lastY;
      lastVh = m.vh;
      lastY = m.y;
      // a new window size moves the marks, not you: stay where you were
      if (resized) {
        if (phase === "bar" || phase === "entering") scrollToMark(bar);
        else if (phase === "leaving" || rested !== null) scrollToMark(door);
        if (phase === "street") setY(measure().y);
        lastY = measure().y;
        return;
      }
      if (m.y !== prev) down = m.y > prev;

      if (phase === "street") {
        setY(m.y);
        if (prev < door + PAST_DOOR && m.y >= bar - 0.5) return arrive();
        if (m.y > door + PAST_DOOR || (rested !== null && m.y > rested + NUDGE)) return start.current();
        if (rested !== null && m.y < rested - NUDGE) rested = null;
        clearTimeout(rest);
        rest = window.setTimeout(settle, REST_MS);
      } else if (phase === "leaving") {
        if (m.y >= bar - 0.5) arrive();
      } else if (phase === "bar") {
        const above = (bar - m.y) * m.vh;
        clearTimeout(rest);
        if (above > Math.min(8 * m.vh, 80)) {
          if (held || overPanel) scrollToMark(bar);
          else play("leaving", opts.current.leaveMs);
        } else if (above > 2) rest = window.setTimeout(() => scrollToMark(bar), REST_MS);
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onPointerInput = (e: Event) => {
      inputAt = performance.now();
      overPanel = e.target instanceof Element && !!e.target.closest("aside, dialog");
    };
    const onKey = () => (overPanel = false);

    const passive = { passive: true, capture: true } as const;
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    addEventListener("wheel", onPointerInput, passive);
    addEventListener("touchstart", onPointerInput, passive);
    addEventListener("touchmove", onPointerInput, passive);
    addEventListener("keydown", onKey, true);

    // loaded already scrolled in
    if (lastY > opts.current.door + PAST_DOOR) {
      scrollToMark(opts.current.bar);
      set("bar");
    } else {
      set("street");
      setY(lastY);
    }

    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("wheel", onPointerInput, passive);
      removeEventListener("touchstart", onPointerInput, passive);
      removeEventListener("touchmove", onPointerInput, passive);
      removeEventListener("keydown", onKey, true);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      clearTimeout(rest);
      unlock();
      start.current = () => {};
    };
  }, [ref, disabled]);

  return { ...state, y, enter };
}

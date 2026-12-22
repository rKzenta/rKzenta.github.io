import { useEffect, useRef, useState, type ReactNode } from "react";
import { ditherStyle } from "../bar/DitherDissolve";
import { NamePlate } from "../bar/NamePlate";
import { Hotspot } from "../bar/Hotspot";
import { LensRain } from "../bar/LensRain";
import { useTipsy } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import { REMARK } from "../data/dialog";
import { bartender } from "../data/profile";
import { street } from "../data/scenes";
import { useHub } from "./BarHub";
import { RetroCrash } from "./RetroCrash";

/*
 * Blacking out: the eyes close, and you wake up outside on the gallery in the rain, in front of the bar's door. You
 * have slept most of it off (`wake`), the bar clock has moved on, and the door is open: she lets you back in. The page
 * does not scroll meanwhile: it is still at the bar, under this. Now and then the bar crashes on the way down
 * (`RetroCrash`), once a tab session at most.
 */

type Phase = "closing" | "crash" | "dark" | "street" | "leaving";
const CLOSE_MS = 900;
const DARK_MS = 1100;
const LEAVE_MS = 700;
const CRASHED = "bar.crash";
/** Shown already, kept here too in case storage is blocked. */
let crashShown = false;

/** Whether this blackout takes the bar down: one in three, until it has happened once (dev: `?crash` forces it). */
function crashes() {
  const forced = import.meta.env.DEV && new URLSearchParams(location.search).has("crash");
  if (!forced) {
    try {
      crashShown ||= sessionStorage.getItem(CRASHED) !== null;
    } catch {
      // storage blocked: once a page load
    }
    if (crashShown || Math.random() >= 1 / 3) return false;
  }
  crashShown = true;
  try {
    sessionStorage.setItem(CRASHED, "1");
  } catch {
    // the same
  }
  return true;
}

export function Outside({ street: renderStreet }: { street: (door: ReactNode) => ReactNode }) {
  const { out, comeBack } = useTipsy();
  const { say } = useHub();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase | null>(null);
  /** This blackout's crash, decided once. */
  const crash = useRef<boolean | null>(null);

  useEffect(() => {
    if (!out) {
      crash.current = null;
      return;
    }
    crash.current ??= crashes();
    setPhase(reduced ? (crash.current ? "crash" : "street") : "closing");
  }, [out]);
  useEffect(() => {
    // the street: the lids the skill check left have done their part
    if (phase === "street") document.documentElement.style.removeProperty("--lids");
    if (phase !== "closing" && phase !== "dark") return;
    const next: Phase = phase === "dark" ? "street" : crash.current ? "crash" : "dark";
    const id = window.setTimeout(() => setPhase(next), phase === "closing" ? CLOSE_MS : DARK_MS);
    return () => clearTimeout(id);
  }, [phase, reduced]);

  // the page stays where it is, under the street
  const shown = phase !== null;
  useEffect(() => {
    if (!shown) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => void (root.style.overflow = before);
  }, [shown]);

  // going back in by keys carries the focus on to the dialog (the street's button goes with the street); after a click
  // it stays off it, so the arrow keys still turn the camera
  const byKey = useRef(false);
  useEffect(() => {
    if (shown || !byKey.current) return;
    byKey.current = false;
    document.querySelector<HTMLElement>('[data-bar-dialog] button[aria-label="Continue"]')?.focus({ preventScroll: true });
  }, [shown]);

  const goIn = () => {
    const done = () => {
      setPhase(null);
      comeBack();
      say(REMARK.backIn);
    };
    if (reduced) return done();
    setPhase("leaving");
    window.setTimeout(done, LEAVE_MS);
  };

  if (!phase) return null;
  return (
    // `detail` 0 is a click from the keyboard
    <div role="dialog" aria-modal="true" aria-label="Outside the bar" onClickCapture={(e) => (byKey.current = e.detail === 0)} className={`fixed inset-0 z-50 overflow-hidden ${phase === "closing" ? "" : "bg-black"}`}>
      {(phase === "street" || phase === "leaving") && <Street render={renderStreet} leaving={phase === "leaving"} onIn={goIn} />}
      {phase === "crash" && <RetroCrash onDone={() => setPhase(reduced ? "street" : "dark")} />}
      {phase === "dark" && (
        <p className="absolute inset-0 flex items-center justify-center font-pixel text-sm text-dim" aria-live="polite">
          …
        </p>
      )}
      {/* the eyelids: closing over the bar, opening on the street */}
      {phase !== "leaving" && phase !== "crash" && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {(["top-0", "bottom-0"] as const).map((side) => (
            <div
              key={side}
              className={`eyelid absolute inset-x-0 ${side} bg-black ${phase === "closing" ? "eyes-close" : phase === "street" ? "eyes-wake" : ""}`}
              style={phase === "dark" ? { height: "50.5%" } : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Street({ render, leaving, onIn }: { render: (door: ReactNode) => ReactNode; leaving: boolean; onIn: () => void }) {
  const reduced = useReducedMotion();
  const { wake, clock } = useTipsy();
  // the time you woke, not the running clock: a live region would be read out again every bar minute
  const [time, setTime] = useState(clock);
  const button = useRef<HTMLButtonElement>(null);
  /** A key went down on the button itself, not one still held from skipping the crash. */
  const pressed = useRef(false);
  const [fade, setFade] = useState(1);

  useEffect(() => {
    wake();
    setTime(clock());
  }, [wake, clock]);
  useEffect(() => button.current?.focus(), []);
  // going in: the street dithers away over the bar
  useEffect(() => {
    if (!leaving) return;
    const t0 = performance.now();
    let f = 0;
    const tick = (t: number) => {
      const k = Math.max(0, 1 - (t - t0) / LEAVE_MS);
      setFade(k);
      if (k > 0) f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [leaving]);

  return (
    <div className="absolute inset-0" style={leaving ? ditherStyle(fade, 6) : undefined}>
      {render(
        <Hotspot
          rect={street.doorRect}
          label="Go back in"
          tag={<NamePlate tone="action" name="▸ go back in" />}
          onClick={onIn}
          live={!leaving}
          className="transition-[filter] duration-300 hover:drop-shadow-[0_0_8px_#ff5fb8]"
        />,
      )}
      <LensRain pixel={4} count={reduced ? 18 : 26} />
      <div className="absolute right-5 bottom-5 left-5 sm:right-7 sm:bottom-7 sm:left-7">
        <div className="pixel-bevel mx-auto max-w-xl bg-[#120a1b]/95 p-4 font-mono text-sm text-text" data-hud>
          <p aria-live="polite">
            You slept it off out on the gallery, in the rain. It's {time} now, and {bartender.name}'s holding the door for you.
          </p>
          <div className="mt-3 flex justify-end">
            <button
              ref={button}
              type="button"
              onClick={onIn}
              // a held key is not a press: not its repeats (Enter), not its release (Space)
              onKeyDown={(e) => (e.repeat ? e.preventDefault() : (pressed.current = true))}
              onKeyUp={(e) => e.key === " " && !pressed.current && e.preventDefault()}
              disabled={leaving}
              className="pixel-bevel cursor-pointer bg-pink px-3 py-2 font-pixel text-xs text-bg hover:bg-hot"
            >
              ▸ go back in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

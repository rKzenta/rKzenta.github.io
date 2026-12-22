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

/*
 * Blacking out: the eyes close, and you wake up outside on the gallery in the rain, in front of the bar's door. You
 * have slept most of it off (`wake`), the bar clock has moved on, and the door is open: she lets you back in. The page
 * does not scroll meanwhile: it is still at the bar, under this.
 */

type Phase = "closing" | "dark" | "street" | "leaving";
const CLOSE_MS = 900;
const DARK_MS = 1100;
const LEAVE_MS = 700;

export function Outside({ street: renderStreet }: { street: (door: ReactNode) => ReactNode }) {
  const { out, comeBack } = useTipsy();
  const { say } = useHub();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase | null>(null);

  useEffect(() => {
    if (!out) return;
    if (reduced) return setPhase("street");
    setPhase("closing");
    const a = window.setTimeout(() => setPhase("dark"), CLOSE_MS);
    const b = window.setTimeout(() => setPhase("street"), CLOSE_MS + DARK_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [out, reduced]);

  // the page stays where it is, under the street
  const shown = phase !== null;
  useEffect(() => {
    if (!shown) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => void (root.style.overflow = before);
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
    <div role="dialog" aria-modal="true" aria-label="Outside the bar" className={`fixed inset-0 z-50 overflow-hidden ${phase === "closing" ? "" : "bg-black"}`}>
      {(phase === "street" || phase === "leaving") && <Street render={renderStreet} leaving={phase === "leaving"} onIn={goIn} />}
      {phase === "dark" && (
        <p className="absolute inset-0 flex items-center justify-center font-pixel text-sm text-dim" aria-live="polite">
          …
        </p>
      )}
      {/* the eyelids: closing over the bar, opening on the street */}
      {phase !== "leaving" && (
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

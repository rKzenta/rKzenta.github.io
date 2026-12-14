import { useEffect, useRef, useState, type ReactNode } from "react";
import { ditherStyle } from "../bar/DitherDissolve";
import { Hotspot } from "../bar/Hotspot";
import { LensRain } from "../bar/LensRain";
import { DOOR_BAC, useBac, useTipsy } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import { REMARK } from "../data/dialog";
import { bartender } from "../data/profile";
import { street } from "../data/scenes";
import { useHub } from "./BarHub";

/*
 * Blacking out: the eyes close, and you wake up outside on the gallery in the rain, in front of the bar's door. The
 * drinks wear off fast out here; the door opens once the level is under `DOOR_BAC`, and she lets you back in. The page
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
  const bac = useBac(0.01);
  const [start] = useState(() => Math.max(bac, DOOR_BAC + 0.01));
  const open = bac < DOOR_BAC;
  const [knocked, setKnocked] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const [fade, setFade] = useState(1);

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

  const tryDoor = () => {
    if (open) onIn();
    else setKnocked(true);
  };
  const clearing = Math.min(1, Math.max(0, (start - bac) / (start - DOOR_BAC)));
  const cells = 10;
  const line = open
    ? `The lock clicks. ${bartender.name}'s holding the door for you.`
    : knocked
      ? `Locked. Through the glass ${bartender.name} taps her wrist: give it a minute.`
      : "You wake up outside, on the gallery. The rain's cold. Your head's clearing.";

  return (
    <div className="absolute inset-0" style={leaving ? ditherStyle(fade, 6) : undefined}>
      {render(
        <Hotspot
          rect={street.doorRect}
          label={open ? "Go back in" : "The bar's door: locked"}
          tag={
            <span className={`pixel-bevel block bg-cell px-2 py-1 font-pixel text-[10px] ${open ? "text-hot" : "text-dim"}`}>
              ▸ {open ? "go back in" : "locked"}
            </span>
          }
          onClick={tryDoor}
          live={!leaving}
          className={`transition-[filter] duration-300 ${open ? "hover:drop-shadow-[0_0_8px_#ff5fb8]" : "hover:brightness-125"}`}
        />,
      )}
      <LensRain pixel={4} count={reduced ? 18 : 26} />
      <div className="absolute right-5 bottom-5 left-5 sm:right-7 sm:bottom-7 sm:left-7">
        <div className="pixel-bevel mx-auto max-w-xl bg-[#120a1b]/95 p-4 font-mono text-sm text-text" data-hud>
          <p aria-live="polite">{line}</p>
          <div className="mt-3 flex items-center gap-3">
            <span className="font-pixel text-[10px] text-dim">head clearing</span>
            <span className="flex gap-0.5" role="meter" aria-label="Head clearing" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clearing * 100)}>
              {Array.from({ length: cells }, (_, i) => (
                <span key={i} className={`h-2 w-3 ${i < Math.round(clearing * cells) ? "bg-pink" : "bg-edge"}`} />
              ))}
            </span>
            <button
              ref={button}
              type="button"
              onClick={tryDoor}
              disabled={leaving}
              className={`pixel-bevel ml-auto cursor-pointer px-3 py-2 font-pixel text-xs ${open ? "bg-pink text-bg hover:bg-hot" : "bg-cell text-dim hover:text-text"}`}
            >
              {open ? "▸ go back in" : "▸ try the door"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

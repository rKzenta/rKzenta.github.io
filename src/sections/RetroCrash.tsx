import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../bar/useScrollProgress";
import { profile } from "../data/profile";

/*
 * Sometimes a blackout takes the whole bar down with you: a crash screen of the bar's own, then a boot log about it.
 * Single cuts, nothing flashes; any key or press skips. Reduced motion: the first screen alone, held still.
 */

const BLUE_MS = 1100;
const BOOT_MS = 1400;
const STILL_MS = 1500;
const BOOT = ["counter ......... ok", "ice ............. ok", "coat ............ found", "legs ............ not found", "booting from: gallery"];

export function RetroCrash({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [boot, setBoot] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const gone = useRef(false);
  const finish = () => {
    if (gone.current) return;
    gone.current = true;
    done.current();
  };

  useEffect(() => {
    const timers = reduced
      ? [window.setTimeout(finish, STILL_MS)]
      : [window.setTimeout(() => setBoot(true), BLUE_MS), window.setTimeout(finish, BLUE_MS + BOOT_MS)];
    return () => timers.forEach(clearTimeout);
  }, [reduced]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      e.preventDefault();
      finish();
    };
    const press = () => {
      // the click that ends this press must not land on what comes next ("go back in")
      const swallow = (e: Event) => e.stopPropagation();
      addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => removeEventListener("click", swallow, { capture: true }), 500);
      finish();
    };
    addEventListener("keydown", key);
    addEventListener("pointerdown", press);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", press);
    };
  }, []);

  return (
    <div
      role="img"
      aria-label="The bar crashes: the guest has stopped responding to the counter"
      className={`absolute inset-0 flex items-center justify-center p-6 font-mono text-sm ${boot ? "bg-black text-dim" : "bg-[#24136b] text-[#e9e4ff]"}`}
    >
      {boot ? (
        <div className="absolute top-6 left-6 space-y-2">
          <p className="text-text">{profile.handle}'s bar</p>
          {BOOT.map((line) => (
            <p key={line} className="whitespace-pre">
              {line}
            </p>
          ))}
        </div>
      ) : (
        <div className="max-w-md space-y-4">
          <p className="font-pixel text-base">BARTENDER.SYS</p>
          <p>The guest has stopped responding to the counter.</p>
          <p>
            reason: TOO_MANY_ROUNDS
            <br />
            glass: 0x00 (empty)
          </p>
        </div>
      )}
    </div>
  );
}

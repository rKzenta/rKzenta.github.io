import { useEffect, useState, type ReactNode } from "react";
import type { Button, GameInput } from "./useGameLoop";

/** True on touch screens (a coarse pointer), where the d-pad shows. */
export function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => matchMedia("(pointer: coarse)").matches);
  useEffect(() => {
    const mq = matchMedia("(pointer: coarse)");
    const on = () => setCoarse(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return coarse;
}

function Key({ input, b, label, children, className = "" }: { input: GameInput; b: Button; label: string; children: ReactNode; className?: string }) {
  const up = () => input.release(b);
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        input.press(b);
      }}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      className={`pixel-bevel flex cursor-pointer select-none items-center justify-center bg-cell font-pixel text-text active:bg-edge active:text-hot ${className}`}
      style={{ touchAction: "none" }}
    >
      {children}
    </button>
  );
}

/** An on-screen pixel d-pad with A and pause, for touch screens. */
export function DPad({ input, className = "" }: { input: GameInput; className?: string }) {
  const cell = "h-12 w-12 text-lg";
  return (
    <div className={`flex items-center justify-between gap-6 ${className}`} data-hud>
      <div className="grid grid-cols-3 grid-rows-3">
        <Key input={input} b="up" label="Up" className={`${cell} col-start-2`}>▲</Key>
        <Key input={input} b="left" label="Left" className={`${cell} col-start-1 row-start-2`}>◀</Key>
        <Key input={input} b="right" label="Right" className={`${cell} col-start-3 row-start-2`}>▶</Key>
        <Key input={input} b="down" label="Down" className={`${cell} col-start-2 row-start-3`}>▼</Key>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Key input={input} b="a" label="A: start, confirm" className="h-16 w-16 rounded-full text-xl text-pink">A</Key>
        <Key input={input} b="pause" label="Pause" className="h-8 w-16 text-xs">pause</Key>
      </div>
    </div>
  );
}

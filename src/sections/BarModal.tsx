import { useEffect, useRef, useState, type ReactNode } from "react";
import { ditherStyle } from "../bar/DitherDissolve";
import { useReducedMotion } from "../bar/useScrollProgress";

/** How long a panel that is another view of the bar takes to dissolve in (and out), in ms. */
export const ARRIVE_MS = 260;

/**
 * A modal over the bar scene: a native `<dialog>` (focus trap, Esc closes it, the top layer keeps it out of the tipsy
 * sway), closed by its ✕, a click on the backdrop or Esc. Nothing in it animates, so it works the same under reduced
 * motion. The content is mounted only while it is open, so its state starts fresh each time. `full` makes it a whole
 * screen with no box of its own: the content draws its own room (the counter top, the chalkboard). `clear` leaves it
 * transparent, for a content that is the bar itself seen close up; `onLeave` takes the user's ways out (✕, Esc) in
 * place of `onClose`, for a content that plays its own exit and closes the panel when it is done.
 */
export function BarModal({
  open,
  onClose,
  labelledBy,
  className = "w-[min(92vw,560px)]",
  full = false,
  arrive = false,
  clear = false,
  onLeave,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Id of the heading inside the content. */
  labelledBy: string;
  className?: string;
  full?: boolean;
  /** The panel is another view of the bar: the bar dissolves into it and back. */
  arrive?: boolean;
  clear?: boolean;
  onLeave?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const leave = onLeave ?? onClose;
  // where the pointer went down: a drag that ends on the backdrop sends its click to the dialog too
  const pressed = useRef<EventTarget | null>(null);

  // how far the panel has arrived, 0..1; it stays mounted while it leaves
  const reduced = useReducedMotion();
  const [p, setP] = useState(0);
  const at = useRef(0);
  const ms = arrive && !reduced ? ARRIVE_MS : 0;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    const to = open ? 1 : 0;
    const from = at.current;
    const start = performance.now();
    let timer = 0;
    const tick = () => {
      const t = ms ? Math.min(1, (performance.now() - start) / ms) : 1;
      at.current = from + (to - from) * t;
      setP(at.current);
      if (t < 1) timer = window.setTimeout(tick, ms / 16);
      else if (!open && d.open) d.close();
    };
    if (d.open) tick();
    // shut past us (a second Esc, Android Back): nothing to dissolve, the content goes now
    else if (!open) setP((at.current = 0));
    return () => clearTimeout(timer);
  }, [open, ms]);

  // not fully hidden at the start: the focus has to be able to land inside
  const style = ms > 0 && p < 1 ? ditherStyle(Math.max(p, 1 / 16), 4) : undefined;
  const shown = open || p > 0;

  return (
    <dialog
      ref={ref}
      // fired by Esc and by `close()`; only report it while the owner still thinks the modal is open
      onClose={() => open && close.current()}
      onPointerDown={(e) => (pressed.current = e.target)}
      onClick={(e) => e.target === ref.current && pressed.current === ref.current && leave()}
      // Esc: let the owner close it, so it can leave with its transition
      onCancel={(e) => {
        if (!arrive && !onLeave) return;
        e.preventDefault();
        leave();
      }}
      className={
        full
          ? `m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden p-0 text-text ${arrive || clear ? "bg-transparent backdrop:bg-transparent" : "bg-bg backdrop:bg-[#05030a]"}`
          : `m-auto max-h-[92vh] overflow-visible bg-transparent p-0 text-text backdrop:bg-[#05030a]/80 backdrop:backdrop-blur-sm ${className}`
      }
      aria-labelledby={labelledBy}
    >
      {shown && (
        <div className={full ? `relative h-full w-full ${clear ? "" : "bg-bg"}` : "neon-box scanlines relative max-h-[92vh] overflow-y-auto rounded-xl bg-bg"} style={style}>
          <button
            type="button"
            onClick={leave}
            className={`absolute z-10 grid cursor-pointer place-items-center border-edge-2 bg-bg/80 font-mono text-dim hover:text-pink ${
              full ? "pixel-bevel top-4 right-4 size-10 border-0 bg-cell text-text" : "top-3 right-3 size-8 rounded-full border"
            }`}
            aria-label="Close"
          >
            ✕
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}

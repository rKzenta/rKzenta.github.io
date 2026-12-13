import { useEffect, useRef, type ReactNode } from "react";

/**
 * A modal over the bar scene: a native `<dialog>` (focus trap, Esc closes it, the top layer keeps it out of the tipsy
 * sway), closed by its ✕, a click on the backdrop or Esc. Nothing in it animates, so it works the same under reduced
 * motion. The content is mounted only while it is open, so its state starts fresh each time.
 */
export function BarModal({
  open,
  onClose,
  labelledBy,
  className = "w-[min(92vw,560px)]",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Id of the heading inside the content. */
  labelledBy: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // fired by Esc and by `close()`; only report it while the owner still thinks the modal is open
      onClose={() => open && close.current()}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[92vh] overflow-visible bg-transparent p-0 text-text backdrop:bg-[#05030a]/80 backdrop:backdrop-blur-sm ${className}`}
      aria-labelledby={labelledBy}
    >
      {open && (
        <div className="neon-box scanlines relative max-h-[92vh] overflow-y-auto rounded-xl bg-bg">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 grid size-8 cursor-pointer place-items-center rounded-full border border-edge-2 bg-bg/80 font-mono text-dim hover:text-pink"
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

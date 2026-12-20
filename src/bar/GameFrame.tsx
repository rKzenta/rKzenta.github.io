import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * A full-screen pixel HUD over a scene, in the spirit of PC-98 adventure screens: a chunky bevel inset around the
 * viewport, the dialog box at the bottom and a panel in a drawer behind a "▸ bar" button (the scene itself is the
 * interface, so nothing covers it for good). Our own layout; it does not copy any game's interface. `hud` (0..1)
 * fades the dialog and drawer in and out, `frame` (0..1) the bevel itself. With `onHidden`, a "hide ui" toggle (and the H key) puts the dialog, panel
 * and frame away so the scene can be looked at; `hidden` is the current state, owned by the caller. With
 * `onDialogMode`, the dialog box gets its own ▾ and ✕ on its top edge: `low` slides it down to that edge with the
 * speaker plate (▴ raises it), `closed` takes it away (kept mounted, so the caller can bring it back with what it says
 * next); `dialogMode` is owned by the caller too.
 */
export type DialogMode = "open" | "low" | "closed";

const BOX_BTN = "pixel-bevel cursor-pointer bg-cell px-2 py-0.5 font-pixel text-xs text-text hover:text-hot";
export function GameFrame({
  scene,
  dialog,
  panel,
  hud = 1,
  frame = 1,
  hidden = false,
  onHidden,
  revealed = false,
  onReveal,
  dialogMode = "open",
  onDialogMode,
  className = "",
  style,
}: {
  scene: ReactNode;
  dialog: ReactNode;
  panel: ReactNode;
  hud?: number;
  frame?: number;
  hidden?: boolean;
  onHidden?: (hidden: boolean) => void;
  /** With `onReveal`, a `?` toggle that shows every hotspot at once (`reveal.ts`); `revealed` is the current state. */
  revealed?: boolean;
  onReveal?: (revealed: boolean) => void;
  dialogMode?: DialogMode;
  onDialogMode?: (mode: DialogMode) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [drawer, setDrawer] = useState(false);
  const live = hud > 0.5;
  const shown = live && !hidden;
  const boxOpen = dialogMode === "open";

  // H toggles the UI while the HUD is up and nothing else wants the key.
  const toggle = useRef<() => void>(() => {});
  toggle.current = () => {
    if (!onHidden || !live) return;
    setDrawer(false);
    onHidden(!hidden);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.toLowerCase() !== "h") return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable], dialog")) return;
      const r = root.current?.getBoundingClientRect();
      if (!r || r.bottom <= 0 || r.top >= innerHeight) return;
      toggle.current();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <div ref={root} className={`absolute inset-0 overflow-hidden ${className}`} style={style}>
      {/* the HUD comes first in the DOM, so Tab reaches the conversation before the room; it is drawn over the scene
          (z-20, the scene isolated under it). The layer itself lets clicks through to the scene; only its boxes take them */}
      <div className="pointer-events-none absolute inset-0 z-20" style={{ opacity: hud }} inert={!live}>
        <div className={`absolute inset-0 transition-opacity duration-300 ${hidden ? "opacity-0" : ""}`} inert={!shown}>
          <div className="absolute right-5 bottom-5 left-5 sm:right-7 sm:bottom-7 sm:left-7">
            {/* low: slid down until only the top edge with the speaker plate is left on screen; closed: all the way out */}
            <div
              data-hud
              className={`relative mx-auto max-w-3xl transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none ${
                dialogMode === "low" ? "translate-y-[calc(100%-1.6rem)]" : dialogMode === "closed" ? "translate-y-[calc(100%+2rem)] opacity-0" : ""
              }`}
            >
              <div className={shown && boxOpen ? "pointer-events-auto" : ""} inert={!boxOpen}>
                {dialog}
              </div>
              {onDialogMode && dialogMode !== "closed" && (
                <div className={`absolute top-0 right-6 z-20 flex gap-1.5 ${shown ? "pointer-events-auto" : ""}`}>
                  {boxOpen ? (
                    <button type="button" onClick={() => onDialogMode("low")} title="Lower the dialog" aria-label="Lower the dialog" className={BOX_BTN}>
                      ▾
                    </button>
                  ) : (
                    <button type="button" onClick={() => onDialogMode("open")} title="Raise the dialog" aria-label="Raise the dialog" className={BOX_BTN}>
                      ▴
                    </button>
                  )}
                  <button type="button" onClick={() => onDialogMode("closed")} title="Close the dialog" aria-label="Close the dialog" className={BOX_BTN}>
                    ✕
                  </button>
                </div>
              )}
            </div>
          </div>

          {drawer && (
            <aside data-hud className={`pixel-bevel absolute top-[4.5rem] right-5 left-5 max-h-[60vh] overflow-y-auto bg-[#120a1b]/95 p-3 sm:right-auto sm:w-[260px] ${shown ? "pointer-events-auto" : ""}`}>
              {panel}
            </aside>
          )}
        </div>

        <div data-hud className={`absolute top-5 left-5 flex gap-2 ${live ? "pointer-events-auto" : ""}`}>
          {!hidden && (
            <button
              type="button"
              onClick={() => setDrawer((v) => !v)}
              aria-expanded={drawer}
              className="pixel-bevel cursor-pointer bg-cell px-3 py-2 font-pixel text-xs text-text hover:text-hot"
            >
              {drawer ? "▾ close" : "▸ bar"}
            </button>
          )}
          {onHidden && (
            <button
              type="button"
              onClick={() => toggle.current()}
              aria-pressed={hidden}
              title="Hide or show the dialog and panel (H)"
              className={`pixel-bevel cursor-pointer px-3 py-2 font-pixel text-xs hover:text-hot ${hidden ? "bg-cell/70 text-dim" : "bg-cell text-text"}`}
            >
              {hidden ? "◑ show ui" : "◐ hide ui"}
            </button>
          )}
          {onReveal && (
            <button
              type="button"
              onClick={() => onReveal(!revealed)}
              aria-pressed={revealed}
              aria-label="Show everything you can click"
              title="Show everything you can click (hold Space)"
              className={`pixel-bevel cursor-pointer px-3 py-2 font-pixel text-xs hover:text-hot ${revealed ? "bg-cell text-hot" : "bg-cell text-text"}`}
            >
              ?
            </button>
          )}
        </div>
      </div>

      <div className="absolute inset-0 isolate">{scene}</div>
      {/* the frame: a bevel inset around the screen, with rivets in the corners; it is there only while the dialog is
          open, the focus on the conversation (lowered, closed or hidden, the scene goes edge to edge) */}
      <div
        data-frame
        className={`pointer-events-none absolute inset-2 z-10 transition-opacity duration-300 motion-reduce:transition-none sm:inset-3 ${hidden || !boxOpen ? "opacity-0!" : ""}`}
        style={{ opacity: (0.35 + 0.65 * hud) * frame }}
        aria-hidden
      >
        <div className="pixel-bevel absolute inset-0 bg-transparent" />
        {["top-1 left-1", "top-1 right-1", "bottom-1 left-1", "bottom-1 right-1"].map((pos) => (
          <span key={pos} className={`absolute ${pos} size-2 bg-edge-2 shadow-[inset_-1px_-1px_0_#120818]`} />
        ))}
      </div>
    </div>
  );
}

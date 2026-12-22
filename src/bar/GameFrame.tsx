import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { behindModal } from "./behindModal";

/**
 * A full-screen pixel HUD over a scene, in the spirit of PC-98 adventure screens: a chunky bevel inset around the
 * viewport, the dialog box at the bottom and a panel in a drawer behind a "▸ bar" button (the scene itself is the
 * interface, so nothing covers it for good). Our own layout; it does not copy any game's interface. `hud` (0..1)
 * fades the dialog and drawer in and out, `frame` (0..1) the bevel itself. With `onHidden`, a "hide ui" toggle (and the H key) puts the dialog, panel
 * and frame away so the scene can be looked at; `hidden` is the current state, owned by the caller. With
 * `onDialogMode`, the dialog box gets its own ▾ and ✕ on its top edge: `low` slides it down to that edge with the
 * speaker plate (▴ raises it), `closed` takes it away (kept mounted, so the caller can bring it back with what it says
 * next); `dialogMode` is owned by the caller too. An open box is also closed by a click on the scene that hits no
 * control, and by Esc (which closes an open drawer first).
 */
export type DialogMode = "open" | "low" | "closed";

const BOX_BTN =
  "pixel-bevel cursor-pointer bg-cell px-2 py-0.5 font-pixel text-xs text-text hover:text-hot pointer-coarse:min-h-10 pointer-coarse:min-w-10";
export function GameFrame({
  scene,
  dialog,
  panel,
  hud = 1,
  frame = 1,
  hidden = false,
  onHidden,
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

  // Esc closes one layer: the drawer, then the box. Says whether it had one to close.
  const escape = useRef<() => boolean>(() => false);
  escape.current = () => {
    if (!shown) return false;
    if (drawer) setDrawer(false);
    else if (boxOpen && onDialogMode) onDialogMode("closed");
    else return false;
    return true;
  };

  // H toggles the UI while the HUD is up and nothing else wants the key; Esc is taken the same way.
  const toggle = useRef<() => void>(() => {});
  toggle.current = () => {
    if (!onHidden || !live) return;
    setDrawer(false);
    onHidden(!hidden);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const esc = e.key === "Escape";
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (!esc && e.key.toLowerCase() !== "h")) return;
      // someone before us took this Esc (the jukebox popover)
      if (esc && e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable], dialog")) return;
      const el = root.current;
      if (!el || behindModal(el) || el.closest("[inert]")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight) return;
      if (!esc) toggle.current();
      else if (escape.current()) e.preventDefault();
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
                <div className={`absolute top-0 right-6 z-20 flex gap-1.5 pointer-coarse:-top-2 ${shown ? "pointer-events-auto" : ""}`}>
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
        </div>
      </div>

      {/* a click or tap on an empty spot of the scene closes the box; its controls keep their own action */}
      <div
        className="absolute inset-0 isolate"
        onClick={(e) => {
          if (shown && boxOpen && !(e.target as Element).closest("button, a, input, select, textarea")) onDialogMode?.("closed");
        }}
      >
        {scene}
      </div>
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

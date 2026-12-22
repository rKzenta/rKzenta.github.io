import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ditherStyle } from "../bar/DitherDissolve";
import { useReducedMotion } from "../bar/useScrollProgress";
import { ENTRY_VIEW, ROOM_VIEWS, ROOMS, type RoomId } from "../data/rooms";
import { ArcadeWall } from "./Arcade";
import { useHub } from "./BarHub";

/*
 * The camera inside the bar: the rooms stand side by side on one strip, each a wall the size of the bar's back wall,
 * and the camera slides along it. Turning to the next room is a whip-pan (a fast ease-in-out slide with a few frames of
 * horizontal smear, the counter in front moving a little ahead); a pointer resting at a screen edge peeks that way, and
 * an arrow appears to turn. Keys ← → and a swipe turn too. On phones, where a third of a wall fits, each room has views
 * and they run on across rooms. Reduced motion: no slide, a short dither from one room to the other.
 */

/** The back wall covers the screen: 3:2, at least as wide as the screen and as tall. */
export const BW = "max(100vw, 150vh)";
export const BH = `calc(${BW} / 1.5)`;
/** How long a whip-pan takes, in ms (`whip-*` keyframes in `bar.css` run as long). */
const PAN_MS = 450;
/** The outer part of the screen (fraction of its width) where the pointer makes the camera peek. */
const EDGE = 0.08;
const PEEK = "2.5vw";
const LABEL: Record<RoomId, string> = { arcade: "arcade", bar: "bar" };

/** Whether a third of a wall fits (phones): the rooms then have views to look around. */
export const isNarrow = (vw: number, vh: number) => 1.5 * vh > 1.2 * vw;

/** [100vw, 100vh] in px. */
export function useViewport() {
  const read = () => [innerWidth, innerHeight];
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return v;
}

/** The room's place on the strip, the bar at 0 (the arcade is left of it). */
const slot = (r: RoomId) => ROOMS.indexOf(r) - ROOMS.indexOf("bar");
const neighbour = (r: RoomId, d: -1 | 1): RoomId | undefined => ROOMS[ROOMS.indexOf(r) + d];

/** Whether the key came from somewhere that wants arrows for itself: the dialog's replies, a panel, a field. */
function keyTaken(e: KeyboardEvent) {
  const t = e.target;
  return t instanceof Element && !!t.closest("input, textarea, select, [contenteditable], dialog, [data-hud]");
}

/**
 * The rooms. `bar` is the bar wall's content (filling its box); the arcade is drawn here. `live`: the HUD is up, the
 * rooms can be clicked and the camera turned.
 */
export const Rooms = memo(function Rooms({ live, bar }: { live: boolean; bar: ReactNode }) {
  const { view, setView, room, goRoom, panel } = useHub();
  const reduced = useReducedMotion();
  const [vw, vh] = useViewport();
  const narrow = isNarrow(vw, vh);
  const [peek, setPeek] = useState<-1 | 0 | 1>(0);
  // The arcade is put up once you are inside and the page is idle (or at once if it is where you are): drawing its wall
  // takes a slow phone a quarter of a second, which must not land on the way in.
  const [arcadeOn, setArcadeOn] = useState(false);
  useEffect(() => {
    if (arcadeOn) return;
    if (room !== "bar") return setArcadeOn(true);
    if (!live) return;
    const on = () => setArcadeOn(true);
    // Safari before 18.? has no idle callback
    if (typeof requestIdleCallback !== "function") {
      const t = setTimeout(on, 1000);
      return () => clearTimeout(t);
    }
    const id = requestIdleCallback(on, { timeout: 2500 });
    return () => cancelIdleCallback(id);
  }, [arcadeOn, room, live]);
  const fine = typeof matchMedia === "function" && matchMedia("(pointer: fine)").matches;

  // A room change starts a pan from the room shown before (state derived while rendering, so the first frame of the
  // new room already has the pan's timing); it ends after PAN_MS.
  const [shown, setShown] = useState(room);
  const [pan, setPan] = useState<{ dir: number; step: number } | null>(null);
  if (room !== shown) {
    setShown(room);
    setPan({ dir: Math.sign(slot(room) - slot(shown)), step: 0 });
    setPeek(0);
  }
  useEffect(() => {
    if (!pan) return;
    if (!reduced) {
      const t = window.setTimeout(() => setPan(null), PAN_MS);
      return () => clearTimeout(t);
    }
    // reduced motion: the new room comes through a dither in four steps
    if (pan.step >= 4) return setPan(null);
    const t = window.setTimeout(() => setPan({ ...pan, step: pan.step + 1 }), 70);
    return () => clearTimeout(t);
  }, [pan, reduced]);

  const turn = (d: -1 | 1) => {
    const to = neighbour(room, d);
    if (to) goRoom(to, narrow ? ENTRY_VIEW(to, d > 0) : undefined);
  };
  // phones: the views run on into the next room
  const views = ROOM_VIEWS[room];
  const v = Math.min(view, views.length - 1);
  const go = (d: -1 | 1) => {
    const next = v + d;
    if (next >= 0 && next < views.length) setView(next);
    else turn(d);
  };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (!live || panel || e.altKey || e.ctrlKey || e.metaKey || keyTaken(e)) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const d = e.key === "ArrowLeft" ? -1 : 1;
      if (narrow) go(d);
      else turn(d);
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  // Scrolling up from another room turns back to the bar first (the street is only above the bar); the rest of that
  // gesture is held for a moment, so one flick doesn't carry on out of the door.
  const state = useRef({ room, panel });
  state.current = { room, panel };
  useEffect(() => {
    if (!live) return;
    let hold = 0;
    let from: { x: number; y: number } | null = null;
    const away = () => state.current.room !== "bar" || performance.now() < hold;
    const back = () => {
      if (state.current.room === "bar") return;
      goRoom("bar");
      hold = performance.now() + PAN_MS + 300;
    };
    const ours = (t: EventTarget | null) => !(t instanceof Element && t.closest("dialog, aside, input, textarea, select"));
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY >= 0 || state.current.panel || !ours(e.target) || !away()) return;
      e.preventDefault();
      back();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!["ArrowUp", "PageUp", "Home"].includes(e.key) || state.current.panel || keyTaken(e) || !away()) return;
      e.preventDefault();
      back();
    };
    // a swipe that began in a dialog or a field is theirs
    const onStart = (e: TouchEvent) => (from = e.touches.length === 1 && ours(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null);
    const onMove = (e: TouchEvent) => {
      if (!from || state.current.panel || !ours(e.target)) return;
      if (e.touches[0].clientY - from.y > 8 && away()) e.preventDefault();
    };
    const onEnd = (e: TouchEvent) => {
      const start = from;
      from = null;
      if (!start || state.current.panel) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      // more down than across, as the sideways swipe is more across than down
      if (dy > 50 && dy > 1.3 * Math.abs(dx)) back();
    };
    addEventListener("wheel", onWheel, { passive: false });
    addEventListener("keydown", onKey);
    addEventListener("touchstart", onStart, { passive: true });
    addEventListener("touchmove", onMove, { passive: false });
    addEventListener("touchend", onEnd);
    return () => {
      removeEventListener("wheel", onWheel);
      removeEventListener("keydown", onKey);
      removeEventListener("touchstart", onStart);
      removeEventListener("touchmove", onMove);
      removeEventListener("touchend", onEnd);
    };
  }, [live, goRoom]);

  const touch = useRef<{ x: number; y: number } | null>(null);
  // the part of the room's wall the camera centers: on phones the view, else her in the bar and the middle elsewhere
  const focus = narrow || room === "bar" ? views[v] : 50;
  const look = `clamp(calc((100vw - ${BW}) / 2), calc(${BW} * ${(0.5 - focus / 100).toFixed(3)}), calc((${BW} - 100vw) / 2))`;
  const x = `calc(${look} + ${BW} * ${-slot(room)} + ${PEEK} * ${-peek})`;
  const panning = !!pan && !reduced;
  const transition = !live || reduced ? "" : panning ? `translate ${PAN_MS}ms cubic-bezier(0.65,0,0.35,1)` : peek ? "translate 400ms ease-out" : "translate 500ms ease-out";

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-bg [contain:paint]"
      // one finger, and more across than down: not a pinch, not a diagonal
      onTouchStart={(e) => (touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!from || !live) return;
        const dx = e.changedTouches[0].clientX - from.x;
        const dy = e.changedTouches[0].clientY - from.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.3 * Math.abs(dy)) (narrow ? go : turn)(dx < 0 ? 1 : -1);
      }}
      onPointerMove={(e) => {
        if (!live || narrow || !fine || panel || pan || e.pointerType !== "mouse") return;
        const f = e.clientX / innerWidth;
        const want = f < EDGE && neighbour(room, -1) ? -1 : f > 1 - EDGE && neighbour(room, 1) ? 1 : 0;
        if (want !== peek) setPeek(want);
      }}
      onPointerLeave={() => setPeek(0)}
    >
      {/* the smear filters for the middle of a whip-pan */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="whip-s" x="-5%" width="110%">
          <feGaussianBlur stdDeviation="3 0" />
        </filter>
        <filter id="whip-l" x="-5%" width="110%">
          <feGaussianBlur stdDeviation="9 0" />
        </filter>
      </svg>
      {/* the camera a counter close-up moves (`closeup/stage.tsx` writes its transform straight onto it, so nothing here
          re-renders); at rest it has none */}
      <div data-bar-camera className="absolute inset-0 origin-top-left">
        <div
          className={`absolute top-1/2 left-1/2 ${panning ? "whipping" : ""}`}
          data-whipping={panning || undefined}
          style={{ width: BW, height: BH, transform: "translate(-50%, -50%)", translate: `${x} 0`, transition, "--whip-dir": pan?.dir ?? 0 } as CSSProperties}
        >
          {ROOMS.map((r) => (
            <div
              key={r}
              className="absolute top-0 h-full w-full"
              style={{ left: `${slot(r) * 100}%` }}
              inert={r !== room}
              aria-hidden={r !== room}
              {...(r === "bar" ? { "data-bar-wall": "" } : {})}
            >
              {r === "bar" ? bar : arcadeOn && <ArcadeWall live={live && room === "arcade"} />}
            </div>
          ))}
        </div>
      </div>

      {/* reduced motion: the new room through a dither instead of a slide */}
      {pan && reduced && <div className="pointer-events-none absolute inset-0 bg-bg" style={ditherStyle(1 - pan.step / 4, 6)} aria-hidden />}

      {live && (narrow || !fine) && (
        <>
          {(v > 0 || neighbour(room, -1)) && (
            <button type="button" data-hud onClick={() => go(-1)} aria-label="Look left" className="pixel-bevel absolute top-[58%] left-4 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-sm text-text hover:text-hot">
              ◂
            </button>
          )}
          {(v < views.length - 1 || neighbour(room, 1)) && (
            <button type="button" data-hud onClick={() => go(1)} aria-label="Look right" className="pixel-bevel absolute top-[58%] right-4 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-sm text-text hover:text-hot">
              ▸
            </button>
          )}
        </>
      )}
      {live && !narrow && fine &&
        ([-1, 1] as const).map((d) => {
          const to = neighbour(room, d);
          if (!to) return null;
          return (
            <button
              key={d}
              type="button"
              data-hud
              onClick={() => turn(d)}
              onFocus={() => setPeek(d)}
              onBlur={() => setPeek(0)}
              aria-label={`Turn to the ${LABEL[to]}`}
              className={`pixel-bevel absolute top-1/2 -translate-y-1/2 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-xs text-text transition-opacity duration-200 hover:text-hot focus-visible:opacity-100 ${
                d < 0 ? "left-4" : "right-4"
              } ${peek === d ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              {d < 0 ? `◂ ${LABEL[to]}` : `${LABEL[to]} ▸`}
            </button>
          );
        })}
    </div>
  );
});

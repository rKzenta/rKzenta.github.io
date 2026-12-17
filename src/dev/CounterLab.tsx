import { useEffect, useRef, useState } from "react";
import { MixerProvider } from "../bar/audio/useMixer";
import { TipsyProvider } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import { BarHub } from "../sections/BarHub";
import { useViewport } from "../sections/Rooms";
import { CARD_TIME, CardScene, cardStage, EXIT_MS } from "./lab/CardScene";
import { usePointer } from "./lab/closeup";
import { MENU_TIME, MenuScene, menuStage } from "./lab/MenuScene";
import { ShotsScene, shotsStage } from "./lab/ShotsScene";
import { Stage, standing, useTween } from "./lab/stage";
import "./lab/lab.css";

/*
 * Dev only (`?counter` in `npm run dev`), roadmap phase 21: the three close-ups over the live bar, with draft art.
 * 1 card, 2 menu, 3 shots, Esc back, H hides the panel. `?counter=menu` opens a scene at
 * once. Nothing here ships.
 */

type Scene = "card" | "menu" | "shots";
/** How long each scene takes to arrive, in ms. */
const MS: Record<Scene, number> = { card: CARD_TIME, menu: MENU_TIME, shots: 1000 };
const NAMES: Record<Scene, string> = { card: "визитка", menu: "меню", shots: "шоты" };

function Lab() {
  const [W, H] = useViewport();
  const narrow = 1.5 * H > 1.2 * W;
  const reduced = useReducedMotion();
  const [scene, setScene] = useState<Scene | null>(() => {
    const q = new URLSearchParams(location.search).get("counter");
    return q === "card" || q === "menu" || q === "shots" ? q : null;
  });
  const [open, setOpen] = useState(!!scene);
  const [slowly, setSlowly] = useState(false);
  const [panel, setPanel] = useState(true);
  const slow = slowly ? 4 : 1;
  const [skipped, setSkipped] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  // the card and the menu are not wound back on leaving: its clock stops where it was, and a second one takes the scene out
  const [leftAt, setLeftAt] = useState<number | null>(null);
  const walked = useTween(open ? 1 : (leftAt ?? 0), reduced || skipped || !scene ? 0 : MS[scene] * slow);
  const gone = useTween(!open && leftAt !== null ? 1 : 0, reduced || !scene ? 0 : EXIT_MS * slow);
  // the slider runs through both: 0..1 the way in, 1..2 the way out
  const t = held === null ? walked : Math.min(1, held);
  const out = held === null ? gone : Math.max(0, held - 1);

  // closed all the way: the scene leaves
  useEffect(() => {
    if (!open && (leftAt === null ? walked === 0 : gone === 1)) {
      setScene(null);
      setLeftAt(null);
    }
  }, [open, walked, gone, leftAt]);
  // a new way in or out: no longer skipped, no frame held
  useEffect(() => {
    setSkipped(false);
    setHeld(null);
  }, [open]);

  const leave = () => {
    if (!open) return;
    if (scene !== "shots") setLeftAt(walked);
    setOpen(false);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;

  const enter = (s: Scene) => {
    setScene(s);
    setOpen(true);
  };

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.code === "KeyH") setPanel((v) => !v);
      // a bottle's label closes first
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) leaveRef.current();
      const n = ["Digit1", "Digit2", "Digit3"].indexOf(e.code);
      if (n >= 0 && !scene) enter((["card", "menu", "shots"] as const)[n]);
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [scene]);

  const at = { W, H, narrow, t };
  const pointer = usePointer();
  // how the one wall of the lab stands for what is open over it
  const stage =
    scene === "card" ? cardStage(W, H, t, out, pointer)
    : scene === "menu" ? menuStage(W, H, t, out, pointer)
    : scene === "shots" ? shotsStage(W, H, t)
    : { camera: standing(W, H), gone: 0, her: true };
  return (
    // beside the card or the menu: a click while it is on its way skips to it, and once you hold it takes you out
    <div
      className="fixed inset-0 overflow-hidden bg-bg text-text"
      onClick={(e) => {
        if (scene === "shots" || !scene || !open || (e.target as Element).closest("[data-panel], [data-card], [data-menu]")) return;
        if (walked < 1) setSkipped(true);
        else leave();
      }}
    >
      <Stage W={W} H={H} {...stage} />
      {scene === "card" ? (
        <CardScene {...at} out={out} pointer={pointer} />
      ) : scene === "menu" ? (
        <MenuScene W={W} H={H} t={t} out={out} pointer={pointer} slow={slow} order={leave} />
      ) : scene === "shots" ? (
        <ShotsScene {...at} slow={slow} />
      ) : null}

      {panel && (
        <div data-panel className="absolute top-3 left-3 z-20 flex max-w-[94vw] flex-wrap items-center gap-1 rounded border border-edge-2 bg-bg/85 p-2 font-mono text-xs">
          {(Object.keys(NAMES) as Scene[]).map((s, i) => (
            <button key={s} type="button" disabled={!!scene} onClick={() => enter(s)} className={`cursor-pointer rounded border px-2 py-1 disabled:cursor-default ${scene === s ? "border-pink text-pink" : "border-edge-2 text-dim enabled:hover:text-text"}`}>
              {i + 1} {NAMES[s]}
            </button>
          ))}
          <button type="button" disabled={!scene} onClick={leave} className="cursor-pointer rounded bg-pink px-2 py-1 font-pixel text-bg disabled:opacity-40">
            ▸ назад
          </button>
          <button type="button" aria-pressed={slowly} onClick={() => setSlowly(!slowly)} className={`cursor-pointer rounded border px-2 py-1 ${slowly ? "border-amber text-amber" : "border-edge-2 text-dim"}`}>
            медленно ×4
          </button>
          {(scene === "card" || scene === "menu") && (
            <>
              <span className="basis-full" />
              <input type="range" min={0} max={2} step={0.005} value={t + out} onChange={(e) => setHeld(Number(e.target.value))} aria-label="Кадр перехода" className="w-40" />
              <span className="text-dim">{out ? `выход ${Math.round(out * EXIT_MS)}` : Math.round(t * MS[scene])} мс</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function CounterLab() {
  return (
    <MixerProvider>
      <TipsyProvider>
        <BarHub>
          <Lab />
        </BarHub>
      </TipsyProvider>
    </MixerProvider>
  );
}

import { useEffect, useRef, useState } from "react";
import { MixerProvider, useMixer } from "../bar/audio/useMixer";
import { TipsyProvider } from "../bar/tipsy";
import { BarHub } from "../sections/BarHub";
import { useViewport } from "../sections/Rooms";
import { CARD_TIME, CardScene, cardStage, EXIT_MS } from "./lab/CardScene";
import { usePointer, type Pose } from "./lab/closeup";
import { MENU_TIME, MenuScene, menuStage } from "./lab/MenuScene";
import { SHOTS_TIME, ShotsScene, shotsStage } from "./lab/ShotsScene";
import { Stage, standing, useReducedMotion, useTween } from "./lab/stage"; // TEMP-MOTION
import "./lab/lab.css";

/*
 * Dev only (`?counter` in `npm run dev`), roadmap phase 21: the three close-ups over the live bar, with draft art.
 * 1 card, 2 menu, 3 shots, Esc back, H hides the panel. `?counter=menu` opens a scene at
 * once. Nothing here ships.
 */

type Scene = "card" | "menu" | "shots";
/** How long each scene takes to arrive, in ms. */
const MS: Record<Scene, number> = { card: CARD_TIME, menu: MENU_TIME, shots: SHOTS_TIME };
const NAMES: Record<Scene, string> = { card: "визитка", menu: "меню", shots: "шоты" };

function Lab() {
  const [W, H] = useViewport();
  const reduced = useReducedMotion();
  const [scene, setScene] = useState<Scene | null>(() => {
    const q = new URLSearchParams(location.search).get("counter");
    return q === "card" || q === "menu" || q === "shots" ? q : null;
  });
  const [open, setOpen] = useState(!!scene);
  const [slowly, setSlowly] = useState(false);
  const [panel, setPanel] = useState(true);
  const slow = slowly ? 4 : 1;
  const mixer = useMixer();
  // the shots' trial: hold her in one pose
  const [pose, setPose] = useState<Pose | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  // a scene is not wound back on leaving: its clock stops where it was, and a second one takes it out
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
    setLeftAt(walked);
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

  const pointer = usePointer();
  // how the one wall of the lab stands for what is open over it
  const stage =
    scene === "card" ? cardStage(W, H, t, out, pointer)
    : scene === "menu" ? menuStage(W, H, t, out, pointer)
    : scene === "shots" ? shotsStage(W, H, t, out, pointer)
    : { camera: standing(W, H), gone: 0, her: true };
  return (
    // beside what you hold: a click while it is on its way skips to it, and once it is there takes you out (not mid-drink)
    <div
      className="fixed inset-0 overflow-clip bg-bg text-text"
      onClick={(e) => {
        if (!scene || !open || (e.target as Element).closest("[data-panel], [data-card], [data-menu]") || document.querySelector("[data-busy]")) return;
        // the shots: only the bar above the table takes you out, the table and the tray do not
        if (scene === "shots" && walked >= 1 && e.clientY > parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--table-top"))) return;
        if (walked < 1) setSkipped(true);
        else leave();
      }}
    >
      {/* `--look`: the shots tilt your head up to the bar as you drink */}
      <div className="absolute inset-0" style={{ translate: "0 var(--look, 0px)" }}>
      <Stage W={W} H={H} {...stage} />
      {scene === "card" ? (
        <CardScene W={W} H={H} t={t} out={out} pointer={pointer} />
      ) : scene === "menu" ? (
        <MenuScene W={W} H={H} t={t} out={out} pointer={pointer} slow={slow} order={leave} />
      ) : scene === "shots" ? (
        <ShotsScene W={W} H={H} t={t} out={out} pointer={pointer} slow={slow} pose={pose} />
      ) : null}
      </div>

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
          {scene === "shots" &&
            ([null, "lean", "chin", "arms", "cheek"] as const).map((name) => (
              <button key={name ?? "auto"} type="button" aria-pressed={pose === name} onClick={() => setPose(name)} className={`cursor-pointer rounded border px-2 py-1 ${pose === name ? "border-amber text-amber" : "border-edge-2 text-dim"}`}>
                {name ?? "авто"}
              </button>
            ))}
          <button type="button" data-sound-toggle aria-pressed={mixer.on} onClick={mixer.toggle} className={`cursor-pointer rounded border px-2 py-1 ${mixer.on ? "border-amber text-amber" : "border-edge-2 text-dim"}`}>
            звук {mixer.on ? "вкл" : "выкл"}
          </button>
          {mixer.on && (
            <>
              <button type="button" onClick={() => mixer.ratchet(0.9)} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                щелчок
              </button>
              <button type="button" onClick={() => mixer.bang()} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                выстрел
              </button>
              <button type="button" onClick={() => mixer.clink({ vel: 0.8 })} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                звон
              </button>
              <button type="button" onClick={() => mixer.slam(1)} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                удар
              </button>
              <button type="button" onClick={() => mixer.slide(0.6)} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                поднос
              </button>
              <button type="button" onClick={() => mixer.gulp()} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                глоток
              </button>
              <button type="button" onClick={() => mixer.ring(4)} className="cursor-pointer rounded border border-edge-2 px-2 py-1 text-dim hover:text-text">
                писк
              </button>
            </>
          )}
          {scene && (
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

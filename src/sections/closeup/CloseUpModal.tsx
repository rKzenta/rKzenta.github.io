import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { TipsyScene } from "../../bar/TipsyScene";
import { useReducedMotion } from "../../bar/useScrollProgress";
import { MORE } from "../../data/dialog";
import { HOME_VIEW } from "../../data/rooms";
import { useHub } from "../BarHub";
import { BarModal } from "../BarModal";
import { useViewport } from "../Rooms";
import { CARD_TIME, CardScene, cardStage, EXIT_MS } from "./CardScene";
import { CALM_PACE, calmFor, usePointer } from "./closeup";
import { MENU_TIME, MenuScene, menuStage } from "./MenuScene";
import { SHOTS_TIME, ShotsScene, shotsStage } from "./ShotsScene";
import { forgetStanding, measureStanding, Stage, useTween } from "./stage";
import { composeLayers } from "../../bar/SceneLayer";
import { barWall } from "../../data/scenes";
import "./closeup.css";

/*
 * The counter close-ups (roadmap phase 21): the business card, the menu and the shot game, each a panel over the bar
 * that is the bar itself seen close up. The camera starts from the view the bar has, pushes in over the counter, and
 * the scene's own things are drawn over it; leaving plays its own motion and only then closes the panel.
 */

export type CloseUpScene = "card" | "menu" | "shots";

/** How long each scene takes to arrive, in ms. */
const MS: Record<CloseUpScene, number> = { card: CARD_TIME, menu: MENU_TIME, shots: SHOTS_TIME };
/** The heading each dialog is named by (the scene draws it). */
const TITLE: Record<CloseUpScene, string> = { card: "contacts-title", menu: "menu-title", shots: "last-title" };

/** A panel of the hub that is one of the close-ups: `open` while the hub has it open. */
export function CloseUpModal({ scene, open }: { scene: CloseUpScene; open: boolean }) {
  const { closePanel } = useHub();
  // the content registers how it leaves; the ✕ and Esc ask for it
  const leaving = useRef<((then?: () => void) => void) | null>(null);
  return (
    <BarModal open={open} onClose={closePanel} onLeave={() => (leaving.current ? leaving.current() : closePanel())} labelledBy={TITLE[scene]} full clear>
      <CloseUp scene={scene} leaving={leaving} />
    </BarModal>
  );
}

function CloseUp({ scene, leaving }: { scene: CloseUpScene; leaving: MutableRefObject<((then?: () => void) => void) | null> }) {
  const [W, H] = useViewport();
  const reduced = useReducedMotion();
  const hub = useHub();
  const { closePanel, say } = hub;

  // the HUD is put away while a close-up is open (`closeup.css`)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-closeup-open", true);
    return () => document.documentElement.removeAttribute("data-closeup-open");
  }, []);

  // in, in your hands, out: a scene is not wound back on leaving, its clock stops where it was and a second one takes it out
  const [open, setOpen] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [leftAt, setLeftAt] = useState<number | null>(null);
  const after = useRef<(() => void) | null>(null);
  // the room is mounted hidden (the real bar shows through the clear panel) and goes on only once its pictures are
  // decoded; from the arcade the camera turns back to the bar first, which is what is seen close up
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const turned = useRef(hub.room !== "bar");
  useEffect(() => {
    if (turned.current) hub.goRoom("bar", HOME_VIEW);
    let live = true;
    const frames = (n: number) => new Promise<void>((go) => (function tick() { n-- > 0 ? requestAnimationFrame(tick) : go(); })());
    const decoded = () =>
      Promise.all([...(root.current?.querySelectorAll("img") ?? [])].map((im) => im.decode().catch(() => {})))
        .then(() => composeLayers(barWall))
        .then(() => frames(2));
    const wait = turned.current && !reduced ? 520 : 0;
    Promise.all([Promise.race([decoded(), new Promise((go) => setTimeout(go, 400))]), new Promise((go) => setTimeout(go, wait))]).then(() => {
      if (!live) return;
      measureStanding();
      setReady(true);
      setOpen(true);
    });
    return () => {
      live = false;
      forgetStanding();
    };
    // once, as the scene comes
  }, []);
  // the screen changed size: where the bar stands is read again
  const size = useRef([W, H]);
  if (ready && (size.current[0] !== W || size.current[1] !== H)) {
    size.current = [W, H];
    measureStanding();
  }
  // a phone's clocks run a little faster: less time with the whole screen moving
  const pace = calmFor(W, H) ? CALM_PACE : 1;
  const walked = useTween(open ? 1 : (leftAt ?? 0), reduced || skipped ? 0 : MS[scene] * pace);
  const gone = useTween(!open && leftAt !== null ? 1 : 0, reduced ? 0 : EXIT_MS * pace);
  const out = gone;

  const leave = (then?: () => void) => {
    if (!open) return;
    after.current = then ?? null;
    setLeftAt(walked);
    setOpen(false);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  useEffect(() => {
    leaving.current = (then) => leaveRef.current(then);
    return () => void (leaving.current = null);
  }, [leaving]);

  // all the way out: the panel closes and she asks what's next, a line typed only now, when it can be read (or
  // whatever was waiting for the scene to leave, an order, goes on)
  const done = useRef(false);
  useEffect(() => {
    if (open || leftAt === null || gone < 1 || done.current) return;
    done.current = true;
    if (after.current) return after.current();
    closePanel();
    say(MORE);
  }, [open, leftAt, gone, closePanel, say]);

  const pointer = usePointer();
  const stage =
    scene === "card" ? cardStage(W, H, walked, out, pointer)
    : scene === "menu" ? menuStage(W, H, walked, out, pointer)
    : shotsStage(W, H, walked, out, pointer);

  return (
    // beside what you hold: a click while it is on its way skips to it, and once it is there takes you out (not mid-drink)
    <div
      ref={root}
      className="absolute inset-0 overflow-clip text-text"
      style={{ visibility: ready ? undefined : "hidden" }}
      onClick={(e) => {
        if (!open || (e.target as Element).closest("[data-card], [data-menu]") || document.querySelector("[data-busy]")) return;
        // the shots: only the bar above the table takes you out, the table and the tray do not
        if (scene === "shots" && walked >= 1 && e.clientY > parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--table-top"))) return;
        if (walked < 1) setSkipped(true);
        else leave();
      }}
    >
      {/* `--look`: the shots tilt your head up to the bar as you drink */}
      <div className="absolute inset-0" style={{ translate: "0 var(--look, 0px)" }}>
        {/* the drinks act on the whole room, her and the counter too, as they do on the bar this is */}
        <TipsyScene>
          <Stage W={W} H={H} {...stage} live={ready} />
          {scene === "card" ? (
            <CardScene W={W} H={H} t={walked} out={out} pointer={pointer} />
          ) : scene === "menu" ? (
            <MenuScene W={W} H={H} t={walked} out={out} pointer={pointer} order={(slug) => leave(() => hub.order(slug))} />
          ) : (
            <ShotsScene W={W} H={H} t={walked} out={out} pointer={pointer} />
          )}
        </TipsyScene>
      </div>
    </div>
  );
}

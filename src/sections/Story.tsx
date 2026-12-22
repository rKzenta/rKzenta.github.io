import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { ditherStyle } from "../bar/DitherDissolve";
import { setLite, useLite, useLiteSetting } from "../bar/lite";
import { GameFrame } from "../bar/GameFrame";
import { Hotspot } from "../bar/Hotspot";
import { Glow } from "../bar/Glow";
import { Jukebox } from "../bar/Jukebox";
import { NamePlate } from "../bar/NamePlate";
import { NeonSign } from "../bar/NeonSign";
import { PixelRain } from "../bar/PixelRain";
import { PoseSprite } from "../bar/PoseSprite";
import { SceneLayer } from "../bar/SceneLayer";
import { effectOf } from "../bar/effects";
import { TIER_NAMES, useBac, useBarClock, useTipsy } from "../bar/tipsy";
import { TipsyGhost, TipsyScene } from "../bar/TipsyScene";
import { span, useReducedMotion } from "../bar/useScrollProgress";
import { MORE } from "../data/dialog";
import { barReady } from "../ready";
import { bartender, profile } from "../data/profile";
import { POSE_SIZE, poseArt, type PoseName } from "../data/poseArt";
import { barBack, barWall, street } from "../data/scenes";
import { MID_DROP, PARALLAX, STREET_ZOOM } from "../data/trainPlace";
import { CityFog, DarkMid, DarkSkyline, OpeningFade, OpeningShift, OpeningZoom, useEdgeMask, useLayoutViewport, useOpening } from "./Opening";
import { Train, useTrainSound } from "./Train";
import { BackBar, CardHolder, MenuBooklet, WallLights, WindowWall } from "./BackBar";
import { BarHub, poseSprite, useHub } from "./BarHub";
import { BarPanels } from "./BarPanels";
import { BartenderDialog, isFirstVisit } from "./BartenderDialog";
import { CounterTop } from "./CounterTop";
import { Outside } from "./Outside";
import { Passerby } from "./Passerby";
import { Rooms } from "./Rooms";
import { useEntrance } from "./useEntrance";
import { ErrorBoundary } from "../ErrorBoundary";

/*
 * One pinned stage for the opening: the street, then the bar, where the scroll ends. The scroll walks the street; going
 * into the bar and coming back out play by themselves (`useEntrance`). Everything else (projects, skills, contacts, the
 * shot game) opens from inside the bar.
 */

/** Marks on the walk, in `vh` of scroll from the top of the section. */
const T = {
  pan: [13, 170],
  railOut: [64, 99],
  doorIn: [99, 138],
  /** A pause in front of the door before going in; the page snaps here. */
  door: 195,
  /** Where the page rests while you are in the bar: its end. */
  bar: 255,
} as const;
const SECTION_VH = T.bar + 100;
/** A scroll that stops past this while going down settles on the door pause. */
const SNAP_FROM = 137;

/** Going in, in ms: the street dithers into the bar, then the HUD comes up. */
const IN = { dissolve: [0, 400], hud: [300, 500] } as const;
/** Coming out: the HUD goes first, then the street is back. */
const OUT = { hud: [0, 150], dissolve: [100, 500] } as const;

// Street stage: three 3:1 layers, a little taller than the screen (the sky top is cropped), bottom-aligned.
// (the loading screen works the train's place out from the same numbers, `trainPlace.ts`)
const ZOOM = STREET_ZOOM;
const SW = `max(${3 * ZOOM * 100}vh, 100vw)`;
const SH = `calc(${SW} / 3)`;
const G = street.grid;
const pctY = (y: number) => (y / G.h) * 100;

/** Camera offset into the street: from the railing pose to the door pose, each centered, clamped to the stage. */
function camera(t: number) {
  const from = `(${SW} * ${street.railing.x / 100} - 50vw)`;
  const to = `(${SW} * ${street.door.x / 100} - 50vw)`;
  return `clamp(0px, ${from} + (${to} - ${from}) * ${t.toFixed(4)}, ${SW} - 100vw)`;
}

function Layer({ src, x, y = "0px", alt = "", mask, children }: { src: string; x: string; y?: string; alt?: string; mask?: CSSProperties; children?: ReactNode }) {
  return (
    <div className="absolute bottom-0 left-0" style={{ width: SW, height: SH, transform: `translate3d(${x}, ${y}, 0)`, willChange: "transform" }}>
      <img src={src} alt={alt} className="pixelated absolute inset-0 h-full w-full" style={mask} draggable={false} />
      {children}
    </div>
  );
}

function Pose({ src, pose, alt, style }: { src: string; pose: { x: number; feetY: number; height: number }; alt: string; style?: CSSProperties }) {
  return (
    <img
      src={src}
      alt={alt}
      className="pixelated absolute w-auto max-w-none -translate-x-1/2 select-none"
      style={{ left: `${pose.x}%`, bottom: `${100 - pctY(pose.feetY)}%`, height: `${pctY(pose.height)}%`, ...style }}
      draggable={false}
    />
  );
}

/**
 * The street at night: far skyline, the buildings across the canal, the gallery with the bar door. `standalone` is the
 * street as its own view (after a blackout): no poses, no title, no scroll hints; `children` go in the gallery layer
 * (percent of it). `q` is the scroll in `vh` (`T`); `onIn` goes into the bar.
 */
const StreetScene = memo(function StreetScene({ q, standalone = false, onIn, children }: { q: number; standalone?: boolean; onIn?: () => void; children?: ReactNode }) {
  // the stage's own size (CSS 100vh: on a phone not `innerHeight`), which the layers are laid out in
  const [vw, vh] = useLayoutViewport();
  const pan = span(q, ...T.pan);
  const cam = camera(pan);
  // The walkway line in viewport units, for the rain splashes.
  const sh = Math.max(3 * ZOOM * vh, vw) / 3;
  const floor = 1 - ((G.h - street.floorY) / G.h) * (sh / vh);
  const come = span(q, T.pan[1] - 6, T.pan[1] + 13);
  // the opening move out of the dark along the viaduct (`Opening.tsx`): the layers' left edges fade while it runs
  const midMask = useEdgeMask("mid");
  const nearMask = useEdgeMask("near");
  const dark = useOpening() !== null && !standalone;
  return (
    <div data-street={standalone ? undefined : ""} className="absolute inset-0 overflow-hidden bg-[linear-gradient(#05030c,#140a26_60%,#1d0f33)]">
      <OpeningZoom>
      <OpeningShift layer="far">
        <OpeningFade when="slowing">
          <Layer src="/art/street-far.png" x={`calc(-${PARALLAX.far} * ${cam})`} />
        </OpeningFade>
      </OpeningShift>
      {dark && (
        <>
          <DarkSkyline layer="far" cam={cam} sw={SW} sh={SH} />
          <DarkSkyline layer="near" cam={cam} sw={SW} sh={SH} />
        </>
      )}
      <OpeningShift layer="mid">
        <Layer src="/art/street-mid.png" x={`calc(-${PARALLAX.mid} * ${cam})`} y={`${MID_DROP * 100}%`} mask={midMask}>
          {dark && (
            <>
              <DarkMid />
              <CityFog />
            </>
          )}
          <Train view="street" />
          <Glow spots={street.midGlows} />
        </Layer>
      </OpeningShift>
      <OpeningShift layer="near">
      <Layer
        src="/art/street-near.png"
        x={`calc(-${PARALLAX.near} * ${cam})`}
        mask={nearMask}
        alt="A rainy second-floor gallery over a canal in a big city at night; on the right the door of a small bar"
      >
        <Glow spots={street.nearGlows} />
        <div
          className="absolute flex items-center justify-center"
          style={{ left: `${street.sign.x - street.sign.w / 2}%`, top: `${street.sign.y - street.sign.h / 2}%`, width: `${street.sign.w}%`, height: `${street.sign.h}%` }}
        >
          <NeonSign text="rKzenta" px={6} className="h-auto w-[82%]" />
        </div>
        {!standalone && (
          <>
            <Pose
              src="/art/bartender-railing.png"
              pose={street.railing}
              alt={`${bartender.name}, the bartender, in a long coat, leaning on the railing and looking at the city`}
              style={ditherStyle(1 - span(q, ...T.railOut), 3)}
            />
            <Pose src="/art/bartender-street.png" pose={street.door} alt="" style={ditherStyle(span(q, ...T.doorIn), 3)} />
          </>
        )}
        {children}
      </Layer>
      </OpeningShift>
      </OpeningZoom>
      <OpeningFade when="rain" className="pointer-events-none absolute inset-0">
        <PixelRain pixel={3} density={2.4} floor={Math.min(0.98, Math.max(0.5, floor))} />
      </OpeningFade>
      {standalone || (
        <OpeningFade when="end" className="pointer-events-none absolute inset-0">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 bg-[linear-gradient(#05030ce6,#05030c99_60%,transparent)] px-6 pt-6 pb-16 sm:px-12 sm:pt-10"
            style={{ opacity: 1 - span(q, 0, 32) }}
          >
            <p className="font-pixel text-sm text-lilac-2">{profile.name}</p>
            {/* the page's one h1 is the summary's (`SiteSummary`) */}
            <p className="mt-2 font-pixel text-3xl leading-tight neon-text sm:text-5xl">{profile.handle}</p>
            <p className="mt-3 font-mono text-sm text-text sm:text-base">{profile.role}</p>
            <p className="mt-1 font-mono text-xs text-dim">owner of the bar · on GitHub since {profile.since}</p>
            {/* the plain page for those who won't walk in (roadmap phase 11c); clickable only while the block shows */}
            <a
              href="/cv/"
              tabIndex={q < 16 ? 0 : -1}
              className={`mt-3 inline-block font-pixel text-xs text-amber [text-shadow:0_1px_0_#000] hover:text-hot ${q < 16 ? "pointer-events-auto" : "pointer-events-none"}`}
            >
              quick read ▸
            </a>
          </div>
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 font-pixel text-xs text-lilac-2 animate-bob [text-shadow:0_1px_0_#000]"
            style={{ opacity: 1 - span(q, 0, 26) }}
            aria-hidden
          >
            scroll to come in ↓
          </div>
          {onIn && (
            // for a pointer only: keys and screen readers have the door
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={onIn}
              className={`absolute bottom-6 left-1/2 -translate-x-1/2 cursor-pointer font-pixel text-xs text-amber animate-bob [text-shadow:0_1px_0_#000] ${come > 0.5 ? "pointer-events-auto" : "pointer-events-none"}`}
              style={{ opacity: come }}
            >
              ▸ come in ↓
            </button>
          )}
        </OpeningFade>
      )}
    </div>
  );
});

const POSE_ALT: Record<PoseName, string> = {
  idle: `${bartender.name}, the bartender, behind the counter, polishing a glass`,
  talk: `${bartender.name}, the bartender, leaning on the counter, talking to you`,
  shake: `${bartender.name}, the bartender, shaking a cocktail shaker over her shoulder`,
  serve: `${bartender.name}, the bartender, holding out a cocktail to you`,
  reach: `${bartender.name}, the bartender, reaching up to the shelf behind her`,
  pour: `${bartender.name}, the bartender, pouring a cocktail`,
};

/** Her figure behind the counter (percent of the wall), narrower than the sprite's canvas: a click talks to her. */
const HER = { x: barBack.bartender.x - 9, y: 18, w: 18, h: 58 };

/**
 * She stands behind the counter in the pose the hub picks; every pose shares one canvas, so her slot never moves. A
 * hotspot over her figure brings her lines back ("Anything else?"), lighting her up a little while hovered.
 */
const Bartender = memo(function Bartender({ live }: { live: boolean }) {
  const { pose: hubPose, say } = useHub();
  const pose = poseSprite(hubPose);
  return (
    <>
      <Hotspot rect={HER} label="Talk to her" onClick={() => say(MORE)} live={live} className="peer" data-talk-to-her="" />
      <PoseSprite
        poses={poseArt}
        pose={pose}
        size={POSE_SIZE}
        alt={POSE_ALT[pose]}
        name="bartender"
        className="pointer-events-none absolute bottom-[16%] h-[66%] -translate-x-1/2 transition-[filter] duration-150 peer-hover:brightness-125 peer-focus-visible:brightness-125"
        style={{ left: `${barBack.bartender.x}%` }}
      />
    </>
  );
});

/** The street's layers seen through the bar window, all on one grid, the gallery in front. */
const WINDOW_LAYERS = ["/art/street-far.png", "/art/street-mid.png", "/art/street-near.png"];
/** The layers' box in the window: `windowView.scale` of its height on the sill, the left edge at `windowView.x`. */
const WINDOW_STYLE = {
  height: `${barBack.windowView.scale * 100}%`,
  bottom: 0,
  left: `${(-(barBack.windowView.x / street.grid.h) * barBack.windowView.scale * ((barBack.window.bottom - barBack.window.top) / 100) * (barBack.grid.h / barBack.grid.w) / ((barBack.window.right - barBack.window.left) / 100) * 100).toFixed(2)}%`,
};

/**
 * The bar's back wall: the gallery in its window, TV, bartender, counter, and the clickable things on the wall
 * (`BackBar`), filling its room's box on the strip (`Rooms`). `live`: the HUD is up and the room can be clicked.
 */
export const BarWall = memo(function BarWall({ live }: { live: boolean }) {
  const win = barBack.window;
  // up: two frames for the first paint, then an idle moment, so the work its pictures queue on load has run
  useEffect(() => {
    let cancel = () => {};
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        // Safari before 18.? has no idle callback
        if (typeof requestIdleCallback !== "function") {
          const t = setTimeout(barReady, 200);
          cancel = () => clearTimeout(t);
        } else {
          const id = requestIdleCallback(barReady, { timeout: 1500 });
          cancel = () => cancelIdleCallback(id);
        }
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancel();
    };
  }, []);
  return (
    <>
      {/* the gallery outside the window (the street of the intro: its railing, the viaduct, the city), under the back
          wall (its window is transparent); someone walks by on the wet floor now and then */}
      <div
        className="absolute overflow-hidden"
        style={{ left: `${win.left}%`, top: `${win.top}%`, width: `${win.right - win.left}%`, height: `${win.bottom - win.top}%`, background: barBack.windowView.sky }}
      >
        {WINDOW_LAYERS.map((src) => (
          <div key={src} className="absolute aspect-[3/1]" style={WINDOW_STYLE}>
            <img draggable={false} src={src} alt="" className="pixelated absolute inset-0 h-full w-full" />
            {src === "/art/street-mid.png" && <Train view="window" />}
          </div>
        ))}
        <Passerby />
        <PixelRain pixel={3} density={3} />
      </div>
      <SceneLayer
        scene={barWall}
        label="The back wall of a small neon bar: a window with blinds, a jukebox, neon signs, a cabinet of bottles with a lit display shelf of cocktails, a TV and a chalkboard"
        className="absolute inset-0 h-full w-full"
      />
      <WallLights />
      <TipsyGhost scene={barWall} />
      {/* dim the room a little more; the lights below are blended on top, so they still read */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_40%,transparent_35%,rgba(5,2,12,0.5))]" />
      <Glow spots={barBack.glows} />
      {/* in reading order for the keyboard: the wall left to right (window, her, the cabinet, TV and board), then the
          counter left to right (the menu, what she served, the cards) */}
      <WindowWall live={live} />
      <Bartender live={live} />
      <BackBar live={live} />
      {/* the counter is the nearest thing: it runs a little ahead of the wall in a whip-pan */}
      <img draggable={false} src="/art/bar-counter.png" alt="" data-whip-lead className="pixelated pointer-events-none absolute bottom-0 left-0 w-full" />
      <MenuBooklet live={live} />
      <CounterTop live={live} />
      <CardHolder live={live} />
      <div className="scanlines pointer-events-none absolute inset-0" />
    </>
  );
});

/** The bar's own clock (`tipsy.tsx`), not the visitor's. */
function Clock() {
  const [hours, minutes] = useBarClock().split(":");
  return (
    <span>
      {hours}
      <span className="animate-blink">:</span>
      {minutes}
    </span>
  );
}

/** Seconds left until `until` (a `Date.now()` time), ticking while it lasts. */
function useSecondsLeft(until: number | undefined) {
  const left = () => (until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0);
  const [s, setS] = useState(left);
  useEffect(() => {
    setS(left());
    if (!until) return;
    const t = setInterval(() => setS(left()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  return s;
}

/** "your tab": drinks had, how drunk, a meter, the signature effect running, and sober mode. */
function Tab() {
  const { drinks, tier, effect, sober, setSober } = useTipsy();
  const bac = useBac(0.05);
  const fx = effectOf(effect?.id);
  const left = useSecondsLeft(effect?.until);
  const cells = 10;
  return (
    <>
      <div className="flex justify-between">
        <span className="text-dim">your tab</span>
        <span className="text-pink">
          {drinks} drink{drinks === 1 ? "" : "s"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-dim">{TIER_NAMES[tier]}</span>
        <span className="flex gap-px" role="meter" aria-label="How drunk" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, bac) * 100)}>
          {Array.from({ length: cells }, (_, i) => (
            <span key={i} className={`h-2 w-2 ${i < Math.round(Math.min(1, bac) * cells) ? (i >= 8 ? "bg-hot" : "bg-pink") : "bg-edge"}`} />
          ))}
        </span>
      </div>
      {fx && left > 0 && (
        <div className="flex justify-between">
          <span className="text-dim">{fx.name}</span>
          <span className="text-amber">{left}s</span>
        </div>
      )}
      <button
        type="button"
        onClick={() => setSober(!sober)}
        aria-pressed={sober}
        title="Sober mode: the drinks still count, but nothing sways, blurs or knocks you out"
        className="flex cursor-pointer items-center justify-between text-left hover:text-hot"
      >
        <span className="text-dim">sober mode</span>
        <span className={sober ? "text-pink" : "text-dim"}>{sober ? "[x] on" : "[ ] off"}</span>
      </button>
      <LiteToggle />
    </>
  );
}

/** Lite mode (`lite.ts`): decided by how the first scene ran ("auto"), until the visitor sets it either way here. */
function LiteToggle() {
  const lite = useLite();
  const setting = useLiteSetting();
  return (
    <button
      type="button"
      onClick={() => setLite(lite ? "off" : "on")}
      aria-pressed={lite}
      title="Lite mode: fewer effects (the drunk ghost, the passer-by, flickering lights, soft shadows) for a slow device"
      className="flex cursor-pointer items-center justify-between text-left hover:text-hot"
    >
      <span className="text-dim">lite mode</span>
      <span className={lite ? "text-pink" : "text-dim"}>
        {lite ? "[x] on" : "[ ] off"}
        {setting === "auto" ? " · auto" : ""}
      </span>
    </button>
  );
}

function Panel() {
  return (
    <div className="flex flex-col gap-3 font-pixel text-xs">
      <div className="grid gap-2 border-b-2 border-edge pb-3 text-lilac-2">
        <div className="flex justify-between">
          <span className="text-dim">time</span>
          <Clock />
        </div>
        <div className="flex justify-between">
          <span className="text-dim">weather</span>
          <span>rain</span>
        </div>
        <Tab />
      </div>
      <div>
        <Jukebox />
      </div>
    </div>
  );
}

/** The panels; one that throws is closed, so the bar isn't held behind it, and the next one opened gets a new try. */
function Panels() {
  const { panel, label, closePanel } = useHub();
  const broke = () => {
    // out of the address too, or the new try would open it again
    history.replaceState(null, "", location.pathname + location.search);
    closePanel();
  };
  return (
    <ErrorBoundary fallback={null} onError={broke} retryKey={label ?? panel}>
      <BarPanels />
    </ErrorBoundary>
  );
}

export function Story() {
  return (
    <BarHub>
      <Stage />
      <Panels />
      <Outside street={outsideStreet} />
    </BarHub>
  );
}

/** The street after a blackout: the camera on the bar's door, the door hotspot in the gallery layer. */
const outsideStreet = (door: ReactNode) => (
  <StreetScene q={T.door} standalone>
    {door}
  </StreetScene>
);

/** The page under the blackout is out of reach until you are back in. */
function Stage() {
  const { out } = useTipsy();
  return (
    <div inert={out}>
      <StoryStage />
    </div>
  );
}

// elements created once: scrolling re-renders the frame around them, not them
const dialog = <BartenderDialog />;
const panel = <Panel />;
// the drinks act on the scene, never on the dialog and drawer around it
const barSceneLive = (
  <TipsyScene>
    <Rooms live bar={<BarWall live />} />
  </TipsyScene>
);
const barSceneStill = (
  <TipsyScene>
    <Rooms live={false} bar={<BarWall live={false} />} />
  </TipsyScene>
);

/** When the first-visit pulse starts after the HUD is up (her greeting is being typed), and how long it lasts. */
const PULSE_AT = 1200;
const PULSE_MS = 2400;
let pulsed = false;

/**
 * The guide to the room while the bar's HUD is up (roadmap phase 11b): on the first visit its hotspots flash once.
 */
function useBarGuides(active: boolean) {
  useEffect(() => {
    if (!active || pulsed || !isFirstVisit()) return;
    const html = document.documentElement;
    const start = setTimeout(() => {
      pulsed = true;
      html.toggleAttribute("data-pulse", true);
    }, PULSE_AT);
    const stop = setTimeout(() => html.removeAttribute("data-pulse"), PULSE_AT + PULSE_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
      html.removeAttribute("data-pulse");
    };
  }, [active]);
}

/**
 * Closing the chat by keys leaves the focus nowhere (the box's buttons are gone or inert): it goes to her, whose hotspot
 * brings the chat back. `closed`: the box is shut with nothing over it; `inBar`: the camera faces her.
 */
function useFocusBack(closed: boolean, inBar: boolean) {
  const byKey = useRef(false);
  useEffect(() => {
    const key = () => (byKey.current = true);
    const pointer = () => (byKey.current = false);
    addEventListener("keydown", key, true);
    addEventListener("pointerdown", pointer, true);
    return () => {
      removeEventListener("keydown", key, true);
      removeEventListener("pointerdown", pointer, true);
    };
  }, []);
  useEffect(() => {
    if (!closed || !inBar) return;
    // a frame later: a closing modal has given the focus back by then
    const frame = requestAnimationFrame(() => {
      const at = document.activeElement;
      if (!byKey.current || (at && at !== document.body && !at.closest("[inert]"))) return;
      document.querySelector<HTMLElement>("[data-talk-to-her]")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
    // turning back to the bar is not a close
  }, [closed]);
}

/** The music goes dull with the drinks: from tipsy up to out cold, and through a hangover; not in sober mode. */
function useDaze() {
  const { setDaze } = useMixer();
  const { subscribe, sober, hangover } = useTipsy();
  useEffect(
    () =>
      subscribe((bac) => {
        const drunk = Math.min(1, Math.max(0, (bac - 0.35) / 0.65));
        setDaze(sober ? 0 : Math.max(drunk, hangover ? 0.6 : 0));
      }),
    [subscribe, sober, hangover, setDaze],
  );
}

function StoryStage() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { setMuffle, setPlace } = useMixer();
  useTrainSound();
  useDaze();
  const { uiHidden, setUiHidden, talk, setTalk, blinds, room, goRoom, panel: open, label } = useHub();
  useFocusBack(talk === "closed" && !open && !label, room === "bar");
  const { out, setOutside } = useTipsy();
  const { phase, ms, y, enter } = useEntrance(ref, {
    door: T.door,
    bar: T.bar,
    total: SECTION_VH,
    snapFrom: SNAP_FROM,
    enterMs: IN.hud[1],
    leaveMs: OUT.dissolve[1],
    held: !!open || !!label,
    disabled: reduced,
  });

  // how far the bar has taken over from the street, and how far the HUD is up, 0..1
  const dissolve =
    phase === "entering" ? span(ms, ...IN.dissolve) : phase === "leaving" ? 1 - span(ms, ...OUT.dissolve) : phase === "bar" ? 1 : 0;
  const hud =
    reduced || phase === "bar" ? 1 : phase === "entering" ? span(ms, ...IN.hud) : phase === "leaving" ? 1 - span(ms, ...OUT.hud) : 0;
  useBarGuides((reduced || phase === "bar") && !out && !open && !label);

  // The rain is heard muffled once inside, more so with the blinds down; not at all after a blackout, out in it.
  const inside = reduced ? 1 : Math.round(dissolve * 10) / 10;
  const muffle = out ? 0 : inside * (blinds === "down" ? 1.2 : 1);
  // the drinks wear off faster on the street
  const onStreet = inside < 0.5;
  useEffect(() => setOutside(onStreet), [onStreet, setOutside]);
  const lastMuffle = useRef(-1);
  useEffect(() => {
    if (muffle === lastMuffle.current) return;
    lastMuffle.current = muffle;
    setMuffle(muffle);
  }, [muffle, setMuffle]);
  // the crowd and the cabinets' bloops follow you: muted out on the street, from the left at the bar, near in the arcade
  const place = out || onStreet ? "street" : room;
  useEffect(() => setPlace(place), [place, setPlace]);

  // back out on the street the camera goes back to the bar, which is what dissolves into it next time
  const wasOut = useRef(onStreet);
  useEffect(() => {
    if (!wasOut.current && onStreet && room !== "bar") goRoom("bar");
    wasOut.current = onStreet;
  }, [onStreet, room, goRoom]);

  // reduced motion has no timeline: she starts talking once you have come to the bar, not while you're on the street
  const barRef = useRef<HTMLDivElement>(null);
  const [cameIn, setCameIn] = useState(false);
  useEffect(() => {
    if (!barRef.current) return;
    const io = new IntersectionObserver(([e]) => e.intersectionRatio >= 0.5 && setCameIn(true), { threshold: 0.5 });
    io.observe(barRef.current);
    return () => io.disconnect();
  }, [reduced]);
  // the door, once the camera has reached it; going in by keys carries the focus on to the dialog
  const byKey = useRef(false);
  const comeIn = useMemo(
    () => () => {
      byKey.current = !!document.activeElement?.matches(":focus-visible");
      enter();
    },
    [enter],
  );
  useEffect(() => {
    if (phase !== "bar" || !byKey.current) return;
    byKey.current = false;
    document.querySelector<HTMLElement>('[data-bar-dialog] button[aria-label="Continue"]')?.focus({ preventScroll: true });
  }, [phase]);
  const doorLive = phase === "street" && y >= T.pan[1];
  const door = useMemo(
    () => (
      <Hotspot
        rect={street.doorRect}
        label="Come in"
        tag={<NamePlate tone="action" name="▸ come in" />}
        onClick={comeIn}
        live={doorLive}
        className="transition-[filter] duration-300 hover:drop-shadow-[0_0_8px_#ff5fb8]"
      />
    ),
    [comeIn, doorLive],
  );

  if (reduced) {
    // No timeline: the street, then the bar with its HUD.
    return (
      <section aria-label="Outside the bar, then inside">
        <div className="relative h-screen">
          <TipsyScene>
            <StreetScene q={0} />
          </TipsyScene>
        </div>
        <div id="inside" ref={barRef} className="relative h-screen">
          <GameFrame
            scene={barSceneLive}
            dialog={cameIn ? dialog : null}
            panel={panel}
            hidden={uiHidden}
            onHidden={setUiHidden}
            dialogMode={talk}
            onDialogMode={setTalk}
          />
        </div>
      </section>
    );
  }

  const streetOn = dissolve < 1;
  // The bar is put up with the app, under the loading screen (`boot.ts` waits for `whenBarReady`): mounting it takes a
  // slow phone over a second, which would stall the walk or the way in. Until you near the door it waits beside the
  // stage, where its rain, TV and screens see themselves off screen and stop; then it moves in under the street, so its
  // pictures are painted when it shows through.
  const barNear = phase !== "street" || y > T.door - 20;
  return (
    <section ref={ref} data-story="animated" className="relative" style={{ height: `${SECTION_VH}vh` }} aria-label="Outside the bar, then inside">
      {/* where the bar is: the target of #inside links */}
      <div id="inside" className="absolute" style={{ top: `${T.bar}vh` }} aria-hidden />
      <div className="sticky top-0 h-screen overflow-hidden bg-bg">
        <div
          className="absolute inset-0"
          inert={phase !== "bar"}
          aria-hidden={!barNear || undefined}
          style={barNear ? undefined : { transform: "translateX(-200%)", visibility: "hidden" }}
        >
          <GameFrame
            scene={phase === "bar" ? barSceneLive : barSceneStill}
            // she starts talking as the box comes up, not unseen
            dialog={hud > 0 ? dialog : null}
            panel={panel}
            hud={hud}
            hidden={uiHidden}
            onHidden={setUiHidden}
            dialogMode={talk}
            onDialogMode={setTalk}
          />
        </div>
        {streetOn && (
          <div className="absolute inset-0" style={ditherStyle(1 - dissolve, 6)}>
            <TipsyScene>
              <StreetScene q={phase === "street" ? Math.min(y, T.door) : T.door} onIn={comeIn}>
                {door}
              </StreetScene>
            </TipsyScene>
          </div>
        )}
      </div>
    </section>
  );
}

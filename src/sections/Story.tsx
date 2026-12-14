import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { ditherStyle } from "../bar/DitherDissolve";
import { GameFrame } from "../bar/GameFrame";
import { Hotspot } from "../bar/Hotspot";
import { Glow } from "../bar/Glow";
import { Jukebox } from "../bar/Jukebox";
import { NeonSign } from "../bar/NeonSign";
import { PixelRain } from "../bar/PixelRain";
import { PoseSprite } from "../bar/PoseSprite";
import { SceneLayer } from "../bar/SceneLayer";
import { effectOf } from "../bar/effects";
import { TIER_NAMES, useBac, useTipsy } from "../bar/tipsy";
import { TipsyGhost, TipsyScene } from "../bar/TipsyScene";
import { span, useReducedMotion, useScrollProgress } from "../bar/useScrollProgress";
import { MORE } from "../data/dialog";
import { bartender, profile } from "../data/profile";
import { POSE_SIZE, poseArt, type PoseName } from "../data/poseArt";
import { barBack, barWall, street } from "../data/scenes";
import { BackBar, CardHolder, MenuBooklet, WallLights } from "./BackBar";
import { BarHub, poseSprite, useHub } from "./BarHub";
import { BarPanels } from "./BarPanels";
import { BartenderDialog } from "./BartenderDialog";
import { CounterTop } from "./CounterTop";
import { Outside } from "./Outside";
import { Passerby } from "./Passerby";
import { Rooms, useViewport } from "./Rooms";

/*
 * One pinned stage for the opening: the street, then the bar, where the scroll ends. A single scroll timeline drives
 * it; everything else (projects, skills, contacts, the shot game) opens from inside the bar.
 */

/** Timeline marks (scroll progress 0..1 through the section). */
const T = {
  pan: [0.04, 0.53],
  railOut: [0.2, 0.31],
  doorIn: [0.31, 0.43],
  /** A pause in front of the door before going in; the page snaps here. */
  door: 0.61,
  dissolve: [0.72, 0.88],
  hudIn: [0.84, 0.92],
  /** The bar: the HUD is up from here to the end of the page. */
  hold: 0.92,
} as const;
const SECTION_VH = 420;
/** A scroll that stops in one of these while going down settles on the target. */
const SNAPS = [
  { from: 0.43, to: T.door },
  { from: 0.74, to: T.hold },
] as const;

// Street stage: three 3:1 layers, a little taller than the screen (the sky top is cropped), bottom-aligned.
const ZOOM = 1.12;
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

function Layer({ src, x, y = "0px", alt = "", children }: { src: string; x: string; y?: string; alt?: string; children?: ReactNode }) {
  return (
    <div className="absolute bottom-0 left-0" style={{ width: SW, height: SH, transform: `translate3d(${x}, ${y}, 0)`, willChange: "transform" }}>
      <img src={src} alt={alt} className="pixelated absolute inset-0 h-full w-full" draggable={false} />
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
 * (percent of it).
 */
const StreetScene = memo(function StreetScene({ q, standalone = false, children }: { q: number; standalone?: boolean; children?: ReactNode }) {
  const [vw, vh] = useViewport();
  const pan = span(q, ...T.pan);
  const cam = camera(pan);
  // The walkway line in viewport units, for the rain splashes.
  const sh = Math.max(3 * ZOOM * vh, vw) / 3;
  const floor = 1 - ((G.h - street.floorY) / G.h) * (sh / vh);
  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(#05030c,#140a26_60%,#1d0f33)]">
      <Layer src="/art/street-far.png" x={`calc(-0.15 * ${cam})`} />
      <Layer src="/art/street-mid.png" x={`calc(-0.45 * ${cam})`} y="5%">
        <Glow spots={street.midGlows} />
      </Layer>
      <Layer
        src="/art/street-near.png"
        x={`calc(-1 * ${cam})`}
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
      <PixelRain pixel={3} density={2.4} floor={Math.min(0.98, Math.max(0.5, floor))} />
      {standalone || (
        <>
          <div
            className="absolute inset-x-0 top-0 bg-[linear-gradient(#05030ce6,#05030c99_60%,transparent)] px-6 pt-6 pb-16 sm:px-12 sm:pt-10"
            style={{ opacity: 1 - span(q, 0, 0.1) }}
          >
            <p className="font-pixel text-sm text-lilac-2">{profile.name}</p>
            <h1 className="mt-2 font-pixel text-3xl leading-tight neon-text sm:text-5xl">{profile.handle}</h1>
            <p className="mt-3 font-mono text-sm text-text sm:text-base">{profile.role}</p>
            <p className="mt-1 font-mono text-xs text-dim">owner of the bar · on GitHub since {profile.since}</p>
          </div>
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 font-pixel text-xs text-lilac-2 animate-bob [text-shadow:0_1px_0_#000]"
            style={{ opacity: 1 - span(q, 0, 0.08) }}
            aria-hidden
          >
            scroll to come in ↓
          </div>
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 font-pixel text-xs text-amber animate-bob [text-shadow:0_1px_0_#000]"
            style={{ opacity: span(q, T.pan[1] - 0.02, T.pan[1] + 0.04) * (1 - span(q, T.dissolve[0] - 0.02, T.dissolve[0] + 0.04)) }}
            aria-hidden
          >
            ▸ come in ↓
          </div>
        </>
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
      <Hotspot rect={HER} label="Talk to her" onClick={() => say(MORE)} live={live} className="peer" />
      <PoseSprite
        poses={poseArt}
        pose={pose}
        size={POSE_SIZE}
        alt={POSE_ALT[pose]}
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
const BarWall = memo(function BarWall({ live }: { live: boolean }) {
  const win = barBack.window;
  return (
    <>
      {/* the gallery outside the window (the street of the intro: its railing, the viaduct, the city), under the back
          wall (its window is transparent); someone walks by on the wet floor now and then */}
      <div
        className="absolute overflow-hidden"
        style={{ left: `${win.left}%`, top: `${win.top}%`, width: `${win.right - win.left}%`, height: `${win.bottom - win.top}%`, background: barBack.windowView.sky }}
      >
        {WINDOW_LAYERS.map((src) => (
          <img key={src} draggable={false} src={src} alt="" className="pixelated absolute w-auto max-w-none" style={WINDOW_STYLE} />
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
      <BackBar live={live} />
      <Bartender live={live} />
      {/* the counter is the nearest thing: it runs a little ahead of the wall in a whip-pan */}
      <img draggable={false} src="/art/bar-counter.png" alt="" data-whip-lead className="pixelated pointer-events-none absolute bottom-0 left-0 w-full" />
      <CounterTop live={live} />
      <CardHolder live={live} />
      <MenuBooklet live={live} />
      <div className="scanlines pointer-events-none absolute inset-0" />
    </>
  );
});

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return (
    <span>
      {String(now.getHours()).padStart(2, "0")}
      <span className="animate-blink">:</span>
      {String(now.getMinutes()).padStart(2, "0")}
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
    </>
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

/**
 * Snap: a scroll that stops just short of the door or in the dissolve, while going down, settles on the door pause
 * or on the bar, so neither is left half on screen. Scrolling up is never pulled.
 */
function useSnaps(ref: RefObject<HTMLElement | null>, reduced: boolean) {
  useEffect(() => {
    if (reduced) return;
    let last = scrollY;
    let down = false;
    let timer = 0;
    const onScroll = () => {
      if (scrollY !== last) down = scrollY > last;
      last = scrollY;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const el = ref.current;
        if (!el || !down) return;
        const top = el.getBoundingClientRect().top + scrollY;
        const range = el.offsetHeight - innerHeight;
        const p = (scrollY - top) / range;
        const snap = SNAPS.find((s) => p > s.from && p < s.to - 0.002);
        if (snap) scrollTo({ top: top + range * snap.to, behavior: "smooth" });
      }, 140);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      removeEventListener("scroll", onScroll);
    };
  }, [ref, reduced]);
}

export function Story() {
  return (
    <BarHub>
      <Stage />
      <BarPanels />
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

function StoryStage() {
  const [ref, p] = useScrollProgress<HTMLElement>();
  const reduced = useReducedMotion();
  const { setMuffle, setPlace } = useMixer();
  const { uiHidden, setUiHidden, talk, setTalk, blinds, room, goRoom } = useHub();
  const { out, setOutside } = useTipsy();
  useSnaps(ref, reduced);

  // The rain is heard muffled once inside, more so with the blinds down; not at all after a blackout, out in it.
  const inside = reduced ? 1 : Math.round(span(p, ...T.dissolve) * 10) / 10;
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

  const hud = reduced ? 1 : span(p, ...T.hudIn);
  // back out on the street the camera goes back to the bar, which is what dissolves into it next time
  const wasOut = useRef(onStreet);
  useEffect(() => {
    if (!wasOut.current && onStreet && room !== "bar") goRoom("bar");
    wasOut.current = onStreet;
  }, [onStreet, room, goRoom]);

  if (reduced) {
    // No timeline: the street, then the bar with its HUD.
    return (
      <section aria-label="Outside the bar, then inside">
        <div className="relative h-screen">
          <TipsyScene>
            <StreetScene q={0} />
          </TipsyScene>
        </div>
        <div id="inside" className="relative h-screen">
          <GameFrame
            scene={barSceneLive}
            dialog={dialog}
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

  const streetOn = p < T.dissolve[1];
  const barOn = p > T.dissolve[0] - 0.04;
  return (
    <section ref={ref} data-story="animated" className="relative" style={{ height: `${SECTION_VH}vh` }} aria-label="Outside the bar, then inside">
      {/* where the bar hold starts: the target of #inside links */}
      <div id="inside" className="absolute" style={{ top: `${T.hold * (SECTION_VH - 100)}vh` }} aria-hidden />
      <div className="sticky top-0 h-screen overflow-hidden bg-bg">
        {barOn && (
          <GameFrame
            scene={hud > 0.5 ? barSceneLive : barSceneStill}
            dialog={dialog}
            panel={panel}
            hud={hud}
            hidden={uiHidden}
            onHidden={setUiHidden}
            dialogMode={talk}
            onDialogMode={setTalk}
          />
        )}
        {streetOn && (
          <div className="absolute inset-0" style={ditherStyle(1 - span(p, ...T.dissolve), 6)}>
            <TipsyScene>
              <StreetScene q={Math.min(p, T.dissolve[0] + 0.04)} />
            </TipsyScene>
          </div>
        )}
      </div>
    </section>
  );
}

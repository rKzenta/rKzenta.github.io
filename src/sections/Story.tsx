import { memo, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { ditherStyle } from "../bar/DitherDissolve";
import { GameFrame } from "../bar/GameFrame";
import { Glow } from "../bar/Glow";
import { Jukebox } from "../bar/Jukebox";
import { NeonSign } from "../bar/NeonSign";
import { PixelRain } from "../bar/PixelRain";
import { SceneLayer } from "../bar/SceneLayer";
import { useTipsy } from "../bar/tipsy";
import { Tv } from "../bar/Tv";
import { span, useReducedMotion, useScrollProgress } from "../bar/useScrollProgress";
import { profile } from "../data/profile";
import { barBack, barWall, propShown, street } from "../data/scenes";
import { BackBar } from "./BackBar";
import { BarHub, useHub } from "./BarHub";
import { BartenderDialog } from "./BartenderDialog";
import { ShelfStage } from "./ShelfStage";
import { zoomEnd } from "./shelfLayout";

/*
 * One pinned stage for the opening: the street, the bar, then the move onto the bottle shelf (the projects).
 * A single scroll timeline drives it; the bar is a hold in the middle that the page snaps to.
 */

/** Timeline marks (scroll progress 0..1 through the section). */
const T = {
  pan: [0.02, 0.26],
  railOut: [0.1, 0.15],
  doorIn: [0.15, 0.21],
  /** A pause in front of the door before going in; the page snaps here. */
  door: 0.3,
  dissolve: [0.35, 0.43],
  hudIn: [0.41, 0.45],
  hold: 0.45,
  hudOut: [0.6, 0.63],
  drop: [0.62, 0.7],
  barmaidOut: [0.63, 0.69],
  zoom: [0.66, 0.8],
  /** The display shelf widens into the full list of projects (`ShelfStage`); the wall turns to brick under it. */
  expand: [0.8, 0.9],
  /** The shelf hold: the projects screen, where the page snaps and `#on-tap` points. */
  shelf: 0.92,
} as const;
const SECTION_VH = 800;
/** A scroll that stops in one of these while going down settles on the target. */
const SNAPS = [
  { from: 0.21, to: T.door },
  { from: 0.36, to: T.hold },
  { from: 0.7, to: T.shelf },
] as const;

// Street stage: three 3:1 layers, a little taller than the screen (the sky top is cropped), bottom-aligned.
const ZOOM = 1.12;
const SW = `max(${3 * ZOOM * 100}vh, 100vw)`;
const SH = `calc(${SW} / 3)`;
const G = street.grid;
const pctY = (y: number) => (y / G.h) * 100;

// Bar stage: the 3:2 back wall covers the screen.
const BW = "max(100vw, 150vh)";
const BH = `calc(${BW} / 1.5)`;

/** Camera offset into the street: from the railing pose to the door pose, each centered, clamped to the stage. */
function camera(t: number) {
  const from = `(${SW} * ${street.railing.x / 100} - 50vw)`;
  const to = `(${SW} * ${street.door.x / 100} - 50vw)`;
  return `clamp(0px, ${from} + (${to} - ${from}) * ${t.toFixed(4)}, ${SW} - 100vw)`;
}

/** [100vw, 100vh, page width without the scrollbar] in px. */
function useViewport() {
  const read = () => [innerWidth, innerHeight, document.documentElement.clientWidth];
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return v;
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

/** The street at night: far skyline, the buildings across the canal, the gallery with the bar door. */
const StreetScene = memo(function StreetScene({ q }: { q: number }) {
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
        <Pose
          src="/art/bartender-railing.png"
          pose={street.railing}
          alt="The bartender in a long coat, leaning on the railing and looking at the city"
          style={ditherStyle(1 - span(q, ...T.railOut), 3)}
        />
        <Pose src="/art/bartender-street.png" pose={street.door} alt="" style={ditherStyle(span(q, ...T.doorIn), 3)} />
      </Layer>
      <PixelRain pixel={3} density={2.4} floor={Math.min(0.98, Math.max(0.5, floor))} />

      <div
        className="absolute inset-x-0 top-0 bg-[linear-gradient(#05030ce6,#05030c99_60%,transparent)] px-6 pt-6 pb-16 sm:px-12 sm:pt-10"
        style={{ opacity: 1 - span(q, 0, 0.05) }}
      >
        <p className="font-pixel text-sm text-lilac-2">{profile.name}</p>
        <h1 className="mt-2 font-pixel text-3xl leading-tight neon-text sm:text-5xl">{profile.handle}</h1>
        <p className="mt-3 font-mono text-sm text-text sm:text-base">{profile.role}</p>
        <p className="mt-1 font-mono text-xs text-dim">on GitHub since {profile.since}</p>
      </div>
      <div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 font-pixel text-xs text-lilac-2 animate-bob [text-shadow:0_1px_0_#000]"
        style={{ opacity: 1 - span(q, 0, 0.04) }}
        aria-hidden
      >
        scroll to come in ↓
      </div>
      <div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 font-pixel text-xs text-amber animate-bob [text-shadow:0_1px_0_#000]"
        style={{ opacity: span(q, T.pan[1] - 0.01, T.pan[1] + 0.02) * (1 - span(q, T.dissolve[0] - 0.01, T.dissolve[0] + 0.02)) }}
        aria-hidden
      >
        ▸ come in ↓
      </div>
    </div>
  );
});

/** Phone look-around: the part of the wall each view centers (percent of its width): window, her, the display shelf, TV and board. */
const VIEWS = [12, barBack.bartender.x, barBack.shelves.x, 88];

type BarProps = {
  /** The counter going down, the camera moving onto the shelf, her fading out (0..1 each). */
  drop: number;
  zoom: number;
  barmaidOut: number;
  /** The brick wall of the projects over the scene (0..1); at 1 the bar is gone and stops costing anything. */
  brick: number;
  /** `ShelfStage` has taken over the glasses. */
  hideGlasses: boolean;
  /** The HUD hold, when the room can be clicked. */
  live: boolean;
};

/** The bar at scroll progress `q`: every mark already clamped, so it only re-renders while something here moves. */
const barProps = (q: number) => ({
  drop: span(q, ...T.drop),
  zoom: span(q, ...T.zoom),
  barmaidOut: span(q, ...T.barmaidOut),
  brick: span(q, T.expand[0] + 0.01, T.expand[0] + 0.06),
  hideGlasses: q >= T.expand[0],
});

/**
 * The bar: back wall with the city in its window, TV, bartender, counter, and the clickable things on the wall
 * (`BackBar`). On phones, where only a third of the wall fits, `◂ ▸` and a swipe look around.
 */
const BarScene = memo(function BarScene({ drop, zoom, barmaidOut, brick, hideGlasses, live }: BarProps) {
  const { view, setView } = useHub();
  const [vw, vh] = useViewport();
  const narrow = 1.5 * vh > 1.2 * vw;
  // while the camera moves, nothing animates on the wall: each animated light would be a huge layer of its own,
  // and a phone runs out of GPU memory and paints black tiles
  const moving = zoom > 0;
  const z = zoom * zoom * (3 - 2 * zoom);
  // the end scale puts the display shelf across the screen; `shelfLayout` uses the same numbers
  const s = 1 + (zoomEnd(vw, vh).s - 1) * z;
  const { x: fx, y: fy } = barBack.shelves;
  const win = barBack.window;
  // Look-around offset, clamped so the wall always covers the screen; it hands over to the zoom on the way out.
  const look = `calc(clamp(calc((100vw - ${BW}) / 2), calc(${BW} * ${(0.5 - VIEWS[view] / 100).toFixed(3)}), calc((${BW} - 100vw) / 2)) * ${(1 - z).toFixed(3)})`;
  const touch = useRef<number | null>(null);
  const go = (d: number) => setView(Math.max(0, Math.min(VIEWS.length - 1, view + d)));
  return (
    <div
      className="absolute inset-0 overflow-hidden bg-bg [contain:paint]"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const x0 = touch.current;
        touch.current = null;
        if (x0 === null || !live || !narrow) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <div
        // the glide is only for looking around: during the zoom it would restart on every scroll frame
        className={`absolute top-1/2 left-1/2 ${live && !moving ? "transition-[translate] duration-500 ease-out" : ""}`}
        style={{
          display: brick >= 1 ? "none" : undefined,
          width: BW,
          height: BH,
          translate: `${look} 0`,
          transformOrigin: `${fx}% ${fy}%`,
          transform: `translate(-50%, -50%) translate(${-(fx - 50) * z}%, ${-(fy - 50) * z}%) scale(${s.toFixed(4)})`,
        }}
      >
        {/* the city behind the window, under the back wall (its window is transparent) */}
        <div
          className="absolute overflow-hidden"
          style={{ left: `${win.left}%`, top: `${win.top}%`, width: `${win.right - win.left}%`, height: `${win.bottom - win.top}%` }}
        >
          <img draggable={false} src="/art/street-far.png" alt="" className="pixelated absolute h-full w-auto max-w-none" style={{ left: "-60%" }} />
          <PixelRain pixel={3} density={3} />
        </div>
        <SceneLayer
          scene={barWall}
          label="The back wall of a small neon bar: a window with blinds, a jukebox, neon signs, a cabinet of bottles with a lit display shelf of cocktails, a TV and a chalkboard"
          className="absolute inset-0 h-full w-full"
        />
        {/* dim the room a little more; the lights below are blended on top, so they still read */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_40%,transparent_35%,rgba(5,2,12,0.5))]" />
        <Glow spots={barBack.glows} still={moving} />
        {propShown("tv") && <Tv quad={barBack.tv} />}
        <BackBar live={live} hideGlasses={hideGlasses} still={moving} />
        <img
          src="/art/bartender-bar.png"
          alt="The bartender behind the counter, pouring a cocktail"
          className="pixelated pointer-events-none absolute bottom-[16%] h-[66%] w-auto max-w-none -translate-x-1/2 select-none"
          style={{ left: `${barBack.bartender.x}%`, ...ditherStyle(1 - barmaidOut, 3) }}
          draggable={false}
        />
        {/* the counter and stools go down out of frame on the way to the shelf */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[50.15%]" style={{ transform: `translateY(${(drop * drop * 140).toFixed(2)}%)` }}>
          <img draggable={false} src="/art/bar-counter.png" alt="" className="pixelated absolute bottom-0 left-0 w-full" />
        </div>
        <div className="scanlines pointer-events-none absolute inset-0" />
      </div>
      {narrow && live && (
        <>
          {view > 0 && (
            <button type="button" data-hud onClick={() => go(-1)} aria-label="Look left" className="pixel-bevel absolute top-[58%] left-4 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-sm text-text hover:text-hot">
              ◂
            </button>
          )}
          {view < VIEWS.length - 1 && (
            <button type="button" data-hud onClick={() => go(1)} aria-label="Look right" className="pixel-bevel absolute top-[58%] right-4 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-sm text-text hover:text-hot">
              ▸
            </button>
          )}
        </>
      )}
      {/* while the shelf widens, the cabinet and the wall around it turn into the brick wall of the projects */}
      <div className="shelf-wall pointer-events-none absolute inset-0" style={ditherStyle(brick, 6)} />
    </div>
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

function Panel() {
  const { level } = useTipsy();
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
        <div className="flex justify-between">
          <span className="text-dim">your tab</span>
          <span className="text-pink">
            {level} drink{level === 1 ? "" : "s"}
          </span>
        </div>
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
      <StoryStage />
    </BarHub>
  );
}

// elements created once: scrolling re-renders the frame around them, not them
const dialog = <BartenderDialog />;
const panel = <Panel />;

function StoryStage() {
  const [ref, p] = useScrollProgress<HTMLElement>();
  const [vw, vh, cw] = useViewport();
  const reduced = useReducedMotion();
  const { setMuffle } = useMixer();
  const { uiHidden, setUiHidden, blinds } = useHub();
  useSnaps(ref, reduced);

  // The rain is heard muffled once inside, more so with the blinds down.
  const inside = reduced ? 1 : Math.round(span(p, ...T.dissolve) * 10) / 10;
  const muffle = inside * (blinds === "down" ? 1.2 : 1);
  const lastMuffle = useRef(-1);
  useEffect(() => {
    if (muffle === lastMuffle.current) return;
    lastMuffle.current = muffle;
    setMuffle(muffle);
  }, [muffle, setMuffle]);

  // a #drink/<slug> link lands on the projects screen, where its recipe card opens
  const shelfTop = useCallback(() => {
    const el = ref.current;
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * T.shelf, behavior: "instant" });
  }, [ref]);

  if (reduced) {
    // No timeline: the street, then the bar with its HUD.
    return (
      <section aria-label="Outside the bar, then inside">
        <div className="relative h-screen">
          <StreetScene q={0} />
        </div>
        <div id="inside" className="relative h-screen">
          <GameFrame scene={<BarScene {...barProps(0)} live />} dialog={dialog} panel={panel} hidden={uiHidden} onHidden={setUiHidden} />
        </div>
      </section>
    );
  }

  const hud = span(p, ...T.hudIn) * (1 - span(p, ...T.hudOut));
  const streetOn = p < T.dissolve[1];
  const barOn = p > T.dissolve[0] - 0.02;
  return (
    <section ref={ref} data-story="animated" className="relative" style={{ height: `${SECTION_VH}vh` }} aria-label="Outside the bar, then inside">
      {/* where the bar hold starts: the target of #inside links */}
      <div id="inside" className="absolute" style={{ top: `${T.hold * (SECTION_VH - 100)}vh` }} aria-hidden />
      {/* the projects screen: the target of #on-tap links and of "What's on tap?" */}
      <div id="on-tap" className="absolute" style={{ top: `${T.shelf * (SECTION_VH - 100)}vh` }} aria-hidden />
      <div className="sticky top-0 h-screen overflow-hidden bg-bg">
        {barOn && (
          <GameFrame
            scene={<BarScene {...barProps(p)} live={hud > 0.5} />}
            dialog={dialog}
            panel={panel}
            hud={hud}
            frame={1 - span(p, ...T.zoom)}
            hidden={uiHidden}
            onHidden={setUiHidden}
          />
        )}
        <ShelfStage e={span(p, ...T.expand)} vw={vw} vh={vh} cw={cw} onDeepLink={shelfTop} />
        {streetOn && (
          <div className="absolute inset-0" style={ditherStyle(1 - span(p, ...T.dissolve), 6)}>
            <StreetScene q={Math.min(p, T.dissolve[0] + 0.02)} />
          </div>
        )}
      </div>
    </section>
  );
}

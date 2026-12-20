import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArcadeGame } from "../bar/arcade/ArcadeScreen";
import { SCREEN_W } from "../bar/arcade/useGameLoop";
import { gameById } from "../bar/arcade/games";
import { NeonSign } from "../bar/NeonSign";
import { arcadeCabinet as CAB } from "../data/scenes";
import { useHub } from "./BarHub";

/*
 * An arcade cabinet up close (the `arcade` panel): the teal cabinet of the corner, drawn (`arcade-cabinet.png`), the
 * game's CRT set into its screen and its name in neon on the marquee; the score, the high scores and the keys beside
 * it on wide screens, under it on phones (with the d-pad).
 */

/** The largest box of the given width:height ratio that fits its parent, in CSS px, and the parent's own size. */
function useFit(ratio: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ fit: [number, number]; box: [number, number] } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const fitW = Math.min(w, h * ratio);
      setSize({ fit: [Math.floor(fitW), Math.floor(fitW / ratio)], box: [w, h] });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);
  return [ref, size] as const;
}

const pct = (r: { x: number; y: number; w: number; h: number }) => ({ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });

type Crop = { x0: number; x1: number; y0: number; y1: number };
/** Wide screens: stepped up close, from the marquee to the buttons. */
const WIDE: Crop = { x0: 0, x1: CAB.w, y0: CAB.top, y1: CAB.bottom };
/** Phones: only the screen in its bezel, so the game is big enough to play (the name goes above it). */
const TIGHT: Crop = CAB.tight;
/** Below this width (CSS px) the close-up is the tight one. */
const NARROW = 600;

function Cabinet({ name, screen }: { name: string; screen: ReactNode }) {
  const [crop, setCrop] = useState<Crop>(WIDE);
  const cw = crop.x1 - crop.x0;
  const ch = crop.y1 - crop.y0;
  const [ref, measured] = useFit(cw / ch);
  useEffect(() => {
    if (measured) setCrop(measured.box[0] < NARROW ? TIGHT : WIDE);
  }, [measured]);
  // The CRT scales the game by whole device pixels, so a screen a few pixels short of the next step would show it at
  // the step below: grow the cabinet up to 12% (its faded edges absorb it) when that reaches the next whole scale.
  let size = measured?.fit;
  if (size) {
    const dpr = window.devicePixelRatio || 1;
    const holeShare = (((CAB.screen.w / 100) * CAB.w) / cw);
    const hole = size[0] * holeShare;
    const k = Math.max(1, Math.floor((hole * dpr * 1.12) / SCREEN_W));
    const w = Math.max(size[0], Math.ceil((k * SCREEN_W) / dpr / holeShare));
    size = [w, Math.round((w * ch) / cw)];
  }
  const fade = crop === TIGHT ? 5 : 14;
  return (
    <div ref={ref} className="flex min-h-0 min-w-0 flex-1 items-center justify-center self-stretch">
      {size && (
        <div
          className="relative shrink-0 overflow-hidden"
          style={{
            width: size[0],
            height: size[1],
            // the brick around the cabinet fades into the dark room
            maskImage: `linear-gradient(90deg, transparent, #000 ${fade}%, #000 ${100 - fade}%, transparent), linear-gradient(#000 ${crop === TIGHT ? 94 : 80}%, transparent)`,
            maskComposite: "intersect",
          }}
        >
          <div
            className="absolute"
            style={{
              left: `${(-crop.x0 / cw) * 100}%`,
              top: `${(-crop.y0 / ch) * 100}%`,
              width: `${(CAB.w / cw) * 100}%`,
              height: `${(CAB.h / ch) * 100}%`,
            }}
          >
            {/* the screen sits behind the cabinet's glass hole */}
            <div className="absolute bg-black" style={pct(CAB.screen)}>
              {screen}
            </div>
            <img src={CAB.src} alt="" draggable={false} className="pixelated pointer-events-none absolute inset-0 h-full w-full" />
            <div className="pointer-events-none absolute flex items-center justify-center" style={pct(CAB.marquee)} aria-hidden>
              <NeonSign text={name.toUpperCase()} px={4} color="#0b3b3f" flicker={false} className="h-auto w-[86%] [filter:drop-shadow(0_0_2px_#5eead4)]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ArcadePanel() {
  const { game } = useHub();
  const entry = gameById(game ?? "");
  if (!game || !entry) return null;
  return (
    <div className="relative flex h-full w-full touch-none flex-col items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#24123a,#05030a_75%)] px-3 pt-14 pb-4 sm:pt-6">
      <h2 id="arcade-title" className="sr-only">
        {entry.name}
      </h2>
      {/* phones see only the screen: the marquee's name goes above it */}
      <NeonSign text={entry.name.toUpperCase()} px={4} color="#5eead4" flicker={false} className="mb-3 h-auto w-[min(70%,280px)] sm:hidden" />
      <ArcadeGame
        id={game}
        className="min-h-0 w-full flex-1 lg:flex-row lg:items-center lg:justify-center lg:gap-8"
        infoClassName="lg:w-60 lg:flex-none lg:flex-col lg:items-start lg:justify-center lg:gap-y-4"
        cabinet={(screen) => <Cabinet name={entry.name} screen={screen} />}
      />
      <p className="mt-2 max-w-md text-center font-mono text-[11px] text-dim lg:hidden">{entry.blurb}</p>
    </div>
  );
}

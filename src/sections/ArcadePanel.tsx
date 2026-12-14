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

/** The largest box of the given width:height ratio that fits its parent, in CSS px. */
function useFit(ratio: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const fitW = Math.min(w, h * ratio);
      setSize([Math.floor(fitW), Math.floor(fitW / ratio)]);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);
  return [ref, size] as const;
}

const pct = (r: { x: number; y: number; w: number; h: number }) => ({ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });

function Cabinet({ name, screen }: { name: string; screen: ReactNode }) {
  // stepped up close: from the marquee to the buttons, so the screen is big enough for the game
  const view = CAB.bottom - CAB.top;
  const [ref, fit] = useFit(CAB.w / view);
  // The CRT scales the game by whole device pixels, so a screen a few pixels short of the next step would show it at
  // the step below: grow the cabinet up to 12% (its faded edges absorb it) when that reaches the next whole scale.
  let size = fit;
  if (fit) {
    const dpr = window.devicePixelRatio || 1;
    const hole = (fit[0] * CAB.screen.w) / 100;
    const k = Math.max(1, Math.floor((hole * dpr * 1.12) / SCREEN_W));
    const w = Math.max(fit[0], Math.ceil(((k * SCREEN_W) / dpr / CAB.screen.w) * 100));
    size = [w, Math.round((w * view) / CAB.w)];
  }
  return (
    <div ref={ref} className="flex min-h-0 min-w-0 flex-1 items-center justify-center self-stretch">
      {size && (
        <div
          className="relative shrink-0 overflow-hidden"
          style={{
            width: size[0],
            height: size[1],
            // the brick around the cabinet fades into the dark room
            maskImage: "linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent), linear-gradient(#000 80%, transparent)",
            maskComposite: "intersect",
          }}
        >
          <div className="absolute left-0 w-full" style={{ top: `${(-CAB.top / view) * 100}%`, height: `${(CAB.h / view) * 100}%` }}>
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
    <div className="relative flex h-full w-full flex-col items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#24123a,#05030a_75%)] px-3 pt-14 pb-4 sm:pt-6">
      <h2 id="arcade-title" className="sr-only">
        {entry.name}
      </h2>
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

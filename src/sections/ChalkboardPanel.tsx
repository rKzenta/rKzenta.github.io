import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { ditherStyle } from "../bar/DitherDissolve";
import { glyphRows } from "../bar/pixelFont";
import { seeded } from "../bar/random";
import { signatures, topOrdered } from "../data/popularity";
import type { Project } from "../data/projects";
import { barBack } from "../data/scenes";
import { cocktailAbv } from "../data/skills";
import { useHub } from "./BarHub";
import { useReveal } from "./useReveal";

/*
 * The chalkboard under the TV, up close: a whole-screen slate with chalk dust, hand-drawn frames, the house signatures
 * and (with two drinks or more) the most ordered ones. An entry opens the drink in the menu or orders it.
 */

const CHALK = "#efe8f6";

/** Chalk dust and old smudges on the slate, at a low resolution. */
function Slate() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [W, H] = [200, 120];
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const rng = seeded(5);
    ctx.fillStyle = "#1b2221";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      // wiped-out smudges: soft wide strokes
      const x = rng.int(0, W);
      const y = rng.int(0, H);
      const len = rng.int(20, 60);
      ctx.fillStyle = `rgba(239,232,246,${rng.range(0.025, 0.05)})`;
      for (let k = 0; k < len; k++) ctx.fillRect(x + k, y + Math.round(Math.sin(k / 6) * 2), 2, rng.int(2, 4));
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(239,232,246,${rng.range(0.03, 0.12)})`;
      ctx.fillRect(rng.int(0, W), rng.int(0, H), 1, 1);
    }
  }, [W, H]);
  return <canvas ref={ref} width={W} height={H} className="pixelated pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

/** A hand-drawn chalk rectangle around its children: a wobbly broken line. */
function ChalkFrame({ seed, children, className = "" }: { seed: number; children: ReactNode; className?: string }) {
  const path = useMemo(() => {
    const rng = seeded(seed);
    const j = () => rng.range(-0.8, 0.8);
    const side = (x0: number, y0: number, x1: number, y1: number) =>
      Array.from({ length: 9 }, (_, i) => `${x0 + ((x1 - x0) * i) / 8 + j()},${y0 + ((y1 - y0) * i) / 8 + j()}`).join(" L");
    return `M${side(1, 1, 99, 1)} M${side(99, 0.5, 99, 99)} M${side(99.5, 99, 1, 99)} M${side(1, 99.5, 1, 1)}`;
  }, [seed]);
  return (
    <div className={`relative ${className}`}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d={path} fill="none" stroke={CHALK} strokeOpacity={0.7} strokeWidth={3} strokeDasharray="14 2 6 3" vectorEffect="non-scaling-stroke" />
      </svg>
      {children}
    </div>
  );
}

/** A word in the 5x7 pixel font, in chalk that didn't quite take everywhere. */
function ChalkText({ text, px = 5, seed = 1 }: { text: string; px?: number; seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = Math.max(1, [...text].length * 6 - 1);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const rng = seeded(seed);
    ctx.clearRect(0, 0, w, 7);
    [...text].forEach((ch, i) =>
      glyphRows(ch).forEach((row, gy) =>
        [...row].forEach((bit, gx) => {
          if (bit !== "1") return;
          const r = rng.next();
          if (r < 0.08) return;
          ctx.fillStyle = r < 0.3 ? "rgba(239,232,246,0.55)" : CHALK;
          ctx.fillRect(i * 6 + gx, gy, 1, 1);
        }),
      ),
    );
  }, [text, w, seed]);
  return <canvas ref={ref} width={w} height={7} className="pixelated block" style={{ width: w * px, maxWidth: "100%", height: "auto", aspectRatio: `${w} / 7` }} aria-hidden />;
}

function Entry({ p, rank }: { p: Project; rank?: number }) {
  const { openCard, order } = useHub();
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={() => openCard(p.slug)}
        className="cursor-pointer text-left font-pixel text-lg text-[#efe8f6] [text-shadow:0_0_2px_rgba(239,232,246,0.6)] hover:text-pink sm:text-2xl"
        aria-label={`${p.drink}, ${p.name}: open it in the menu`}
      >
        {rank !== undefined && <span className="mr-3 text-[#efe8f6]/60">{rank}.</span>}
        {p.drink}
      </button>
      <span className="font-mono text-sm text-[#efe8f6]/60">
        {p.name} · ~{cocktailAbv(p)}%
      </span>
      <button
        type="button"
        onClick={() => order(p.slug)}
        className="cursor-pointer font-pixel text-xs text-pink/80 underline decoration-dashed underline-offset-4 hover:text-pink"
      >
        ▸ order
      </button>
    </li>
  );
}

export function ChalkboardPanel() {
  const sign = signatures(barBack.display.slots);
  const top = topOrdered();
  const enter = useReveal(0, 380);
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1b2221]">
      <Slate />
      {/* the board's wooden frame */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_10px_#3a2416,inset_0_0_0_12px_#1a0e08,inset_0_0_60px_rgba(0,0,0,0.6)]" aria-hidden />
      <div className="absolute inset-0 overflow-y-auto px-6 pt-20 pb-12 sm:px-14" style={ditherStyle(enter, 5)}>
        <h2 id="board-title" className="flex justify-center">
          <ChalkText text={sign.length === 1 ? "HOUSE SIGNATURE" : "HOUSE SIGNATURES"} px={5} seed={2} />
          <span className="sr-only">The chalkboard: house signatures{top.length ? " and the most ordered drinks" : ""}</span>
        </h2>
        <div className="mx-auto mt-8 grid max-w-4xl gap-8">
          <ChalkFrame seed={3} className="px-6 py-6 sm:px-10">
            {sign.length ? (
              <ul className="grid gap-4">
                {sign.map((p) => (
                  <Entry key={p.slug} p={p} />
                ))}
              </ul>
            ) : (
              <p className="font-mono text-sm text-[#efe8f6]/70">Nothing pinned tonight. Ask for the menu.</p>
            )}
            <p className="mt-5 font-mono text-xs text-[#efe8f6]/50">poured from the decanters on the lit shelf</p>
          </ChalkFrame>
          {top.length > 0 && (
            <ChalkFrame seed={4} className="px-6 py-6 sm:px-10">
              <ChalkText text="MOST ORDERED" px={3} seed={6} />
              <ol className="mt-5 grid gap-4">
                {top.map((p, i) => (
                  <Entry key={p.slug} p={p} rank={i + 1} />
                ))}
              </ol>
              <p className="mt-5 font-mono text-xs text-[#efe8f6]/50">by downloads and GitHub stars</p>
            </ChalkFrame>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Bottle } from "../bar/Bottle";
import { Cocktail } from "../bar/Cocktail";
import { ditherStyle } from "../bar/DitherDissolve";
import { NeonSign } from "../bar/NeonSign";
import { seeded } from "../bar/random";
import { localOrders, SORT_MODES, sortProjects, statsOf, type SortMode } from "../data/popularity";
import { projects, type Project } from "../data/projects";
import { bottleOf, cocktailAbv, skillById, strength } from "../data/skills";
import { useHub } from "./BarHub";
import { ProjectArt } from "./ProjectArt";
import { useReveal } from "./useReveal";

/*
 * The menu booklet, opened: the camera tilts down onto the counter top (lacquered plum wood, coasters, a glass), the
 * booklet open in the middle. Wide screens see a spread, the contents on the left and a drink on the right; phones
 * one page at a time, the contents first. ◂ ▸, a swipe or ←/→ turn the pages; Order has her make the drink.
 * The page open is `BarHub.card` (null: the contents), so `#drink/<slug>` links land on it.
 */

function useWide() {
  const query = "(min-width: 768px)";
  const [wide, setWide] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

/** The counter top seen from above, in low-res pixels: plank rows of plum lacquer, seams, neon streaks, two coasters. */
function drawCounter(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rng = seeded(11);
  for (let y = 0; y < h; y++) {
    const plank = Math.floor(y / 14);
    const seam = y % 14 === 0;
    for (let x = 0; x < w; x++) {
      const grain = rng.next();
      ctx.fillStyle = seam ? "#12051a" : plank % 2 ? (grain < 0.08 ? "#3a1640" : "#2c1034") : grain < 0.08 ? "#40184a" : "#33133b";
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // the neon over the bar, reflected in the lacquer: two long diagonal streaks
  for (const [x0, color, alpha] of [[w * 0.18, "255,95,184", 0.22], [w * 0.62, "192,132,252", 0.14]] as const) {
    for (let y = 0; y < h; y++) {
      const x = Math.round(x0 + y * 0.6);
      ctx.fillStyle = `rgba(${color},${alpha})`;
      ctx.fillRect(x, y, 3, 1);
      ctx.fillStyle = `rgba(${color},${alpha / 2})`;
      ctx.fillRect(x + 3, y, 2, 1);
    }
  }
  // coasters: a cork disc with a pink ring
  const coaster = (cx: number, cy: number, r: number) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 0.3) continue;
        ctx.fillStyle = d > r - 0.9 ? "#12051a" : d > r - 2 ? "#ff5fb8" : (x + y) % 3 ? "#7a4a3a" : "#8a5a44";
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
  };
  coaster(Math.round(w * 0.1), Math.round(h * 0.78), 9);
  coaster(Math.round(w * 0.9), Math.round(h * 0.2), 8);
}

function Counter() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [W, H] = [240, 140];
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawCounter(ctx, W, H);
  }, [W, H]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <canvas ref={ref} width={W} height={H} className="pixelated absolute inset-0 h-full w-full object-cover" />
      {/* a glass standing on the lower coaster, a little out of the way */}
      <div className="absolute bottom-[14%] left-[10%] hidden -translate-x-1/2 lg:block">
        <Cocktail spec={{ glass: "rocks", liquid: ["#fb923c", "#c2410c"], garnish: "orange" }} px={5} />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_40%,rgba(5,2,12,0.7))]" />
    </div>
  );
}

/** A page of the booklet: dark paper with gold corners. */
function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative bg-[#1b0f24] px-5 pt-6 pb-5 shadow-[inset_0_0_0_2px_#2c1a40,inset_0_0_0_4px_#120818] sm:px-7 ${className}`}>
      {["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"].map((pos) => (
        <span key={pos} className={`absolute ${pos} size-1.5 bg-[#e0b25a] shadow-[1px_1px_0_#6b4a1c]`} aria-hidden />
      ))}
      {children}
    </div>
  );
}

function Contents({ order, mode, setMode, at, onPick }: {
  order: Project[];
  mode: SortMode;
  setMode(m: SortMode): void;
  at: string | null;
  onPick(slug: string): void;
}) {
  const sorting = projects.length >= 2;
  let group = "";
  return (
    <Page className="h-full">
      <h2 id="menu-title" className="flex flex-col items-center gap-2">
        <NeonSign text="MENU" px={4} />
        <span className="sr-only">Menu: every project, as a drink</span>
        <span className="font-mono text-xs text-dim">every drink is one of the owner's projects. pick one.</span>
      </h2>
      {sorting && (
        <div className="mt-5 flex justify-center gap-1" role="group" aria-label="Sort the drinks">
          {SORT_MODES.map((s) => (
            <button
              key={s.mode}
              type="button"
              aria-pressed={mode === s.mode}
              onClick={() => setMode(s.mode)}
              className={`pixel-bevel cursor-pointer px-2 py-1 font-pixel text-[10px] ${mode === s.mode ? "bg-edge text-hot" : "bg-cell text-dim hover:text-text"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
      <ol className="mt-5 space-y-1">
        {order.map((p) => {
          const base = skillById(p.ingredients[0] ?? "");
          const heading = mode === "ingredient" && sorting && base && base.name !== group ? (group = base.name) : null;
          const stars = statsOf(p.slug)?.stars ?? 0;
          return (
            <li key={p.slug}>
              {heading && <p className="mt-3 mb-1 font-pixel text-[10px] text-amber">{heading} base</p>}
              <button
                type="button"
                onClick={() => onPick(p.slug)}
                aria-current={at === p.slug ? "page" : undefined}
                className={`group flex w-full cursor-pointer items-end gap-3 border-b border-dashed border-edge py-1.5 text-left hover:text-pink ${at === p.slug ? "text-pink" : ""}`}
              >
                <ProjectArt project={p} px={2} />
                <span className="min-w-0 flex-1 pb-1">
                  <span className="block font-pixel text-xs">
                    {p.drink}
                    {p.pinned && <span className="ml-2 text-amber" title="house signature">✦</span>}
                  </span>
                  <span className="block truncate font-mono text-xs text-dim">{p.name}</span>
                </span>
                <span className="pb-1 text-right font-mono text-xs text-dim">
                  ~{cocktailAbv(p)}%
                  {stars > 0 && <span className="block text-amber">★ {stars}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 font-mono text-[11px] text-dim">
        <span className="text-amber">✦</span> house signature · strength from what goes in
      </p>
    </Page>
  );
}

function DrinkPage({ p, flip }: { p: Project; flip: number }) {
  const { order, openLabel } = useHub();
  const abv = cocktailAbv(p);
  const stats = statsOf(p.slug);
  const had = localOrders()[p.slug] ?? 0;
  const numbers = [
    stats?.stars ? `★ ${stats.stars}` : "",
    stats?.downloads ? `${stats.downloads} download${stats.downloads === 1 ? "" : "s"}` : "",
  ].filter(Boolean);
  return (
    <Page className="h-full">
      <article style={ditherStyle(flip, 3)} aria-labelledby={`drink-${p.slug}`}>
        <div className="flex items-end gap-4">
          <div className="shrink-0 rounded bg-[radial-gradient(circle_at_50%_60%,#2a1238,transparent_70%)] px-1">
            <ProjectArt project={p} px={5} />
          </div>
          <div className="min-w-0 pb-2">
            <p className="font-pixel text-xs text-lilac-2">
              {p.drink}
              {p.pinned && <span className="ml-2 text-amber">✦ signature</span>}
            </p>
            <h3 id={`drink-${p.slug}`} className="mt-1 font-pixel text-2xl neon-text">
              {p.name}
            </h3>
            <p className="mt-1 font-pixel text-xs text-amber">
              ~{abv}% ABV · {strength(abv).drink}
            </p>
          </div>
        </div>
        <p className="mt-3 font-mono text-sm">{p.tagline}</p>

        <p className="mt-4 font-pixel text-xs text-pink">ingredients</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {p.ingredients.map((id, i) => {
            const s = skillById(id);
            if (!s) return null;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => openLabel(id)}
                  className="group flex cursor-pointer items-end gap-2 rounded border border-edge-2 py-1 pr-2 pl-1 font-mono text-xs hover:border-pink hover:text-pink"
                  aria-label={`${s.name}, ${s.abv}%${i === 0 ? ", the base" : ""}: read the bottle's label`}
                >
                  <Bottle spec={bottleOf(s)} px={1} />
                  <span className="pb-0.5">
                    {s.name}
                    <span className="block text-dim">
                      {s.abv}%{i === 0 ? " · base" : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 font-pixel text-xs text-pink">flavor</p>
        <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-xs">
          {p.flavor.map((f) => (
            <span key={f} className="rounded border border-lilac/50 px-2 text-lilac-2">
              {f}
            </span>
          ))}
        </p>
        <p className="mt-4 font-mono text-sm leading-relaxed text-text/90">{p.description}</p>
        {(numbers.length > 0 || had > 0) && (
          <p className="mt-3 font-mono text-xs text-dim">
            {numbers.join(" · ")}
            {had > 0 && (
              <span className="text-lilac-2">
                {numbers.length ? " · " : ""}you've had {had}
              </span>
            )}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => order(p.slug)}
            className="pixel-bevel cursor-pointer bg-pink px-5 py-2.5 font-pixel text-sm text-bg hover:bg-hot"
          >
            ▸ order
          </button>
          <a href={p.url ?? p.repo} target="_blank" rel="noopener noreferrer" className="rounded border border-pink px-3 py-2 font-pixel text-xs text-pink hover:bg-pink/10">
            project page
          </a>
          <a href={p.repo} target="_blank" rel="noopener noreferrer" className="rounded border border-lilac px-3 py-2 font-pixel text-xs text-lilac-2 hover:bg-lilac/10">
            github
          </a>
          {p.releases && (
            <a href={`${p.repo}/releases/latest`} target="_blank" rel="noopener noreferrer" className="rounded border border-edge-2 px-3 py-2 font-pixel text-xs text-dim hover:text-text">
              latest release
            </a>
          )}
        </div>
      </article>
    </Page>
  );
}

export function CounterMenu() {
  const { card, turnTo } = useHub();
  const wide = useWide();
  const [mode, setMode] = useState<SortMode>("popular");
  const order = sortProjects(mode);
  const enter = useReveal(0, 420);

  // Desktop: the right page always shows a drink (the first one until one is picked). Phone: the contents, then drinks.
  const shown = card ? projects.find((p) => p.slug === card) : wide ? order[0] : undefined;
  const pages: (string | null)[] = wide ? order.map((p) => p.slug) : [null, ...order.map((p) => p.slug)];
  const at = Math.max(0, pages.indexOf(shown?.slug ?? null));
  const flip = useReveal(shown?.slug ?? "contents", 260);
  const go = (d: number) => {
    const next = pages[at + d];
    if (next !== undefined) turnTo(next);
  };

  const touch = useRef<number | null>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    go(d);
    e.preventDefault();
  };

  return (
    <div className="absolute inset-0 overflow-hidden" onKeyDown={onKeyDown}>
      <Counter />
      <div
        className="absolute inset-0 overflow-y-auto px-3 pt-16 pb-6 sm:px-6"
        // the camera tilting down: the booklet comes up from below the screen's edge
        style={{ ...ditherStyle(enter, 4), translate: `0 ${(1 - enter) * 10}%` }}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const x0 = touch.current;
          touch.current = null;
          if (x0 === null) return;
          const dx = e.changedTouches[0].clientX - x0;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        }}
      >
        <div className="mx-auto max-w-5xl">
          <div className="grid shadow-[0_18px_40px_rgba(0,0,0,0.6),0_0_0_3px_#140a1e] md:grid-cols-2">
            {(wide || !shown) && (
              <Contents
                order={order}
                mode={mode}
                setMode={setMode}
                at={shown?.slug ?? null}
                onPick={turnTo}
              />
            )}
            {shown && (
              <div className="relative md:before:absolute md:before:inset-y-0 md:before:left-0 md:before:w-[3px] md:before:bg-[#0a0510]">
                <DrinkPage p={shown} flip={flip} />
              </div>
            )}
          </div>
          <nav className="mt-4 flex items-center justify-center gap-4 font-pixel text-xs text-lilac-2" aria-label="Pages">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={at <= 0}
              aria-label="Previous page"
              className="pixel-bevel cursor-pointer bg-cell px-3 py-2 text-text enabled:hover:text-hot disabled:cursor-default disabled:opacity-40"
            >
              ◂
            </button>
            <span>
              {wide ? "drink" : "page"} {at + 1} / {pages.length}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={at >= pages.length - 1}
              aria-label="Next page"
              className="pixel-bevel cursor-pointer bg-cell px-3 py-2 text-text enabled:hover:text-hot disabled:cursor-default disabled:opacity-40"
            >
              ▸
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}

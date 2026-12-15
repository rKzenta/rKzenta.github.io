import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { BottleArt } from "./SpriteArt";
import { ditherStyle } from "../bar/DitherDissolve";
import { useReducedMotion } from "../bar/useScrollProgress";
import { NeonSign } from "../bar/NeonSign";
import { localOrders, SORT_MODES, sortProjects, statsOf, type SortMode } from "../data/popularity";
import { projects, type Project } from "../data/projects";
import { cocktailAbv, skillById, strength } from "../data/skills";
import { counterArt } from "../data/counterArt";
import { useHub } from "./BarHub";
import { CounterScene } from "./CounterScene";
import { ProjectArt } from "./ProjectArt";
import { useReveal } from "./useReveal";
import { ARRIVE_MS } from "./BarModal";

/*
 * The menu booklet, opened: the camera tilts down from her onto the counter (`CounterScene`), the booklet open on it
 * under her gloves. Wide screens see a spread, the contents on the left and a drink on the right; phones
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

/** The page art's corner, in art px, and how many CSS px each art px gets. */
const CORNER = 36;
const ART_PX = 2;

/**
 * The page art (`counterArt.pages`) redrawn at the page's size: the gold corners as they are, the edges and the paper
 * repeated between them, all on whole art pixels. (`border-image` drew seams where its slices meet.)
 */
function usePageArt(src: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [art, setArt] = useState<CSSProperties>({});
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const im = new Image();
    im.src = src;
    let live = true;
    const draw = () => {
      const w = Math.ceil(el.offsetWidth / ART_PX);
      const h = Math.ceil(el.offsetHeight / ART_PX);
      if (!live || !im.naturalWidth || w < 2 * CORNER || h < 2 * CORNER) return;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      // the three spans of an axis: [from in the art, its length there, from on the page, its length there]
      const spans = (from: number, to: number) => [
        [0, CORNER, 0, CORNER],
        [CORNER, from - 2 * CORNER, CORNER, to - 2 * CORNER],
        [from - CORNER, CORNER, to - CORNER, CORNER],
      ];
      for (const [sx, sw, dx, dw] of spans(im.naturalWidth, w))
        for (const [sy, sh, dy, dh] of spans(im.naturalHeight, h))
          for (let y = 0; y < dh; y += sh)
            for (let x = 0; x < dw; x += sw) {
              const cw = Math.min(sw, dw - x);
              const ch = Math.min(sh, dh - y);
              ctx.drawImage(im, sx, sy, cw, ch, dx + x, dy + y, cw, ch);
            }
      setArt({ background: `url(${canvas.toDataURL()}) 0 0 / ${w * ART_PX}px ${h * ART_PX}px no-repeat` });
    };
    const ro = new ResizeObserver(draw);
    im.decode().then(() => live && ro.observe(el), () => {});
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [src]);
  return [ref, art] as const;
}

/** A page of the open booklet: its leather, stitches and gold corners drawn to fit. */
function Page({ children, side, className = "" }: { children: ReactNode; side: "left" | "right"; className?: string }) {
  const [ref, art] = usePageArt(counterArt.pages[side]);
  return (
    <div ref={ref} className={`pixelated relative px-9 pt-9 pb-9 sm:px-10 ${className}`} style={art}>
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
    <Page side="left" className="h-full">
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
    <Page side="right" className="h-full">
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
                  <BottleArt skill={s} px={1} />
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

        {/* order across the page, the links in one even row under it */}
        <div className="mt-5 grid gap-2">
          <button
            type="button"
            onClick={() => order(p.slug)}
            className="pixel-bevel cursor-pointer bg-pink px-5 py-3 font-pixel text-sm text-bg hover:bg-hot"
          >
            ▸ order
          </button>
          <div className="grid auto-cols-fr grid-flow-col gap-2 text-center font-pixel text-xs">
            <a href={p.url ?? p.repo} target="_blank" rel="noopener noreferrer" className="grid place-items-center rounded border border-pink px-2 py-2 text-pink hover:bg-pink/10">
              project page
            </a>
            <a href={p.repo} target="_blank" rel="noopener noreferrer" className="grid place-items-center rounded border border-lilac px-2 py-2 text-lilac-2 hover:bg-lilac/10">
              github
            </a>
            {p.releases && (
              <a href={`${p.repo}/releases/latest`} target="_blank" rel="noopener noreferrer" className="grid place-items-center rounded border border-edge-2 px-2 py-2 text-dim hover:text-text">
                download
              </a>
            )}
          </div>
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
  // the booklet comes up as the camera goes down, once the view has dissolved in
  const reduced = useReducedMotion();
  const [opened, setOpened] = useState(reduced);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpened(true), reduced ? 0 : ARRIVE_MS);
    return () => clearTimeout(timer);
  }, [reduced]);
  const reveal = useReveal(opened, 240);
  const enter = opened ? reveal : 0;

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
      <CounterScene view="counter" />
      <div
        className="absolute inset-0 overflow-y-auto px-3 pt-16 pb-6 [scrollbar-width:none] sm:px-6 md:pt-[max(4rem,15vh)]"
        // the camera tilting down: the booklet comes up from below the screen's edge
        style={{ ...ditherStyle(Math.max(enter, 1 / 16), 4), opacity: enter > 0 ? 1 : 0, translate: `0 ${(1 - enter) * 10}%` }}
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
          <div className="grid drop-shadow-[0_18px_30px_rgba(0,0,0,0.6)] md:grid-cols-2">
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
              <div className="relative">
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

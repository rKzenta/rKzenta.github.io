import { memo, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Cocktail, SPRITE_H } from "../bar/Cocktail";
import { ditherStyle } from "../bar/DitherDissolve";
import { NeonSign } from "../bar/NeonSign";
import { projects, type Project } from "../data/projects";
import { footPad, GlassArt, slotSpec, SPARE } from "./BackBar";
import { BrassPlate } from "./BrassPlate";
import { RecipeCard } from "./RecipeCard";
import { PLANK_HEIGHT, shelfLayout, type Box } from "./shelfLayout";
import { Plank } from "./Shelves";

/*
 * The end of the opening: the camera has moved onto the bar's display shelf, and the shelf widens into the full list
 * of projects. The cabinet sides slide apart, the plank stretches to the screen edges, the glasses spread out and get
 * brass plates, more shelves come up from below. `e` (0..1) is the widening; at 1 the glasses can be clicked.
 */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpBox = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const at = (b: Box): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h });

/** `vw` is `100vw` (scrollbar included, as the bar wall is sized), `cw` the page width the stage spans. */
export const ShelfStage = memo(function ShelfStage({ e, vw, vh, cw, onDeepLink }: { e: number; vw: number; vh: number; cw: number; onDeepLink: () => void }) {
  const L = useMemo(() => shelfLayout(vw, vh, cw), [vw, vh, cw]);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Project | null>(null);
  const live = e >= 0.98;

  // #drink/<slug> opens a recipe card directly, so a card can be linked; the page moves to the shelf first.
  useEffect(() => {
    const fromHash = () => {
      const slug = location.hash.match(/^#drink\/(.+)$/)?.[1];
      const p = projects.find((x) => x.slug === slug) ?? null;
      if (p) onDeepLink();
      setOpen(p);
    };
    fromHash();
    // the browser looks for the anchor before the page is rendered, so a fresh load has to scroll there itself
    if (location.hash === "#on-tap") onDeepLink();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, [onDeepLink]);

  const select = (p: Project | null) => {
    if (p) location.hash = `drink/${p.slug}`;
    else history.replaceState(null, "", location.pathname + location.search);
    setOpen(p);
  };

  // Arrow keys page the shelf while it is on screen.
  useEffect(() => {
    if (!live || L.pages < 2) return;
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement | null)?.closest("input, textarea, dialog")) return;
      if (ev.key === "ArrowRight") setPage((p) => Math.min(L.pages - 1, p + 1));
      if (ev.key === "ArrowLeft") setPage((p) => Math.max(0, p - 1));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [live, L.pages]);

  const card = <RecipeCard project={open} onClose={() => select(null)} />;
  if (e <= 0) return card;

  // The first row travels from the wall; the rows below come up from under the screen, one after another.
  const k = smooth(clamp01(e / 0.8));
  const rowIn = (pageRow: number) => smooth(clamp01((e - 0.25 - 0.12 * pageRow) / 0.5));
  const plankIn = clamp01(e / 0.12);
  const postsOut = smooth(clamp01((e - 0.05) / 0.55));
  const plates = clamp01((e - 0.6) / 0.3);
  const below = vh + 40;
  const zp = L.zoomedPlank;

  return (
    <div className={`absolute inset-0 overflow-hidden ${live ? "" : "pointer-events-none"}`} aria-hidden={!live}>
      {/* the cabinet sides slide apart */}
      {[
        { x: lerp(L.posts.left, -L.posts.w - 40, postsOut) },
        { x: lerp(L.posts.right - L.posts.w, cw + 40, postsOut) },
      ].map((post, i) => (
        <div
          key={i}
          className="absolute inset-y-0 bg-[linear-gradient(90deg,#1e0f0a,#4a2a1a_25%,#7a4a2e_50%,#4a2a1a_75%,#1e0f0a)] shadow-[0_0_30px_rgba(0,0,0,0.7)]"
          style={{ left: post.x, width: L.posts.w, opacity: plankIn }}
          aria-hidden
        />
      ))}

      <h2
        id="tap-title"
        className="absolute inset-x-0 top-0 flex flex-col items-center justify-center gap-2 px-4"
        style={{ height: L.titleH, ...ditherStyle(clamp01((e - 0.5) / 0.4), 4) }}
      >
        <NeonSign text="ON TAP" px={cw >= 640 ? 7 : 5} />
        <span className="sr-only">On tap: projects</span>
        <span className="font-mono text-xs text-dim sm:text-sm">projects, served neat. pick a glass.</span>
      </h2>

      <div className="absolute inset-0 transition-transform duration-500 ease-out" style={{ transform: `translateX(${-page * cw}px)` }}>
        {L.planks.map((pl) => {
          const first = pl.page === 0 && pl.pageRow === 0;
          const t = first ? k : rowIn(pl.pageRow);
          const x0 = first ? lerp(zp.x0, L.margin, k) : L.margin + pl.page * cw;
          const x1 = first ? lerp(zp.x1, cw - L.margin, k) : cw - L.margin + pl.page * cw;
          const y = first ? lerp(zp.y, pl.y, k) : lerp(below, pl.y, t);
          return (
            <div key={pl.row} className="absolute" style={{ left: x0, width: x1 - x0, top: y, height: PLANK_HEIGHT, opacity: plankIn }} aria-hidden>
              <Plank />
            </div>
          );
        })}

        <ul aria-label="Projects">
          {L.slots.map((s) => {
            const moved = s.zoomed && s.page === 0 ? lerpBox(s.zoomed, s.expanded, k) : { ...s.expanded, y: lerp(below, s.expanded.y, rowIn(s.pageRow)) };
            // set the glass down on the plank: drop it by the empty rows under its foot
            const box = { ...moved, y: moved.y + (footPad(slotSpec(s.index)) * moved.h) / SPRITE_H };
            const plate = (
              <span className="absolute left-1/2 -translate-x-1/2" style={{ top: `calc(100% + 4px - ${(footPad(slotSpec(s.index)) * 100) / SPRITE_H}%)`, opacity: plates }}>
                {s.project ? <BrassPlate large>{s.project.name}</BrassPlate> : <BrassPlate large tarnished>soon</BrassPlate>}
              </span>
            );
            return (
              <li key={s.index} className="absolute" style={at(box)}>
                {s.project ? (
                  <button
                    type="button"
                    onClick={() => select(s.project)}
                    tabIndex={live ? 0 : -1}
                    className="group absolute inset-0 cursor-pointer focus-visible:outline-offset-4"
                    aria-label={`${s.project.name}: ${s.project.drink}. ${s.project.tagline} Open the recipe card.`}
                  >
                    <span className="absolute inset-0 transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2 group-hover:drop-shadow-[0_0_12px_#ff5fb8]">
                      <GlassArt project={s.project} />
                    </span>
                    <span className="pointer-events-none absolute -top-12 left-1/2 w-48 -translate-x-1/2 rounded border border-pink/60 bg-bg/95 px-2 py-1 text-center font-mono text-xs text-text opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      {s.project.tagline}
                    </span>
                    {plate}
                  </button>
                ) : (
                  <span className="absolute inset-0" aria-hidden>
                    <Cocktail spec={SPARE[s.index % SPARE.length]} level={0.15} glow={false} style={{ width: "100%", height: "100%", display: "block" }} />
                    {plate}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {live && L.pages > 1 && (
        <>
          {page > 0 && (
            <button type="button" onClick={() => setPage(page - 1)} aria-label="Previous shelf" className="pixel-bevel absolute top-1/2 left-4 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-sm text-text hover:text-hot">
              ◂
            </button>
          )}
          {page < L.pages - 1 && (
            <button type="button" onClick={() => setPage(page + 1)} aria-label="Next shelf" className="pixel-bevel absolute top-1/2 right-4 cursor-pointer bg-cell/90 px-2 py-3 font-pixel text-sm text-text hover:text-hot">
              ▸
            </button>
          )}
        </>
      )}
      {card}
    </div>
  );
});

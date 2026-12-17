import type { ReactNode } from "react";
import { NeonSign } from "../../bar/NeonSign";
import { localOrders, statsOf } from "../../data/popularity";
import { projects, type Project } from "../../data/projects";
import { cocktailAbv, skillById, strength } from "../../data/skills";
import { SHOWPIECES_ART } from "../../data/spriteArt";
import { useHub } from "../../sections/BarHub";
import { ProjectArt } from "../../sections/ProjectArt";
import { ArtImg, BottleArt } from "../../sections/SpriteArt";

/*
 * Dev only (roadmap phase 21): what is written on the menu's pages, each at one base size; `MenuScene` scales a whole
 * page to the screen, flat or turning.
 */

/** Three made-up drinks beside the real one, to see the list with more than one on it. */
export const DRINKS: Project[] = [
  ...projects,
  { ...projects[0], slug: "demo-1", name: "Demo: Sideboard", drink: "Night Shift", pinned: false, showpiece: undefined, tagline: "A made-up project for the mock-up.", ingredients: ["csharp", "avalonia"], flavor: ["quiet"], cocktail: { glass: "rocks", liquid: ["#22d3ee", "#0e7490"], garnish: "mint" } },
  { ...projects[0], slug: "demo-2", name: "Demo: Ledger", drink: "Slow Burn", pinned: false, showpiece: undefined, tagline: "Another made-up one.", ingredients: ["win32", "csharp", "nativeaot"], flavor: ["dry"], cocktail: { glass: "coupe", liquid: ["#fde68a", "#fb923c"], garnish: "orange" } },
  { ...projects[0], slug: "demo-3", name: "Demo: Relay", drink: "Cold Start", pinned: false, showpiece: undefined, tagline: "The last made-up one.", ingredients: ["nativeaot", "win32"], flavor: ["sharp"], cocktail: { glass: "highball", liquid: ["#4ade80", "#15803d"], garnish: "lime" } },
];
/** The drink the title page shows off. */
export const SIGNATURE = Math.max(0, DRINKS.findIndex((p) => p.pinned));

/** The show cocktail where a drink has one, else its glass; `px` screen px per pixel of the show cocktail's sprite. */
function Cocktail({ p, px }: { p: Project; px: number }) {
  const art = p.showpiece ? SHOWPIECES_ART[p.showpiece] : undefined;
  return art ? <ArtImg art={art} px={px} /> : <ProjectArt project={p} px={Math.round(px * 1.1)} />;
}

const heading = "font-pixel text-[10px] tracking-widest text-pink uppercase";

export function TitlePage({ open }: { open(i: number): void }) {
  const p = DRINKS[SIGNATURE];
  return (
    <div className="flex h-full flex-col items-center text-center">
      <h2 className="mt-3 flex flex-col items-center gap-3">
        <NeonSign text="MENU" px={6} />
        <span className="font-mono text-xs text-dim">every drink is one of the owner's projects</span>
      </h2>
      <button type="button" onClick={() => open(SIGNATURE)} className="group mt-auto mb-auto flex cursor-pointer flex-col items-center">
        <span data-halo="#6b1d6e" className="bg-[radial-gradient(ellipse_at_50%_55%,#6b1d6e,transparent_70%)] px-8 py-4 transition-[filter] group-hover:brightness-125">
          <Cocktail p={p} px={5} />
        </span>
        <span className="mt-2 font-pixel text-[10px] text-amber">✦ house signature</span>
        <span className="mt-2 font-pixel text-2xl neon-text">{p.drink}</span>
        <span className="mt-1 font-mono text-sm">{p.name}</span>
      </button>
      <p className="mb-2 font-mono text-[11px] text-dim">pour yourself a look</p>
    </div>
  );
}

export function ListPage({ pick, title }: { pick(i: number): void; title?: boolean }) {
  return (
    <>
      {title ? (
        <h2 className="flex flex-col items-center gap-2">
          <NeonSign text="MENU" px={4} />
          <span className="font-mono text-[11px] text-dim">every drink is one of the owner's projects</span>
        </h2>
      ) : (
        <h2 className={`${heading} text-center`}>the drinks</h2>
      )}
      <ol className="mt-4 space-y-1">
        {DRINKS.map((p, i) => (
          <li key={p.slug}>
            <button
              type="button"
              onClick={() => pick(i)}
              className="flex w-full cursor-pointer items-end gap-3 border-b border-dashed border-edge-2 px-1 py-2 text-left hover:text-hot"
            >
              <ProjectArt project={p} px={2} />
              <span className="min-w-0 flex-1 pb-1">
                <span className="block font-pixel text-xs">
                  {p.drink}
                  {p.pinned && <span className="ml-2 text-amber">✦</span>}
                </span>
                <span className="block truncate font-mono text-xs text-dim">{p.name}</span>
              </span>
              <span className="pb-1 font-mono text-xs text-dim">~{cocktailAbv(p)}%</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 font-mono text-[11px] text-dim">
        <span className="text-amber">✦</span> house signature · strength from what goes in
      </p>
    </>
  );
}

/** The bottles that go in, the base first; a bottle opens its label. */
function Recipe({ p, px }: { p: Project; px: number }) {
  const { openLabel } = useHub();
  return (
    <ul className="flex items-end justify-center gap-1">
      {p.ingredients.map((id, i) => {
        const s = skillById(id);
        if (!s) return null;
        return (
          <li key={id} className="flex min-w-0 flex-1 justify-center">
            <button
              type="button"
              onClick={() => openLabel(id)}
              className="group flex w-full cursor-pointer flex-col items-center"
              aria-label={`${s.name}, ${s.abv}%${i === 0 ? ", the base" : ""}: read the bottle's label`}
            >
              <span className="transition-transform group-hover:-translate-y-1">
                <BottleArt skill={s} px={px} />
              </span>
              <span className="mt-1 w-full border-t-2 border-edge-2 pt-1 font-mono text-[10px] leading-tight group-hover:text-hot">
                {s.name}
                <span className="block text-dim">{s.abv}%</span>
              </span>
              <span className="h-3 font-pixel text-[8px] text-amber">{i === 0 ? "base" : ""}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function RecipePage({ p }: { p: Project }) {
  return (
    <div className="flex h-full flex-col text-center">
      <h3 className="font-pixel text-sm text-lilac-2">{p.drink}</h3>
      <div data-halo="#6b1d6e" className="my-auto flex justify-center bg-[radial-gradient(ellipse_at_50%_55%,#6b1d6e,transparent_68%)] py-2">
        <Cocktail p={p} px={5} />
      </div>
      <p className={`${heading} mb-3`}>the recipe</p>
      <Recipe p={p} px={2} />
    </div>
  );
}

/** The one button of the page: a plate pressed into the leather. */
function Order({ order }: { order(): void }) {
  return (
    <button
      type="button"
      onClick={order}
      className="w-full cursor-pointer border-[3px] border-[#f5a83c] bg-[#4a0f52] px-4 py-2.5 font-pixel text-sm text-[#ffe6a8] shadow-[inset_0_0_0_2px_#1c0626,inset_0_0_0_4px_#a4541f,0_4px_0_#14031f] hover:bg-[#6b1572] active:translate-y-0.5 active:shadow-[inset_0_0_0_2px_#1c0626,inset_0_0_0_4px_#a4541f,0_2px_0_#14031f]"
    >
      ▸ order
    </button>
  );
}

/** The links, printed as a line of the page rather than as buttons. */
function Links({ p }: { p: Project }) {
  const link = "border-b-2 border-dotted border-edge-2 pb-0.5 hover:border-hot hover:text-hot";
  return (
    <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-xs text-lilac-2">
      <a href={p.url ?? p.repo} target="_blank" rel="noopener noreferrer" className={link}>
        project page
      </a>
      <a href={p.repo} target="_blank" rel="noopener noreferrer" className={link}>
        github
      </a>
      {p.releases && (
        <a href={`${p.repo}/releases/latest`} target="_blank" rel="noopener noreferrer" className={link}>
          download
        </a>
      )}
    </p>
  );
}

function Flavor({ p }: { p: Project }) {
  return (
    <p className="flex flex-wrap justify-center gap-1.5 font-mono text-xs">
      {p.flavor.map((f) => (
        <span key={f} className="border border-lilac/50 px-2 text-lilac-2">
          {f}
        </span>
      ))}
    </p>
  );
}

function numbers(p: Project) {
  const stats = statsOf(p.slug);
  const had = localOrders()[p.slug] ?? 0;
  return [
    stats?.stars ? `★ ${stats.stars}` : "",
    stats?.downloads ? `${stats.downloads} download${stats.downloads === 1 ? "" : "s"}` : "",
    had > 0 ? `you've had ${had}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function InfoPage({ p, order }: { p: Project; order(): void }) {
  const abv = cocktailAbv(p);
  return (
    <div className="flex h-full flex-col text-center">
      <h3 className="font-pixel text-2xl neon-text">{p.name}</h3>
      <p className="mt-2 font-pixel text-[10px] text-amber">
        ~{abv}% ABV · {strength(abv).drink}
      </p>
      <p className="mt-3 font-mono text-sm">{p.tagline}</p>
      <div className="mt-3">
        <Flavor p={p} />
      </div>
      <p className="mt-3 border-t-2 border-dashed border-edge-2 pt-3 font-mono text-xs leading-relaxed text-text/90">{p.description}</p>
      <p className="mt-2 font-mono text-[11px] text-dim">{numbers(p)}</p>
      <div className="mt-auto grid gap-3">
        <Order order={order} />
        <Links p={p} />
      </div>
    </div>
  );
}

/** A whole drink on one page: the clipboard's sheet. */
export function DrinkCard({ p, order }: { p: Project; order(): void }) {
  const abv = cocktailAbv(p);
  return (
    <div className="flex h-full flex-col text-center">
      <div className="flex items-end justify-center gap-4">
        <Cocktail p={p} px={2} />
        <div className="min-w-0 pb-1 text-left">
          <p className="font-pixel text-[10px] text-lilac-2">
            {p.drink}
            {p.pinned && <span className="ml-2 text-amber">✦</span>}
          </p>
          <h3 className="mt-1 font-pixel text-xl neon-text">{p.name}</h3>
          <p className="mt-1 font-pixel text-[10px] text-amber">
            ~{abv}% ABV · {strength(abv).drink}
          </p>
        </div>
      </div>
      <p className="mt-2 font-mono text-xs">{p.tagline}</p>
      <div className="mt-3">
        <Recipe p={p} px={1.5} />
      </div>
      <div className="mt-1">
        <Flavor p={p} />
      </div>
      {/* a long description scrolls, so the button and the links never leave the page */}
      <p className="mt-2 min-h-0 flex-1 overflow-y-auto font-mono text-[11px] leading-snug text-text/90 [scrollbar-width:none]">{p.description}</p>
      <div className="mt-2 grid gap-2.5">
        <Order order={order} />
        <Links p={p} />
      </div>
    </div>
  );
}

/** The arrows and the page's number, on the page itself. */
export function Foot({ prev, next, children, className = "" }: { prev?: (() => void) | null; next?: (() => void) | null; children?: ReactNode; className?: string }) {
  const arrow = "cursor-pointer px-2 py-1 font-pixel text-sm text-[#f5a83c] hover:text-hot disabled:cursor-default disabled:opacity-30";
  return (
    <div className={`flex h-7 shrink-0 items-center gap-2 font-pixel text-[10px] text-dim ${className}`}>
      {prev !== undefined && (
        <button type="button" onClick={prev ?? undefined} disabled={!prev} aria-label="Previous page" className={arrow}>
          ◂
        </button>
      )}
      <span>{children}</span>
      {next !== undefined && (
        <button type="button" onClick={next ?? undefined} disabled={!next} aria-label="Next page" className={arrow}>
          ▸
        </button>
      )}
    </div>
  );
}

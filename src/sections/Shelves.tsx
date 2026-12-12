import { useEffect, useState, type ReactNode } from "react";
import { NeonSign } from "../bar/NeonSign";
import { PixelSprite } from "../bar/PixelSprite";
import { BrassPlate } from "./BrassPlate";
import { dustyBottles, projects, type Project } from "../data/projects";
import { ProjectArt } from "./ProjectArt";
import { RecipeCard } from "./RecipeCard";

const BOTTLE = [
  "......gg......", "......gg......", ".....gddg.....", ".....gddg.....", "....gddddg....",
  "...gddddddg...", "...gddddddg...", "...gdlllldg...", "...gdlllldg...", "...gdlllldg...",
  "...gddddddg...", "...gddddddg...", "...gddddddg...", "...gggggggg...",
];
const DUSTY = { g: "#3a2352", d: "#1c1028", l: "#2c1a40" };

/** The back bar: every project is a cocktail on a shelf; clicking one opens its recipe card. */
export function Shelves() {
  const [open, setOpen] = useState<Project | null>(null);

  // #drink/<slug> opens a card directly, so a card can be linked.
  useEffect(() => {
    const fromHash = () => {
      const slug = location.hash.match(/^#drink\/(.+)$/)?.[1];
      setOpen(projects.find((p) => p.slug === slug) ?? null);
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, []);

  const select = (p: Project | null) => {
    if (p) location.hash = `drink/${p.slug}`;
    else history.replaceState(null, "", location.pathname + location.search);
    setOpen(p);
  };

  // Fill the last shelf up with dusty bottles (a row holds 4 on wide screens, 2 on phones).
  const filled = projects.length + dustyBottles;
  const slots: (Project | null)[] = [...projects, ...Array<null>(Math.ceil(filled / 4) * 4 - projects.length).fill(null)];

  return (
    <section id="on-tap" className="shelf-wall relative py-20" aria-labelledby="tap-title">
      <h2 id="tap-title" className="flex flex-col items-center gap-3 px-4">
        <NeonSign text="ON TAP" px={7} />
        <span className="sr-only">On tap: projects</span>
        <span className="font-mono text-sm text-dim">projects, served neat. pick a glass.</span>
      </h2>

      <ul className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-y-16 px-4 sm:grid-cols-4">
        {slots.map((p, i) => (
          <li key={p?.slug ?? `dust-${i}`} className="relative flex">
            {p ? (
              <button
                type="button"
                onClick={() => select(p)}
                className="group flex h-full w-full cursor-pointer flex-col items-center justify-end focus-visible:outline-offset-4"
                aria-label={`${p.name}: ${p.drink}. ${p.tagline} Open the recipe card.`}
              >
                <span className="relative transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
                  <ProjectArt project={p} px={5} />
                  <span className="pointer-events-none absolute -top-10 left-1/2 w-48 -translate-x-1/2 rounded border border-pink/60 bg-bg/95 px-2 py-1 text-center font-mono text-xs text-text opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    {p.tagline}
                  </span>
                </span>
                <Plank>
                  <BrassPlate>{p.name}</BrassPlate>
                </Plank>
              </button>
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-end" aria-hidden>
                <span className="opacity-60">
                  <PixelSprite rows={BOTTLE} palette={DUSTY} px={5} />
                </span>
                <Plank>
                  <BrassPlate tarnished>soon</BrassPlate>
                </Plank>
              </span>
            )}
          </li>
        ))}
      </ul>

      <RecipeCard project={open} onClose={() => select(null)} />
    </section>
  );
}

/** This slot's piece of a shelf plank (the pieces join into one shelf per row), with the warm strip light under it. */
export function Plank({ children }: { children?: ReactNode }) {
  return (
    <span className="relative flex h-6 w-full items-center justify-center bg-[linear-gradient(#8a5634_0_2px,#5a3420_2px,#3a1f12_70%,#2a160e)] shadow-[0_12px_28px_rgba(251,146,60,0.3)]">
      {children}
      <span className="absolute inset-x-[4%] -bottom-1 h-[3px] bg-[#fdba74] shadow-[0_0_10px_#fb923c]" aria-hidden />
    </span>
  );
}

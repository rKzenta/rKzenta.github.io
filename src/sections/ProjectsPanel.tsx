import type { ReactNode } from "react";
import { NeonSign } from "../bar/NeonSign";
import { PixelSprite } from "../bar/PixelSprite";
import { dustyBottles, projects } from "../data/projects";
import { useHub } from "./BarHub";
import { BrassPlate } from "./BrassPlate";
import { ProjectArt } from "./ProjectArt";

const BOTTLE = [
  "......gg......", "......gg......", ".....gddg.....", ".....gddg.....", "....gddddg....",
  "...gddddddg...", "...gddddddg...", "...gdlllldg...", "...gdlllldg...", "...gdlllldg...",
  "...gddddddg...", "...gddddddg...", "...gddddddg...", "...gggggggg...",
];
const DUSTY = { g: "#3a2352", d: "#1c1028", l: "#2c1a40" };

/** The full list of projects, every one a cocktail on a shelf; a glass opens its recipe card. Temporary home until
 * the counter menu (roadmap phase 05). */
export function ProjectsPanel() {
  const { openCard } = useHub();
  // Fill the last shelf up with dusty bottles (a row holds 4 on wide screens, 2 on phones).
  const filled = projects.length + dustyBottles;
  const slots = [...projects, ...Array<null>(Math.ceil(filled / 4) * 4 - projects.length).fill(null)];

  return (
    <div className="px-4 pt-8 pb-10 sm:px-8">
      <h2 id="projects-title" className="flex flex-col items-center gap-3">
        <NeonSign text="ON TAP" px={5} />
        <span className="sr-only">On tap: projects</span>
        <span className="font-mono text-sm text-dim">projects, served neat. pick a glass.</span>
      </h2>

      <ul className="mt-10 grid grid-cols-2 gap-y-12 sm:grid-cols-4">
        {slots.map((p, i) => (
          <li key={p?.slug ?? `dust-${i}`} className="relative flex">
            {p ? (
              <button
                type="button"
                onClick={() => openCard(p.slug)}
                className="group flex h-full w-full cursor-pointer flex-col items-center justify-end focus-visible:outline-offset-4"
                aria-label={`${p.name}: ${p.drink}. ${p.tagline} Open the recipe card.`}
              >
                <span className="relative transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
                  <ProjectArt project={p} px={4} />
                </span>
                <Plank>
                  <BrassPlate>{p.name}</BrassPlate>
                </Plank>
              </button>
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-end" aria-hidden>
                <span className="opacity-60">
                  <PixelSprite rows={BOTTLE} palette={DUSTY} px={4} />
                </span>
                <Plank>
                  <BrassPlate tarnished>soon</BrassPlate>
                </Plank>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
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

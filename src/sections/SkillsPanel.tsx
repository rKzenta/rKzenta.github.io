import type { ReactNode } from "react";
import { BottleArt } from "./SpriteArt";
import { NeonSign } from "../bar/NeonSign";
import { barTools, shelves, STRENGTHS, TOOL_NAMES } from "../data/skills";
import { BarToolArt } from "./BackBar";
import { useHub } from "./BarHub";
import { NamePlate } from "../bar/NamePlate";

const SHELF_NAMES = ["top shelf: the hard stuff", "bottom shelf: frameworks, tech and libraries"];

/** What she pours: the cabinet's two bottle shelves up close (a bottle opens its label card), the strength scale and
 * the bar tools. */
export function SkillsPanel() {
  const { openLabel } = useHub();
  return (
    <div className="px-4 pt-8 pb-10 sm:px-8">
      <h2 id="skills-title" className="flex flex-col items-center gap-3">
        <NeonSign text="MENU" px={5} />
        <span className="sr-only">Menu: skills</span>
        <span className="font-mono text-sm text-dim">every bottle is something the owner works with. pick one.</span>
      </h2>

      <div className="mt-6 flex flex-col items-center gap-2">
        <NamePlate name="the stronger, the more fundamental" />
        <ol className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-xs text-dim">
          {STRENGTHS.map((s) => (
            <li key={s.abv}>
              <span className="text-amber">{s.drink}</span> {s.meaning.split(":")[0]}
            </li>
          ))}
        </ol>
      </div>

      {shelves.map((row, i) => (
        <section key={i} className="mt-8" aria-label={SHELF_NAMES[i]}>
          <h3 className="mb-2 font-pixel text-xs text-lilac-2">{SHELF_NAMES[i]}</h3>
          <ul className="grid grid-cols-4 gap-y-6 sm:grid-cols-8">
            {row.map((s) => (
              <li key={s.id} className="flex">
                <button
                  type="button"
                  onClick={() => openLabel(s.id)}
                  className="group flex w-full cursor-pointer flex-col items-center justify-start focus-visible:outline-offset-4"
                  aria-label={`${s.name}, ${s.abv}% ABV. Read the label.`}
                >
                  {/* bottles differ in height: each stands on the bottom of one tall box, so every plank of a row lines up */}
                  <span className="flex h-[112px] items-end">
                    <BottleArt
                      skill={s}
                      px={2}
                      lit
                      litClassName="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                      className="transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2"
                    />
                  </span>
                  <Plank />
                  <span className="mt-2 text-center font-mono text-xs leading-tight text-text group-hover:text-hot">
                    {s.name}
                    <span className="block text-dim">{s.abv}%</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-10" aria-labelledby="tools-title">
        <h3 id="tools-title" className="mb-3 text-center font-pixel text-sm text-lilac-2">
          bar tools
        </h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {barTools.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-lg border border-edge bg-panel p-2">
              <span className="grid size-16 shrink-0 place-items-center rounded border border-edge-2 bg-cell">
                <BarToolArt tool={t.tool} px={3} />
              </span>
              <span className="min-w-0 font-mono text-sm">
                <span className="block text-hot">{t.name}</span>
                <span className="block text-xs text-dim">the {TOOL_NAMES[t.tool]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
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

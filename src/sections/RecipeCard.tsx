import { useState } from "react";
import { TIPSY_LINES, useTipsy } from "../bar/tipsy";
import type { Project } from "../data/projects";
import { skillById } from "../data/skills";
import { useHub } from "./BarHub";
import { BarModal } from "./BarModal";
import { ProjectArt } from "./ProjectArt";

/** A drink description card: art, recipe (stack), flavor (tags) and the way to the project. */
export function RecipeCard({ project, onClose }: { project: Project | null; onClose: () => void }) {
  return (
    <BarModal open={!!project} onClose={onClose} labelledBy="recipe-title">
      {project && <Recipe p={project} />}
    </BarModal>
  );
}

function Recipe({ p }: { p: Project }) {
  const [fill, setFill] = useState(1);
  const { level, drink } = useTipsy();
  const { openLabel } = useHub();

  const sip = () => {
    if (fill <= 0) return setFill(1);
    const start = performance.now();
    const step = (t: number) => {
      const f = Math.max(0, 1 - (t - start) / 900);
      setFill(f);
      if (f > 0) requestAnimationFrame(step);
      else drink();
    };
    requestAnimationFrame(step);
  };

  return (
    <>
      <div className="flex justify-center rounded-t-xl bg-[radial-gradient(circle_at_50%_60%,#2a1238,#0a0510_70%)] pt-8 pb-4">
        <ProjectArt project={p} px={9} fill={fill} />
      </div>
      <div className="px-6 pt-2 pb-6">
        <p className="font-pixel text-xs text-lilac-2">{p.drink}</p>
        <h3 id="recipe-title" className="mt-1 font-pixel text-2xl neon-text">{p.name}</h3>
        <p className="mt-2 font-mono text-sm">{p.tagline}</p>

        <dl className="mt-5 grid gap-4 font-mono text-sm sm:grid-cols-2">
          <div>
            <dt className="font-pixel text-xs text-pink">ingredients</dt>
            <dd className="mt-1">
              <ul className="space-y-0.5">
                {p.ingredients.map((id) => {
                  const s = skillById(id);
                  return (
                    <li key={id} className="border-b border-dashed border-edge">
                      <button
                        type="button"
                        onClick={() => openLabel(id)}
                        className="flex w-full cursor-pointer justify-between text-left hover:text-pink"
                        aria-label={`${s?.name ?? id}: read the bottle's label`}
                      >
                        <span>{s?.name ?? id}</span>
                        <span className="text-dim">{s ? `${s.abv}%` : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="font-pixel text-xs text-pink">flavor</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {p.flavor.map((f) => (
                <span key={f} className="rounded border border-lilac/50 px-2 text-lilac-2">{f}</span>
              ))}
            </dd>
          </div>
        </dl>
        <p className="mt-5 font-mono text-sm leading-relaxed text-text/90">{p.description}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          <a href={p.url ?? p.repo} className="rounded bg-pink px-4 py-2 font-pixel text-xs text-bg hover:bg-hot">
            project page
          </a>
          <a href={p.repo} className="rounded border border-pink px-4 py-2 font-pixel text-xs text-pink hover:bg-pink/10">
            github
          </a>
          {p.releases && (
            <a href={`${p.repo}/releases/latest`} className="rounded border border-lilac px-4 py-2 font-pixel text-xs text-lilac-2 hover:bg-lilac/10">
              latest release
            </a>
          )}
          <button
            type="button"
            onClick={sip}
            className="ml-auto cursor-pointer rounded border border-edge-2 px-4 py-2 font-pixel text-xs text-dim hover:border-pink hover:text-pink"
          >
            {fill <= 0 ? "refill" : "drink"}
          </button>
        </div>
        {fill <= 0 && level > 0 && <p className="mt-3 font-mono text-xs text-lilac-2">“{TIPSY_LINES[level]}”</p>}
      </div>
    </>
  );
}

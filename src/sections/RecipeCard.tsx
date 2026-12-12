import { useEffect, useRef, useState } from "react";
import { TIPSY_LINES, useTipsy } from "../bar/tipsy";
import type { Project } from "../data/projects";
import { ProjectArt } from "./ProjectArt";

/** A drink description card: art, recipe (stack), flavor (tags) and the way to the project. */
export function RecipeCard({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [fill, setFill] = useState(1);
  const { level, drink } = useTipsy();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) d.showModal();
    if (!project && d.open) d.close();
    setFill(1);
  }, [project]);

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

  const p = project;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,560px)] overflow-visible bg-transparent p-0 text-text backdrop:bg-[#05030a]/80 backdrop:backdrop-blur-sm"
      aria-labelledby="recipe-title"
    >
      {p && (
        <div className="neon-box scanlines relative rounded-xl bg-bg">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 grid size-8 cursor-pointer place-items-center rounded-full border border-edge-2 font-mono text-dim hover:text-pink"
            aria-label="Close"
          >
            ✕
          </button>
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
                    {p.ingredients.map((i) => (
                      <li key={i} className="flex justify-between border-b border-dashed border-edge">
                        <span>{i}</span>
                        <span className="text-dim">×1</span>
                      </li>
                    ))}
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
        </div>
      )}
    </dialog>
  );
}

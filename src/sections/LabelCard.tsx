import { BottleArt } from "./SpriteArt";
import { LABEL_COLOR, projectsWith, skillById, strength, type Skill } from "../data/skills";
import { useHub } from "./BarHub";
import { BarModal } from "./BarModal";
import { ProjectArt } from "./ProjectArt";

/** A skill bottle's label, read up close: strength and what it means, category, what I did with it, the cocktails it
 * goes into (links to their recipe cards). Opens over everything else. */
export function LabelCard() {
  const { label, closeLabel } = useHub();
  const skill = label ? skillById(label) : undefined;
  return (
    <BarModal open={!!skill} onClose={closeLabel} labelledBy="label-title" className="w-[min(92vw,520px)]">
      {skill && <Label s={skill} />}
    </BarModal>
  );
}

function Label({ s }: { s: Skill }) {
  const { bottle, shelveBottle, closeLabel, openCard } = useHub();
  const { drink, meaning } = strength(s.abv);
  const cocktails = projectsWith(s.id);
  const years = s.since ? new Date().getFullYear() - s.since : 0;
  const color = LABEL_COLOR[s.category];
  return (
    <div className="grid gap-6 px-6 pt-8 pb-6 sm:grid-cols-[auto_1fr]">
      <div className="flex justify-center rounded-lg bg-[radial-gradient(circle_at_50%_60%,#2a1238,#0a0510_70%)] px-6 py-4">
        <BottleArt skill={s} px={5} className="drop-shadow-[0_0_12px_rgba(255,95,184,0.35)]" />
      </div>
      <div className="min-w-0">
        <p className="font-pixel text-xs" style={{ color }}>
          {s.category}
        </p>
        <h3 id="label-title" className="mt-1 font-pixel text-2xl neon-text">
          {s.name}
        </h3>
        <p className="mt-2 font-pixel text-sm text-amber">
          {s.abv}% ABV · {drink}
        </p>
        <p className="mt-1 font-mono text-xs text-dim">{meaning}</p>
        <p className="mt-4 font-mono text-sm leading-relaxed text-text/90">{s.note}</p>
        {years > 0 && (
          <p className="mt-2 font-mono text-xs text-lilac-2">
            aged {years} year{years === 1 ? "" : "s"} (since {s.since})
          </p>
        )}

        <div className="mt-5">
          <p className="font-pixel text-xs text-pink">in cocktails</p>
          {cocktails.length ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {cocktails.map((p) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    onClick={() => openCard(p.slug)}
                    className="flex cursor-pointer items-center gap-2 rounded border border-edge-2 py-1 pr-3 pl-1 font-mono text-sm hover:border-pink hover:text-pink"
                  >
                    <ProjectArt project={p} px={1} />
                    {p.drink} <span className="text-dim">({p.name})</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 font-mono text-sm text-dim">none on the menu yet</p>
          )}
        </div>

        {bottle === s.id && (
          <button
            type="button"
            onClick={() => {
              shelveBottle();
              closeLabel();
            }}
            className="mt-6 cursor-pointer rounded border border-edge-2 px-4 py-2 font-pixel text-xs text-dim hover:border-pink hover:text-pink"
          >
            put it back
          </button>
        )}
      </div>
    </div>
  );
}

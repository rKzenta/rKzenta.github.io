import { NeonSign } from "../bar/NeonSign";
import { PixelSprite } from "../bar/PixelSprite";
import { barTools, skills } from "../data/skills";

/** What she pours: the skills, the same drinks as the README menu. Temporary home until the skill bottles (roadmap
 * phase 04). */
export function SkillsPanel() {
  return (
    <div className="px-4 pt-8 pb-10 sm:px-8">
      <h2 id="skills-title" className="flex flex-col items-center gap-3">
        <NeonSign text="MENU" px={5} />
        <span className="sr-only">Menu: skills</span>
        <span className="flex w-full max-w-sm items-center gap-4" aria-hidden>
          <span className="h-0.5 flex-1 bg-pink/60" />
          <span className="font-mono text-xs text-dim">house specials</span>
          <span className="h-0.5 flex-1 bg-pink/60" />
        </span>
      </h2>
      <ul className="mt-8 grid gap-3 md:grid-cols-2">
        {skills.map((s) => (
          <li key={s.key} className="flex items-center gap-4 rounded-xl border border-edge bg-panel p-3 transition-colors hover:border-pink/60">
            <span className="grid size-16 shrink-0 place-items-center rounded-lg border border-edge-2 bg-cell">
              <PixelSprite rows={s.rows} palette={s.palette} px={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-lg font-bold text-hot [text-shadow:0_0_6px_var(--color-pink)]">{s.name}</span>
                <span className="shrink-0 font-mono text-sm text-lilac-2">[{s.tag}]</span>
              </span>
              <span className="block font-mono text-sm text-text">{s.desc}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-10 flex flex-col items-center gap-4">
        <h3 className="font-pixel text-sm text-lilac-2">bar tools</h3>
        <img
          draggable={false}
          src={`https://skillicons.dev/icons?i=${barTools}&perline=9`}
          alt="C#, .NET, C++, Visual Studio, VS Code, Git, GitHub, GitHub Actions, Windows"
          className="max-w-full"
          loading="lazy"
        />
      </div>
    </div>
  );
}

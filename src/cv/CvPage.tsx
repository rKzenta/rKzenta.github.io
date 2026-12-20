import { GLASS_ART } from "../data/glassArt";
import { sortProjects, statsOf } from "../data/popularity";
import { contacts, profile } from "../data/profile";
import type { Project } from "../data/projects";
import { cocktailAbv, skillById, skillGroups, skillLevel, strength } from "../data/skills";

/*
 * The quick read (roadmap phase 11c): the site in one plain page for someone who won't walk into the bar. Who the owner
 * is, what was built, the skills and how to reach them, from the same data as the bar. Rendered to static HTML at build
 * time (`render.tsx`, `tools/prerender.ts`), so it stays pure: no hooks, no effects, nothing that needs a browser.
 */

/** The street, layer over layer, as one strip at the top. */
const STREET = ["/art/street-far.png", "/art/street-mid.png", "/art/street-near.png"];

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The drink's glass: empty in the HTML, filled by `client.ts` (`data-drink`) when scripts run. */
function DrinkAside({ p }: { p: Project }) {
  const src = "art" in p.cocktail ? p.cocktail.art : GLASS_ART[p.cocktail.glass].src;
  return (
    <aside className="cv-drink" aria-label={`In the bar: ${p.drink}`}>
      <img src={src} alt="" width={56} height={72} draggable={false} data-drink={"art" in p.cocktail ? undefined : p.slug} />
      <p>
        <span className="cv-small">in the bar</span>
        <br />
        {p.drink}
        <br />
        <span className="cv-small">{cocktailAbv(p)}% ABV</span>
      </p>
    </aside>
  );
}

function ProjectEntry({ p }: { p: Project }) {
  const stats = statsOf(p.slug);
  const uses = p.ingredients.map((id) => skillById(id)?.name).filter(Boolean);
  return (
    <article className="cv-project">
      <div>
        <h3>{p.name}</h3>
        <p className="cv-lead">{p.tagline}</p>
        <p>{p.description}</p>
        {uses.length > 0 && (
          <p className="cv-meta">
            <span className="cv-label">Built with</span> {uses.join(", ")}
          </p>
        )}
        {stats && (
          <p className="cv-meta">
            <span className="cv-label">On GitHub</span> {plural(stats.stars, "star")} · {plural(stats.downloads, "download")}
          </p>
        )}
        <p className="cv-links">
          <a href={p.url ?? p.repo} {...external}>
            project page
          </a>
          <a href={p.repo} {...external}>
            source
          </a>
          {p.releases && (
            <a href={`${p.repo}/releases/latest`} {...external}>
              latest release
            </a>
          )}
        </p>
      </div>
      <DrinkAside p={p} />
    </article>
  );
}

export function CvPage() {
  const year = new Date().getFullYear();
  return (
    <>
      <div className="cv-street" aria-hidden>
        {STREET.map((src) => (
          <img key={src} src={src} alt="" draggable={false} />
        ))}
      </div>
      <div className="cv-body">
        <header className="cv-header">
          <img className="cv-avatar" src="/art/avatar.png" alt={`${profile.name}'s avatar`} width={96} height={96} />
          <div>
            <h1>{profile.name}</h1>
            <p className="cv-handle">{profile.handle}</p>
            <p className="cv-role">{profile.role}</p>
            <p className="cv-small">on GitHub since {profile.since}</p>
          </div>
        </header>

        <nav className="cv-come" aria-label="The bar">
          <a href="/#inside">come in ▸</a>
          <span className="cv-small">the same, told by a bartender in a neon bar</span>
        </nav>

        <section aria-labelledby="cv-about">
          <h2 id="cv-about">About</h2>
          {profile.about.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </section>

        <section aria-labelledby="cv-projects">
          <h2 id="cv-projects">Projects</h2>
          {sortProjects("popular", {}).map((p) => (
            <ProjectEntry key={p.slug} p={p} />
          ))}
        </section>

        <section aria-labelledby="cv-skills">
          <h2 id="cv-skills">Skills</h2>
          <p className="cv-small">
            Core: the foundations everything else stands on. Strong: frameworks used in shipped work. Working: narrower
            tools and libraries.<span className="cv-abv"> In the bar each skill is a bottle; the small print is its strength.</span>
          </p>
          {skillGroups().map(({ category, title, list }) => (
            <div key={category} className="cv-group">
              <h3>{title}</h3>
              <ul>
                {list.map((s) => (
                  <li key={s.id}>
                    <p>
                      <strong>{s.name}</strong> <span className={`cv-level cv-${skillLevel(s.abv)}`}>{skillLevel(s.abv)}</span>
                      {s.since && <span className="cv-small"> · since {s.since} ({year - s.since}+ years)</span>}
                      <span className="cv-small cv-abv">
                        {" "}
                        · {strength(s.abv).drink}, {s.abv}% ABV
                      </span>
                    </p>
                    <p>{s.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section aria-labelledby="cv-contact">
          <h2 id="cv-contact">Contact</h2>
          <ul className="cv-contacts">
            {contacts.map((c) => (
              <li key={c.href}>
                <span className="cv-label">{c.label}</span>{" "}
                <a href={c.href} {...external}>
                  {c.value}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className="cv-footer">
          <a href="/#inside">come in ▸</a>
          <p className="cv-small">
            {profile.handle}'s bar at rkzenta.github.io: the projects are cocktails, the skills are bottles, Vesper pours.
          </p>
        </footer>
      </div>
    </>
  );
}

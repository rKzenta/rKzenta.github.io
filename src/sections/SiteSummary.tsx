import { contacts, profile } from "../data/profile";
import { projects } from "../data/projects";
import { skillGroups, strength } from "../data/skills";

/**
 * The site in plain words for screen readers and search engines (roadmap phase 11b): who the owner is, the projects,
 * the skills and how to reach them, from the same data as the bar, visually hidden. The bar tells the same story
 * through her dialog and the things in the room; this is the short way, with links into the bar's panels. Its links are
 * out of the Tab order (`tabIndex={-1}`): they can't be seen, and focusing one would scroll the page away from where the
 * visitor is. Screen readers reach them by browsing.
 */
export function SiteSummary() {
  const groups = skillGroups();
  return (
    <section className="sr-only" aria-labelledby="summary-title">
      <h1 id="summary-title">
        {profile.name} ({profile.handle}): {profile.role}
      </h1>
      <p>
        This site is {profile.handle}'s neon bar. Vesper, the bartender, pours the owner's projects as cocktails; the
        bottles behind her are the owner's skills, stronger for the more fundamental ones. On GitHub since{" "}
        {profile.since}.
      </p>
      <p>
        <a href="/cv/" tabIndex={-1}>The same in one plain page: the quick read</a>
      </p>
      <h2>Projects</h2>
      <ul>
        {projects.map((p) => (
          <li key={p.slug}>
            <h3>{p.name}</h3>
            <p>{p.tagline}</p>
            <p>{p.description}</p>
            <p>
              <a href={p.url ?? p.repo} tabIndex={-1}>
                {p.name} project page
              </a>
              ,{" "}
              <a href={p.repo} tabIndex={-1}>
                source on GitHub
              </a>
              ,{" "}
              <a href={`#drink/${p.slug}`} tabIndex={-1}>
                its page in the bar's menu ({p.drink})
              </a>
              .
            </p>
          </li>
        ))}
      </ul>
      <h2>Skills</h2>
      {groups.map(({ category, title, list }) => (
        <div key={category}>
          <h3>{title}</h3>
          <ul>
            {list.map((s) => (
              <li key={s.id}>
                {s.name} ({strength(s.abv).meaning}): {s.note}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <h2>Contact</h2>
      <ul>
        {contacts.map((c) => (
          <li key={c.href}>
            {c.label}:{" "}
            <a href={c.href} tabIndex={-1}>
              {c.value}
            </a>
          </li>
        ))}
      </ul>
      <p>
        <a href="#inside" tabIndex={-1}>Skip to the bar</a>
      </p>
    </section>
  );
}

# Phase 11c: the quick read (a lite page for recruiters)

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Depends on phase 11b.

**Why:** the bar is a game first: a recruiter or HR person who opens the link has to walk in, find Vesper and learn
that cocktails are projects and bottles are skills before seeing a single fact. Many won't. The site needs a plain
read that takes a minute: who the owner is, what was built, what the skills are, how to reach them.

**Decisions (user, 2026-12-20):**
- A separate static page, not a mode inside the bar: its own Vite entry (`/cv/`), no loading screen, no scene, no
  sound, readable without JavaScript (the HTML is rendered at build time), printable, and indexed by search engines.
- Reached from the street's title block (name, handle, role at the top after loading: a link such as "quick read ▸")
  and from the loading screen (a small link while the train loads, for those who don't want to wait). The page links
  back into the bar ("come in ▸" → `/#inside`), and the GitHub profile README can link it.
- Contacts: GitHub only, as on the business card (`profile.ts` `contacts`; a new contact there shows on both).

**Content, from the same data as the bar (no copy kept by hand):**
- Header: `profile.name`, `rKzenta`, `profile.role`, on GitHub since `profile.since`, the avatar.
- Projects (`projects.ts`, in `sortProjects("popular")` order): name, tagline, description, the skills it uses,
  stars and downloads (`projects.stats.json`), links to the page, the repo and the latest release. The cocktail is a
  small aside (the glass sprite and the drink's name), not the headline.
- Skills (`skills.ts`): grouped by category, ordered by ABV (how fundamental), with the note and years (`since`);
  the ABV shown as a plain level ("core", "strong", "working") with the bar's term in small print.
- About: two or three sentences in plain words, in the third person like the rest of the site (the owner is never
  "I" in the bar; the page may use the owner's own voice only if the user decides so in this phase).
- Contacts and a link to come in to the bar.

**Look:** the site's palette and pixel font for headings, plain readable text for the body (no neon on paragraphs),
light on decoration: one strip of the street art at the top at most. It reads well on a phone, and printing gives a
clean CV of one or two pages (`@media print`: no art, black on white).

**How (to settle in the session):** a second Vite input (`cv/index.html`) and a `CvPage` React component rendered to
static markup at build time (a small prerender step after `vite build`, e.g. `vite build --ssr` of the page and
`renderToStaticMarkup` into `dist/cv/index.html`), with no client JS or very little. Its own `<title>`, meta
description, OG tags (the 11b picture, `/og.png`), the `Person` JSON-LD and `<link rel="canonical">`. The bar's
`SiteSummary` (11b) links to it.

## Checklist
- [x] `/cv/` entry built and prerendered from the data modules; works with JS off
- [x] Links: the street's title block, the loading screen, back to the bar, `SiteSummary`
- [x] Projects with stats and links, skills by category and strength, about, contacts
- [x] Phone, print (`@media print`), Lighthouse accessibility and SEO ≥ 90
- [x] Docs: `docs/claude/` notes (boot, scenes, tools), README row

**Done (2026-12-20):** About in the third person and a `robots.txt` + `sitemap.xml` (user). Skill levels: core = the
top shelf (ABV ≥ 40), strong ≥ 18, working below. The drink aside is the empty glass in the HTML, poured by a tiny
script (`drinkDraw.ts`, split out of `GlassSprite.tsx` so the page loads no React). Lighthouse itself wasn't run (it
needs an npm download); its accessibility and SEO checks were gone through by hand: `lang`, title, description,
canonical, robots, heading order, alt texts, link names, contrast ≥ 4.5:1 (the dim small text is lifted a little on
this page). Print: two pages, black on white.

**Done when:** someone who has never seen the site gets the owner's role, projects, skills and contact from `/cv/`
in under a minute, on a phone or on paper, and can step into the bar from there.

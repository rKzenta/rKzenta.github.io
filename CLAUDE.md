# CLAUDE.md

Personal site of rKzenta, served at https://rkzenta.github.io/. Vite + React 19 + TypeScript + Tailwind CSS v4,
single page, no router. English only. Style: the neon bar of the profile README (`D:\User\repos\rKzenta`), pixel 2D
aesthetic everywhere, inspired by VA-11 Hall-A but with an original bartender (never use the game's art or Jill).

## Conventions

- Code, comments, docs and commits in English. Commits through the `/conventional-commits` skill.
- Run `npm run build` (it type-checks with `tsc -b`) before committing.
- Keep animations behind `prefers-reduced-motion` (the global rule in `bar.css` stops CSS animations; scroll-driven
  JS effects check `useReducedMotion`).
- Scrolling re-renders only what moves: scene components are `memo`ized and get clamped values (`barProps`, `Math.min`
  on `q`), the HUD's dialog and panel are elements created once.
- Nothing on the page can be selected, dragged or long-press saved (`site.css` on `#root`, a `dragstart` stop in `App`):
  give new images `draggable={false}`; text that should be copyable (an e-mail) takes `.selectable`.
- The page has no scrollbar (`site.css` on `html`); it still scrolls by wheel, touch and keys.
- A picture's path is a plain string literal (`"/art/x.png"`), never put together from pieces: the build turns every
  PNG into a lossless WebP with a hashed name and rewrites the literals. A picture the first scenes need goes into
  `FIRST` in `src/data/preload.ts`.
- A loop slower than the screen (rain, TV) uses `ticker` (`src/bar/ticker.ts`), not `requestAnimationFrame` that
  skips frames: that makes the browser recalculate every CSS animation 60 times a second.
- Every hotspot in a scene has a hover look: `Hotspot`'s corner brackets and tag, plus one of its own (a lift by a
  wall pixel, a neon outline, brighter chalk or picture, a light warming up).

## Roadmap

The next stage turns the scroll story into a bar hub; the plan is [`docs/roadmap/`](docs/roadmap/README.md). Read its
README first: one phase per session, in its order; each session ticks the phase checklist and its Status, logs `src/bar/`
changes for the NeoDock copy, and updates this file and the notes in `docs/claude/`. Decisions that bind all work now:

- The scroll ends at the bar (phase 03): nothing comes after it on the page. New content opens from inside the bar (a
  hotspot, a dialog branch, a panel), never as a section below it.
- Skills are bottles on the back shelves, their strength (ABV) is how fundamental the skill is; projects are cocktails
  whose ingredients are skill bottles.
- Art cost order: code-drawn/procedural → sliced from existing art → one sprite sheet per batch → a single API call
  only for hero pieces (bartender poses, empty room plates). Exception: the counter close-ups (menu, shot game, the
  things on the counter) become rendered images in perspective (phase 13).
- The bartender is her own character, **Vesper** (`profile.ts` `bartender`), with her own voice; rKzenta is the owner
  and founder of the bar (`profile`), always off-screen. She speaks about the owner ("the boss", "rKzenta"), the
  owner's drinks and bottles, never as the owner: no line says "I" as rKzenta. New lines, stories, labels and panel
  texts follow that.
- A visitor reaches projects, skills, about and contacts within 2 clicks from her dialog; no information lives only
  inside a game or an effect.

## Project notes

The details live in [`docs/claude/`](docs/claude/); read only the file for the area you touch, and keep it current
when you change that area (no `@` imports: they would load every file).

- [`boot.md`](docs/claude/boot.md): `src/boot.ts`, the loading screen (the train's opening shot), `FIRST` / `LATER`,
  `whenBarReady`, lite-mode probe.
- [`bar-kit.md`](docs/claude/bar-kit.md): `src/bar/`, the shared neon bar kit (source of truth for the NeoDock copy):
  CSS theme, pixel font, dialogs, `PoseSprite`, tags, cocktails and bottles, rain, TV, `GameFrame`, `Hotspot`,
  `SceneLayer`, the arcade kit, audio.
- [`scenes.md`](docs/claude/scenes.md): `src/sections/`, the page: the street and the train, the entrance, the bar
  hub and its order flow, the counter close-ups, rooms and the arcade, blackout, panels and hashes, her dialog, and
  the quick read (`/cv/`, a second page prerendered from the same data).
- [`data.md`](docs/claude/data.md): `src/data/` (profile, dialog script, skills, projects, popularity, scene
  measurements, generated art modules) and `src/dev/`.
- [`assets.md`](docs/claude/assets.md): `public/art/`, what each served picture is and the 2x sprite rule.
- [`tools.md`](docs/claude/tools.md): the Vite art plugin, `tools/perf.ts`, `tools/stats.ts`, `tools/contributions.ts`.
- [`art-pipeline.md`](docs/claude/art-pipeline.md): `tools/art/`, generating and cutting art with the OpenAI Images
  API (poses, blinks, scenes, layers, sprites, close-ups).

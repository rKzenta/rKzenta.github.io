# Phase 03: bar final stop (#1)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** `Story` is one 800vh sticky stage with `T` marks: street → dissolve → bar hold → `T.zoom` → `T.expand` (`ShelfStage`, `shelfLayout`) → `T.shelf` (`#on-tap`). `App` renders `Menu`, `LastCall`, `Footer` after it; `Shelves` under reduced motion.

**Tasks**
- [x] Cut the timeline after the bar hold: remove `T.zoom/T.expand/T.shelf`, `ShelfStage`, `shelfLayout` zoom math, `.shelf-wall`, the `#on-tap` snap; shorten the stage height. Scrolling up still reverses to the street.
- [x] Remove `Menu`, `LastCall`, `Footer`, `Shelves` from `App`. Temporary homes until later phases: projects → the existing display-shelf glasses + `RecipeCard` as an in-bar modal; skills → a temporary in-bar panel; contacts → a dialog branch "how do I reach you?" + a card holder prop on the counter; LAST CALL → a counter game the bartender offers ("Last call?"), later possibly an arcade cabinet.
- [x] Deep links: `#drink/<slug>` opens the menu/card in the bar instead of scrolling; `#menu`, `#on-tap` → redirect to the bar with the right panel open.
- [x] Reduced motion: street screen + bar screen; all in-bar panels must work without animation (they replace `Shelves`).
- [x] Update `BartenderDialog` actions that scrolled to `#on-tap`/`#menu` to open panels instead.

**Done when:** the page ends at the bar; every project, skill, contact and the shot game are reachable from inside the bar; old anchors still land somewhere sensible.

**Done (2026-12-13):** `Story` is 420vh and ends at the bar hold. Panels are `BarModal` dialogs in `BarPanels`
(projects, skills, contacts card, last call, recipe card) with hash routes `#on-tap`, `#menu`, `#contact`, `#last-call`,
`#drink/<slug>`. Her root replies follow phase 11; "Last call?" comes after "Just a drink". The card holder is code-drawn
on the counter top right of the dialog box (on phones the dialog covers it; the dialog route is the main one there).
Contacts are GitHub only for now (`profile.ts` `contacts`). The footer's contribution snake is gone; a snake game on the
GitHub activity is noted for the arcade (phase 09). No `src/bar/` changes.

## Notes from the code (2026-12-13)
- **First task: roll back the abandoned shelf-look work** (left uncommitted on purpose, not to be committed):
  `git restore src/bar/bar.css src/main.tsx src/sections/ShelfStage.tsx src/sections/shelfLayout.ts
  tools/art/generate.py tools/art/prompts.py`, delete `src/sections/ShelfLab.tsx` and `src/sections/shelfStyles/`, and
  drop the `CLAUDE.md` lines about `shelfStyles/`, `?shelf-lab`, `generate.py shelves` and "shelf slots re-render only
  when their box changes" (keep the Roadmap section). Check `git status` shows none of it before starting.
- The dialog root from phase 11 ("What's on the menu?" / "What do you pour?" / "Who are you?" / "How do I reach you?")
  belongs to this phase: the temporary homes for projects, skills and contacts are reached through it.
- Reuse what exists: `RecipeCard` (project card), the `BackBar` display-shelf slots and served-glass logic,
  `dustyBottles` in `projects.ts`, the `BarHub` context for panel state.

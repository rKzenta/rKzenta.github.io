# Phase 05: menu orders featured (#3b, #4, #5)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Three surfaces:**
1. **Counter menu (the full list).** A booklet lying on the counter (counter prop). Opening it: the camera tilts down onto the counter, wood, a glass and coasters around it, the booklet open in the middle: the drink's pixel glass, name, ingredients (= skill bottles, clickable), flavor, description, links (open / GitHub / latest release), **Order**. Pages flip with ◂ ▸ / swipe; sort: popular / newest / by ingredient.
2. **Wall chalkboard (featured + rankings).** The board under the TV shows "HOUSE SIGNATURES" + a "most ordered" top 3, drawn in code in a chalk pixel font. Clicking it opens a full-screen chalkboard view in its own style (chalk dust, hand-drawn frames) with the same entries.
3. **Signature decanters on the lit display shelf (pinned projects).** The display shelf already has 5 slots (`barBack.display.slots`, `BackBar` `footPad` logic): pinned projects (≤5, `Project.pinned`) become unique decanters with glowing liquid (procedural Bottle template variant), always in view. She can serve from them directly.

**Popularity:** static site, no backend: take GitHub stars/downloads at build time (deploy workflow fetches the GitHub API → `projects.stats.json`), sort by that; plus a local "you ordered" counter in localStorage.

**Order flow (state machine in `BarHub`):** order → she turns to the shelves (pose `reach`), the ingredient bottles light up/lift → `shake` → `pour` → `serve` (the glass dithers onto the counter, existing serve logic) → `talk`: a story line → choices: drink (tipsy, phase 08) / open project / GitHub / "tell me more" (the next story) / put back.

**Stories:** `Project.stories: string[]` (lore: "rumor has it the one who invented this drink couldn't work efficiently until...") + a generic pool `orderLines` (by glass/strength). Picked from a shuffle bag in sessionStorage so lines don't repeat until the pool is spent. `pitch` stays as the first line.

**Cocktail strength:** derived = weighted mean of ingredient ABVs (shown in the menu, drives phase 08).

**Done when:** every project is orderable from the counter menu, the board shows featured + top, pinned decanters stand on the display shelf, orders play the sequence (static poses if phase 06 isn't done).

## Notes from the code (2026-12-13)
- `src/data/projects.ts` has one project (NeoDock / "Dock Flight"). The board, the "most ordered" top 3, the sort modes
  and the pinned decanters must look right with 1–2 entries (no empty ranking rows, no "top 3" heading over one drink).
- `Project.ingredients` are skill ids since phase 04 (`SkillId[]`); the recipe card already links them to the label
  cards, and `projectsWith(id)` gives a bottle's cocktails.
- The stats fetch goes into the existing `.github/workflows/deploy.yml`, before the build step; the site must still
  build when the API call fails (keep the last committed `projects.stats.json` or fall back to zeros).

# Phase 11: ux readability (#13)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

The UX principles and the final pass moved to [phase 11b](11b-ux-pass.md) (user decision, 2026-12-14): this phase is
the name plates, the bottles, the bar tools and the glasses.

**Name plates (user feedback, 2026-12-13):** the hover tags (`BrassPlate` "BLAZOR · 14%", the glass and tool tags,
the plate on the dialog box) don't look good enough: redesign them so they read better and fit the pixel style (font,
size, contrast, the brass look, how name and ABV are laid out). Keep one component for all of them.

**Bottles and cocktails (user feedback, 2026-12-13):** the skill bottles (`Bottle`, 14x44), the signature decanters
and the project glasses (`Cocktail`) are too plain next to the detailed wall and the 2x bartender, and a little
tasteless. Redo them after references (real spirit bottles, pixel-art liquor shelves: "pixel liquor shelf", "pixel art
bar interior", VA-11 Hall-A / Coffee Talk style shelves, without copying their art):
- **Drop the big ABV digits** from the labels. The strength should read from the bottle itself: a vodka, a rum, a
  liqueur, a whisky and an absinthe are told apart by shape, glass color, liquid, cap, foil and label style. The exact
  ABV stays in the hover plate and the label card.
- More detail per bottle: glass highlights and reflections, a thicker base and shoulders, a neck ring, foil or wax caps,
  corks, label shapes (oval, shield, wrap-around, neck labels) with a few pixels of "print" instead of numbers,
  embossing, a bit of liquid shading through tinted glass; a few distinct silhouettes per category so a shelf doesn't
  look like a repeated template.
- The same pass for the decanters and the cocktail glasses (garnish, ice, rim salt or sugar, a light catch on the
  glass), so the display shelf and the counter glass match.
- Keep them code-drawn and seeded (art cost rule), on a grid that fits the wall's pixel size; a larger grid is fine
  if the shelves still hold every skill. If code can't get close to the references, one sprite sheet per batch (see
  the README) is the fallback.
- Check: the shelves at 1920 / 1440 / phone, the label card and the menu's ingredient mini-bottles still read.

## Log
- Code-drawn first: `Bottle` v3 and `Cocktail` v3 (tinted glass, caps, labels with emblems; ice, rims, garnishes). Better,
  but the user asked to generate the bottles, the bar tools and the glasses in the style of the counter bottles, and to
  put a real show cocktail on the display shelf instead of a decanter. The code-drawn ones stay as the fallback for a
  skill without a sprite and as the menu's, counter's and TV's glasses.
- Three sheets (`generate.py bar-sheets`), two drafts each; tools and cocktails: draft 0. The bottles' flat neon icons
  looked odd, so four label styles were tried (`bottle-labels`); the user picked `vintage`.
- `sprites.py` snaps the sheets to the wall's grid. Green glass keyed out with the background and left holes inside the
  bottles: enclosed holes are filled from the sheet, and the hover outline follows only the outer silhouette.
- Name plates: a brass version, six looks, then six mixes, the last three tried in the scene; the user picked the neon
  sign with the strength meter under the name.
- Highlights after a drink (user feedback): Dock Flight scaled every hotspot from its middle, plate included, so bottles
  sank through the shelf and empty frames grew, and from the drunk tier the frames drifted off their things; both read
  as bugs. Now only the things on the shelves and the tools grow, from their foot, and the drift is gone.
- The user's idea for later: the scene in a framed window ([18](18-framed-screen.md)).

## Checklist
- [x] `NamePlate`, one component for every tag and the speaker
- [x] No ABV digits on the bottles; the plate and the label card have the exact strength
- [x] Skill bottles, bar tools and show cocktails as sprites on the wall's grid
- [x] The signature's show cocktail stays on the shelf when ordered
- [x] Skills panel, label card, menu and counter use the same bottles
- [x] `npm run build`, a check in the browser (1920, 1440, phone, reduced motion), `CLAUDE.md` updated

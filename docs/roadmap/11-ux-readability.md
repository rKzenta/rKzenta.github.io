# Phase 11: ux readability (#13)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Principles (apply from phase 03):**
- A portfolio in ≤2 clicks: her dialog root always offers "What's on the menu?" (projects), "What do you pour?" (skills), "Who are you?" (about), "How do I reach you?" (contacts).
- First visit (`bar.visits` = 1): her first lines point at 3 things (menu, bottles, board); hotspots pulse once; then quiet.
- Hotspot reveal: hold Space / a HUD `?` button shows all hotspot labels at once (an adventure-game convention); a 1 px outline on hover; a pointer cursor.
- Every card has plain readable text and real links; no information exists only inside a game or an effect.
- Keyboard: all hotspots are buttons (already `Hotspot`), Tab order follows the room, Esc closes panels, arrows change rooms.
- Screen readers / SEO: semantic hidden text (projects, skills, contacts) + JSON-LD `Person`; meta description/OG image.
- Performance: lazy-load side rooms and games; budget the first load.
- Telemetry not needed.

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

**Final pass tasks:** a first-visit test with someone who hasn't seen the site (can they find projects/contacts in 30 s?), the phone check, the reduced-motion check, Lighthouse accessibility ≥ 90.

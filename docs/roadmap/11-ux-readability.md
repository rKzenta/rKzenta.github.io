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

**Final pass tasks:** a first-visit test with someone who hasn't seen the site (can they find projects/contacts in 30 s?), the phone check, the reduced-motion check, Lighthouse accessibility ≥ 90.

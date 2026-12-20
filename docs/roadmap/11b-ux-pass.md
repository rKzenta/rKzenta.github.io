# Phase 11b: ux pass (#13)

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Split from
[phase 11](11-ux-readability.md) (user decision, 2026-12-14), which did the name plates, bottles and glasses.

**Principles (apply from phase 03):**
- A portfolio in ≤2 clicks: her dialog root always offers the menu (projects), the bottles (skills), about and contacts.
- First visit (`bar.visits` = 1): her first lines point at 3 things (menu, bottles, board); hotspots pulse once; then
  quiet.
- Hotspot reveal: hold Space / a HUD `?` button shows all hotspot labels at once (an adventure-game convention).
- Every card has plain readable text and real links; no information exists only inside a game or an effect.
- Keyboard: all hotspots are buttons (already `Hotspot`), Tab order follows the room, Esc closes panels, arrows change
  rooms.
- Screen readers / SEO: semantic hidden text (projects, skills, contacts) + JSON-LD `Person`; meta description/OG image.
- Performance: lazy-load side rooms and games; budget the first load.
- Telemetry not needed.

## Checklist
- [x] First-visit lines and the one-time hotspot pulse (her last start lines point at the menu, the bottles and the
      board and mention Space; the bar's brackets flash twice, once a load)
- [x] Hotspot reveal (Space held, `?` key, a `?` HUD button); plates never cover each other: the actions and drinks
      (`data-key`) get a place first, then larger things, and a plate with no room left stays hidden (brackets shown,
      the plate on hover)
- [x] The decorative show cocktails on the display shelf: each gets a line of hers (user decision, 2026-12-20)
- [x] Hidden semantic text (`SiteSummary`), JSON-LD `Person`, OG image (`public/og.png` by `tools/og.ts`)
- [x] Lazy loading of the arcade, a first-load budget (done in [phase 20](20-loading-performance.md))
- [x] Tab order: the HUD first, then the room left to right, then the counter
- [ ] Final pass: a first-visit test with someone who hasn't seen the site (projects and contacts in 30 s?), for the
      user; Lighthouse accessibility ≥ 90 not run yet. Checked in the browser: desktop 1024 and 1600 wide, phone 375;
      reduced motion only through the global CSS rule (the pulse is a CSS animation, the reveal has no motion)

The plain read for recruiters that the bar can't give at a glance is [phase 11c](11c-quick-read.md).

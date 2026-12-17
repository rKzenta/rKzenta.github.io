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
- [ ] First-visit lines and the one-time hotspot pulse
- [ ] Hotspot reveal (Space held, `?` button); many plates at once must not cover each other
- [ ] The decorative show cocktails on the display shelf: leave as decor, or give each a line of hers
- [ ] Hidden semantic text, JSON-LD, OG image
- [x] Lazy loading of the arcade, a first-load budget (done in [phase 20](20-loading-performance.md))
- [ ] Tab order
- [ ] Final pass: a first-visit test with someone who hasn't seen the site (projects and contacts in 30 s?), phone,
      reduced motion, Lighthouse accessibility ≥ 90

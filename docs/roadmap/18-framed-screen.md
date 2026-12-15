# Phase 18: framed screen (idea, discuss first)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Idea (user, 2026-12-15):** change the bar's screen to the format of classic bartender visual novels: the scene is no
longer full-bleed but sits in a framed window, with the interface in panels around it. The user's references are
screenshots of VA-11 Hall-A and N1RV Ann-A. They are references for the **format only**: the frame, panels, buttons,
icons and colors are our own design (the bar's neon and plum, Vesper, our pixel font), never the games' art, logos,
characters or exact layout.

What the format has:
- The scene in a window with a decorated frame; the rest of the screen is the cabinet or machine around it.
- The dialog in a wide panel under the scene, with the speaker's name plate on the seam between the two.
- A side column that is always visible: menu buttons, the order in the making, the jukebox, settings.

**To discuss before building:**
- The scene gets smaller: do the hotspots (bottles, bar tools) stay easy to hit, and does the pixel grid stay whole?
- What goes in the side panel: the menu, skills and contacts as plain buttons would help the UX pass (everything
  within 2 clicks), next to your tab and the jukebox.
- Does it replace the full-screen bar or is it a mode the visitor switches to? Does the street intro stay full-bleed,
  with the frame closing in on entering the bar?
- The arcade and the back room: the same frame, with the room turning inside the window.
- Phones: the window on top, the dialog under it, the side column as a drawer or a row of buttons.
- The frame's art: code-drawn (bevels, as `GameFrame` does now) or one generated plate.

**Steps once decided:**
- [ ] Two or three layout mockups at 1920, 1440 and phone width; the user picks one
- [ ] `GameFrame`: the window, the dialog panel and the side column
- [ ] `Rooms` sized to the window instead of the viewport (`BW` / `BH`), the hotspot tags kept inside it
- [ ] Panels (menu, board, skills, contacts, arcade) checked against the new layout
- [ ] Phone, reduced motion, keyboard

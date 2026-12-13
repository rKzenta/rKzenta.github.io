# Phase 01: quick fixes (#6, #8)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** blinds slats are drawn over the jukebox radio area (`barBack.window` vs `barBack.radio` in `scenes.ts`); the HUD buttons `▸ bar` / `◐ hide ui` (top-left, `GameFrame`) cover the blinds hotspot's name tag (`Hotspot` `tagAt` top).

**Tasks**
- [x] Clip the blinds canvas to the window rect so the slats never reach the radio; check that the hotspots don't overlap (`radio` rect starts at y 52.6, the window ends at 55.7, so trim one of them).
- [x] HUD safe zones: define the rects the HUD occupies (top-left buttons, top-right `♪`, the dialog box); `Hotspot` flips its tag (`top` → `bottom`/`inside`) when the tag would hit a safe zone. Test all four phone views.
- [x] Global no-select/no-drag: `user-select: none` and `-webkit-user-drag: none` on `main`, `draggable={false}` on all `<img>`, `onDragStart` prevented, `-webkit-touch-callout: none` (iOS long-press save). Keep selection on real inputs. Optional: allow selection on the contact e-mail. Note: this only discourages saving; it can't prevent it.

**Done when:** no tag hidden under HUD at any width; images can't be dragged out or long-press saved; text can't be selected.

## Notes from the code (2026-12-13)
- Rects confirmed in `src/data/scenes.ts` (`barBack`): `window` ends at y 55.7, `radio` starts at y 52.6 (3.1% overlap);
  the `headrail` the slats hang from is y 13.6–17.0.
- Done: the slats are masked by the wall's own alpha (not a rect), the blinds hotspot ends where the radio starts, and
  `Hotspot` places its tag against `[data-hud]` elements and the screen edges. The site has no e-mail yet: phase 03's
  contacts card should give it the `.selectable` class.

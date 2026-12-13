# Phase 08: tipsy v2 (#7)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** `tipsy.tsx`: an integer level 0..5, +1 per drink, −1 every 25 s, a CSS sway of `main`, `TIPSY_LINES`.

**Model:** a continuous `bac` 0..1.2; each drink adds `abv`-based amount (from phase 05); decay per second, **3–4x faster outside**. Persist in sessionStorage.

**Tiers (scene layer only):** 0.15 sway (current); 0.35 vignette + slight chromatic aberration; 0.55 double vision on the scene, *hic* in her lines, hotspots drift a little; 0.8 she refuses (`cutoff` pose, offers water); ≥1 blackout: blink-close transition → **you wake up outside** (the street at the railing as a standalone view, not the scroll), rain on the "camera", fast sobering, a door hotspot "go back in" (enabled when bac < 0.4, or at once with a "she lets you in" line).

**Signature effects (projects):** `Project.effect` id → `src/bar/effects.ts` registry, 20–40 s, e.g. NeoDock "Dock Flight": every hotspot magnifies on hover like a dock; Cipher Sour: her text scrambles then decrypts; Bot Fizz: bubbles rise across the scene.

**Water:** ask her for water at any time = instant −0.3.

**Hard rules:** effects never touch the menu, cards or dialog text readability (they apply to the scene layer); under reduced motion: no sway or drift, only tints; a sober toggle in the drawer.

**Done when:** drinks of different strength feel different; overdrinking puts you on the street and back; content panels stay perfectly readable at any level.

## Notes from the code (2026-12-13)
- "Cipher Sour" and "Bot Fizz" are skill cocktails in today's `skills.ts`, not projects, and they disappear with phase
  04. Signature effects are keyed to `Project.effect`, so only NeoDock's "Dock Flight" has one for now; the other two
  stay as ideas for future projects (or for skill bottles, if a bottle tasting gets an effect).

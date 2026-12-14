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

## Checklist (done 2026-12-14)
- [x] Continuous `bac` 0..1.2 in `tipsy.tsx`: doses from ABV × glass volume (`skills.ts` `dose`), decay per second,
  3.6x faster outside, sessionStorage `bar.tipsy`; only the tier is React state.
- [x] Tiers on the scene only (`TipsyScene`, `TipsyGhost`, `bar.css`): sway from 0.15, vignette + chromatic
  aberration from 0.35, double vision + hotspot drift + *hic* from 0.55, cutoff from 0.8 (her `cutoff` pose, water),
  blackout from 1. The dialog, drawer and panels are outside the wrapper.
- [x] Blackout → `Outside`: eyelids close, wake up on the street (standalone view on the door), lens rain, fast
  sobering, the door opens under 0.4 (user decision: no early "she lets you in"), she greets you back.
- [x] Signature effects: `src/bar/effects.ts`, `Project.effect`; NeoDock's Dock Flight (30 s dock magnification).
- [x] Water at any time ("Water, please", −0.3); a sober mode toggle in the drawer (no effects, no blackout).
- [x] Reduced motion: no sway, drift, ghosts or rain motion on the lens; tints only; straight cuts to the street.

## Notes from the session (2026-12-14)
- The spiked Last Call shot now blacks you out (core dumped) at bac 0.6 at least, so the door waits ~10 s (user
  decision); in sober mode it just crashes the game.
- With the cutoff at 0.8 and the house pour at 0.18, plain drinking could never reach 1, so the cutoff offers "One
  more. Please." → a double (0.36), the way to black out on purpose. A blackout from drinking sets bac to 1.0, so the
  door opens after about 33 s.
- The sway used to transform `<main>` (dialog and HUD too); it is on the scene wrappers now.
- Reduced motion was checked in code only (the browser pane can't emulate it): the global `bar.css` rule stops the
  sway, drift and eyelid animations, `TipsyGhost` and `LensRain` motion check `useReducedMotion`.

## Follow-ups
The user's review (2026-12-14): the blackout transition stays, but being thrown out and made to wait each time is to
be reworked. The current behavior stays until [phase 15](15-drinking-v3.md), which collects the ideas (morning, bar
time, soft warnings, outside as a place, mini-games, hangover, retro crash).

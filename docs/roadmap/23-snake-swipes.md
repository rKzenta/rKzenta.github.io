# Phase 23: swipe controls in Memory Leak

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** `swipeHandlers` (`src/bar/arcade/useGameLoop.ts`) is already attached to the CRT screen only; touch devices
also get a `DPad`. The user asked for swipe control (2026-12-17), so what exists is not enough in practice.

**Goal:** the snake is comfortable to steer by swiping.

- Reproduce on a real phone first: is it broken, or is the swipe area too small?
- Likely changes: swipes anywhere in the arcade view (not only on the screen), a shorter threshold, no page scroll or
  room turn stealing the gesture.
- The d-pad and keys keep working.

**Status: done (2026-12-20).**

**Found:** at phone width (375x812, browser pane) a swipe on the screen does turn the snake, so the handler worked;
what made it uncomfortable was the area (only the 320x240 glass, while a thumb rests down by the d-pad), the 24 px
threshold, no pointer capture (a drag leaving the glass was lost) and no axis lock (a diagonal flick turned on
whichever axis led at that moment). Not checked on a real phone.

**Done:** `swipeHandlers(input, tapOn?)` takes pointer capture, a threshold of 3.5% of the shorter screen side
clamped to 12-20 px, an axis lock (the larger axis must be 1.3x the other, given up after 3 thresholds) and leaves
presses on controls (`button, a, input, [data-hud]`) alone. `ArcadeGame` spreads it on its whole box with
`touch-action: none` (screen, score and d-pad row), a tap is A only on the canvas; `ArcadePanel` is `touch-none`.

## Checklist
- [x] Cause found on a touch device (phone width with mouse drags and a handler test; a real phone not checked)
- [x] Swipe area and threshold fixed
- [x] Kit sync log updated if `src/bar/` changes

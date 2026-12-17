# Phase 23: swipe controls in Memory Leak

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** `swipeHandlers` (`src/bar/arcade/useGameLoop.ts`) is already attached to the CRT screen only; touch devices
also get a `DPad`. The user asked for swipe control (2026-12-17), so what exists is not enough in practice.

**Goal:** the snake is comfortable to steer by swiping.

- Reproduce on a real phone first: is it broken, or is the swipe area too small?
- Likely changes: swipes anywhere in the arcade view (not only on the screen), a shorter threshold, no page scroll or
  room turn stealing the gesture.
- The d-pad and keys keep working.

## Checklist
- [ ] Cause found on a touch device
- [ ] Swipe area and threshold fixed
- [ ] Kit sync log updated if `src/bar/` changes

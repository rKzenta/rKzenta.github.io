# Phase 24: the loading train on a phone

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Asked for by the user from a phone
screenshot (2026-12-20).

**Status: todo.**

**Current:** on a phone, about a second into the loading screen the train jumps to another place on the screen and is
cut off at the left edge (the screenshot shows its tail missing and the cab near the right edge, the rest of the
screen empty dark violet). On desktop the shot holds.

**Goal:** on any phone size and orientation the train stays whole and where the loading screen put it, and the
hand-over to the street (`holdTrain` / `departTrain`) shows the same shot.

- Reproduce first (phone width in the browser pane, then a real phone): find what changes at ~1 s. Suspects: the
  viewport changing when the browser's address bar collapses (`innerHeight` / `visualViewport`) so `trainRect` /
  `tailRect` are measured again at another size; `screen.follow()` or the street's `opening(vw, vh)` using a different
  size than the screen; the shift `S` too large for a narrow viewport so the train starts partly off screen.
- Fix at the source (one set of numbers in `src/data/trainPlace.ts`, shared by the screen and the street), not with a
  phone-only offset in the screen.
- A train wider than the phone's screen: scale it down to fit with a margin, or let it enter from the edge on purpose
  (not cropped by accident).
- Check at 360x640, 390x844, 412x915, a landscape phone, and with the address bar collapsing while it loads.

## Checklist
- [ ] Cause of the jump at ~1 s found
- [ ] Train whole and steady on the screen for every phone size listed above
- [ ] The hand-over to the street still shows the same shot (no cut)
- [ ] `docs/claude/boot.md` updated if the numbers or flow changed

# Phase 24: the loading train on a phone

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Asked for by the user from a phone
screenshot (2026-12-20).

**Status: done (2026-12-20; a real phone not checked yet).**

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

**Found:** two heights for one shot. The street is laid out in CSS `vh` (`Story.tsx`: the stage `h-screen`, the
layers `max(336vh, 100vw)` wide), and on a phone `100vh` is the height with the address bar hidden. The opening's
numbers (the screen, the street's hold, `departTrain`) came from `innerHeight`, which is smaller while the bar
shows, so the CSS street was wider than `opening()` assumed. At `screen.follow()` (the bar up, ~1 s) the screen
took over the street's measured train: bigger, its tail cut at the left. Confirmed in the browser pane by taking 80
px off the JS height: the jump looked like the user's screenshot.

**Done:** `trainPlace.ts` `layoutViewport()` (`innerWidth` and the px height of CSS `100vh`, from a probe, steady
while the address bar comes and goes) feeds the screen (`screen.ts`, also on a resize), the street
(`useLayoutViewport` in `Opening.tsx`, `StreetScene`'s rain floor) and `departTrain`. `follow()` takes the street
over only within 2 px of the screen's train, else keeps its shot. Checked at 360x640, 390x844, 412x915, 844x390
and desktop: the train is whole, doesn't move at the take-over, and the street has the same rect after.

## Checklist
- [x] Cause of the jump at ~1 s found
- [x] Train whole and steady on the screen for every phone size listed above (browser pane; a real phone not checked)
- [x] The hand-over to the street still shows the same shot (no cut)
- [x] `docs/claude/boot.md` updated if the numbers or flow changed

# Phase 19: the way into the bar plays by itself

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** the dissolve from the door into the bar is scrubbed by the scroll (`T.dissolve`, `T.hudIn`, `T.hold` in
`Story`), with `useSnaps` settling a scroll that stops halfway.

**Goal:** the transition from the street into the bar runs on its own clock (user request, 2026-12-17). The scroll only
starts it.

- Assumed scope: the dissolve and the HUD coming up. The camera pan along the street stays on the scroll. Confirm at the
  start of the session.
- Decide at the start: what starts it (scrolling past the door pause, a click on the door, or both) and whether going
  back to the street also plays by itself.
- Input during the transition must not leave it halfway or skip past the bar.
- `#inside`, the panel hashes and the blackout's "go back in" still land in the bar.
- Reduced motion: unchanged, two static screens.

## Decisions (2026-12-17)
- Started by the scroll past the door pause and by a click on the door; coming out also plays by itself.
- The dissolve and the HUD play by time; the camera pan stays on the scroll.
- A camera push-in on the door before the dissolve was tried and dropped; the transition was made quicker instead
  (500 ms each way).

## Checklist
- [x] Trigger and direction agreed
- [x] The transition plays by time, forward and back
- [x] Snaps and the section height adjusted to the new timeline
- [x] Push-in decided and the trial code cleaned up
- [x] Desktop, phone width and reduced motion checked (a real phone's swipe inertia and address bar are still to try)

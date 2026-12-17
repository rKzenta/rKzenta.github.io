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

## Checklist
- [ ] Trigger and direction agreed
- [ ] The transition plays by time, forward and back
- [ ] Snaps and the section height adjusted to the new timeline
- [ ] Desktop, phone and reduced motion checked

# Phase 25: quick loads skip the train's opening

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Asked for by the user
(2026-12-20).

**Status: done (2026-12-20; a real phone not checked yet).**

**Agreed (user, 2026-12-20):** skip only when the opening has been seen and the load is fast; storage blocked counts
as seen; first try the street at once, and if that doesn't work, the street laid over the screen's train with no
camera move; no replay.

## Found
- `tools/perf.ts` warm loads: desktop `boot:art` 256-284 ms, but putting the bar up (`boot:bar`) takes another
  0.4-1.2 s. Hiding the screen for all of that would leave a blank dark, so the two variants are joined: the screen's
  drawing still reveals at the threshold, and the street dissolves in over whatever it shows.
- The throttled phone profile (4x CPU, 150 ms latency) reaches `boot:art` at about 3.6 s even warm: it counts as a slow
  load and keeps the opening.

## Done
- `trainRuns.ts`: the opening's end stored (`bar.opening`, `openingSeen()`); `skipOpening(vw, vh)`, a steady run with
  the train's tail just in from the left edge (all of it in view on desktop), the camera at the street; `__train.skip()`.
- `loader/screen.ts`: `loadingScreen({ revealMs })`.
- `boot.ts`: `QUICK_MS` = 600; `skippable` (street, seen, no reduced motion) delays the reveal to it; `boot:art` before
  it (`boot:quick`): no hold, bar up, `skipOpening`, dither `fadeOut`, screen removed. Other paths unchanged.
- Checked in the browser pane on the built site: first visit plays the whole opening and stores the flag at its end
  (~7.9 s); a warm reload shows the street at ~0.7 s with the train crossing behind the railing; a load past 600 ms
  plays the opening; `#arcade` as before; 390x844 the train is on the viaduct in view.

**Problem:** when everything is cached and the load takes a moment, the loading screen's train animation (windows
lighting car by car, the camera move out to the street) can take longer than the loading itself, so the visitor waits
for an animation, not for the site.

**Idea (user):** the first visit gets the full opening as it is. Every later fast load skips it: the normal street
background is laid over the loading screen and the train starts rolling with no camera move, so the visitor is on the
street at once. A slow load (cold cache, slow network) keeps the full screen.

**Decisions to confirm before building:**
- "First visit" = no flag in `localStorage` (set once the opening has played to its end). Storage blocked: always the
  full opening? or always the short one? (suggest: the short one, nobody should wait for a cartoon every time).
- "Fast load" = the loading is done within a threshold (suggest about 0.6 s from `boot:start`) before the screen's
  train has got far; above it the screen shows as now. Measure with `tools/perf.ts`, a warm and a cold load, desktop
  and a throttled phone.
- The short path: no loading screen (or only the first frames of it), the street in its final shot at once, the train
  already on the viaduct moving at its steady speed (`trainRuns`), the camera still. A link into the bar, a restored
  scroll and reduced motion already skip the opening; the short path joins them.
- The first visit's opening could also be replayable (a hotspot or `#intro`), optional.

**Plan sketch:**
- `src/boot.ts`: decide the path after `first` (the pictures) resolves, not before; keep `holdTrain` /
  `departTrain` for the full path, add a `skipOpening` path that calls the train timetable with a "running already"
  start and removes the screen with the dither used for the bar entry (or none).
- `src/loader/screen.ts`: nothing drawn before the threshold passes (it already stays hidden for under 0.2 s: check
  that the two thresholds fit together, so a load just over 0.2 s is not a flash of the screen followed by a cut).
- `src/sections/trainRuns.ts`, `Opening.tsx`: a mode where the opening shift is 0 and the train is placed mid-run.
- Respect `prefers-reduced-motion` (train parked, no opening, as now).

## Checklist
- [x] Variants and thresholds agreed with the user
- [x] First visit flag stored when the opening ends
- [x] Fast load: street at once, train rolling, no camera move
- [x] Slow load and first visit: the opening as now
- [x] No flash of the screen on a load between the two thresholds
- [x] `docs/claude/boot.md` and `docs/claude/scenes.md` updated

# Phase 16: the train on the viaduct

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Asked for by the user while
reviewing phase 10 (2026-12-14); merged with a new loading screen at the user's idea (2026-12-18).

**Status: done (2026-12-18).**

**Idea:** a train crosses the viaduct behind the canal now and then: in the street intro (`street-mid.png`) and in the
bar window, which looks onto the same street (`barBack.windowView`). Sound with it, muffled inside like the rain. The
loading screen is the same train: the street in the dark with only the train in it, its windows lighting up car by car
as the site loads; once it is in, the city comes in around it and it pulls away behind Vesper at the railing.

**Decisions (user, 2026-12-18):**
- The loading screen is the opening shot of the street (round 2, after the user's description): a dark violet void
  left of the street where only the viaduct goes on, the train standing on it in the middle of the screen, its windows
  lighting with the progress. Once loaded the train speeds up to the right, the camera goes with it and holds it in
  frame, then eases out and stops at the street's game position (her at the railing); the train keeps its speed and
  leaves the frame. No cut: the screen is just removed, the street under it shows the same shot. The train's speed at
  the end of speeding up is its speed in the scene.
- Last to light: the headlights and a destination board on the cab ("RKZENTA" in the 3x5 font), instead of the old
  roof sign.
- The train painted on the viaduct is cut out of the art and becomes the moving sprite; the viaduct under it was
  redrawn empty by one edit (`generate.py viaduct`), the rest of the layer kept pixel for pixel.
- A train every 1-2 minutes after the first.

**How it works:**
- Art: `tools/art/train.py` (`ref` keeps the original layer as `tools/art/layers/street-mid-train.png` and writes the
  crop for the edit; `plate <v>` snaps the edit back into the layer under the train only, checked; `cut` traces the
  train by hand (`BODY`), writes `public/art/train.png`, its unlit copy `train-dark.png` and `src/data/trainArt.ts`:
  the windows by car, the cab, the headlights, the board). The street-mid objects sheet is in
  `tools/art/layers/street-mid-sprites/` (scene sprites rule).
- The viaduct into the dark: `train.py cut` also writes `public/art/viaduct-tile.png` (the deck and one pillar, cut
  from the layer's left end, its period picked so the join at x=0 doesn't show); `ViaductTail` repeats it left of the
  mid layer.
- `src/data/trainPlace.ts`: the street's layout numbers (shared with `Story.tsx`) and the opening move: `opening(vw,
  vh)` gives the camera's start shift `S` (far enough that only the viaduct shows), the train's start, the times
  (speeding up, steady, slowing down) and each layer's edge fade; `trainRect` / `tailRect` are the shot on screen.
- `src/sections/Opening.tsx`: `OpeningShift` (each layer's box moved by its share of the shift: near 1/0.45, mid 1,
  far 1/3), `OpeningFade` (the far skyline comes in while the camera slows, the rain and title at the end), the layers'
  left-edge masks while it runs (the mid layer's deck kept whole), `ViaductTail`. Every animation is a Web Animation
  with the train's start time, t² then steady then 1-(1-t)², so the compositor keeps the train still on screen while
  the camera follows it.
- `src/sections/trainDraw.ts`: the train's picture at 2x the street grid (lit windows over the unlit copy, the board,
  the beam), for the loading screen and the street.
- `src/sections/trainRuns.ts`: one timetable (`holdTrain` / `departTrain` from `boot.ts`, a run 1-2 minutes after the
  last, none in a hidden tab, none under reduced motion: the train then stays parked); `__train.run()` in dev.
- `src/sections/Train.tsx`: the train in the street's mid layer and in the bar window's copy, one canvas moved by a Web
  Animation on the timetable's clock (speeding up from the platform, then steady); `useTrainSound` plays each run.
- `src/bar/audio/train.ts`: rumble, rail joints, a far horn now and then, panned and louder while in sight, into the
  rain's muffle (`Rain.outside`), so it is on the rain fader and muffled inside.
- A page that opens in the bar (a link with a hash, a restored scroll) sees the screen's train roll off to the right
  before the screen goes.

**Round 3 (user review, 2026-12-18):** the dark met the city as "picture A | picture B", the viaduct and pillars
stood hard in nothing, the beam and a haze band where the painted train had been had to go, the train was static and
the dark empty.
- The haze band: the plate redone with `VIADUCT_EMPTY2` (`generate.py viaduct VIADUCT_EMPTY2`, variant `2-0`; `train.py
  plate` prints how far the patch's rows are from the same rows further right).
- The train: no beam; each window breathes and dips on its own, a red tail lamp and a pink roof lamp blink
  (`trainDraw.ts`, a function of the time, redrawn at 8 fps while on screen); its lit windows are mirrored as rippling
  streaks on the canal, in the same canvas, so they move with it.
- The dark (`voidDraw.ts`, drawn alike by the loading screen and the street, Bayer dither throughout): the viaduct's
  tail dissolves into the fog behind the train and its pillars into the low fog, catenary poles with blinking signals
  along it, two bands of city silhouettes in the fog (parallax 0.7 and 0.85 of the mid shift) getting denser toward
  the city, drifting fog (6 fps) with a low bank over the water, and over the city's edge a fog in the background's own
  colours that lifts while the camera slows, so the city comes out of the dark instead of meeting it.
- The rain starts once the train has its speed, so it enters the city in the rain.
- The scene's loops (train, fog) wait for the loading screen to go (`ready.ts` `whenScreenGone`), which draws its own.
- Checked at 375x812, 1211x908 and 2560x1080.
- Then (user): the remaining glow over the empty viaduct was `street.midGlows`' amber spot for the painted train's
  windows, removed; the board moved low on the cab, under its window; the reflection fades out before the street's
  canal, which has its own; the windows' light changes gently (0-24%, now and then a dip of a third) instead of
  flickering.
- A screen too narrow for the whole train (a phone, a portrait tablet) starts zoomed out around the train
  (`opening().zoom`, the train at most 92% of the width) and zooms in to the street's scale over the move
  (`OpeningZoom`, a Web Animation on the same clock; its centre is the train, so it stays put while the camera holds
  it); the dark is sized for the zoomed-out view. Phone: first scene 12.0 s, the way in 0.56 s.
- The board with the bar's name shows only on the opening run (the train of the loading screen); later trains have
  none (user).

**Checklist:**
- [x] The empty viaduct plate and the train sprite (lit, unlit, windows, cab, board)
- [x] The loading screen: windows by progress (a phone starts from the first one on screen), board and headlights last
- [x] Seamless hand-off on the street (the opening camera move out of the dark); roll-off elsewhere
- [x] Runs in the street and the bar window from one timetable
- [x] Sound: rumble, clacks, horn; muffled inside
- [x] Reduced motion: a parked train, no runs, no sound
- [x] `npm run build`, desktop and phone in the browser, `perf.ts desktop entrance`

**Known:** a hash link to a panel (`#on-tap`) opens its `<dialog>` in the top layer over the loading screen while it is
still up (as before this phase).

**Numbers:** `perf.ts desktop entrance`: first scene 1.59-1.65 s (1.64 s before the phase), the way in 0.66-0.70 s;
`phone entrance`: first scene 11.8 s (11.1-12.6 before), the way in 0.57 s. The opening move itself takes about 6 s on a
desktop at 140 street px/s.

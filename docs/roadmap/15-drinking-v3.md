# Phase 15: drinking v3 (sleep it off, the bar's clock, the morning)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Before this phase (phases 08 and 11):** a continuous `bac` with tiers; the scene sways and sees double (the hotspot
drift was removed in phase 11); at 0.8 she cuts you off (water, or "One more. Please." for a double); at 1.0 the eyelids
close and you wake up on the street, where the door stays locked until the level drops under 0.4. The spiked Last Call
shot blacks you out at once.

**Why a v3 (user review, 2026-12-14):** the blackout transition works well, but being thrown out of the bar and made
to wait every time is not fun.

## Decisions (user, 2026-12-22)
- You sleep a blackout off: you wake outside at about 0.35 with the door open. `out` stays a boolean.
- The bar runs on one fictional clock from 23:47 (the drawer and the TVs): a drink moves it 10 minutes, a blackout
  2 hours.
- From 0.8 she warns more and more firmly but still pours, at three quarters, and admits it once. Overdrinking is the
  guest's choice.
- Morning comes only after a late blackout (05:00 by the bar's clock or later). It is drawn from the existing street
  layers by a local script, and the user approves the look.
- The spiked shot gets a timing skill check (the idea: the generator checks in Dead by Daylight; the look, the sounds
  and the name are our own).
- The ringing in the ears is shorter and quieter.
- The retro crash appears at random.
- Nothing but water sobers you up until the outside place exists.
- The new outside place is its own phase, [26](26-outside-place.md), after 09c.

The phase is three sessions, in order.

## Session 15a: sleep it off, clock, warnings, hangover

- [x] `tipsy.tsx`: `WAKE_BAC` 0.35 and no more `DOOR_BAC`; `WARN_TIER` (tier 4, "hammered"); the bar clock (minutes
  since 23:47, +1 per 10 s with the tab visible, +10 a drink, +120 a blackout, stopping at 04:50; `useBarClock()`);
  `wake()` once a blackout; `minutes`, `asleep`, `woken`, `hangoverUntil` saved, all optional; a reload while
  asleep counts as having woken up, and like a reload on the street it lands back in the bar with the hangover; a 60 s hangover from `comeBack()`, ended by water or sober mode
  (`data-hangover` on `<html>`).
- [x] `Outside.tsx`: the same eyelids and door view; `wake()` as the street appears; no lock, meter or "try the door":
  "go back in" works at once and has the focus; the line says you slept and gives the new time.
- [x] Warnings: the `cutoff` and `double` nodes and the `double` action are gone and every drink reply pours;
  `poured(dose, tier)` gives three quarters from `WARN_TIER` for "Just a drink" and a sipped cocktail (shots stay
  full); she admits it once a session (counted when the line comes up); firmer `TIPSY_LINES`; from `WARN_TIER` the after-drink replies start with
  "Water, please"; her greeting goes by the bar clock (the daytime line is gone).
- [x] Hangover: softer `back-in` and "Anything else?" lines, typing at 26 chars/s instead of 40, a plain grey-violet
  veil over the scene (fades out; a cut under reduced motion). She speaks as Vesper about the owner.
- [x] The bar clock in the drawer and on both TVs.
- [x] Sound: a lowpass between the `music` bus and master (the equalizer's analyser before it), `setDaze(0..1)`, 18 kHz
  down to 700 Hz and up to 30% quieter, from level 0.35 to 1, at least 0.6 in a hangover, none in sober mode; the
  ringing is `ring(2, 0.5)`.
- [ ] The user's own listen: sound levels and feel.

**Done when:** a blackout never locks the page, the clocks agree, she pours past 0.8, and the hangover ends by itself.

## Session 15b: skill check and retro crash

- [x] New `src/sections/closeup/HoldOn.tsx`, the check for the spiked shot.
  - Look (original): the rim of a shot glass seen from above, a ring of neon pixel cells with the shot's colour inside.
    A cocktail stick sweeps round it. Safe zone amber, pink sweet spot. Not Dead by Daylight's thin white ring, red
    needle, sounds or name.
  - One check: the ring and the zone show for 500 ms, then one clockwise turn. The zone starts at a random angle from
    120° up to min(300°, 360° minus its width), so the whole safe zone is reachable in the one turn. A press outside it,
    or none, is a miss.
  - Difficulty with k = level clamped 0..1: a turn 1600 ms → 1100 ms; the safe zone 80° → 46° (about 140 ms); the sweet
    spot the first 14° of the zone.
  - Rules: 3 hits win below 0.55, 4 from there. The second miss loses. A sweet-spot hit takes back one miss. The
    eyelids show the misses. 30 ms of grace, judged by the event's timestamp.
  - Controls: Space, Enter or a tap on a full-size button that holds focus; ignore key repeat. A separate "let go"
    button, Esc and ✕ give up (a blackout). `CloseUpModal` needs a guard: Esc closes the scene today.
  - A hidden tab pauses it, then the current check starts again.
  - Placement: a portal into a layer in `CloseUp` beside `TipsyScene`, inside the dialog, so it neither sways nor
    blurs.
  - Reduced motion: the stick jumps in 24 steps, a 1.5x longer turn, the misses as pips.
  - Sober mode: no game, the same scene as today, but it calls `water()` (the text says she hands you water).
- [x] `ShotsScene.tsx`: `crashed` becomes `hit: null | "holding" | "caught" | "out"`; the shake and glitch stop after
  the first 1.1 s. A win: "Segfault caught", the shot counts double but never lifts the level past 0.95 (`drink` gets an
  optional `max`), then "another round". A loss: the existing blackout. Results go to the live region.
- [x] New `RetroCrash.tsx`, shown by `Outside.tsx` between the closing eyes and the dark: 1 in 3 on any blackout, at most
  once per tab session, decided once per blackout in a ref. About 1.1 s of "BARTENDER.SYS" on blue, then 1.4 s of fake
  BIOS lines about the bar, the bar's name on the first line; original text, no Microsoft logo or wording. Any key or
  click skips; single cuts only, no flashing; reduced motion: one still for 1.5 s; a dev-only `?crash` forces it.
- [ ] The user's own feel test: how hard the check is, and its sounds.

**Done when:** the check is playable by keyboard and touch at every level, giving up always works, and the crash shows
at most once a session.

## Session 15c: morning

- [ ] `tools/art/dawn.py` (Pillow, numpy, 0 API calls) reads the three `street-*.png` layers, turns neon and lit windows
  off, adds dawn haze (most on the far layer) and a plum-to-peach sky, writes `street-{far,mid,near}-dawn.png` and
  checks that size and transparency are unchanged; `--preview` puts 2-3 strengths side by side (into
  `tools/art/out/`).
- [ ] **Stop: the user approves the look before wiring.**
- [ ] `tipsy.tsx`: a blackout landing at 313 minutes (05:00) or later sets `morning` (15a stops the clock at 04:50; this
  lifts that for a blackout).
- [ ] The pictures are fetched when that blackout starts, never in `FIRST`. Not ready 1.5 s after the dark: keep the
  night street, and the clock stops at 04:50.
- [ ] `StreetScene`: a `look: "night" | "dawn"` prop with whole path literals; at dawn the sign and glows off, drizzle.
- [ ] `Outside.tsx` in the morning: a code-drawn door note "Closed. Back at dusk. V."; "wait for the night" and "quick
  read ▸" (`/cv/`). Waiting runs the clock to 23:47 in about 1.6 s while the dawn dithers into the bar (reduced motion
  cuts). A new night: level 0, an empty tab, a hangover, her own greeting line.

**Done when:** morning is always one click from the open bar, and a sober visitor never sees it.

## Hard rules (unchanged)
Effects on the scene only; menus, cards and dialog text stay readable; reduced motion = tints and straight cuts;
sober mode turns every effect and consequence off; no information lives only inside a game or an effect.

# Phase 06: bartender poses (#2)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Poses (priority order):** `idle` (current pouring pose or wiping a glass), `talk` (leaning on the counter), `shake`, `serve` (sliding a glass forward), `reach` (back turned, hand on the shelf), `pour`, `listen` (arms crossed), `laugh`, `cutoff` (stern, for max tipsy), `wave` (greeting/goodbye).

**Pipeline:** `generate.py` edits endpoint with the chosen character (`SAME`, relit bar pose) as reference; the same canvas, framing and foot/counter line for every pose so the slot in `scenes.ts` doesn't move; `relight` + `pixelate.py <in> <out> 450 96 --tone=1.1` (2x grid rule). 1–2 drafts (cheap tier) + 1 final (precision tier) per pose; the first batch is 4 poses (idle, talk, shake, serve).

**Liveness without animation frames:** pose switch through a fast dither crossfade (`DitherDissolve`), 1 px breathing bob, blinking via a small eyes-closed patch sprite (hand-edited pixels, no API), occasional idle switch (wipe glass ↔ idle) on a timer.

**Code:** `bartenderPose` in `BarHub`, driven by events (order sequence, dialog node `pose` field, tipsy level, idle timer). `dialog.ts` nodes get an optional `pose`.

**Done when:** ≥4 poses in the build, the order sequence uses them, the pose slot never jumps.

**Checklist**
- [x] `generate.py poses` (drafts, cheap tier through the edits endpoint) and `poses final <name>=<variant>`;
      `prompts.POSE_BASE`/`POSES2`/`POSE_FINAL`. Also fixed the interleaved `avatar`/`bar-plate` branches.
- [x] `tools/art/poses.py` + `poses.json`: every pose snapped whole onto one 300x450 canvas, blink patches cut from
      closed-eyes versions (`generate.py blink`), `src/data/poseArt.ts` generated; `--sheet` and `--preview`.
- [x] Batch 1: idle (polishing a coupe), talk, shake, serve, reach (variant 1 of each), plus the old sprite as pour.
- [x] Kit: `PoseSprite` (dither crossfade, blink, one canvas), `VnDialog` `pose` + `onState`.
- [x] `BarHub.pose`: order steps → serve → dialog (`node.pose` or talk; cutoff at max tipsy) → idle / pour now and then;
      `POSE_FALLBACK` for poses without art (listen, laugh, cutoff, wave).
- [x] Round 2 after review: she is drawn into one canvas scaled in code to whole device pixels (pose, dithered pose
      change, closed-eyes layer, a breath of one device pixel): a separate blink image re-rastered the sprite on
      another grid (measured at 1:1: ~1200 strongly changed pixels outside the eyes per blink, now 0), and a 1.3 px CSS
      breath resampled her (4x the residual of a whole-pixel shift). A band-only breath was tried and dropped: it cut
      through the hair and chin. The semi-transparent-outline idea was checked and ruled out (alpha is 0/255, the eye
      layer never touches the outline). Screenshot diffs need a high threshold: the capture is lossy. `useSettledPose`
      and a 12 s conversation hold stop the talk/idle flicker, serve holds until the dialog leaves the served node,
      and the served glass / taken bottle stand on the counter right of the dialog box (`CounterTop`, measured live;
      on the box's edge where there is no room).
- [x] Checked in the browser: an order plays reach → shake → pour → serve (held until a reply) → talk with the sprite
      box unchanged (the only move is the 1 px breath); the conversation stays in talk without flips; the glass lands
      on the counter at 1440, on the box edge at 1280 and narrower.

**Done (2026-12-13):** the poses share the model's canvas, so the body stays put (the hips line up within 3 px) while
the head moves with the pose, as it should. Blinks drawn in code (skin fill and a lash line) were rejected; each
pose with visible eyes (all but shake, whose eyes are already closed) has a generated closed-eyes version instead. `reach` came out as a three-quarter view with the arm up rather than a
turned back. Still to draw in a later batch: listen, laugh (`drink`, `sipped`, `lastcall` already ask for it), cutoff,
wave. Reduced motion (instant swaps, no blink, no breath) was checked in the code only.

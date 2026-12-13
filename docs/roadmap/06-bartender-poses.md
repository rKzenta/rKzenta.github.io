# Phase 06: bartender poses (#2)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Poses (priority order):** `idle` (current pouring pose or wiping a glass), `talk` (leaning on the counter), `shake`, `serve` (sliding a glass forward), `reach` (back turned, hand on the shelf), `pour`, `listen` (arms crossed), `laugh`, `cutoff` (stern, for max tipsy), `wave` (greeting/goodbye).

**Pipeline:** `generate.py` edits endpoint with the chosen character (`SAME`, relit bar pose) as reference; the same canvas, framing and foot/counter line for every pose so the slot in `scenes.ts` doesn't move; `relight` + `pixelate.py <in> <out> 450 96 --tone=1.1` (2x grid rule). 1–2 drafts (cheap tier) + 1 final (precision tier) per pose; the first batch is 4 poses (idle, talk, shake, serve).

**Liveness without animation frames:** pose switch through a fast dither crossfade (`DitherDissolve`), 1 px breathing bob, blinking via a small eyes-closed patch sprite (hand-edited pixels, no API), occasional idle switch (wipe glass ↔ idle) on a timer.

**Code:** `bartenderPose` in `BarHub`, driven by events (order sequence, dialog node `pose` field, tipsy level, idle timer). `dialog.ts` nodes get an optional `pose`.

**Done when:** ≥4 poses in the build, the order sequence uses them, the pose slot never jumps.

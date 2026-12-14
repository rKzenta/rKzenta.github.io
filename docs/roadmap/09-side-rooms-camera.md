# Phase 09: side rooms camera (#10, #11)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Layout:** three 2D rooms side by side: **left** = arcade corner (2–3 cabinets, a sofa with a CRT TV and a console), **center** = the bar, **right** = the rest of the bar (second bartender, tables, NPCs).

**Camera (recommended practice):** real 75–90° rotation isn't feasible with flat pixel art. Use the 2D adventure approach:
- Edge peek: the cursor in the outer ~8% of the screen eases the camera 2–3% toward that side (parallax: counter moves faster than the wall) and shows a `◂ look left` / `look right ▸` arrow with a label.
- Click/arrow/key → **whip-pan**: ~450 ms horizontal slide, ease-in-out, layers at different speeds (feels like turning the head), a few frames of pixel smear. The new room is a separate scene with its own layers.
- Reduced motion → `DitherDissolve` cut. The blink transition is reserved for the tipsy blackout (phase 08), so each transition has one meaning.
- Phones: the existing 4 views + swipe; swiping past the edge view continues into the next room.

**Left room (arcade):** cabinets are separate props with attract-mode screens (code canvas). Games: original, dev-themed, in known genres (not recreations of specific games): e.g. "Memory Leak" (snake-like; the snake eats its way through the GitHub contribution graph, replacing the old footer's contribution snake, as the user asked in phase 03), "Segfault Invaders" (fixed shooter), "Merge Conflict" (falling-block puzzle with its own rules), "Deploy Runner" (endless runner). Shared kit: a 160x120 canvas loop, input, a CRT shader (curvature, scanlines, bloom, slight chromatic aberration), local high scores; each game lazy-loaded (`import()`), one game to start. The sofa TV can run one game in a couch-co-op style.

**Right room:** split off into [phase 09c](09c-back-room.md) (user decision, 2026-12-14).

**Art:** each room = an empty plate (1 precision call) + props via sprite sheets.

**Done when:** the arcade is reachable by mouse edge, arrows, keyboard and swipe; transitions are smooth at 60 fps; one arcade game is playable.

## Scope of this phase (user decision, 2026-12-14)
The camera turn, the left arcade room with generated art (drafts, the user picks, a precision final, an empty plate,
sliced into layers) and one playable game, "Memory Leak". The right room is phase 09c.

## Checklist (done 2026-12-14)
- [x] Arcade art: `generate.py arcade` drafts, the user's pick, final, plate, `slice.py` with `layers/arcade.json`.
- [x] Rooms side by side in one strip: edge peek, whip-pan (keys, arrows, swipe), parallax and smear; reduced
  motion: a dither swap.
- [x] Arcade scene: cabinets with attract screens, the vending machine, sofa, table, TV, posters and the things in the
  recess as hotspots with hover looks and her lines.
- [x] Arcade kit (`src/bar/arcade/`: CRT, loop, input, high scores, lazy games) and Memory Leak on the real
  contribution graph (`tools/contributions.ts`).
- [x] The game panel (`#arcade/memory-leak`), `#arcade` route; ordering from the arcade pans back to the bar.

## Notes from the session (2026-12-14)
- The art took several rounds with the user: a flat wall came out too bright and tidy, so eight directions with depth
  (`ARCADE_DIRS`), then mixes with the narrow brick arch of "corner" (`ARCADE_MIX`), then one room from three drafts
  (`ARCADE_COMBO`), and edits: a full-width recess over the sofa with a soft LED strip (no Edison bulbs), one cabinet
  less, the vending machine where the claw machine stood, restored furniture with styled side art, a plant in the
  corner. The final was graded down locally (saturation 0.85, brightness 0.92) rather than redrawn, and pixelated
  without `--tone` so the chosen brightness stays. Commands: `generate.py arcade | mix | combo | arcade-shelf |
  arcade-tune | arcade-belt | arcade-settle | arcade-restore | arcade-plant | arcade-plate`.
- The cabinets' marquees are about 27x9 wall px, too small for a name in the 3x5 font: they stay art, the hotspot's tag
  names the game.
- Two cabinets: Memory Leak plays, Merge Conflict is out of order (attract mode only); the vending machine is the
  sober option ("Grab a soda" = water).
- The pan was measured on the production build: after the first turn, 1-2 frames of ~21 ms at its start (React
  re-rendering the hub's consumers), smooth after; the smear filter made no measurable difference.
- Reduced motion was checked in code only (the pane can't emulate it): no pan or peek easing, a 4-step dither; still
  attract frames; the CRT without its colour split.
- The session's `.claude/launch.json` got zeroed by a crash and was rewritten (`site`, `site-prod` on 4173).

## Review pass (2026-12-14, user)
- Hover silhouettes were ragged (diff masks grown 1 px dragged wall along): polygon masks (`slice.py` `mask.poly`,
  `grow: 0`) and crisp 1 px outlines.
- The attract loops sat crooked: `AttractScreen` now draws on the wall's pixel grid, only on the art's black glass.
- The close-up got a rendered cabinet (`arcade-cabinet.png`, draft 1 of two, precision final), cropped under the
  control panel so the game shows at a whole scale (2x on a 1280x800 desktop and on a phone at dpr 2).
- The dialog box can be lowered or closed, hide ui hides the frame too (a parallel session, `GameFrame` /
  `BarHub.talk` / a "talk to her" hotspot).
- The bartender becomes her own character: [phase 09b](09b-bartender-character.md) (a parallel session wrote it).

- Second look: the outlines stayed crooked, so they are gone (user decision); the cabinets' marquees warm up instead.
  The attract loops lost their text (garbled through the skewed glass). The close-up shows the cabinet from marquee
  to buttons and has no max width, so the game runs at 3x on a 1080p window, 2x on 800p and on phones.
- Scrolling up from the arcade turns back to the bar first (wheel, swipe, ↑ / PageUp / Home); the page then scrolls on
  up to the street as before (user request).
- Third look: the cabinets' glass is a slanted parallelogram under the bezel line (the user drew it), the quads now
  follow it; the drinks only light up on hover; the coffee table lost its hotspot and sitting on the sofa sobers you
  like a glass of water.
- Fourth look: a served glass on phones landed off screen right of the box (`useCounterSpot` measured the whole wall):
  a spot now counts only when it is on screen, else the glass stands on the box, and it is re-measured after the camera
  moves. On phones the game close-up shows only the screen in its bezel, so the game plays at 320x240 CSS px.

## Follow-ups
- Merge Conflict as the second playable game; the sofa's TV in couch co-op (from the roadmap idea).
- The right room is [phase 09c](09c-back-room.md).

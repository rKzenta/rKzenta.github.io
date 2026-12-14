# Phase 10: crowd ambience (#10)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**NPCs:** faceless silhouettes with neon rim light, a few body shapes × poses (sitting, leaning, holding a glass), from one sprite sheet, with palette swaps in code for variety; idle motion = 1 px bob/sway, an occasional glass raise. Density: a few in the center (bar stools) and in the arcade corner; the right room's crowd comes with the deferred [phase 09c](09c-back-room.md).

**Sound (stay synthesized, as `audio/` today):** extend `room.ts`: crowd murmur with a per-room level (quiet left with arcade bleeps; loud right once phase 09c exists), random laughs, chair creaks, glass clinks synced to NPC gestures, pan via `StereoPanner` by which room you look at; arcade bloops on the left.

**Done when:** the bar feels populated without hurting performance (frame budget checked on a phone).

**Status: done (2026-12-14).**

## Decisions (user, 2026-12-14)
- **No guests in the bar view.** It is frontal and its only seats are the foreground stools, where a guest would cover
  the counter. The bar comes alive through sound and the odd **passer-by outside the window**.
- **Guests in the arcade corner only:** Juno on the sofa's left end, Tam on his own stool at the drink rail (the art's
  stool is hidden), Okke leaning in the corner in front of the tall plant. Each is a hotspot with her line about them
  (bar lore; nothing a visitor needs lives there).
- **Faces dim and barely drawn**, not black and not blank skin: the skin muted in the room's dark, a magenta rim on
  one cheek, the features hinted by a few dark pixels (`out/crowd-face-ref.png`, cut from an earlier draft, is the
  face reference).
- **Art from one sprite sheet** (`generate.py crowd`, three rounds of cheap drafts, one precision final), cut by
  `slice.py --sheet` and snapped by `crowd.py`; the umbrella's colour of a passer-by is swapped in code (`tintRim`).

## What was built
- Sound (`audio/room.ts`, `useMixer.ts`): the crowd (murmur, laughs, chair creaks) on its own gain and panner, the
  cabinets' bloops (blips, a coin, a lost life) through a lowpass and a panner; `setPlace(street | bar | arcade)`
  moves them: muted outside, bloops faint on the left at the bar, near in the arcade with the bar's crowd on the
  right. `clink(vel, pan)`; a guest's sip clinks on their side of the room.
- `PoseSprite` `still`, `tint.ts` (`tintRim`), `Guest.tsx` (a `PoseSprite` that sips now and then).
- `Arcade.tsx` `Regulars`, `arcadeBack.guests`, `ARCADE.juno/tam/okke`.
- `Passerby.tsx`: a walker crossing the bar window every 25-60 s, behind the rain, at 12 fps only while crossing.
- Performance: a guest's redraw (a breath) costs about 0.02 ms on a phone-sized canvas; the sprites are drawn only
  on a breath, a sip or a pose fade, and stand still while the arcade isn't on screen.

## Round 2: the user's review (2026-12-14)
- No breathing: a crowd that bobs looks busy; guests only sip (`Guest` always passes `still`).
- Okke out of the arcade (too much in one corner), kept for the back room (09c).
- Juno looked pasted on the sofa. She is now drawn into the arcade itself (`generate.py arcade-juno`, then `raise`),
  cut out of the edited scene by a traced silhouette (`crowd.py` scene guests), so she sits in the leather in the
  room's light, at the room's grid. Her box is raised over every hotspot, and the sofa's hotspot covers only the free
  cushions (its hover look still the whole sofa), so hovering the sofa no longer puts it over her.
- The art's stool is gone from the arcade for good (baked out of `arcade-back.png` from the AI plate), Tam keeps his
  own; the drink rail is no longer a hotspot (Tam sits there).
- The window: the skyline gave a passer-by nothing to walk on. It now shows the street of the intro (the gallery's
  railing, the viaduct, the city; `barBack.windowView`), and passers-by walk along the gallery's floor. The tint moves
  only the neon rim (a cyan walker turned green all over before).
- New art rule (user): with every edit of a finished scene, also ask the model for that scene broken into its objects
  on flat green (`generate.py explode`); the arcade's are in `tools/art/layers/arcade-sprites/`.
- Round 3 (same day): the street in the window was too big (the railing filled it): now 0.7 of the window's height
  on its sill, the sky above. Juno sat turned sideways, out of the sofa's perspective: redrawn facing out of the sofa
  as it faces, hips square, back on the backrest (`ARCADE_JUNO`), re-cut, and the scene broken into sprites again.
  The passer-by walked oddly (two frames, and a slow slide): a four-frame walk cycle (`generate.py walk-cycle`) at a
  stroll's speed.
- Round 4: facing the camera she looked posed; she now turns about 30° toward the coffee table, legs pointing at it
  (`generate.py arcade-juno turn 1`, `ARCADE_JUNO_TURN`, then `raise turn-0`), re-cut and the scene re-exploded.
- Follow-ups put on the roadmap: a train on the viaduct ([16](16-train.md)), why the arcade feels wrong
  ([17](17-arcade-review.md)).

## Checklist
- [x] Crowd sound per place, laughs, creaks, bloops, clinks with pan
- [x] Sprite sheet: prompt, drafts, the user's pick, final
- [x] `crowd.py`: one scale and canvas per guest, green fringe and specks cleaned
- [x] Kit: `PoseSprite` `still`, `tintRim`, `Guest`
- [x] Arcade regulars with hotspots and lines
- [x] Passers-by in the bar window
- [x] `npm run build`, a check in the browser (desktop, phone width), `CLAUDE.md` updated
- [x] Round 2: no breath, Okke to 09c, Juno drawn into the scene, stool and rail out, the window onto the gallery

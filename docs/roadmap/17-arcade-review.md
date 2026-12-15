# Phase 17: why the arcade feels wrong (discuss first)

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Asked for by the user while
reviewing phase 10 (2026-12-14): next to the bar, the arcade room feels "wrong", and it isn't clear yet why.

**Start with a discussion**, comparing the two rooms side by side before changing anything. Things to look at:
- Camera and perspective: the bar is a flat, frontal back wall behind a counter; the arcade is a three-quarter room
  with a floor, depth and a vanishing point. The whip-pan turns between two different kinds of picture.
- Scale: a person, a cabinet and the sofa against her and the bar's bottles; the arcade's pixel size on screen.
- Light and colour: the arcade is warmer and brighter in places (the recess strip, the vending machine), the bar is
  violet and magenta; the grading of each (`--tone`).
- Density and focus: the bar has one focus (Vesper) and the HUD around her; the arcade is many equal things.
- The archway between them and how the two walls meet.

**Material:** `tools/art/layers/arcade-sprites/` (phase 10): every object of the arcade drawn apart by the model on
flat green (`generate.py explode`), so a rebuilt room can be laid out from them on a new plate without redrawing
everything.

**Done when:** the user and Claude agree on what is wrong and on the change; then it becomes its own phase.

## Discussion and change (2026-12-15, user)
The user's words: the arcade looks less detailed than the bar, "full HD" against "480/720p". Both rooms were on the same
512x341 grid, but the bar's things are large and Vesper is drawn at 2x, while the arcade's are two to four times smaller
and got too few pixels each (a cabinet's screen about 25 px wide). The render (1536x1024) was crisp; the loss was the
downscale.

Chosen: the same composition on a 1024x682 grid (no new API calls), Vesper's bust behind the dialog box while she is off screen (first a small picture inside the box; the user showed
a visual novel's large cut-out, which it follows in format only), the vending machine's glow moved onto its cans. Built sharpened (`sharpen` 0.4 after the user found 0.9 too much). Juno read darker than the sofa: her cut takes the
furniture round her from a darker render, now matched to the room, and she is lifted a little. Of eight placements of
Vesper's bust the user took the second: right, behind the box.

Not taken for now: redrawing the room closer to the bar's scale (frontal, larger cabinets, a foreground). It stays the
fallback if the rooms still read as different cameras; decide after [18](18-framed-screen.md).

- [x] `tools/art/arcade_back.py`, `scale` / `sharpen` in `arcade.json`, `slice.py` and `crowd.py` follow them
- [x] The arcade's code on the new grid (coordinates, attract screens, tipsy ghost)
- [x] Her bust (`BartenderDialog`), the vending glow
- [x] The user's look at the result (accepted 2026-12-15)
- [x] The cabinet only gets her talking; the game starts from her reply

Plate and atlas: 459 KB before, 1632 KB after (for the lazy loading in [11b](11b-ux-pass.md)).


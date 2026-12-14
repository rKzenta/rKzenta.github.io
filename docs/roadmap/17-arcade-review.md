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

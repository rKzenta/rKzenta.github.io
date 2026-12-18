# Served art (`public/art/`)

Part of the project notes linked from [`CLAUDE.md`](../../CLAUDE.md).

`public/art/`: processed art.

- Counter: the bar scene's `counter/bar-booklet.png` and `counter/bar-card-holder.png` (the booklets are turned
  violet by `counter.py`). The close-ups' pictures are `closeup/`: her frames (`her-lean|take|near|far` on one canvas,
  `her-shots-<pose>` each its own), the gloves, the card and holder, the menu's cover, spread, sheet, clipboard and
  pages, the shot table, tray, coaster and glasses.
- Glassware: `glasses/<glass>.png` + `<glass>-liquid.png`, and the garnishes, at the wall's grid.
- Street: `street-far.png` (opaque sky and skyline), `street-mid.png` (buildings across the canal, the viaduct with
  no train on it; transparent sky) and `street-near.png` (the gallery; transparent above and through the railing).
  All three are 1152x384 (3:1), on one grid. `train.png` and `train-dark.png` (windows unlit): the train cut out of
  the mid layer, at its grid; `viaduct-tile.png`, the viaduct going on into the dark left of the street.
- Bar: the round 5 hub wall (512x341: window with a blinds headrail, jukebox radio, plain wall where she stands, a
  bottle cabinet with an empty lit display shelf, TV, blank chalkboard, neon martini and neon cat; the window is
  transparent) as layers from `slice.py`: `bar-plate.png` (the room with every prop cut out and the empty wall from
  the AI plate under them) and `bar-props.png` (the props' atlas); `bar-counter.png` (512 wide, transparent above
  the counter). The arcade corner (1024x682, twice the bar's grid; its right edge meets the bar wall's left edge through a
  brick archway) as `arcade-plate.png` and `arcade-props.png`.
- Bartender: `bartender-railing.png`, `bartender-street.png`, `bartender-portrait.png`, `avatar.png` (GitHub,
  460x460); the bar poses in `bartender/` (`<pose>.png`, 300x450 each on one canvas, `<pose>-blink.png`): pour, idle,
  talk, shake, serve, reach.
- Guests: `crowd/<guest>-<frame>.png`, each guest's frames on one canvas: `juno` (`idle` / `raise`, cut out of the
  arcade at its own grid), `stool` and `lean` (`idle` / `raise`, at the arcade's grid,
2x the bar's), `walker` (`step1`..`4`,
  the passer-by's walk cycle in the bar window, 2x the bar wall's grid).
- Things: `sprites/bottles/<skill id>.png`, `sprites/tools/`, `sprites/showpieces/`, at the wall's own grid.
- **Sprites at 2x the scene grid**: a sprite is snapped to exactly twice the art-pixel height it occupies in its
  scene, so her pixels are half the size of the walls' (finer face and hands, like VN characters over a background):
  400 / 370 px for the 200 / 185 px slots on the 384-high street, 450 px over the 341-high bar wall. Its slot
  (`scenes.ts`) is in scene pixels, so changing the sprite does not move it. The poses are relit for the dark scenes
  (`generate.py relight`, `RELIGHT_*` prompts) and pixelated with `pixelate.py <in> <out> <height> 96 --tone=1.1`.

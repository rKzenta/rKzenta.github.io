# Art pipeline (`tools/art/`, Python, run by hand)

Part of the project notes linked from [`CLAUDE.md`](../../CLAUDE.md).

- `generate.py` calls the OpenAI Images API (`OPENAI_API_KEY` from the environment, never stored). Drafts use the cheap
  tier (`gpt-image-2.6-flare`, quality medium); finals the precision tier (`gpt-image-2.6-sunburst`, high) through the
  edits endpoint with the chosen character as reference image, so she stays the same.
- `prompts.py`: all prompts. The chosen character is `SAME` / round 5 `bob-wine-gloves`: wine-magenta chin-length bob,
  white gloves, drop earrings, white shirt, slim black tie, black waistcoat; long plum coat with white fur collar outside.
- `pixelate.py` snaps model output to a real grid (box downscale + palette quantize + binary alpha); `--avatar` makes
  the square avatar. Raw output goes to `tools/art/out/` (gitignored).
- Bar poses: `relit-bar.png` (pour) is the reference. `generate.py poses` makes two drafts per pose
  (`prompts.POSE_BASE` + `POSES2`: same canvas, scale and framing, the bar lighting), `poses final <name>=<variant>`
  redraws the chosen ones (refs: the draft, then `relit-bar.png`). `poses.py` snaps every pose listed in
  `tools/art/poses.json` whole (no crop) to 450 px with 96 colors and `--tone=1.1`, so all share one canvas and anchor
  (`dx`/`dy` nudge one, its hair line is printed against pour's), takes each blink layer from the pose's closed-eyes
  version (`generate.py blink`, `prompts.BLINK`; only what changed inside the `eyes` boxes, aligned by the ring around
  them, mapped to the open sprite's palette, on a transparent full-size canvas) and writes `public/art/bartender/` and
  `src/data/poseArt.ts`; `--sheet` puts the drafts side by side, `--preview` each pose over pour, `--blink-preview` a
  GIF of the heads blinking. A new pose: add its prompt and a manifest line, rerun.
  The poses' sources in `out/` are gone (not committed), so blinks are now redone from the served sprites:
  `generate.py blink-head [pose...]` edits `poses.head_crop` (128 sprite px around the eyes, 8x, on the bar's dark;
  `prompts.BLINK_HEAD`: one crisp lash line, no iris) into two variants `out/blink-head-<pose>-<v>.png`, and
  `poses.py --blink-heads <pose>=<v>...` scales the pick back into the sprite and cuts the eyes out (`eyes` boxes
  grown by 3 px, `head_eyes`) into `<pose>-blink.png`, leaving the poses and `poseArt.ts` as they are.
- Scenes: no people and no readable text in scenes; real signs are drawn in code.
  - Street: `generate.py scenes3` makes drafts (two variants per layer, `prompts.STREET3`, dark low-key style
    `STREET3_STYLE`), and `scenes3 final <name>=<variant>` redraws the chosen ones with the precision model.
  - The near layer is drawn on flat `#00FF00` and keyed out, because the model fills "transparent" gaps between
    balusters with scenery.
  - The train (phase 16): `train.py ref` keeps the original mid layer (`layers/street-mid-train.png`, the train's
    source) and writes a 3x crop, `generate.py viaduct [VIADUCT_EMPTY2]` edits the train out of it (the second prompt,
    in use, asks for no haze where the train was), `train.py plate <v>` (`1`, `2-0`…) snaps it back into the layer
    under the train only (checked: nothing else changes; prints the patch's rows against the rest), and
    `train.py cut [--preview]` cuts the train by its hand-traced silhouette (`BODY`) into `train.png`, `train-dark.png`,
    the viaduct's tile `viaduct-tile.png` (`DECK` rows and one `PILLAR`, the period matched to the layer's column 0)
    and `src/data/trainArt.ts` (generated: `TRAIN` windows, cab, headlights and board, `VIADUCT`; never edit). The mid layer's
    objects are in `layers/street-mid-sprites/` (`STREET_MID_OBJECTS`).
  - Pixelate the street with:
    - `pixelate.py <in> <out> --width 1152 256 --tone=1.25`;
    - plus `--opaque` for far and `--key` for near.
  - `--tone` is a night grade that darkens mid-tones but keeps neon and windows lit; use 256 colors, since fewer
    shifts amber windows to salmon.
  - Bar: `generate.py bar2` (two drafts of `prompts.BAR2`), `bar2 final <variant>` (+ `BAR2_COZY` clutter),
    `bar2-cat` (the neon cat) and `bar2-recolor` (matched to the round 2 wall's violet and magenta, which the user
    preferred over the model's amber). The window glass is drawn flat `#00FF00`; pixelate with
    `--width 512 256 --tone=1.4 --key --hole` (`--hole` keeps only the window see-through; 64 colors turn the pinks
    orange). `generate.py brick` made the old shelf wall tile (no longer served).
  - Bar layers (`tools/art/layers/`, committed): `bar-back.png` is the flat wall (the slice source, not served),
    `bar-plate-ai.png` the same wall emptied of its props (`generate.py bar-plate`, `prompts.BAR_PLATE`, pixelated with
    the wall's flags above), `layers.json` the manifest (`{id, rect: [x, y, w, h], z, mask?}` in art px; `mask` is
    `diff` by default, `rect`, `{poly: [[x, y], ...]}` (a silhouette traced by hand in scene px, for props with a hover
    look), or a rect-sized PNG next to it; `grow: 0` keeps a diff mask from growing 1 px; `threshold`, default 36, goes down to 14-18 for dark props
    on the dark wall; a pixel inside two rects can end up in both sprites, so keep rects apart where one prop must
    hide alone; `light: {core, off: "dim" | "plate", keep?, mask?}` makes it a light, see below).
    `python tools/art/slice.py [--preview]` aligns the AI
    plate around each rect (±4 px), takes the pixels that differ as the prop (specks dropped, gaps closed, holes
    filled, +1 px), writes `public/art/bar-plate.png`, `public/art/bar-props.png` and `src/data/barLayers.ts`, and
    checks that plate + props give back the source pixel for pixel; `--preview` writes `out/layers-preview.png` (the
    plate alone next to the mask outlines). The plate is the source outside the masks, so only the empty wall under a
    hidden prop comes from the AI. To add a prop, add it to `layers.json` and rerun. Lights: the art shows them on, so
    the slicer derives the off look (`core` luminance or a `mask` PNG picks the glowing pixels; `dim` darkens them
    hard and the rest a little; `plate` puts the AI plate under all but the tube, which turns to dark glass, so its
    baked spill on the wall goes too, and keeps pixels darker than `keep`, the fitting) and an emit cell (the source
    pixels that differ from off); both go in the atlas and `barLayers.ts`, the check covers plate + props off + emit,
    and a light's emit loses what a higher prop covers. `--preview` also writes `out/lights-preview.png`
    (on | off | emit). `slice.py --sheet <sheet.png>
    <prefix>` cuts a sprite sheet drawn on flat `#00FF00` into trimmed sprites (new props, one call per batch).
  - Arcade (phase 09): `generate.py arcade` (eight directions, `ARCADE` + `ARCADE_DIRS`, the bar wall as style
    reference), `arcade mix` / `arcade combo` (later rounds), then edits of the pick (`arcade-shelf`, `-tune`, `-belt`,
    `-settle`, `-restore`, `-plant`) and `arcade-plate`; the chosen image was graded locally. `arcade_back.py`
    pixelates it and its plate to 1024x682 (`--width 1024 256 --opaque`, `--sharpen` from the manifest's `sharpen`, no
    `--tone`; a 1.5:1 downscale softens edges) into `tools/art/layers/arcade-back.png` / `arcade-plate-ai.png` and takes
    the stool out (`layers/arcade-stool.png`); then `slice.py tools/art/layers/arcade.json` (the manifest's `name`
    prefixes the exports: `ARCADE_PLATE`…; `scale: 2` keeps its coordinates in 512 px units). Posters,
    the TV and the cabinets' screens: `mask: "rect"` or black in the art, code draws on them; the cabinets, vending
    machine, sofa, table and tall plant have polygon masks, so their hover looks have clean edges. Tam brings his own stool (phase 10).
    `generate.py arcade-cabinet [final <v>]` made the close-up (`ARCADE_CABINET`, the arcade as reference, the screen
    flat `#00FF00`), graded like the room and pixelated with `--width 256 256 --key --hole` into
    `public/art/arcade-cabinet.png`.
  - Guests (phase 10): `generate.py crowd` makes two drafts of the sprite sheet (`prompts.CROWD`: eight figures on
    flat `#00FF00`, pairs glass low / raised and a walker's two steps; the arcade as style reference and
    `out/crowd-face-ref.png` for the dim, barely drawn faces), `crowd final <v>` redraws the pick (`out/crowd.png`);
    `slice.py --sheet out/crowd.png out/crowd/crowd` cuts it (pieces numbered by position, not in sheet order: look
    before mapping), and `crowd.py` (manifest `tools/art/crowd.json`: per guest `height` in sprite px and its frames)
    drops green-tinted pixels and specks, snaps every frame of a guest at one scale (96 colours, `--key`), pads them
    onto one canvas aligned on the body's lower third, and writes `public/art/crowd/` and `src/data/crowdArt.ts`;
    `--preview` shows each guest's frames side by side and overlaid. `generate.py walk-cycle` drew the passer-by's
    four frames (`prompts.WALK_CYCLE`, the sheet's two steps as references; `"anchor": "top"` in `crowd.json` aligns
    them on the head and umbrella, not the swinging legs). A guest can be drawn into its room instead (`relight` in
    `crowd.py` matches the cut's furniture to the room, which the model's edits drift darker than, and lifts the figure
    by the manifest's `lift`); such a guest (`generate.py arcade-juno`, `arcade-juno turn <v>` (turned toward the table,
    the one in use), then `arcade-juno raise turn-<v>`: edits of `out/scene-arcade.png`, the source that pixelates to
    `arcade-back.png` as is), so it sits in the furniture and the room's light; its `crowd.json` entry (`scene`, `rect`,
    `poly`) cuts it out: each frame pixelated like the room and aligned to it, everything inside the traced `poly` (a
    pure difference from the room loses dark boots on a dark floor), the figure in its own colours (the room's palette
    has no skin).
  - Bottles, bar tools, show cocktails (phase 11): `generate.py bar-sheets [bottles|tools|showpieces]` drafts a sheet on flat
    green in the style of the counter bottles (`tools/art/sheets/counter-bottles-ref.png`), `bottle-labels` tries other
    label styles (`prompts.BOTTLES_LABELS`; `vintage` is in use), `bar-sheets final <sheet>=<v>` redraws the pick; the
    finals are committed in `tools/art/sheets/`. `sprites.py [--preview]` (manifest `sprites.json`: the ids in reading
    order) cuts a sheet, scales it as a whole to the shelf (`maxH`, `rowW`) or each object to its `heights`, and writes
    `public/art/sprites/` and `src/data/spriteArt.ts`. Glass keyed out with the green is filled back in. A new skill: no
    sprite is needed (the procedural bottle stands in) until the next sheet.
  - **Scene sprites rule** (user, 2026-12-14): with every edit of a finished scene, also ask the model for that scene
    broken into its objects, each apart on flat green with room between them (`generate.py explode <scene.png>
    <OBJECTS> <name>`, `prompts.SCENE_EXPLODE` + a list of the scene's objects such as `ARCADE_OBJECTS`), and cut it
    with `slice.py --sheet` into `tools/art/layers/<room>-sprites/` (committed): stock for later adds, removals and
    swaps. The arcade's are there (phase 10), not wired into the room.
  - Counter (phase 13): `generate.py counter-sheet` (shots, glasses, coaster, card holder, booklets; bar tools are
    phase 11's), then `counter.py`, which cuts the card holder and the closed booklet that stand on the bar's counter
    (`counterArt.ts`). The first counter view (the guest's stool with her drawn in, a flat menu and card) is replaced by
    the close-ups below; its sources in `tools/art/layers/counter-*.png` and `sheets/flat-*.png` are no longer used.
  - Glassware: `generate.py glasses` (empty glasses and garnishes), `glasses-fill` (the same sheet with liquid poured
    in, which gives the masks), then `counter.py`. A new glass type: add it to both sheets and to `GLASSES`.
  - `tools/art/out/old-bar/` holds pictures of earlier bar walls; never use them as references.
  - Counter close-ups (phase 21): `generate.py counter3` (her frames at the counter, the guest's gloves on the precision
    model after photographs, the holder, the near counter, the menu open, closed and on a clipboard, the shot tray, the
    glove with a glass, her frames for the shot game `her-shots-<pose>` on a counter top drawn flat blue), then
    `python tools/art/closeup.py` (`closeup.py shots-her` redoes only those frames: the blue's top row is the counter's
    edge; `closeup.py shots` only the table, tray and gloves with a glass), which cuts the accepted pictures in
    `tools/art/sheets/closeup/` into `public/art/closeup/` with `src/data/closeupArt.json` (her head, her fingertips and
    where the shot game's frames sit, each glove's grip or glass, the menu's pages). The drink is drawn green on a blue
    backdrop and stays green in `glass-hold.png` / `glass-tip.png`: `ShotsScene` `pour` recolours it on a canvas for the
    shot picked (one picture each, not six).
- `generate.py railing <ref>` made the railing pose.
  - `generate.py avatar [look|glass]` makes GitHub avatar variants (`prompts.AVATAR`, the relit bar pose as reference);
    `avatar-cutout` cuts the character out, and `avatar2x.py <full> <cut> <out>` composites the background on a 128
    grid with her on a 256 grid (the 2x sprite rule), shown at 512.

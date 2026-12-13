# CLAUDE.md

Personal site of rKzenta, served at https://rkzenta.github.io/. Vite + React 19 + TypeScript + Tailwind CSS v4,
single page, no router. English only. Style: the neon bar of the profile README (`D:\User\repos\rKzenta`), pixel 2D
aesthetic everywhere, inspired by VA-11 Hall-A but with an original bartender (never use the game's art or Jill).

## Conventions

- Code, comments, docs and commits in English. Commits through the `/conventional-commits` skill.
- Run `npm run build` (it type-checks with `tsc -b`) before committing.
- Keep animations behind `prefers-reduced-motion` (the global rule in `bar.css` stops CSS animations; scroll-driven
  JS effects check `useReducedMotion`).
- Scrolling re-renders only what moves: scene components are `memo`ized and get clamped values (`barProps`, `Math.min`
  on `q`), the HUD's dialog and panel are elements created once.
- Nothing on the page can be selected, dragged or long-press saved (`site.css` on `#root`, a `dragstart` stop in `App`):
  give new images `draggable={false}`; text that should be copyable (an e-mail) takes `.selectable`.
- The zoomed bar wall is very large on phones (black tiles when GPU memory runs out), so while the camera moves nothing
  on it may animate its own layer or have a transition that restarts per frame; under the brick wall it is `display: none`.

## Roadmap

The next stage turns the scroll story into a bar hub; the plan is [`docs/roadmap/`](docs/roadmap/README.md). Read its
README first: one phase per session, in its order; each session ticks the phase checklist and its Status, logs `src/bar/`
changes for the NeoDock copy, and updates this file. Decisions that bind all work now:

- The scroll ends at the bar. The shelf zoom, ON TAP, `Menu`, `LastCall`, `Shelves` and `Footer` are being removed
  (phase 03) and their content moves into the bar: don't extend them.
- Skills are bottles on the back shelves, their strength (ABV) is how fundamental the skill is; projects are cocktails
  whose ingredients are skill bottles.
- Art cost order: code-drawn/procedural → sliced from existing art → one sprite sheet per batch → a single API call
  only for hero pieces (bartender poses, empty room plates).
- A visitor reaches projects, skills, about and contacts within 2 clicks from her dialog; no information lives only
  inside a game or an effect.

## Layout

- `src/bar/`: the shared neon bar kit. **Source of truth**; `NeoDock/site/src/bar/` is a copy, keep them in step.
  - `bar.css`: Tailwind `@theme` (colors, fonts, keyframes) and utilities (`neon-text`, `neon-box`, `neon-glow`,
    `scanlines`, `pixelated`), rain, tipsy sway, glitch.
  - `pixelFont.ts`: the 5x7 `GLYPHS` table (6 px advance) and `drawText(ctx, text, x, y, color)` / `textWidth` for
    canvas. `NeonSign` (the font as a glowing SVG word), `DialogBox` (VN typewriter; plain `lines` loop, `onEnd` ends
    instead, `children` render under the text, as a function they get `{index, done, last}`), `PixelSprite` (char-grid
    sprites), `tipsy.tsx` (drink level context), `useScrollProgress` (+ `useReducedMotion`, `span`), `random.ts` (seeded PRNG).
  - `VnDialog`: branching VN talk on `DialogBox`. A script is `{id, lines, choices?: {label, to?, action?}[], next?,
    action?}` nodes; replies show as pixel buttons once a node's lines are out, keys 1-9 pick one while the box is on
    screen, arrows move focus, the current line goes to an `aria-live` region. Lines freeze on entering a node, choices
    are read live. Actions go to `onAction`.
  - `Cocktail` v2: 20x24 glass templates (martini, coupe, rocks, highball, flute, shot, mug, tiki, snifter), liquid as a
    Bayer-dithered 2-3 stop gradient, outline traced automatically, garnish on the rim; `level` drains it. `SPRITE_W/H`.
    `cocktailGrid(spec, level)` returns the sprite as rows of colors (outline included) for canvas drawing; `Cocktail`
    is an `<img>` of a cached data URL (hundreds of SVG rects per glass were too slow).
  - `PixelRain` (low-res canvas rain with floor splashes, fixed 30 fps), `Glow` (blended light spots: flicker/pulse/blink; `still` stops them),
    `DitherDissolve` (`ditherStyle(progress)` mask, `DitherIn` reveal on scroll), `Tv` (the bar TV: a 92x60 canvas at
    the wall's own pixel size, 1 px overscan, warped onto the screen's four corners with `perspective.ts` `quadMatrix`,
    a rect-to-quad CSS `matrix3d`, and `pixelated`; channels are draw functions at 10 fps (ad, weather, commits,
    citycam from `street-far.png`, bars), static between them, auto-advance 6.5 s, click to switch; paused offscreen or
    in a hidden tab, one still frame per channel under reduced motion),
    `GameFrame` (full-screen HUD over a scene: bevel inset, dialog at the bottom, the panel in a `▸ bar` drawer on
    every screen size so nothing covers the scene for good; `hud`/`frame` fade it; with `hidden`/`onHidden` a
    "hide ui" toggle and the H key put the dialog and drawer away; its buttons, dialog and drawer are marked `data-hud`), `Hotspot` (a clickable region of a scene in
    percent: a real button with pixel corner brackets and a name tag on hover/focus, `tagAt` top / bottom / inside,
    raised over its neighbours while hovered, `live` false lets clicks through; the tag is placed when it shows, keeping
    off the screen edges and every `[data-hud]` element, so `tagAt` is only a preference), `SceneLayer` (a scene as
    layers: an empty room plate plus `SceneProp`s `{id, x, y, w, h, sx, sy, z, src?}` cut from one atlas, drawn into a
    single canvas at the art's pixel size, so a zoomed scene stays one GPU layer; `hidden` leaves props out, `src`
    swaps one for its own image; `composeLayers(scene, region?)` gives the composite, or a crop of it, as a canvas).
  - `audio/`: all sound, synthesized with WebAudio (no audio files). `engine.ts`: one lazy `AudioContext`, master gain ->
    on/off fade -> soft limiter, four channel buses `music`/`rain`/`neon`/`room`. `lofi.ts`: procedural lofi (76 BPM,
    swung 16ths, jazzy progressions picked by the seeded PRNG every 8 bars, FM Rhodes, sine bass, synth drums, vinyl
    crackle, tape wow; look-ahead scheduler; `next()` reseeds). `rain.ts`: rain + drips with `setMuffle(0..1)`
    (lowpass for "heard from inside"). `room.ts`: neon hum/buzz on `neon`, guest murmur and glass clinks on `room`.
    `useMixer.ts`: `MixerProvider` (in `App`) + `useMixer()` = `{on, toggle, volumes, setVolume, next, tune, setMuffle,
    jukeboxOpen, setJukeboxOpen, clink}` (the `SoundButton` popover state, so a scene object can open it; `clink` sets
    a glass down on the `room` bus; `setMuffle` goes to 1.25 for "blinds down"),
    saved in localStorage `bar.mix`; off by default, a remembered "on" starts at the first pointerdown outside
    `[data-sound-toggle]`; in dev the graph is on `window.__barAudio`.
  - `Jukebox` (play/pause, next tune, pixel faders styled by `.pixel-range` in `bar.css`) and `SoundButton` (fixed `♪`
    top-right, opens the jukebox as a popover, both `data-hud`; mounted in `App` outside `<main>`).
- `src/sections/`: page scenes in order:
  - `Story`: one sticky stage (800vh) on a single scroll timeline (`T` marks at the top of the file):
    - the street: three layers pan at 0.15 / 0.45 / 1x of the camera (railing pose → door pose), then a pause at the
      door ("come in");
    - a dither dissolve straight into the full-screen bar, then a hold with the HUD (dialog; drawer with time,
      weather, tab and `Jukebox`). The bar is a point-and-click hub (`BarHub` context: served glass, blinds, hide UI,
      `say(node)`, phone view): `BackBar` draws the project glasses on the lit display shelf behind her (one slot per
      project up to `barBack.display.slots`, clean empty glasses in the rest, each set down on the plank by its
      `footPad`), the window blinds (venetian slats on a canvas in wall pixels; three states cycled by a click, half →
      down → up, saved in `bar.blinds`; each a pose `{drop, tilt}` animated on rAF: lowering moves the rail then turns
      the slats, raising the reverse, a 1 px sway at the stop; down muffles the rain more; the composed wall's alpha
      (`composeLayers`) is cut out of the slats, so the frame and the jukebox stand in front of them), "MENU" on the chalkboard, and hotspots for the glasses, blinds,
      jukebox radio (music + jukebox popover) and board (→ `#menu`). Clicking a glass "serves" it: it dithers off the
      shelf onto the top edge of the dialog box with its brass plate, and she talks about the project (open / GitHub /
      drink it / put it back). After a drink the glass drains, she takes the empty one away (it dithers off the box)
      and a full one is back on the shelf; put back and leaving the hold send it back the same way. On phones (a third of the wall fits) `◂ ▸` and a swipe
      move between four views (window, her, display shelf, TV and board).
      A scroll that stops just short of the door or in the dissolve, while going down, snaps to the door
      pause or to the bar hold (`useSnaps`, `SNAPS`), and `#inside` points at the bar hold. The rain is muffled inside (`setMuffle`);
    - the counter drops, she dithers out, the camera zooms onto the display shelf (`T.zoom`; the end scale from
      `shelfLayout.zoomEnd` puts the shelf across the screen), then the shelf widens into the full list (`T.expand`,
      `ShelfStage`): `shelfLayout` gives every glass its zoomed rect (exactly where the wall raster draws it) and its
      expanded rect, the raster glasses hide and the overlay moves the same sprites from one to the other; the
      cabinet posts slide apart, the plank stretches to the screen edges, rows below slide up, brass plates and the
      "ON TAP" title appear, and the wall turns to `.shelf-wall` brick. The shelf hold (`T.shelf`, third snap,
      `#on-tap`) is the projects screen: glasses open the `RecipeCard` (`#drink/<slug>` links land here), more
      projects than a screen holds page sideways with `◂ ▸`. `vw` (100vw, sizes the wall) and `cw` (page width
      without the scrollbar, centers it) are kept apart so the hand-over has no jump.

    Under reduced motion: two static screens, the street and the bar with its HUD, then `Shelves` (rendered by `App`).
  - `BartenderDialog`: the HUD dialog, a `VnDialog` on `dialog.ts` with actions wired to `useMixer`, `useTipsy`, the
    hub (served glass) and smooth scrolling to `#on-tap` / `#menu`; its `ref` (`VnDialogHandle.go`) is the hub's
    `dialog`, so the scene can make her speak; counts the visit in `bar.visits` once per load.
  - `Shelves` (only under reduced motion: the static list on the brick `.shelf-wall`, each glass on a `Plank` with a
    `BrassPlate` name, "soon" plates on the dusty slots; `#drink/<slug>` opens a `RecipeCard`), `Menu` (skills),
    `LastCall` (shot roulette), `Footer`.
- `src/data/`: `profile.ts` (texts), `dialog.ts` (the bartender's script: `greetingLine` by local hour, localStorage
  `bar.visits` and tipsy level; `bartenderScript` with the branches, a `project:<slug>` node per glass on the back bar
  (lines from `Project.pitch`) and `REMARK` nodes for the room's objects; actions `music`/`shelves`/`menu`/`github`/
  `drink`/`open`/`repo`/`sip`/`putBack`), `skills.ts` (menu sprites ported 1:1 from the README generator), `projects.ts`,
  `scenes.ts` (`street`: art grid, railing/floor lines and pose placement in art pixels, sign board and glows in %;
  `barWall`: the bar wall as `SceneLayer` layers, `propRect(id)` (a prop's box in %, for hotspots) and `propShown(id)`;
  in dev `?layers=-tv,-bottles-top` hides props; `barBack`: window, headrail, TV corners (the screen shows only with
  the `tv` prop), board, radio (= the `jukebox` prop), the display shelf span and plank line, her x, the zoom point,
  glows in % (a glow with `prop` is placed in % of that prop's box and hides with it); re-measure if the art is
  regenerated), `barLayers.ts` (generated by `slice.py`: the plate, the atlas and every prop's place; never edit).
- `public/art/`: processed art.
  - Street: `street-far.png` (opaque sky and skyline), `street-mid.png` (buildings across the canal, viaduct; transparent
    sky) and `street-near.png` (the gallery; transparent above and through the railing). All three are 1152x384
    (3:1), on one grid.
  - Bar: the round 5 hub wall (512x341: window with a blinds headrail, jukebox radio, plain wall where she stands, a
    bottle cabinet with an empty lit display shelf, TV, blank chalkboard, neon martini and neon cat; the window is
    transparent) as layers from `slice.py`: `bar-plate.png` (the room with every prop cut out and the empty wall from
    the AI plate under them) and `bar-props.png` (the props' atlas); `bar-counter.png` (512 wide, transparent above
    the counter), `wall-brick.png` (160 px tile for the shelf wall).
  - Bartender: `bartender-railing.png`, `bartender-street.png`, `bartender-bar.png`, `bartender-portrait.png`,
    `avatar.png` (GitHub, 460x460).
  - **Sprites at 2x the scene grid**: a sprite is snapped to exactly twice the art-pixel height it occupies in its
    scene, so her pixels are half the size of the walls' (finer face and hands, like VN characters over a background):
    400 / 370 px for the 200 / 185 px slots on the 384-high street, 450 px over the 341-high bar wall. Its slot
    (`scenes.ts`) is in scene pixels, so changing the sprite does not move it. The poses are relit for the dark scenes
    (`generate.py relight`, `RELIGHT_*` prompts) and pixelated with `pixelate.py <in> <out> <height> 96 --tone=1.1`.

## Art pipeline (`tools/art/`, Python, run by hand)

- `generate.py` calls the OpenAI Images API (`OPENAI_API_KEY` from the environment, never stored). Drafts use the cheap
  tier (`gpt-image-2.6-flare`, quality medium); finals the precision tier (`gpt-image-2.6-sunburst`, high) through the
  edits endpoint with the chosen character as reference image, so she stays the same.
- `prompts.py`: all prompts. The chosen character is `SAME` / round 5 `bob-wine-gloves`: wine-magenta chin-length bob,
  white gloves, drop earrings, white shirt, slim black tie, black waistcoat; long plum coat with white fur collar outside.
- `pixelate.py` snaps model output to a real grid (box downscale + palette quantize + binary alpha); `--avatar` makes
  the square avatar. Raw output goes to `tools/art/out/` (gitignored).
- Bar pose: the relit `relit-bar.png` has no counter, so it is pixelated whole (the old `final-bar.png` needed the
  counter strip cropped off, rows above ~1415).
- Scenes: no people and no readable text in scenes; real signs are drawn in code.
  - Street: `generate.py scenes3` makes drafts (two variants per layer, `prompts.STREET3`, dark low-key style
    `STREET3_STYLE`), and `scenes3 final <name>=<variant>` redraws the chosen ones with the precision model.
  - The near layer is drawn on flat `#00FF00` and keyed out, because the model fills "transparent" gaps between
    balusters with scenery.
  - Pixelate the street with:
    - `pixelate.py <in> <out> --width 1152 256 --tone=1.25`;
    - plus `--opaque` for far and `--key` for near.
  - `--tone` is a night grade that darkens mid-tones but keeps neon and windows lit; use 256 colors, since fewer
    shifts amber windows to salmon.
  - Bar: `generate.py bar2` (two drafts of `prompts.BAR2`), `bar2 final <variant>` (+ `BAR2_COZY` clutter),
    `bar2-cat` (the neon cat) and `bar2-recolor` (matched to the round 2 wall's violet and magenta, which the user
    preferred over the model's amber). The window glass is drawn flat `#00FF00`; pixelate with
    `--width 512 256 --tone=1.4 --key --hole` (`--hole` keeps only the window see-through; 64 colors turn the pinks
    orange). `generate.py brick` makes the shelf wall tile.
  - Bar layers (`tools/art/layers/`, committed): `bar-back.png` is the flat wall (the slice source, not served),
    `bar-plate-ai.png` the same wall emptied of its props (`generate.py bar-plate`, `prompts.BAR_PLATE`, pixelated with
    the wall's flags above), `layers.json` the manifest (`{id, rect: [x, y, w, h], z, mask?}` in art px; `mask` is
    `diff` by default, `rect`, or a rect-sized PNG next to it; `threshold`, default 36, goes down to 14-18 for dark props
    on the dark wall; a pixel inside two rects can end up in both sprites, so keep rects apart where one prop must
    hide alone). `python tools/art/slice.py [--preview]` aligns the AI
    plate around each rect (±4 px), takes the pixels that differ as the prop (specks dropped, gaps closed, holes
    filled, +1 px), writes `public/art/bar-plate.png`, `public/art/bar-props.png` and `src/data/barLayers.ts`, and
    checks that plate + props give back the source pixel for pixel; `--preview` writes `out/layers-preview.png` (the
    plate alone next to the mask outlines). The plate is the source outside the masks, so only the empty wall under a
    hidden prop comes from the AI. To add a prop, add it to `layers.json` and rerun. `slice.py --sheet <sheet.png>
    <prefix>` cuts a sprite sheet drawn on flat `#00FF00` into trimmed sprites (new props, one call per batch).
  - `generate.py railing <ref>` made the railing pose.
  - `generate.py avatar [look|glass]` makes GitHub avatar variants (`prompts.AVATAR`, the relit bar pose as reference);
    `avatar-cutout` cuts the character out, and `avatar2x.py <full> <cut> <out>` composites the background on a 128
    grid with her on a 256 grid (the 2x sprite rule), shown at 512.

# The bar kit (`src/bar/`)

Part of the project notes linked from [`CLAUDE.md`](../../CLAUDE.md).

`src/bar/`: the shared neon bar kit. **Source of truth**; `NeoDock/site/src/bar/` is a copy, keep them in step.
`PixelSprite` and `DitherIn` have no user on this site; NeoDock uses them.

- Load a picture with `loadImage` (`loadImage.ts`: cached, a failure is forgotten); a cache built on top of it drops its
  entry on failure too.
- A window-level shortcut checks `behindModal(el)`, so it is off under a modal dialog that isn't its own.
- Slider positions are `useVolumes()`, apart from `useMixer()`, so a slider only renders the faders.

- `bar.css`: Tailwind `@theme` (colors, fonts, keyframes) and utilities (`neon-text`, `neon-box`, `neon-glow`,
  `scanlines`, `pixelated`), rain, the whip-pan (`whipping` smear, `[data-whip-lead]`), the drink effects (scene sway and vignette from `--bac`, ghost drift
  and Dock Flight's `--dock` scale on `[data-dock]`, the blackout eyelids, closing from `--lids` when something left them
  half shut, the hangover veil), glitch.
- `pixelFont.ts`: the 5x7 `GLYPHS` table (6 px advance) and `drawText(ctx, text, x, y, color)` / `textWidth` for
  canvas, `drawTight` / `tightWidth` the same font with proportional spacing; the 3x5 `SMALL_GLYPHS` (4 px advance, capitals and digits) with `drawSmall(ctx, text, x, y, color, pixel?)`
  (`pixel(x, y)` may skip a pixel or recolor it: chalk) / `smallWidth`. `NeonSign` (the font as a glowing SVG word), `DialogBox` (VN typewriter; plain `lines` loop, `onEnd` ends
  instead, `children` render under the text (a click anywhere on the box but a reply continues), as a function they get `{index, done, last}`), `PixelSprite` (char-grid
  sprites), `tipsy.tsx` (how drunk: `bac` 0..1.2 in a
  ref, each drink adds its `dose`, wearing off every second, 3.6x faster outside (`setOutside`); written to `--bac`
  and `data-tipsy` (the tier, 0 in sober mode) on `<html>`, so only tier changes re-render; tiers sober / buzzed
  0.15 / tipsy 0.35 / drunk 0.55 / hammered 0.8 (`WARN_TIER`) / out 1 (`blackout`; `wake()` on the street, once a
  blackout, leaves at most `WAKE_BAC` 0.35; `comeBack()` starts the hangover);
  `drink({dose, max?, effect?})`, where `max` is a ceiling the drink never lifts the level past (nor lowers it to),
  `water()`, signature `effect {id, until}`, `drinks`; the bar clock, minutes since 23:47 stopping at 04:50 (+1 per
  10 s with the tab visible, level or not, +10 a drink, +120 a blackout; `clock()`, `useBarClock()` "HH:MM");
  `hangover`, 60 s from `comeBack`, ended early by water or sober mode, `data-hangover` on `<html>`; sober mode
  (localStorage `bar.sober`) turns every effect, the blackout and the hangover off; sessionStorage `bar.tipsy` (with
  `minutes`, `asleep`, `woken`, `hangoverUntil`, all optional; a reload while asleep counts as woken, and like one on
  the street it lands back in the bar with the hangover);
  `subscribe(fn)` fires on a level or clock change; `useBac(step)` for meters; `TIPSY_LINES` by tier),
  `TipsyScene` (wrap a scene, never the HUD, in it; every one's sway starts at the document timeline's zero, so scenes laid over each other sway as one: the sway, then beside what sways (still, so their edges never show; the wrapper's parent must be a positioned box of the scene's size) the vignette and the hangover's grey-violet veil (`.hangover-veil`, a
  plain overlay that fades out, no filter), and the signature effect's root;
  `TipsyGhost` over a `SceneLayer`: red and cyan copies a scene pixel aside from tipsy on, a drifting double from
  drunk on, from `composeLayers`; nothing under reduced motion), `effects.ts` (signature effects: `EFFECTS` id →
  `{name, ms, line, start(root, reduced)}`, `useSignatureEffect`; `dock-flight` scales the things on the shelves, the
  hotspots marked `data-dock`, by their distance to the pointer, from their foot and with the plate at its size; reduced
  motion only the hovered one; every other highlight stays as it is, drunk or not), `useScrollProgress` (+ `useReducedMotion`, `span`), `random.ts` (seeded PRNG),
  `lite.ts` (lite mode for slow devices: `setting` `auto` / `on` / `off` in localStorage `bar.lite`, `auto` decided
  by `probeLite` (slow: median frame over 22 ms or one in ten over 50; a run with a frame held back 0.5 s decides
  nothing) and kept in `bar.lite.auto`, a slow one
  for a week, then measured again; `data-lite` on `<html>`, `useLite()`, `useLiteSetting()`, `setLite`; the
  drawer has a toggle. In lite: no `TipsyGhost`, no `Passerby`, `PixelRain` half as dense, `LensRain` still, `Glow`
  steady (`bar.css`), no close-up soft shadows or parallax; the pictures stay as they are).
- `VnDialog`: branching VN talk on `DialogBox`. A script is `{id, lines, choices?: {label, to?, action?}[], next?,
  action?}` nodes; replies show as pixel buttons once a node's lines are out, keys 1-9 pick one while the box is on
  screen, arrows move focus, the current line goes to an `aria-live` region. Lines freeze on entering a node, choices
  are read live; `lines` may be a function, called once per entry (a line drawn fresh each visit). Actions go to
  `onAction`. A node's `pose` is a hint for the scene; `onState({id, pose, speaking})` reports the node and whether
  its lines are still being said; `onLine(line)` is called as each line comes up. Without choices, a node with `end`
  calls `onFinish` after its last line instead of going to `next`.
- `PoseSprite`: a character in a scene from poses on one shared canvas (`PoseArt` `{src, blink?}`). Each frame is
  put together at sprite size (the pose, the old one dithering out in Bayer cells, or the closed eyes, a transparent
  layer of the same size) and scaled up in code, nearest neighbour, into a `<canvas>` whose buffer and CSS size are
  its box in whole device pixels, so the browser shows it 1:1. A breath draws the frame one device pixel higher (the
  whole figure, a rigid shift). A second image over the sprite, a CSS transform or a canvas stretched by a fraction
  of a pixel made the browser re-raster her on another grid, and she twitched. Reduced motion swaps poses at once,
  no blink, no breath; `still` stops the blinks and breaths too (a room that isn't on screen).
- `Guest`: a guest in a scene, a `PoseSprite` of `GuestArt` `{idle, raise?}` that sips now and then (`raise` for
  ~2 s every 12-30 s, `onRaise` as the glass comes up: a clink); never breathes or blinks (a crowd that bobs looks
  busy); `tint` moves its rim light's hue; `still` or reduced motion: one pose. `tint.ts`: `tintRim(src, #rrggbb)`,
  a cached data URL of the sprite with only its bright, saturated pixels (the neon rim) moved to that hue, the dark
  body and coat kept.
- `NamePlate`: the one look of every tag, a small neon sign in pixel art (a canvas cached as a data URL, sized in whole
  device pixels): `tone` `thing` (pink), `action` (cyan, "▸ menu"), `dim` (grey, won't work yet), `ink` (the dialog's
  speaker); `abv` ("42%") adds a second line, the number and a seven-segment meter (70% fills it). aria-hidden: the
  thing it names has its own accessible name. `Hotspot` uses it by default.
- `outline.ts`: `useOutlined(src, color)`, a sprite with the pixels of its outer silhouette in neon (holes inside don't
  count), the hover look of image sprites.
- `Cocktail` v3: 20x24 glass templates (martini, coupe, rocks, highball, flute, shot, mug, tiki, snifter), glass lit from
  the left, liquid as a stepped, Bayer-dithered 2-3 stop gradient, ice, `rim` salt / sugar, garnish (cherry, lime,
  orange, twist, mint, olive, straw, umbrella), outline traced automatically; `level` drains it. `SPRITE_W/H`.
  `cocktailGrid(spec, level)` returns the sprite as rows of colors (outline included) for canvas drawing; `Cocktail`
  is an `<img>` of a cached data URL (hundreds of SVG rects per glass were too slow).
- `Bottle` v3: procedural bottles, the fallback for a skill without a generated sprite and for a signature without a
  show cocktail: silhouettes per shape (beer, wine, liqueur, spirit, whisky, absinthe, decanter; `carafe` and
  `crystal` for signatures) on an 18x54 grid (`BOTTLE_W/H`, bottom-aligned), tinted glass, caps by kind, labels with an
  emblem and broken "print"; `seed` / `variant` pick the silhouette; `lit` the neon outline; `bottleGrid`, `bottleUrl`
  (cached data URL), `<Bottle>`.
- `PixelRain` (low-res canvas rain with floor splashes, fixed 30 fps), `LensRain` (drops on the "camera", sliding
  down with short trails; a still frame under reduced motion), `Glow` (blended light spots: flicker/pulse/blink; `still` stops them),
  `DitherDissolve` (`ditherStyle(progress)` mask, `DitherIn` reveal on scroll), `Tv` (the bar TV: a 92x60 canvas at
  the wall's own pixel size, 1 px overscan, warped onto the screen's four corners with `perspective.ts` `quadMatrix`,
  a rect-to-quad CSS `matrix3d`, and `pixelated`; channels are draw functions at 10 fps (ad, weather, commits,
  citycam from `street-far.png`, bars), static between them, auto-advance 6.5 s, click to switch; paused offscreen or
  in a hidden tab, one still frame per channel under reduced motion; with `interactive={false}` a scene drives it
  through `handle` (`TvHandle.next`), `className` goes on its picture, and `clock` gives the citycam its time,
  "23:47" without it),
  `GameFrame` (full-screen HUD over a scene: bevel inset, dialog at the bottom, the panel in a `▸ bar` drawer on
  every screen size so nothing covers the scene for good; `hud`/`frame` fade it; with `hidden`/`onHidden` a
  "hide ui" toggle and the H key (off, like Esc, under `inert`) put the dialog, drawer and bevel frame away; with `dialogMode`/`onDialogMode` the
  box has its own ▾ (lowered to its top edge with the speaker plate, ▴ raises it) and ✕ (closed: gone but mounted,
  `inert`), short slides, none under reduced motion; the bevel frame shows only while the box is open, the focus on
  the conversation; with `onDialogMode` an open box is also closed by a click or tap on the scene that hits no
  control, and by Esc (an open drawer first; not while hidden, under a modal, under `inert` or from a form field); ▾ ▴ ✕ are 40 px on
  touch and stand half above the box; its buttons, dialog and drawer are
  marked `data-hud`; the HUD layer comes before the scene in the DOM (drawn over it at `z-20`, the scene `isolate`d
  under it), so Tab reaches the conversation before the room), `Hotspot` (a clickable region of a scene in
  percent: a real button marked `data-hotspot` with pixel corner brackets and a name tag on hover/focus, `tagAt` top / bottom / inside,
  raised over its neighbours while hovered, `live` false lets clicks through; the tag is placed when it shows, keeping
  off the screen edges and every `[data-hud]` element, so `tagAt` is only a preference; `bar.css` has the first
  visit's `hotspot-pulse` under `html[data-pulse]`, brackets only), `SceneLayer` (a scene as
  layers: an empty room plate plus `SceneProp`s `{id, x, y, w, h, sx, sy, z, src?}` cut from one atlas, drawn into a
  single canvas at the art's pixel size, so a zoomed scene stays one GPU layer; `hidden` leaves props out, `src`
  swaps one for its own image; `composeLayers(scene, region?)` gives the composite, or a crop of it, as a canvas; a
  prop with `light` (its `off` and `emit` atlas cells) is drawn off, and `PropLight` turns it on: its emit cell in a
  canvas over the prop, put right over the `SceneLayer`; `on` plays a warm-up strike (`light-strike` in `bar.css`,
  lit at its end so reduced motion just switches), off a short stepped fade, `dim` is the opacity while off;
  `PropCopy` draws one prop as in the art (a light lit) filling its parent, for a hover look inside its `Hotspot`).
  `perspective.ts`: `quadMatrix` and `unitToQuad` (projective maps of a rect onto a screen quad) and `quadToUnit`
  (its inverse, to sample a picture per pixel of a surface). `TipsyGhost` and `AttractScreen` follow the scene's grid
  width (512 bar, 1024 arcade).
- `arcade/`: the arcade kit and its games. `ArcadeGame` (`ArcadeScreen.tsx`, `<ArcadeGame id="memory-leak" />`,
  fills its parent) lazy-loads a game from `games.ts` (`{id, name, blurb, load}`), runs it in `Crt` (a 160x120
  canvas scaled by whole device pixels in a bezel: scanlines, a bloom from `drop-shadow` on lit pixels, so games
  `clearRect` their background, a 1 px red/blue split as an SVG filter (off under reduced motion), a vignette), pauses
  it (P, or a hidden tab), asks for 3-letter initials when a round makes the top 5 (`scores.ts`, localStorage
  `bar.arcade.<game>`, last initials in `bar.arcade.initials`) and shows the table on the screen and under it, with
  a `DPad` on coarse pointers; `cabinet={(screen) => …}` sets the screen (a bezel-less `Crt`, `bezel={false}`) into a
  drawn cabinet and `infoClassName` places the score and table; a canvas that mounts after the module starts the game
  on the next tick. `useGameLoop.ts`: the `Game` / `GameModule` contract (`create(ctx, input, onEnd)`
  returns `{update, draw, score, playing}`), a fixed 60 Hz loop on rAF (stopped in a hidden tab), `GameInput`
  (`events` in order since the last update, `held`), keys (arrows/WASD, Space/Enter, P) and `swipeHandlers(input, tapOn?)`
  (a swipe is a direction, a tap A; `ArcadeGame` spreads them on its whole box with `touch-action: none`, so a thumb
  by the d-pad steers too, and only a tap on the canvas is A; pointer capture, a 12-20 px threshold, an axis lock of
  1.3x that gives up after 3 thresholds, presses on `button, a, input, [data-hud]` left to them). `games/memoryLeak.ts`: a snake on a 40x26 field of 4 px cells under a 16 px HUD; the
  contribution year from `src/data/contributions.json` (a seeded fake year without it) in two bands of weeks as
  GitHub draws them; a lit day scores its level (x the round) and grows the snake by it, walls (the outer ring) and
  the tail are a SEGFAULT, the whole year eaten is "heap exhausted" and a faster round. `Attract.tsx`:
  `AttractScreen`, a cabinet screen's attract loop on the scene's own pixel grid: a canvas over the screen's bounding
  box in scene pixels (placed in % of `frame`, its parent's box), where each pixel of the art's black glass inside
  `quad` (from `composeLayers`) shows the 56x88 picture sampled through `quadToUnit` at twice the wall grid (2x2 per wall pixel, the 2x sprite rule), nearest neighbour, inset from the glass's edges (`INSET_U`/`INSET_V`), toned down to the room; 10 fps,
  paused offscreen, a still frame under reduced motion; pictures from `ATTRACT` (Memory Leak's snake on the last
  weeks of the graph, Merge Conflict's falling blocks), no text and cells of 2-4 px so the mapping keeps shapes
  whole; no game code loads for it.
- `audio/`: all sound, synthesized with WebAudio (no audio files). `engine.ts`: one lazy `AudioContext`, master gain ->
  on/off fade -> soft limiter, four channel buses `music`/`rain`/`neon`/`room`, the `daze` pair (a lowpass and a gain)
  between `music` and master, and a dead-end `analyser` on `music`, ahead of the daze. `lofi.ts`: procedural lofi (76 BPM,
  swung 16ths, jazzy progressions picked by the seeded PRNG every 8 bars, FM Rhodes, sine bass, synth drums, vinyl
  crackle, tape wow; look-ahead scheduler; `next()` reseeds). `rain.ts`: rain + drips with `setMuffle(0..1)`
  (lowpass for "heard from inside"). `room.ts`: neon hum/buzz on `neon`; on `room` the crowd (the guests' murmur,
  a laugh every 15-45 s, a chair creaking every 20-60 s, each about the murmur's level while it sounds) on its own gain and panner, glass clinks (`clink(vel, pan)`),
  the shaker's ice `rattle`, a revolver drum's click `ratchet(vel)`, a gunshot `bang()` (overdriven, with an echo), a glass slammed on the wood `slam(vel)` a tray pushed over it `slide(seconds, vel)`, a shot swallowed `gulp()` and ringing ears `ring(seconds, vel)` (the shot game's lab), and the arcade cabinets' bloops (blips, a coin, a lost life) through a lowpass and a
  panner; `setPlace(street | bar | arcade)` glides them (`PLACES`): outside the crowd is faint and the bloops off, at
  the bar the bloops are faint and on the left, in the arcade they are near and the bar's crowd comes from the right. `sample(kind)`
  plays one of them now (in dev `window.__barAudio.room.sample("laugh")`), to hear or measure it.
  `train.ts`: a train going by, `passBy({seconds, pan, level, clacks, horn})` (a rumble that follows its level, rail
  joint clacks, a far two-tone horn), into the rain's muffle (`Rain.outside`), so it is on the rain fader and heard
  muffled from inside.
  `useMixer.ts`: `MixerProvider` (in `App`) + `useMixer()` = `{on, toggle, volumes, setVolume, next, tune, setMuffle, setDaze,
  jukeboxOpen, setJukeboxOpen, clink, setPlace, rattle, ratchet, bang, slam, slide, gulp, ring, passBy, spectrum}` (the `SoundButton` popover state, so a scene object
  can open it; `clink({vel, pan}?)` sets a glass down on the `room` bus, `setPlace` is set by `StoryStage` from the
  street / the hub's room, `rattle(seconds)` shakes ice; `spectrum(into)` reads the music's
  spectrum, false while off; `setMuffle` goes to 1.25 for "blinds down"; `setDaze(0..1)` dulls the music, 18 kHz
  down to 700 Hz and up to 30% quieter),
  saved in localStorage `bar.mix`; off by default, a remembered "on" starts at the first pointerdown outside
  `[data-sound-toggle]`; in dev the graph is on `window.__barAudio`.
- `Jukebox` (play/pause, next tune, pixel faders styled by `.pixel-range` in `bar.css`) and `SoundButton` (fixed `♪`
  top-right, opens the jukebox as a popover, both `data-hud`; mounted in `App` outside `<main>`). The popover's Esc
  is heard in the capture phase and marked `defaultPrevented`, so one press closes one layer; under an open modal it
  is left to the modal.

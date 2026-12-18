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
- The page has no scrollbar (`site.css` on `html`); it still scrolls by wheel, touch and keys.
- A picture's path is a plain string literal (`"/art/x.png"`), never put together from pieces: the build turns every
  PNG into a lossless WebP with a hashed name and rewrites the literals. A picture the first scenes need goes into
  `FIRST` in `src/data/preload.ts`.
- A loop slower than the screen (rain, TV) uses `ticker` (`src/bar/ticker.ts`), not `requestAnimationFrame` that
  skips frames: that makes the browser recalculate every CSS animation 60 times a second.
- Every hotspot in a scene has a hover look: `Hotspot`'s corner brackets and tag, plus one of its own (a lift by a
  wall pixel, a neon outline, brighter chalk or picture, a light warming up).

## Roadmap

The next stage turns the scroll story into a bar hub; the plan is [`docs/roadmap/`](docs/roadmap/README.md). Read its
README first: one phase per session, in its order; each session ticks the phase checklist and its Status, logs `src/bar/`
changes for the NeoDock copy, and updates this file. Decisions that bind all work now:

- The scroll ends at the bar (phase 03): nothing comes after it on the page. New content opens from inside the bar (a
  hotspot, a dialog branch, a panel), never as a section below it.
- Skills are bottles on the back shelves, their strength (ABV) is how fundamental the skill is; projects are cocktails
  whose ingredients are skill bottles.
- Art cost order: code-drawn/procedural → sliced from existing art → one sprite sheet per batch → a single API call
  only for hero pieces (bartender poses, empty room plates). Exception: the counter close-ups (menu, shot game, the
  things on the counter) become rendered images in perspective (phase 13).
- The bartender is her own character, **Vesper** (`profile.ts` `bartender`), with her own voice; rKzenta is the owner
  and founder of the bar (`profile`), always off-screen. She speaks about the owner ("the boss", "rKzenta"), the
  owner's drinks and bottles, never as the owner: no line says "I" as rKzenta. New lines, stories, labels and panel
  texts follow that.
- A visitor reaches projects, skills, about and contacts within 2 clicks from her dialog; no information lives only
  inside a game or an effect.

## Layout

- `src/boot.ts`: the entry. Puts up `src/loader/screen.ts` (the street's opening shot: the dark left of the street
  where only the viaduct goes on (its tile), the train standing on it in the middle of the screen (`trainPlace.ts`
  `trainRect` / `tailRect`, then the street's own elements measured): its windows light up car by car as the progress,
  a phone from the first one on screen, the destination board and headlights last, a 0.55 s beat lit; no React, no
  stylesheet), loads
  and decodes (`img.decode()`) the app and `FIRST` (street and bar pictures, `src/data/preload.ts`),
  mounts the app under it (`main.tsx` `mount`; the last 10% stands for it) and waits for the bar to be up
  (`src/ready.ts` `whenBarReady`, called by `BarWall` two frames and an idle moment after it mounts, so the work its
  pictures queue on load is done; 3 s at most). A page that opens on the street (no hash, no restored scroll) holds the
  street in the opening shot under the screen (`holdTrain`), the screen is taken away (the same picture) and the
  opening move starts (`departTrain`); otherwise the screen's train rolls off to the right and the screen dithers away.
  Then it loads `LATER`
  (arcade, counter view).
  15 s at most; nothing visible if it takes under 0.2 s; a reload restores the scroll (`bar.scroll`). `?loader` in dev
  slows it down to be seen. With `LATER` in, `probeLite` measures 2 s of frames to decide lite mode.
- `src/bar/`: the shared neon bar kit. **Source of truth**; `NeoDock/site/src/bar/` is a copy, keep them in step.
  - `bar.css`: Tailwind `@theme` (colors, fonts, keyframes) and utilities (`neon-text`, `neon-box`, `neon-glow`,
    `scanlines`, `pixelated`), rain, the whip-pan (`whipping` smear, `[data-whip-lead]`), the drink effects (scene sway and vignette from `--bac`, ghost drift
    and Dock Flight's `--dock` scale on `[data-dock]`, the blackout eyelids), glitch.
  - `pixelFont.ts`: the 5x7 `GLYPHS` table (6 px advance) and `drawText(ctx, text, x, y, color)` / `textWidth` for
    canvas, `drawTight` / `tightWidth` the same font with proportional spacing; the 3x5 `SMALL_GLYPHS` (4 px advance, capitals and digits) with `drawSmall(ctx, text, x, y, color, pixel?)`
    (`pixel(x, y)` may skip a pixel or recolor it: chalk) / `smallWidth`. `NeonSign` (the font as a glowing SVG word), `DialogBox` (VN typewriter; plain `lines` loop, `onEnd` ends
    instead, `children` render under the text (a click anywhere on the box but a reply continues), as a function they get `{index, done, last}`), `PixelSprite` (char-grid
    sprites), `tipsy.tsx` (how drunk: `bac` 0..1.2 in a
    ref, each drink adds its `dose`, wearing off every second, 3.6x faster outside (`setOutside`); written to `--bac`
    and `data-tipsy` (the tier, 0 in sober mode) on `<html>`, so only tier changes re-render; tiers sober / buzzed
    0.15 / tipsy 0.35 / drunk 0.55 / cut off 0.8 / out 1 (`blackout`, `comeBack`, the door opens under `DOOR_BAC`);
    `water()`, signature `effect {id, until}`, `drinks`; sober mode (localStorage `bar.sober`) turns every effect and
    the blackout off; sessionStorage `bar.tipsy`; `useBac(step)` for meters; `TIPSY_LINES` by tier),
    `TipsyScene` (wrap a scene, never the HUD, in it; every one's sway starts at the document timeline's zero, so scenes laid over each other sway as one: the sway, the vignette and the signature effect's root;
    `TipsyGhost` over a `SceneLayer`: red and cyan copies a scene pixel aside from tipsy on, a drifting double from
    drunk on, from `composeLayers`; nothing under reduced motion), `effects.ts` (signature effects: `EFFECTS` id →
    `{name, ms, line, start(root, reduced)}`, `useSignatureEffect`; `dock-flight` scales the things on the shelves, the
    hotspots marked `data-dock`, by their distance to the pointer, from their foot and with the plate at its size; reduced
    motion only the hovered one; every other highlight stays as it is, drunk or not), `useScrollProgress` (+ `useReducedMotion`, `span`), `random.ts` (seeded PRNG),
    `lite.ts` (lite mode for slow devices: `setting` `auto` / `on` / `off` in localStorage `bar.lite`, `auto` decided
    once by `probeLite` (slow: median frame over 22 ms or one in ten over 50; a run with a frame held back 0.5 s decides
    nothing) and kept in `bar.lite.auto`; `data-lite` on `<html>`, `useLite()`, `useLiteSetting()`, `setLite`; the
    drawer has a toggle. In lite: no `TipsyGhost`, no `Passerby`, `PixelRain` half as dense, `LensRain` still, `Glow`
    steady (`bar.css`), no close-up soft shadows or parallax; the pictures stay as they are).
  - `VnDialog`: branching VN talk on `DialogBox`. A script is `{id, lines, choices?: {label, to?, action?}[], next?,
    action?}` nodes; replies show as pixel buttons once a node's lines are out, keys 1-9 pick one while the box is on
    screen, arrows move focus, the current line goes to an `aria-live` region. Lines freeze on entering a node, choices
    are read live; `lines` may be a function, called once per entry (a line drawn fresh each visit). Actions go to
    `onAction`. A node's `pose` is a hint for the scene; `onState({id, pose, speaking})` reports the node and whether
    its lines are still being said.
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
    through `handle` (`TvHandle.next`), and `className` goes on its picture),
    `GameFrame` (full-screen HUD over a scene: bevel inset, dialog at the bottom, the panel in a `▸ bar` drawer on
    every screen size so nothing covers the scene for good; `hud`/`frame` fade it; with `hidden`/`onHidden` a
    "hide ui" toggle and the H key put the dialog, drawer and bevel frame away; with `dialogMode`/`onDialogMode` the
    box has its own ▾ (lowered to its top edge with the speaker plate, ▴ raises it) and ✕ (closed: gone but mounted,
    `inert`), short slides, none under reduced motion; the bevel frame shows only while the box is open, the focus on
    the conversation; its buttons, dialog and drawer are marked `data-hud`), `Hotspot` (a clickable region of a scene in
    percent: a real button marked `data-hotspot` with pixel corner brackets and a name tag on hover/focus, `tagAt` top / bottom / inside,
    raised over its neighbours while hovered, `live` false lets clicks through; the tag is placed when it shows, keeping
    off the screen edges and every `[data-hud]` element, so `tagAt` is only a preference), `SceneLayer` (a scene as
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
    (`events` in order since the last update, `held`), keys (arrows/WASD, Space/Enter, P) and `swipeHandlers` (a swipe
    is a direction, a tap A). `games/memoryLeak.ts`: a snake on a 40x26 field of 4 px cells under a 16 px HUD; the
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
    on/off fade -> soft limiter, four channel buses `music`/`rain`/`neon`/`room`, and a dead-end `analyser` on `music`. `lofi.ts`: procedural lofi (76 BPM,
    swung 16ths, jazzy progressions picked by the seeded PRNG every 8 bars, FM Rhodes, sine bass, synth drums, vinyl
    crackle, tape wow; look-ahead scheduler; `next()` reseeds). `rain.ts`: rain + drips with `setMuffle(0..1)`
    (lowpass for "heard from inside"). `room.ts`: neon hum/buzz on `neon`; on `room` the crowd (the guests' murmur,
    a laugh every 15-45 s, a chair creaking every 20-60 s, each about the murmur's level while it sounds) on its own gain and panner, glass clinks (`clink(vel, pan)`),
    the shaker's ice `rattle`, a revolver drum's click `ratchet(vel)`, a gunshot `bang()` (overdriven, with an echo), a glass slammed on the wood `slam(vel)` a tray pushed over it `slide(seconds, vel)`, a shot swallowed `gulp()` and ringing ears `ring(seconds)` (the shot game's lab), and the arcade cabinets' bloops (blips, a coin, a lost life) through a lowpass and a
    panner; `setPlace(street | bar | arcade)` glides them (`PLACES`): outside the crowd is faint and the bloops off, at
    the bar the bloops are faint and on the left, in the arcade they are near and the bar's crowd comes from the right. `sample(kind)`
    plays one of them now (in dev `window.__barAudio.room.sample("laugh")`), to hear or measure it.
    `train.ts`: a train going by, `passBy({seconds, pan, level, clacks, horn})` (a rumble that follows its level, rail
    joint clacks, a far two-tone horn), into the rain's muffle (`Rain.outside`), so it is on the rain fader and heard
    muffled from inside.
    `useMixer.ts`: `MixerProvider` (in `App`) + `useMixer()` = `{on, toggle, volumes, setVolume, next, tune, setMuffle,
    jukeboxOpen, setJukeboxOpen, clink, setPlace, rattle, ratchet, bang, slam, slide, gulp, ring, passBy, spectrum}` (the `SoundButton` popover state, so a scene object
    can open it; `clink({vel, pan}?)` sets a glass down on the `room` bus, `setPlace` is set by `StoryStage` from the
    street / the hub's room, `rattle(seconds)` shakes ice; `spectrum(into)` reads the music's
    spectrum, false while off; `setMuffle` goes to 1.25 for "blinds down"),
    saved in localStorage `bar.mix`; off by default, a remembered "on" starts at the first pointerdown outside
    `[data-sound-toggle]`; in dev the graph is on `window.__barAudio`.
  - `Jukebox` (play/pause, next tune, pixel faders styled by `.pixel-range` in `bar.css`) and `SoundButton` (fixed `♪`
    top-right, opens the jukebox as a popover, both `data-hud`; mounted in `App` outside `<main>`).
- `src/sections/`: page scenes in order:
  - `Story`: one sticky stage (355vh; `T` marks at the top of the file, in `vh` of scroll); the page ends there:
    - the street, walked by scrolling: three layers pan at 0.15 / 0.45 / 1x of the camera (railing pose → door pose),
      then a pause at the door (`T.door`; the door is a "come in" `Hotspot`, the hint under it a button); the layout
      numbers are in `src/data/trainPlace.ts`, which the loading screen shares. The train (`Train.tsx`) runs on the
      mid layer's viaduct and in the bar window's copy of it: one canvas each (`trainDraw.ts`, the sprite at 2x the
      street grid with its board "RKZENTA" low on the cab (only on the opening run; later trains have none), each window's light changing gently on its own, a red tail
      lamp and a pink roof lamp blinking, and under it its windows mirrored as rippling streaks on the water of the
      dark, fading out before the street's own canal (`REFLECT_FROM/TO`); a function of the time and its place, redrawn at
      8 fps while on screen, not before the loading screen is gone (`ready.ts` `whenScreenGone`)) moved by a Web
      Animation on one timetable
      (`trainRuns.ts`: the opening run, then a run every 1-2 minutes at `SPEED` (140 street px/s), none started in a
      hidden tab; under reduced motion it stays parked where the art had it, no runs; `__train.run()` in dev);
      `useTrainSound` (in `StoryStage`) plays each run, panned across the street. The opening move (`Opening.tsx`,
      numbers from `trainPlace.ts` `opening(vw, vh)`): the street's layers start shifted right (`OpeningShift`, each by
      its parallax's share) so only the dark shows, the train standing mid-screen. The dark (`voidDraw.ts`, mounted
      only while the opening is on, drawn alike by the loading screen; Bayer dither throughout): `DarkMid` in the mid
      layer (the viaduct's tile repeated left of x=0 and dissolving into the fog behind the train, its pillars into the
      low fog, catenary poles, the canal's line and glints; over it the drifting fog at 6 fps with the signals
      blinking), `DarkSkyline` (two bands of silhouettes in the fog at 0.7 and 0.85 of the mid shift, denser toward
      the city) and `CityFog` (the background's own colours dithered over the city's left edge, lifting while the
      camera slows). Then the train speeds up (t²), the camera follows it, holds it, eases out (1-(1-t)²) to the railing
      view, all as Web Animations on the train's start time, and the train goes on; the rain starts once it has its
      speed, the far skyline comes in while the camera slows, the title at its end (`OpeningFade`); the layers' left
      edges fade into the dark while it runs (`useEdgeMask`, never on screen once it stops); a screen too narrow for the
      whole train (a phone) starts zoomed out around it (`opening().zoom`) and zooms in over the move (`OpeningZoom`
      around the layers; the loading screen's rects include it); `__train.hold()` /
      `__train.go()` in dev replay it;
    - into the bar and back out, played on their own clock (`useEntrance`, the `IN` / `OUT` times in ms): a dither
      dissolve straight into the full-screen bar, then the HUD (the dialog mounts with it, so her greeting types from
      the start). Its clock moves at most 50 ms a frame, so a stalled frame holds it back instead of skipping it. The bar
      is put up with the app, under the loading screen (mounting it takes a slow phone over a second), and waits beside the stage (`translateX(-200%)`, hidden, so its loops see themselves off
      screen) until 20vh before the door, where it moves in under the street. The scroll only starts it: down from the door pause (4vh, or 30vh past the door without pausing) or a
      click on the door; up from the bar (`T.bar`, the end of the page) goes back to the door. The page is moved to
      where it ends as it begins and is locked (`overflow: hidden`) until it is over and the wheel is quiet, so it
      can't be left halfway; a jump straight to the bar (a link, a restored scroll) is there at once; an open panel,
      or a wheel or swipe over the drawer, never takes you out. A scroll going down that stops short of the door snaps
      to it;
    - the bar with the HUD (dialog; drawer with time, weather, your tab (drinks, tier and a meter, the signature
      effect's seconds left, sober mode) and `Jukebox`). The bar is a point-and-click hub (`BarHub`
      context: served glass or taken bottle, the order in the making, her pose, blinds, hide UI, the dialog box's `talk` mode
      (`open` / `low` / `closed`, `GameFrame`'s `dialogMode`; `say(node)` and a blackout put it back `open`, the
      dialog's number keys work only while open), `say(node)`, the open panel, the menu page (`card`) and label card,
      phone view): she is a `PoseSprite` (`Bartender`, under a "Talk to her" `Hotspot` that brightens her and says
      `MORE`; `pose` by priority:
      the order step reach / shake / pour, `serve` while she holds the glass out (`handing`, until the dialog leaves
      `served:<slug>`), the conversation (the node's `pose` or talk, cutoff from the cutoff tier on) until 12 s after
      the dialog last moved, not while the UI is hidden, the box is down or a panel open, else idle wiping a glass with now and then a pour
      for someone else; `useSettledPose` lets the order steps and serve switch at once and holds anything else 300 ms
      and at least 1 s after the last switch, so she never flips; poses without art fall back through
      `POSE_FALLBACK`, `poseSprite()`); `BackBar` draws the skill bottles (`SpriteArt.tsx` `BottleArt`: the skill's sprite from
      `BOTTLES_ART`, else the procedural `Bottle`) on the cabinet's two shelves (`barBack.cabinet`, one wall px per
      bottle px, even gaps, 40% ABV and up on top; hover lifts it with a neon outline and its plate; a click takes it
      down onto the counter (`CounterTop`), she talks about it and its label card opens; one thing on the counter at a
      time), the wall's lights (`WallLights`,
      over the wall canvas and under the room's shading: the jukebox dark while the music is off, faintly warming up
      under the pointer, lit while it plays with its light and a 5-bar equalizer from `spectrum` in its little window
      (`barBack.jukebox.eq`, 12 fps; a still frame under reduced motion); only the jukebox changes state, the neon
      signs stay plain art), the bar tools (the dev tools as a
      shaker, bar spoon, jigger, strainer, tip jar and ice bucket, sprites from `TOOLS_ART` on a code-drawn mat on the
      back counter, each a hotspot with her line), and
      the display shelf behind her (`barBack.display.slots`): the house signatures (`Project.pinned`) first as
      their show cocktails (`Project.showpiece`, a sprite of `SHOWPIECES_ART`; a decanter, `decanterOf`, without one),
      which stay on the shelf when ordered (only a decanter has a pulsing light behind it), then the other projects' glasses (set down on the
      plank by their `footPad`), the remaining show cocktails as decor (no hotspot) in the rest, the window blinds (venetian slats
      on a canvas in wall pixels; three states cycled by a click, half → down → up, saved in `bar.blinds`; each a pose
      `{drop, tilt}` animated on rAF: lowering moves the rail then turns the slats, raising the reverse, a 1 px sway at
      the stop; down muffles the rain more; the composed wall's alpha (`composeLayers`) is cut out of the slats, so the
      frame and the jukebox stand in front of them), the chalkboard in chalk (3x5 font with seeded dropout:
      "SIGNATURE(S)" and the pinned drinks, then "MOST ORDERED" 1-3 with two drinks or more, else a chalk martini; a
      click opens the board panel), and hotspots for the blinds, the jukebox radio (music + jukebox popover, `▸ play music` / `▸ stop music`) and the
      TV set (`TvSet`: the `Tv` inside a hotspot over the `tv` prop, its picture brighter on hover, a click switches the
      channel).
      `CardHolder` and `MenuBooklet` (also in `BackBar.tsx`, drawn after the counter) are rendered sprites on the counter top (`counterArt`):
      the business cards right of the dialog box (→ contacts) and the closed menu booklet left of it (→ the menu); the
      box covers both below about 1440 px and on phones. A show cocktail or glass click, the menu's Order and the board's
      order all call `order(slug)`: the dialog box goes down to its plate (no line to be cut off), the ingredient bottles light up and lift in recipe order
      (reach), the shaker jiggles on the mat with `rattle` (shake), the show cocktail rises (pour), she holds the
      glass out (serve; the shelf glass leaves, a show cocktail stays), and once the dialog moves on it dithers onto the
      counter (`CounterTop`: right of the dialog box, measured live from `data-bar-wall` and the box around
      `data-bar-dialog`, up to `barBack.counter.xMax` before the cards and only where it is on screen, re-measured after the
      camera moves; a hotspot back to the `served` node; where the
      box leaves no room, phones and windows under about 1440 px, `OnTheBox` stands it on the box's top edge with its
      name plate; with the box lowered or closed it stands on the counter in front of her),
      `bar.orders` counts it and she says `served:<slug>` (her pitch the first time a session, a story line; drink it /
      tell me more / open / GitHub / recipe / put it back); `ORDER_MS` times the steps (each is her pose), reduced
      motion serves at once.
      After a drink the glass drains, she takes the empty one away (it dithers off) and a full one is back on
      the shelf; put back and scrolling back out send it back the same way. The bar wall's content is `BarWall`, one
      room of `Rooms` (below); on phones (a third of the wall fits) `◂ ▸` and a swipe move between its four views
      (window, her, display shelf, TV and board) and on into the arcade. The window looks onto the street of the
      intro: its three layers stacked from `barBack.windowView.x`, `scale` (0.7) of the window's height and standing
      on its sill, the night sky (`sky`) above (the gallery's railing, the viaduct, the city), and between them and
      the rain `Passerby` (`src/sections/Passerby.tsx`): every 25-60 s (the first after 4-12 s) a walker under an
      umbrella (`crowdArt.walker`, a four-frame walk cycle `step1..4`, 0.26 s a frame at 60 sprite px/s so the feet
      don't slide; its rim magenta, cyan or amber by `tintRim`, either way) walks along the gallery's floor
      (`street.floorY`) on a canvas at 2x the wall's grid, 12 fps only while crossing; waits while the window is off screen or the tab hidden; nothing under reduced
      motion. The bar itself has no guests (its only seats are the foreground
      stools): the crowd there is sound.
      `#inside` points at `T.bar`. The rain is muffled inside (`setMuffle`, following the dissolve). Both scenes are wrapped in `TipsyScene`; the dialog,
      drawer and panels are not, so the drinks never touch them.

    Under reduced motion: two static screens, the street and the bar with its HUD.
  - `closeup/`: the counter close-ups (phase 21), each a panel over the bar that is the bar itself seen close up.
    `CloseUpModal` (`scene` card / menu / shots) is a full-screen clear `BarModal` (`clear`: transparent; `onLeave`: ✕
    and Esc ask the content to leave, which plays its exit and only then closes the panel, or goes on to an order) whose
    content, `CloseUp`, keeps the clocks: the way in (`useTween`, a click skips it), the way out (`EXIT_MS`), the
    pointer parallax (a mouse only, once a frame, not in lite mode); reduced motion makes both instant. It mounts hidden (the real bar shows through the clear panel) and goes on once its pictures are decoded, 400 ms at most (opened from the arcade, the camera first turns back to the bar); one `TipsyScene` wraps its own drawn things, swaying in phase with the bar's. While it is open `data-closeup-open` on `<html>` hides the HUD (`[data-hud]`, the bevel `[data-frame]`, the sound button); a plain close (✕, Esc, a click above) ends with her `MORE` ("Anything else?"), typed only then, and the card holder and booklet hotspots say nothing as they open the scenes. `stage.tsx`: `Stage` moves the real bar, no copy of it (a copy came up with blank canvases and doubled the live work): each frame it writes a transform onto `Rooms`' `[data-bar-camera]` element, plus `--gone`, `--hx/--hy/--hk` and `data-closeup*` attributes (`closeup.css`: the bar's own counter, the holder, booklet and `[data-counter-things]` go down as `gone` runs 0..1, her figure is hidden or walked toward her close-up head), and clears them at the standing view and on unmount, so the panel closes onto the bar the last frame showed. `standing(W, H)` is where the bar's wall stands, measured from `[data-bar-wall]` (`measureStanding`, when the scene is ready and on a resize), never worked out from the screen: on a phone CSS `100vh` is not `innerHeight`. `Reflections` is
    the room's neon mirrored in a lacquered top. `SoftShadow` (in `closeup.tsx`) is the shadow of every moving thing: one soft square cut in nine by `border-image`, never a `drop-shadow` filter (redone each frame); none in lite mode. `closeup.tsx`: what the scenes share (the push in, `room()` its clock (`calm` on a phone, `calmFor`: the bar's counter fades instead of growing and falling, and the clocks run at `CALM_PACE`),
    `CloseRoom` the counter you lean on laid under the bar's one (`below` is what lies on it under her hands and arms, the holder, a card or booklet she pushes; `children` are over her), her frames of `art/closeup/her-*.png` on one canvas,
    `framing`, `walk`). Pictures are `public/art/closeup/` (plain string literals), their metadata
    `src/data/closeupArt.json`, both cut by `tools/art/closeup.py`; the pictures the scenes need are in `LATER`.
    - `CardScene`: she leans in, reaches to the holder on her right and slides the card to you; your gloved hand takes
      it, turns it face up and you keep it (`contacts` from `profile.ts`, `.selectable`).
    - `MenuScene` (`menuPages.tsx`, `leaf.tsx`, `pageShot.ts`): the bar's own booklet comes to lie in front of her, she
      pushes it to you, your gloves bring it up and open it. A book on wide screens (title and list, then a drink per
      spread: recipe left, text and Order right), a clipboard sheet under 1100 px; the drinks are
      `sortProjects("popular")`; the page open is the hub's `card` (`#drink/<slug>`); pages and sheets bend as they turn
      (`leaf.tsx`: one canvas with its own clock, drawing pictures of the two faces cut into strips of two flat
      triangles; `pageShot.ts` paints those pictures from the laid-out pages, which stay mounted and hidden, so a turn
      mounts nothing and no page flashes). Order leaves the scene and then calls `order(slug)`; a bottle opens its label
      (`BarPanels` draws `LabelCard`).
    - `ShotsScene` (the shot game): the table is its own picture (`counter-table.png`, the wood in perspective) and she
      leans on it in her own frames (`her-shots-*.png`, drawn leaning on a counter, so her body ends at its far edge and
      her forearms lie whole on the wood; that edge goes on the table's far edge); an empty tray flies in from the
      right and is loaded like a revolver's drum, a shot dropped on the place at the back and the tray turning one place
      after each, then spun; your glove takes a glass, tips it to you and sets it down upside down. One of the six is
      spiked: a clean shot is a drink (`drink({dose: SHOT})`), the spiked one cracks and, after a beat, blacks you out at
      bac 0.6 at least (`blackout`; in sober mode your eyelids close and she hands you water, another round). The sounds
      are `room.ts`'s `ratchet`, `bang`, `slam`, `slide`, `gulp`, `ring`. Clicking the table or the tray does nothing
      (`--table-top`), clicking the bar above leaves; `data-busy` while a drink is on its way.
  - `GlassSprite`: a project's drink on the rendered glassware (`glassArt.ts`): empty glass, liquid poured into its mask
    in the spec's colors and drained by `level`, ice in rocks and highball, salt or sugar rim, garnish; `Drink` /
    `useDrinkUrl`, every drink bottom-centered in one `GLASS_W`x`GLASS_H` (28x36) box. `ProjectArt` and `GlassArt` use
    it; the kit's procedural `Cocktail` still draws spare glasses, the shots and the TV.
  - `Rooms`: the camera inside the bar. The rooms (`rooms.ts` `ROOMS`: the arcade, the bar) stand side by side on one
    strip, each a `BW`x`BH` wall (the bar's box is `data-bar-wall`), only the current one not `inert`; the arcade's wall
    is mounted only once you are inside and the page is idle, or at once when it is the room (drawing it costs a slow
    phone a quarter of a second); the strip's
    `translate` is the room's slot, the look-around (`ROOM_VIEWS`, her in the bar, the middle elsewhere on desktop) and a
    peek. A fine pointer in the outer 8% of the screen peeks 2.5vw toward a neighbour and shows `◂ arcade` / `bar ▸`;
    the arrow, ←/→ (not from the dialog, a panel or a field) and a swipe turn: a 450 ms ease-in-out whip-pan with the
    `whip-s`/`whip-l` SVG smear and the counter (`data-whip-lead`) running ahead. Phones: `◂ ▸` and swipes walk the
    views and on into the next room (`ENTRY_VIEW`). Reduced motion: no slide, a 4-step dither. The hub's `room` /
    `goRoom(room, view?)`; `order` turns back to the bar, a blackout and scrolling back out of the hold
    (`StoryStage`) too.
  - `Arcade` (`ArcadeWall`): the arcade corner left of the bar through the archway (`arcadeWall` layers, a 1024x682
    grid, twice the bar's, so its small things keep their detail): the
    cabinets and the vending machine are lights kept on (`PropLight`), `AttractScreen`s on the cabinets' screens, the
    `Tv` on the corner TV, and hotspots with `PropCopy` hover looks (a lift by a wall pixel for small things, a
    brighter picture for posters, the drinks, the sofa and the vending machine, the cabinets' marquees warming up (a
    blended light with `light-strike` over `arcadeBack.marquees`) and their screens brighter; no outlines, a traced
    edge over painted art looks crooked): the teal cabinet gets her talking about Memory Leak, and her reply starts it (`game`), the amber one is out of
    order, the vending machine offers a soda (water), sitting on the sofa sobers you like water (`water()` on the
    click), the archway goes back to the bar; every other thing is her `ARCADE` line (the table has no hotspot). The
    regulars (`Regulars`, `arcadeBack.guests`, art from `crowdArt`): Juno on the sofa's left cushion, drawn into the
    room itself (a scene guest at the wall's grid, placed by its `at`), and Tam at the drink rail on his own stool (a
    2x sprite, mirrored to face the rail; the art has no stool there any more, and the rail is no hotspot). Each sits in
    a box raised to `z-30` after every other hotspot: a `Guest` and its own hotspot over it (her `ARCADE.juno/tam`
    line), the sprite brighter while it is hovered (`group/guest`). A `THINGS` entry may click on part of its prop only
    (`area`, wall px) with its hover look still the whole prop: the sofa's free cushions, so its tag and look stay
    clear of Juno. They sip only while the arcade is the room on screen, a sip clinks on their side. (Okke, `lean`,
    waits for the back room, 09c.)
  - `ArcadePanel`: the `arcade` panel, the teal cabinet up close (`arcade-cabinet.png`, `scenes.ts` `arcadeCabinet`:
    its screen hole and blank marquee; only rows `top`..`bottom` shown, marquee to buttons, so the screen is big, its
    brick edges faded into the dark), `ArcadeGame`'s CRT set into the hole, the game's name in `NeonSign` on the marquee, the score and table
    beside it on wide screens; below 600 px wide only the screen in its bezel (`arcadeCabinet.tight`), the name in
    neon above it, the score and d-pad under it. The cabinet is sized to the largest fit, grown up to
    12% when that gives the game the next whole scale.
  - `Outside` (rendered by `Story` when `useTipsy().out`): the blackout. The eyelids close over the bar, a beat of
    black, and they open (twice, groggy) on the street as its own view (`StreetScene` `standalone` at `T.door`: no
    poses, title or hints; the door `Hotspot` on `street.doorRect` in the gallery layer) with `LensRain` and a box
    ("head clearing" meter, try the door). The page is `inert` and doesn't scroll meanwhile; the rain isn't muffled.
    The door is locked while bac ≥ `DOOR_BAC` (she taps her wrist through the glass), then "go back in" dithers back
    to the bar and she says `REMARK.backIn`. The hub puts everything back and closes the panels when you black out.
    Reduced motion: straight cuts.
  - `BarPanels` (rendered once inside `BarHub` by `Story`): the panels over the bar, each a `BarModal` (a native
    `<dialog>`: Esc, ✕ or the backdrop close it; content mounted only while open; `full` makes it a whole screen
    whose content draws its own room, the boxed ones don't animate): the three close-ups (`CloseUpModal`: the menu
    for `projects`, the business card for `contacts`, the shot game for `lastcall`; a menu drink page: glass,
    `~cocktailAbv`, ingredients as mini bottles (→ labels), flavor, description, stars/downloads, "you've had n", links
    and Order), `ChalkboardPanel` (full: a slate with chalk dust, hand-drawn SVG frames,
    `ChalkText` headings; the signatures and, with two drinks or more, the most ordered; an entry opens its menu page
    or orders it), `SkillsPanel` (the two bottle shelves up close on `Plank`s, the strength scale and the bar tools; a
    bottle opens its label),
    `ArcadePanel` (full, the hub's `game`) and `LabelCard` on top of all (a skill bottle's label: ABV and what it means,
    category, note, years when `since` is set, "in cocktails" → the menu on that drink, put it back). What is open is
    kept in the hash with `replaceState`: `#on-tap` the menu, `#specials` the board, `#menu` skills, `#contact`
    contacts, `#last-call` the shots, `#drink/<slug>` the menu on a drink, `#bottle/<id>` a label, `#arcade` the arcade
    room, `#arcade/<game>` a cabinet up close; a link with one of them (also on a fresh load) jumps to `#inside` and
    opens it.
  - `BartenderDialog`: the HUD dialog (`bartender.name` on the speaker plate), a `VnDialog` on `dialog.ts` with actions wired to `useMixer`, `useTipsy` and
    the hub (served glass, panels); its `ref` (`VnDialogHandle.go`) is the hub's `dialog`, so the scene can make her
    speak; counts the visit in `bar.visits` once per load. While the camera is in another room (never in the bar, not even on a phone view away
  from her, user 2026-12-15) her bust, the `talk` pose with a light rim, stands behind the box on the right, as in a visual novel (a served glass on the box stands in front of her); not
  while the box is lowered.
- `src/data/`: `profile.ts` (the owner's texts, `bartender` (her name and the dialog's aside), and `contacts` for the
  owner's business card), `dialog.ts` (the bartender's script: `greetingLine` by local hour, localStorage
  `bar.visits` and tipsy tier, a first visit hears whose bar it is; `bartenderScript` with the branches: the root always offers "What's on the menu?"
  (projects), "What do you pour?" (skills), "Who are you?" (her), "Who owns this place?" (`owner`: the about path),
  "How do I reach the owner?" (contacts), music while it is off and
  "Just a drink" (which leads on to "Last call?", the shot game); per project `served:<slug>` (lines
  as a function: `Project.pitch` on the first serve of a session, then a story) and `story:<slug>` ("Tell me more"),
  a `skill:<id>` node per bottle, a `tool:<id>` node per bar tool, `REMARK` nodes
  for the room's objects and `ARCADE` nodes for the arcade's ("Got any games?" after a drink turns there); "Water, please" once you've had something (`water`); from the cutoff tier every reply that
  would pour leads to `cutoff` instead (water, or "One more. Please." → a `double`, enough to black out), while
  ordering a project still serves it (its pitch and links stay reachable); `sipped` says the served drink's signature
  effect line; actions `music`/`github`/`drink`/`water`/`double`/`projects`/`board`/`skills`/`contacts`/`lastcall` (panels)/`card` (menu page)/
  `open`/`repo`/`sip`/`putBack` (the served glass)/`label`/`shelve` (the taken bottle)/`arcade` (turn there)/`game`
  (play Memory Leak); a drink is poured by the
  reply that leads to the `drink` node, since a node with choices fires no action of its own), `skills.ts` (the
  skills as bottles: `Skill {id, name, category, abv, note, line?, since?, bottle?}`; ABV 4..70 is how fundamental it
  is, `strength(abv)` the drink and meaning, `bottleOf` the procedural bottle (shape by ABV, label color by category), `shelves` the
  two cabinet shelves, `projectsWith(id)`, `cocktailAbv(p)` the mean of the ingredients' ABVs with the base counted
  twice; `dose(abv, glass)` how hard a drink hits (strength × the glass's volume), `projectDose`, `HOUSE_POUR`, `SHOT`; `barTools` the dev tools as bar tools), `projects.ts` (`ingredients` are skill ids, base first; `pinned`
  makes a house signature, `showpiece` its show cocktail, `decanter` its look without one, `stories` her lore lines, `effect` its signature effect), `stories.ts` (generic `orderLines` by
  glass/strength with `{drink}`/`{name}`; `drawStory(slug)` from a shuffle bag in sessionStorage `bar.stories`,
  `firstServe`), `popularity.ts` (`projects.stats.json` from `tools/stats.ts`; `score` = downloads + 20 x stars, local
  `bar.orders` as tie-break; `sortProjects(mode)`, `signatures(slots)`, `topOrdered()` empty with one drink),
  `scenes.ts` (`street`: art grid, railing/floor lines and pose placement in art pixels, sign board, the door
  (`doorRect`) and glows in %;
  `barWall`: the bar wall as `SceneLayer` layers, `propRect(id)` (a prop's box in %, for hotspots) and `propShown(id)`;
  `bottles-top`/`bottles-bottom` are always hidden (the skill bottles replace them), in dev `?layers=-tv,-lantern`
  hides more; `barBack`: window, headrail, TV corners (the screen shows only with
  the `tv` prop), board, radio (= the `jukebox` prop), the display shelf span and plank line, her x, the shelf view point,
  the cabinet's bottle shelves (span, plank lines, legend plate, in wall px), the jukebox's equalizer window and its
  light, the card holder and the menu booklet on the
  counter, the bar tools' mat on the back counter (2 px headroom for the shaking shaker),
  glows in % (a glow with `prop` is placed in % of that prop's box and hides with it); re-measure if the art is
  regenerated); `arcadeWall` (the arcade's layers; its screen quads are given halved, `fine`), `arcadeRect(id)`, `arcadeBack` (the cabinets' screen quads, the
  corner TV's quad, the archway, glows), `barLayers.ts` and `arcadeLayers.ts` (generated by `slice.py`: the plate, the
  atlas and every prop's place; never edit), `rooms.ts` (`ROOMS`, `ROOM_VIEWS`, `ENTRY_VIEW`, `HOME_VIEW`),
  `trainPlace.ts` (the street's layout numbers, the train's speed and the opening move's numbers and shot, no React),
  `trainArt.ts` (generated by `train.py`; never edit),
  `poseArt.ts` (generated by `poses.py`: her bar poses, their shared size and blink layers; never edit), `crowdArt.ts`
  (generated by `crowd.py`: the guests' frames and canvas sizes; never edit), `spriteArt.ts` (generated by
  `sprites.py`: `BOTTLES_ART` by skill id, `TOOLS_ART`, `SHOWPIECES_ART`; never edit).
- `src/dev/SpritePreview.tsx`: dev only, `?sprites`: every sprite bottle, tool and show cocktail next to the procedural
  bottles and glasses.
- `public/art/`: processed art.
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

## Build and performance tools

- `tools/vite-art.ts` (Vite plugin): the WebP pictures (needs `sharp`; a picture's pixels are compared, the build fails
  if they differ; cached in `node_modules/.cache/art`, which the deploy workflow keeps), `avatar.png` kept as is;
  `virtual:art` exports their sizes for the loader.
- `node tools/perf.ts [desktop|phone] [closeup|entrance]` after `npm run build` (`closeup`: only the three counter
  close-ups, each way in and out, with frames over 34 ms and long animation frames; `entrance`: the first way into the
  bar on a fresh load, from the door straight in, with how long it took and the long frames over 100 ms and their
  scripts, readable after `npx vite build --minify false`): bytes, time to the first scene, frame times and main
  thread load in a visible Chrome, and the loading's steps (`boot.ts`'s `performance.mark("boot:…")`). Numbers in [`docs/roadmap/20-loading-performance.md`](docs/roadmap/20-loading-performance.md).

## Project stats (`tools/stats.ts`)

- `node tools/stats.ts` (Node's type stripping, no dependencies) reads each project's repo from the GitHub API (stars,
  release downloads, created/pushed dates; `GITHUB_TOKEN` if set) into `src/data/projects.stats.json`, which is
  committed. On any failure it keeps the file and exits 0. The deploy workflow runs it before the build, also weekly
  on a schedule.
- `node tools/contributions.ts` reads the public contribution calendar (`github.com/users/rKzenta/contributions`,
  `data-date`/`data-level` per day) into `src/data/contributions.json` (`{fetchedAt, days: [[date, level]]}`,
  committed) for Memory Leak; same failure rule, run by the deploy workflow after the stats.

## Art pipeline (`tools/art/`, Python, run by hand)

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

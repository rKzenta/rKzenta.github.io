# rkzenta.github.io: the bar as a hub (roadmap)

## Context
The site is a scroll story: street → door → bar hub → zoom onto the display shelf ("ON TAP") → MENU (skills as cocktails) → LAST CALL (shot roulette) → footer. The bar wall is one flat generated image (`bar-back.png`), so nothing on it can move, change state, be reused or be swapped per skill or project. The goal: make the bar the final destination where everything lives (projects, skills, games, contacts), make it alive (poses, states, NPCs, sound), and keep it readable as a portfolio.

## Decisions already made
- The street intro stays as the entrance. Scrolling ends at the bar: the shelf zoom, ON TAP, MENU, LAST CALL and the footer below are removed and their content moves into the bar.
- **Skills = bottles** on the back shelves. **Bottle strength (ABV) = how fundamental the skill is**: weak drinks (beer/cider/wine) for narrow tools and libraries, liqueurs/vermouth for frameworks, spirits for languages and platforms, the strongest (absinthe/cask strength) for deep foundations (C#/.NET, C++, Win32, cryptography). Bottle type follows strength; label color = category. "Top shelf" = strongest.
- **Projects = cocktails** in the menu. Their ingredients are skill bottles; a cocktail's strength is derived from its ingredients.
- No separate "recruiter fast lane" page: everything goes through the bar, so in-scene UX (phase 11b) must make the portfolio readable within 1–2 clicks.
- Counter close-ups (user decision, 2026-12-14): the views over the counter (the menu, the shot game, the things on
  the counter) become rendered, detailed images in perspective (phase 13), an exception to the art cost rule below.
- The bartender is her own character (user decision, 2026-12-14): her own name and voice; rKzenta is the owner and
  founder of the bar. She talks about the owner, the owner's house drinks (projects) and bottles (skills), never as the
  owner (phase 09b).
- Art cost rule: don't generate each object through the API. Prefer, in order: code-drawn/procedural sprites → slicing the existing art → one sprite sheet per batch of objects → single API calls only for hero pieces (bartender poses, empty-room plate).

## Phase order (each phase = one session)

| # | File | Ideas covered | Depends on | Status |
|---|------|---------------|------------|--------|
| 01 | [01-quick-fixes.md](01-quick-fixes.md) | #6 overlaps, #8 no select/drag | — | done |
| 02 | [02-art-layers.md](02-art-layers.md) | layering the bar into sprites (prep) | — | done |
| 03 | [03-bar-final-stop.md](03-bar-final-stop.md) | #1 bar is the end of the scroll | 01 | done |
| 04 | [04-skill-bottles.md](04-skill-bottles.md) | #3a skills as bottles | 02, 03 | done |
| 05 | [05-menu-orders-featured.md](05-menu-orders-featured.md) | #3b, #4, #5 menus, ordering, featured | 04 | done |
| 06 | [06-bartender-poses.md](06-bartender-poses.md) | #2 poses + pose state machine | 02 (05 uses it) | done |
| 07 | [07-object-states.md](07-object-states.md) | #9 on/off variants | 02 | done |
| 08 | [08-tipsy-v2.md](08-tipsy-v2.md) | #7 drunkenness and street | 05 | done |
| 09 | [09-side-rooms-camera.md](09-side-rooms-camera.md) | #11 camera turn, #10 left room (arcade) | 02, 07 | done |
| 09b | [09b-bartender-character.md](09b-bartender-character.md) | the bartender as her own character, rKzenta as the owner | 09 | done |
| 10 | [10-crowd-ambience.md](10-crowd-ambience.md) | #10 NPCs, crowd sound (bar and arcade; the right room's crowd with 09c) | 09b | done |
| 11 | [11-ux-readability.md](11-ux-readability.md) | name plates, bottle, bar tool and cocktail redesign | all | done |
| 13 | [13-counter-art.md](13-counter-art.md) | rendered counter close-ups (glasses, shakers, menu, her over the counter) | 11 (glasses match) | done |
| 19 | [19-auto-transition.md](19-auto-transition.md) | the transition from the street into the bar plays by itself | — | done |
| 20 | [20-loading-performance.md](20-loading-performance.md) | first load, caching, asset compression, performance, light mode | — | done |
| 21 | [21-counter-scenes-rethink.md](21-counter-scenes-rethink.md) | menu, business card and shot scenes, second look (discuss first) | 13 | done |
| 22 | [22-card-animation.md](22-card-animation.md) | taking a business card, animated | 21 | done (by 21) |
| 23 | [23-snake-swipes.md](23-snake-swipes.md) | swipe controls in Memory Leak | — | done |
| 24 | [24-phone-loading-train.md](24-phone-loading-train.md) | the loading train jumps and is cropped on a phone after ~1 s | 16 | done |
| 25 | [25-quick-loads.md](25-quick-loads.md) | first visit keeps the opening, fast later loads lay the street over the screen (discuss first) | 16, 24 | done |
| 14 | [14-last-call-v2.md](14-last-call-v2.md) | the shot game on the counter view | 13, 21 | done (by 21) |
| 11b | [11b-ux-pass.md](11b-ux-pass.md) | #13 (principles apply from phase 03 on; final pass here) | 11, 14 | done (the human test and Lighthouse left) |
| 11c | [11c-quick-read.md](11c-quick-read.md) | a static quick-read page for recruiters (`/cv/`), from the bar's data | 11b | done |
| 16 | [16-train.md](16-train.md) | a train on the viaduct, in the street and the bar window, with sound; the loading screen is the train | 10 | done |
| 17 | [17-arcade-review.md](17-arcade-review.md) | why the arcade feels wrong next to the bar (discuss first) | 10 | done |
| 15 | [15-drinking-v3.md](15-drinking-v3.md) | consequences of drinking: sleep it off, the bar clock, warnings, hangover, skill check, morning | 08, 14 | in progress (15a, 15b done; 15c left) |
| 18 | [18-framed-screen.md](18-framed-screen.md) | idea: the scene in a framed window with panels around it (discuss first) | 11 | todo |
| 09c | [09c-back-room.md](09c-back-room.md) | #10 right room (rest of the bar) | 09b | deferred |
| 26 | [26-outside-place.md](26-outside-place.md) | a place outside: going out for air, waking up there (discuss first) | 09c, 15 | todo |
| 12 | [12-weather-snow.md](12-weather-snow.md) | #12 snow (low priority) | — | todo |

The rows are in the order of work, not by number (user decision, 2026-12-15): after 11 come 13, 14, 11b, 16, 17, 15,
18, 09c, 26, 12. Phases 19-23 were added before 14 (user
decision, 2026-12-17). 11c follows 11b (user decision, 2026-12-20). Phases 24 and 25 (loading fixes) follow 23 (user, 2026-12-20).

Phases 06 and 07 can run in parallel with 04/05 (different files). Phase 09c (the right room) is deferred until after 18
(user decision, 2026-12-14): a whole new room costs more image API calls than the budget allows for now.

Phase 15 was discussed and split into three sessions, 15a-15c (user decision, 2026-12-22; an exception to one phase per
session): a blackout is slept off, the bar keeps its own clock, she pours short instead of cutting you off, the spiked
shot gets a skill check and only a late blackout brings the morning. The new place outside became phase 26, after 09c.

## How to start a session
"Read `docs/roadmap/README.md` and `docs/roadmap/NN-*.md`, then the repo's `CLAUDE.md`, and implement phase NN." Each session ends with: `npm run build`, a check in the browser (desktop + phone width + reduced motion), an updated `CLAUDE.md` or `docs/claude/` note (layout/conventions it changed), a ticked checklist in the phase file and its Status above (`todo` → `in progress` → `done`). Shared kit rule: `src/bar/` is the source of truth that `NeoDock/site/src/bar/` copies; note kit changes for syncing in the log below.

## Kit sync log
Files added or changed in `src/bar/` that `NeoDock/site/src/bar/` doesn't have yet. Add a line when a phase
touches the kit; remove it once copied. Planned: `PixelWeather` (12).

- `Hotspot.tsx`: the tag is placed clear of `[data-hud]` elements and the screen edges (phase 01).
- `GameFrame.tsx`, `SoundButton.tsx`: `data-hud` on the HUD boxes (phase 01).
- `SceneLayer.tsx` (new): a layered scene (plate + atlas props) in one canvas, `composeLayers` (phase 02).
- `Bottle.tsx` (new): procedural pixel bottles with an ABV label, `bottleGrid`/`bottleUrl`/`<Bottle>` (phase 04);
  `carafe` and `crystal` shapes, `facets` (phase 05).
- `VnDialog.tsx`: a node's `lines` may be a function, called once per entry (phase 05).
- `pixelFont.ts`: the 3x5 font, `SMALL_GLYPHS`, `drawSmall`, `smallWidth` (phase 05).
- `audio/room.ts`, `audio/useMixer.ts`: `rattle(seconds)`, ice in a shaker (phase 05); `ratchet(vel)`, a revolver drum's
  click, `bang()`, a gunshot, `slam(vel)`, a glass slammed down, and `slide(seconds, vel)`, a tray pushed over wood,
  `gulp()`, a shot swallowed, and `ring(seconds)`, ringing ears after the shot (phase 21); `ratchet` and `bang` were
  made louder and harsher.
- `PoseSprite.tsx` (new): a posed character sprite in one device-pixel canvas with a dither crossfade, blinks and a
  1 px breath (phase 06).
- `VnDialog.tsx`: a node's `pose` hint and the `onState` callback (phase 06).
- `SceneLayer.tsx`: `SceneProp.light` (off and emit cells), lights drawn off, `PropLight` (phase 07).
- `bar.css`: `light-strike` (phase 07).
- `audio/engine.ts`, `audio/useMixer.ts`: the music `analyser` tap and `spectrum(into)` (phase 07).
- `Tv.tsx`: `handle` (`TvHandle.next`), `interactive`, `className` (phase 07).
- `tipsy.tsx`: rewritten, a continuous `bac` with tiers, doses, water, blackout, sober mode; `drink()` now takes
  `{dose, effect?}` (phase 08).
- `TipsyScene.tsx` (new): `TipsyScene` (scene-only sway, vignette, signature effect root) and `TipsyGhost` (phase 08).
- `effects.ts` (new): signature effects registry, `dock-flight`, `useSignatureEffect` (phase 08).
- `LensRain.tsx` (new): rain drops on the "camera" (phase 08).
- `Hotspot.tsx`: `data-hotspot` on the button (phase 08).
- `bar.css`: the tipsy rules rewritten (`--bac` sway on `.tipsy-target`, vignette, ghost and hotspot drift, Dock
  Flight, eyelids); the page-wide sway and blur are gone (phase 08).
- `arcade/` (new): the arcade kit, `Crt` (160x120 canvas in a bezel, whole-pixel scale, scanlines, bloom, 1 px RGB
  split, vignette), `useGameLoop` (fixed 60 Hz loop, `GameInput`, keys, swipes), `DPad`, `scores.ts` (local top 5),
  `games.ts` (lazy registry), `ArcadeGame` in `ArcadeScreen.tsx`, and `games/memoryLeak.ts` (phase 09). It imports
  `src/data/contributions.json`: NeoDock needs its own copy or a fake year (the game falls back to a seeded one).
- `arcade/Attract.tsx` (new): `AttractScreen`, a cabinet's attract loop drawn per pixel of the art's glass on the
  scene's grid, and the demo loops in `ATTRACT` (phase 09).
- `tipsy.tsx`: a saved state without a finite `at` no longer turns `bac` into NaN (phase 09).
- `DialogBox.tsx`: with `children`, a click anywhere on the panel but a reply or link continues (phase 09).
- `arcade/Crt.tsx`: `bezel={false}`; `ArcadeScreen.tsx`: `cabinet` and `infoClassName`, a late canvas starts the game
  (phase 09).
- `perspective.ts`: `unitToQuad` moved here from `Tv.tsx` and exported, `quadToUnit` its inverse (phase 09).
- `SceneLayer.tsx`: `PropCopy`, a prop's copy for hover looks (phase 09).
- `bar.css`: the whip-pan's `whipping` smear and `[data-whip-lead]` keyframes (phase 09).
- `GameFrame.tsx`: `dialogMode` / `onDialogMode` (`DialogMode`: the box's own ▾ lowers it to its top edge with the
  speaker plate, ▴ raises it, ✕ closes it, kept mounted and `inert`), the bevel frame shows only while the box is open (lowered, closed or "hide ui" fade it).
- `audio/room.ts`: the crowd (murmur, laughs, chair creaks) and the arcade's bloops with `setPlace(place)`, `clink(vel,
  pan)`; `audio/useMixer.ts`: `setPlace`, `clink({vel, pan})`, `room` on `window.__barAudio` (phase 10).
- `PoseSprite.tsx`: `still` (phase 10).
- `tint.ts` (new): `tintRim`, a palette swap of a sprite's colourful pixels (phase 10).
- `NamePlate.tsx` (new): neon name plates with a strength meter, the only tag look; `Hotspot.tsx` (default tag) and
  `DialogBox.tsx` (speaker) use it (phase 11).
- `pixelFont.ts`: more 5x7 glyphs (`# + ? , & ( ) ▸ · ~`), `drawTight` / `tightWidth` (phase 11).
- `outline.ts` (new): `outlineUrl` / `useOutlined`, a sprite with its outer edge in neon (phase 11).
- `Bottle.tsx` v3: 18x54 grid, new shapes and `BottleSpec` (`glass`, `trim`, `seed`, `variant`; no `abv`) (phase 11).
- `Cocktail.tsx` v3: lit glass, ice, `rim` salt / sugar, garnishes `twist`, `mint`, `olive` (phase 11).
- `effects.ts`, `bar.css`: Dock Flight only on `[data-dock]` (`--dock`, from the foot), the hotspot drift removed;
  `Hotspot.tsx`: `data-tag` on the tag (phase 11).
- `Guest.tsx` (new): a guest that sips now and then (no breath), calling `onRaise` (phase 10).

- `arcade/Attract.tsx`, `TipsyScene.tsx`: the canvas fineness and the ghost's drift follow the scene's grid (512 or
  1024 px wide) (phase 17).

- `ticker.ts` (new): a slow animation loop that asks for a frame only when one is due; `PixelRain.tsx`, `LensRain.tsx`
  and `Tv.tsx` use it (phase 20).
- `bar.css`: `--font-jp` removed (phase 20).
- `PoseSprite.tsx`: `useBlink` is exported (phase 13).
- `TipsyScene.tsx`: `TipsyGhost` also takes a single picture, `ScenePicture` (phase 13).
- `TipsyScene.tsx`: the `sway` animation's `startTime` is set to 0 on a tier change, so scenes laid over each other (a close-up over the bar) sway in one phase (phase 21).
- `lite.ts` (new): lite mode, `probeLite`, `useLite`, `setLite`; `TipsyScene.tsx` (`TipsyGhost` off), `LensRain.tsx`
  (still), `PixelRain.tsx` (half density) and `bar.css` (`Glow` steady) follow it (phase 21, phone pass).
- `GameFrame.tsx`: `data-frame` on the bevel frame (phase 21, phone pass).
- `audio/train.ts` (new): a train going by, `passBy({seconds, pan, level, clacks, horn})`; `audio/rain.ts`:
  `Rain.outside`, the muffle's input for other street sounds; `audio/useMixer.ts`: `passBy` (phase 16).
- `Hotspot.tsx`: `data-hotspot-ui` on the brackets/tag layer; `GameFrame.tsx`: the HUD before the scene in the DOM
  (`z-20`, the scene in an `isolate` box, the frame `z-10`); `bar.css`: the first visit's `hotspot-pulse` (phase 11b).
  (The hotspot reveal, `reveal.ts`, was built and removed again on 2026-12-20: don't copy it.)
- `arcade/useGameLoop.ts`: `swipeHandlers(input, tapOn?)` with pointer capture, a shorter threshold, an axis lock and
  controls left alone; `arcade/ArcadeScreen.tsx`: the swipes on `ArcadeGame`'s whole box, a tap is A only on the
  canvas (phase 23).
- `tipsy.tsx`: the bar clock (`clock()`, `useBarClock`), `wake()` and `WAKE_BAC`, the hangover (`data-hangover`),
  `CUTOFF_TIER` is now `WARN_TIER` (tier 4 "hammered"), `DOOR_BAC` gone, new `TIPSY_LINES` (phase 15a).
- `TipsyScene.tsx`, `bar.css`: the hangover veil; `Tv.tsx`: `clock` (phase 15a).
- `audio/engine.ts`, `audio/useMixer.ts`: the music's `daze` lowpass and `setDaze`; `audio/room.ts`,
  `audio/useMixer.ts`: `ring(seconds, vel)` (phase 15a).
- `VnDialog.tsx`: `onLine`, called as each line comes up (phase 15a).
- `tipsy.tsx`: `drink()` takes `max`, a ceiling it never lifts the level past; `bar.css`: `eyes-close` starts from
  `--lids` (phase 15b).
- `TipsyScene.tsx`: the vignette and the hangover veil are siblings of the swaying box, so they stay still; wrap it in a
  positioned box of the scene's size (phase 15b).
- `behindModal.ts` (new): `VnDialog.tsx`'s digit keys and `GameFrame.tsx`'s H are off under a modal dialog;
  `arcade/ArcadeScreen.tsx`: the initials' storage is guarded (review fixes, 2026-12-22).
- `loadImage.ts` (new), used by `SceneLayer.tsx`, `tint.ts`, `outline.ts`, `TipsyScene.tsx`; `audio/useMixer.ts`:
  `useVolumes` apart from the mixer (`Jukebox.tsx`), a remembered "on" resumes on a key too (one the browser takes for a gesture); `arcade/useGameLoop.ts`:
  Space and Enter are left to a focused button; `arcade/ArcadeScreen.tsx`: takes the dialog's focus; `lite.ts`: a
  "slow" is measured again after a week; `pixelFont.ts`: `/`; `bar.css`: lighter `--color-dim`; `PoseSprite.tsx`:
  `name` (review fixes, 2026-12-22).
- `VnDialog.tsx`: a node's `end` and the `onFinish` prop; `GameFrame.tsx`: a click on an empty spot of the scene and
  Esc close the box (Esc the drawer first), bigger ▾ ▴ ✕ on touch; `SoundButton.tsx`: its Esc in the capture phase,
  `preventDefault`, left alone under a modal (closing the chat, 2026-12-22).
- `GameFrame.tsx`: H, like Esc, is off under `inert` (2026-12-22).

## References to look at (Pinterest / games)
VA-11 Hall-A, Coffee Talk (bar + VN dialog), Necrobarista, Kathy Rain / Gemini Rue / Blackwell (2D point-and-click room changes and hotspot reveal), Thimbleweed Park (verb-free hotspots, edge exits). Pinterest searches: "pixel art bar interior", "pixel art arcade corner", "pixel liquor shelf", "pixel art chalkboard menu", "cyberpunk bar pixel crowd silhouettes", "pixel art snow street night".

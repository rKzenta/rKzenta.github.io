# Page scenes (`src/sections/`)

Part of the project notes linked from [`CLAUDE.md`](../../CLAUDE.md).

`src/sections/`: page scenes in order:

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
    hidden tab; under reduced motion it stays parked where the art had it, no runs; `__train.run()` in dev; the
    opening's end is stored (`localStorage` `bar.opening`, `openingSeen()`), and a quick load after that skips the
    move: `skipOpening` starts a steady run with the train's tail just in from the left edge, camera at the street,
    `__train.skip()` in dev);
    `useTrainSound` (in `StoryStage`) plays each run, panned across the street. The opening move (`Opening.tsx`,
    numbers from `trainPlace.ts` `opening(vw, vh)` for the street's own viewport, `useLayoutViewport` /
    `layoutViewport()`: CSS `100vh`, not `innerHeight`, which `StreetScene` also uses for the rain's floor): the street's layers start shifted right (`OpeningShift`, each by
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
  - the bar with the HUD (dialog; drawer with time (the bar's clock, not the visitor's: `useBarClock`, as on the TVs'
    citycam), weather, your tab (drinks, tier and a meter, the signature
    effect's seconds left, sober mode) and `Jukebox`). The bar is a point-and-click hub (`BarHub`
    context: served glass, the order in the making, her pose, blinds, hide UI, the dialog box's `talk` mode
    (`open` / `low` / `closed`, `GameFrame`'s `dialogMode`; `say(node)` and a blackout put it back `open`, the
    dialog's number keys work only while open; a click on an empty spot and Esc close it, see `GameFrame`; closed by
    keys, the focus goes to the "Talk to her" hotspot, `data-talk-to-her`, `useFocusBack`; closing it while she holds
    a glass out sets the glass down), `say(node)`, the open panel, the menu page (`card`) and label card,
    phone view): she is a `PoseSprite` (`Bartender`, under a "Talk to her" `Hotspot` that brightens her and says
    `MORE`; `pose` by priority:
    the order step reach / shake / pour, `serve` while she holds the glass out (`handing`, until the dialog leaves
    `served:<slug>`), the conversation (the node's `pose` or talk, cutoff from `WARN_TIER` on) until 12 s after
    the dialog last moved, not while the UI is hidden, the box is down or a panel open, else idle wiping a glass with now and then a pour
    for someone else; `useSettledPose` lets the order steps and serve switch at once and holds anything else 300 ms
    and at least 1 s after the last switch, so she never flips; poses without art fall back through
    `POSE_FALLBACK`, `poseSprite()`); `BackBar` draws the skill bottles (`SpriteArt.tsx` `BottleArt`: the skill's sprite from
    `BOTTLES_ART`, else the procedural `Bottle`) on the cabinet's two shelves (`barBack.cabinet`, one wall px per
    bottle px, even gaps, 40% ABV and up on top; hover lifts it with a neon outline and its plate; a click opens its
    label card, the bottle stays on the shelf and she says nothing), the wall's lights (`WallLights`,
    over the wall canvas and under the room's shading: the jukebox dark while the music is off, faintly warming up
    under the pointer, lit while it plays with its light and a 5-bar equalizer from `spectrum` in its little window
    (`barBack.jukebox.eq`, 12 fps; a still frame under reduced motion); only the jukebox changes state, the neon
    signs stay plain art), the bar tools (the dev tools as a
    shaker, bar spoon, jigger, strainer, tip jar and ice bucket, sprites from `TOOLS_ART` on a code-drawn mat on the
    back counter, each a hotspot with her line), and
    the display shelf behind her (`barBack.display.slots`): the house signatures (`Project.pinned`) first as
    their show cocktails (`Project.showpiece`, a sprite of `SHOWPIECES_ART`; a decanter, `decanterOf`, without one),
    which stay on the shelf when ordered (only a decanter has a pulsing light behind it), then the other projects' glasses (set down on the
    plank by their `footPad`), the remaining show cocktails as decor in the rest (`ShowDecor`: a lift and outline on hover, "<name> · decor",
    a click gets her `decor:<id>` line), the window blinds (venetian slats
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

  `useDaze` (in `StoryStage`) sends the level to the music (`setDaze`): from 0.35 up to 1, at least 0.6 during a
  hangover, none in sober mode.

  The bar's guides (phase 11b, `useBarGuides` in `Story.tsx`, while the bar's HUD is up and no panel is open): on the
  first visit (`isFirstVisit()`, `bar.visits` was 0) `data-pulse` on `<html>` for 2.4 s from 1.2 s in, once a load, the
  bar's hotspots flashing their brackets (there is no show-all-hotspots toggle: removed 2026-12-20). `BarWall`'s children are in reading order
  for the keyboard: `WindowWall` (blinds, jukebox), her, `BackBar` (top shelf, display shelf, bottom shelf, bar tools,
  TV, board), the counter, `MenuBooklet`, `CounterTop`, `CardHolder`; the HUD comes before all of it (`GameFrame`).
- How full the served glass is comes from `useFill()`, apart from `useHub()`: it changes every frame of a sip.
  `closeup.css` finds the bar's things by `data-sprite="bartender"` and `data-sink`, not by labels or file names.
- `SiteSummary` (first in `<main>`, `sr-only`, its links `tabIndex={-1}`: unseen, they would pull the page about on Tab): the page's one `<h1>` (name, handle, role), a sentence on what the bar
  is, the projects (tagline, description, page, repo, `#drink/<slug>`), the skills by category with what their
  strength means, the contacts and "Skip to the bar" (`#inside`), from the data modules; for screen readers and search
  engines, with a link to the quick read (`/cv/`). The street's visible title is a `<p>`; under it a "quick read ▸"
  link to `/cv/` (clickable and focusable only while the title shows, `q < 16`). `index.html` has the `Person` JSON-LD
  (by hand) and the OG tags with `/og.png` (1200x630, `tools/og.ts`). `BarPanels` jumps to the bar on a fresh load for
  `#inside` alone too (the browser looks for the anchor before the page is rendered).
- The quick read (phase 11c), a second page at `/cv/` (`cv/index.html`, `src/cv/`): the site in one plain page for
  those who won't walk in. `CvPage` (pure, no hooks) renders the header (avatar, name, handle, role, since), "come in
  ▸" (`/#inside`), `profile.about`, the projects in `sortProjects("popular", {})` order (tagline, description, skills
  used, stars and downloads, page / source / latest release, the drink as a small aside), the skills by
  `skillGroups()` with `skillLevel` (core / strong / working) and the bar's strength in small print, and the contacts.
  It is prerendered at build time (`src/cv/render.tsx`, `tools/prerender.ts`), so it reads with scripts off;
  `client.ts` only pours each drink into its empty glass (`drinkDraw.ts` `drinkUrl`, no React) and, in dev, renders
  the page itself. `cv.css` takes the bar's theme values by `@reference` and `--theme(... inline)` (none of the site's
  utilities), pixel font for headings only, and `@media print` gives a black-on-white CV of two pages. Text there is
  selectable (no `#root`).
- `closeup/`: the counter close-ups (phase 21), each a panel over the bar that is the bar itself seen close up.
  `CloseUpModal` (`scene` card / menu / shots) is a full-screen clear `BarModal` (`clear`: transparent; `onLeave`: ✕
  and Esc ask the content to leave, which plays its exit and only then closes the panel, or goes on to an order) whose
  content, `CloseUp`, keeps the clocks: the way in (`useTween`, a click skips it), the way out (`EXIT_MS`), the
  pointer parallax (a mouse only, once a frame, not in lite mode); reduced motion makes both instant. It mounts hidden (the real bar shows through the clear panel) and goes on once its pictures are decoded, 400 ms at most (opened from the arcade, the camera first turns back to the bar); one `TipsyScene` wraps its own drawn things, swaying in phase with the bar's. While it is open `data-closeup-open` on `<html>` hides the HUD (`[data-hud]`, the bevel `[data-frame]`, the sound button); a plain close (✕, Esc, a click above) leaves the dialog box as it was (on its line, or closed), and the card holder and booklet hotspots say nothing as they open the scenes. `stage.tsx`: `Stage` moves the real bar, no copy of it (a copy came up with blank canvases and doubled the live work): each frame it writes a transform onto `Rooms`' `[data-bar-camera]` element, plus `--gone`, `--hx/--hy/--hk` and `data-closeup*` attributes (`closeup.css`: the bar's own counter, the holder, booklet and `[data-counter-things]` go down as `gone` runs 0..1, her figure is hidden or walked toward her close-up head), and clears them at the standing view and on unmount, so the panel closes onto the bar the last frame showed. `standing(W, H)` is where the bar's wall stands, measured from `[data-bar-wall]` (`measureStanding`, when the scene is ready and on a resize), never worked out from the screen: on a phone CSS `100vh` is not `innerHeight`. `Reflections` is
  the room's neon mirrored in a lacquered top. `SoftShadow` (in `closeup.tsx`) is the shadow of every moving thing: one soft square cut in nine by `border-image`, never a `drop-shadow` filter (redone each frame); none in lite mode. `closeup.tsx`: what the scenes share (the push in, `room()` its clock (`calm` on a phone, `calmFor`: the bar's counter fades instead of growing and falling, and the clocks run at `CALM_PACE`),
  `CloseRoom` the counter you lean on laid under the bar's one (`below` is what lies on it under her hands and arms, the holder, a card or booklet she pushes; `children` are over her), her frames of `art/closeup/her-*.png` on one canvas,
  `framing`, `walk`). Pictures are `public/art/closeup/` (plain string literals), their metadata
  `src/data/closeupArt.json`, both cut by `tools/art/closeup.py`; the pictures the scenes need are in `LATER`. `CloseUp` also has a `guard` a scene may set: `leave` asks it first and stays if it says so. `CloseUp` stacks: `Stage`'s dim (still, over the real bar), `TipsyScene` with the `--look` wrapper inside it (only the drawn things tilt, never a darkening), and for the shots an empty `data-menu` layer (no z-index: above the scene, below ✕) for the line of text, "another round" and the skill check, which so stay put and on the screen. The click that follows a press on the check's button (`data-check`) is dropped when it lands elsewhere (a winning tap takes the button away).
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
    spiked: a clean shot is a drink (`drink({dose: SHOT})`); the spiked one crashes (SIGSEGV, shake and glitch for
    1.1 s, no shake under reduced motion) and starts the skill check (`hit`: `holding` → `caught` or `out`). Caught: it
    counts double (`max: 0.95`), the glass is gone, "another round". Out: after a beat you are blacked out at bac 0.6 at
    least (`blackout`). Closing during the check gives up (✕, Esc, "let go"); a dialog forced shut (a second Esc) still
    blacks you out, once (`owed`, flushed on unmount); leaving before the crash opens no check. Sober: no check, she
    hands you water (`water()`), your eyelids close, another round. The sounds are `room.ts`'s `ratchet`, `bang`,
    `slam`, `slide`, `gulp`, `ring` (short and quiet: `ring(2, 0.5)`). Clicking the table or the tray does nothing
    (`--table-top`), clicking the bar above leaves; `data-busy` while a drink is on its way and until a check is over.
    The line of text (the one live region) and "another round" are portalled into the close-up's layer (`z-1`: over the
    check's dim and eyelids, under ✕, no drunk effects, no tilt).
  - `HoldOn` (the skill check, portalled into the close-up's layer): a shot glass from above on a 120x120 canvas at a
    whole scale, a ring of 48 cells with the shot's colours inside, a cocktail stick going one turn a check over an
    amber zone with a pink sweet spot at its start. The level is read once: turn 1600 → 1100 ms, zone 80° → 46°, 3 hits
    below 0.55 and 4 from there; the second miss loses, a sweet hit takes one back; presses are judged by the event's
    timestamp (30 ms of grace, none for the sweet spot). One full-layer button (tap, Space, Enter; no repeats) and "let
    go"; misses are eyelids, hits pips; a hidden tab stops it and the check starts again. A loss leaves only the lids
    and sets `--lids` on `<html>`, so the blackout's eyes close on from there. Reduced motion: the stick jumps in 24
    steps, a 1.5x turn, the zone aligned to the steps, misses as pips. Dev: `window.__holdOn` (`sweepAt`, `from`, `to`,
    `turn`, ms).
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
- `Outside` (rendered by `Story` when `useTipsy().out`): the blackout. The eyelids close over the bar (from
  `--lids`, removed on the street), sometimes `RetroCrash` (1 in 3, at most once a tab session, sessionStorage
  `bar.crash`, decided once per blackout; dev `?crash` forces it), a beat of
  black, and they open (twice, groggy) on the street as its own view (`StreetScene` `standalone` at `T.door`: no
  poses, title or hints; the door `Hotspot` on `street.doorRect` in the gallery layer) with `LensRain` and a box
  (you slept it off, and the time you woke: held still, so the live region isn't read again each bar minute). The
  street's appearance calls `wake()`; the door is open at once
  and "go back in" has the focus (a key still held from skipping the crash doesn't press it: no repeats, no Space
  release without a keydown of its own). It dithers back to the bar, the hangover starts and she says `REMARK.backIn`. The
  page is `inert` and doesn't scroll meanwhile; the rain isn't muffled. The hub puts everything back and closes the
  panels when you black out. Reduced motion: straight cuts (the crash, if any, then the street).
- `RetroCrash`: the bar's own crash screen, "BARTENDER.SYS" on indigo (1.1 s) and then a boot log about the bar
  (1.4 s); any key or press skips it; reduced motion: the first screen alone, 1.5 s.
- `BarPanels` (rendered once inside `BarHub` by `Story`): the panels over the bar, each a `BarModal` (a native
  `<dialog>`: Esc, ✕ or the backdrop close it; content mounted only while open, also when the browser shuts the dialog on its own (a second Esc, Android Back); `full` makes it a whole screen
  whose content draws its own room, the boxed ones don't animate): the three close-ups (`CloseUpModal`: the menu
  for `projects`, the business card for `contacts`, the shot game for `lastcall`; a menu drink page: glass,
  `~cocktailAbv`, ingredients as mini bottles (→ labels), flavor, description, stars/downloads, "you've had n", links
  and Order), `ChalkboardPanel` (full: a slate with chalk dust, hand-drawn SVG frames,
  `ChalkText` headings; the signatures and, with two drinks or more, the most ordered; an entry opens its menu page
  or orders it), `SkillsPanel` (the two bottle shelves up close on `Plank`s, the strength scale and the bar tools; a
  bottle opens its label),
  `ArcadePanel` (full, the hub's `game`) and `LabelCard` on top of all (a skill bottle's label: ABV and what it means,
  category, note, Vesper's quote where the skill has a `line`, years when `since` is set, "in cocktails" → the menu on
  that drink). What is open is
  kept in the hash with `replaceState`: `#on-tap` the menu, `#specials` the board, `#menu` skills, `#contact`
  contacts, `#last-call` the shots, `#drink/<slug>` the menu on a drink, `#bottle/<id>` a label, `#arcade` the arcade
  room, `#arcade/<game>` a cabinet up close; a link with one of them (also on a fresh load) jumps to `#inside` and
  opens it.
- `BartenderDialog`: the HUD dialog (`bartender.name` on the speaker plate), a `VnDialog` on `dialog.ts` with actions wired to `useMixer`, `useTipsy` and
  the hub (served glass, panels); a reply that opens a panel
  (menu, chalkboard, shelves, card, shots, cabinet, and "Read the recipe": the glass is then on the counter, a click on
  it offers "Drink it") also closes the box, and so does clicking past
  the last line of an `end` node (`onFinish`: the room's one-line remarks, the bar tools, blinds, radio and board); its `ref` (`VnDialogHandle.go`) is the hub's `dialog`, so the scene can make her
  speak; counts the visit in `bar.visits` once per load; her greeting takes the bar clock's hour, "Just a drink" is
`poured` by the tier, and in a hangover she types at 26 chars/s instead of 40. While the camera is in another room (never in the bar, not even on a phone view away
from her, user 2026-12-15) her bust, the `talk` pose with a light rim, stands behind the box on the right, as in a visual novel (a served glass on the box stands in front of her); not
while the box is lowered.

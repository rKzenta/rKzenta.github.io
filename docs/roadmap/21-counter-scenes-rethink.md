# Phase 21: menu, business card and shot scenes, second look (discuss first)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** the three close-ups are on the site (2026-12-18), as `CloseUpModal` panels over the bar itself
(`src/sections/closeup/`): the menu booklet, the business card and the shot game. The old `CounterScene`, `CounterMenu`,
`ContactsPanel` and `LastCall` are gone.

**Goal:** think these three scenes over again before building more on them (user request, 2026-12-17). Start with a
discussion: what does not work in each, variants with mock-ups, their art cost. Nothing is built before a variant is
picked.

The outcome may change phase 14 (the shot game) and [phase 22](22-card-animation.md) (the card).

## Decided so far (2026-12-17)

The close-ups were tried in a dev lab first (`?counter`), one at a time: card, menu, shots; then ported to the site
together and the lab removed (2026-12-18).

- **All scenes:** the background is the live bar itself, only moved by the camera; her figure, the near counter and the
  things are drawn apart, so a change to the bar changes all three. Sprite poses cut, never dither. Leaving is its own
  motion, not the way in wound back.
- **Business card (accepted):** the bar's counter grows a little, the near counter is laid under it and it falls away;
  she leans in, reaches to the holder on her right, slides the card to you; your gloved hand takes it, turns it face up
  and you keep it. Art: `tools/art/sheets/closeup/`, cut by `tools/art/closeup.py`.
- **Menu (layout picked, motion under review):** the bar's own booklet comes to lie in front of her, she pushes it to
  you, your gloves bring it up and open it. Wide screens a book (title and list first, then a drink per spread: its
  recipe on the left, the text and Order on the right; picked over a fixed list with a card in the other page), narrow
  ones one sheet on a clipboard. Pages bend like paper as they turn, the cover stays stiff. The booklet on the bar's
  counter lost its "MENU" lettering.
- **Shots (accepted):** the same way in, seen from in front with the camera lower over the counter, so she keeps her
  face. The table is its own picture; her own frames (`her-shots-*`) are drawn leaning on a counter whose top is flat
  blue, so her body ends at its far edge and her forearms lie whole on the wood. An empty tray flies in from the right
  and is loaded like a revolver's drum, the tray turning one place after each, then spun; your glove takes a glass to
  your mouth (first person) and sets it down upside down; she reacts in resting poses. Sounds: the drum's click, a
  gunshot and ringing ears for the spiked one, a swallow, a glass slammed down, the tray sliding. Picked over the view
  from above and over other layouts than the drum. A clean shot is a drink, the spiked one blacks you out.

## Checklist
- [x] Menu: problems listed, variants compared, one picked
- [x] Business card: the same
- [x] Shots: the same
- [x] Phases 14 and 22 updated to match
- [x] Ported to the site; the lab removed; the old counter picture and panels deleted

## Phone pass (2026-12-18)
Testing the build on a phone showed her lines typed under the scenes, a jerky, over-sweeping way in, sprites blinking
and black squares (also in the shot game), and a snap at the end of the way out. Causes and fixes:
- A second full copy of the bar was mounted under each close-up (blank canvases on its first frames, glass sprites
  made after mount, twice the live work). The close-ups now move the real bar (`Rooms`' `[data-bar-camera]`).
- The copy's size came from `innerHeight`, the bar's from CSS `100vh`, which differ on a phone with the address bar
  shown: the snap. `standing()` is now measured from the page, and the camera's transform is cleared at the end.
- `drop-shadow` blurs on moving things were redone every frame: now `SoftShadow`, a nine-cut picture.
- 12 shot-glove pictures became 2, recoloured at runtime (pixel for pixel the same as before).
- Phones: the bar's counter fades instead of growing and falling, the clocks run at 0.85, no parallax on touch.
- Lite mode (`src/bar/lite.ts`), decided by a 2 s frame probe, with a drawer toggle.
- The card holder and the booklet no longer make her talk; a plain close ends with "Anything else?".

`node tools/perf.ts phone closeup` before (375x812 @3, CPU x4): the way in had 13-19 frames over 34 ms, long frames up
to 320-430 ms on opening, main thread 94-98%; the way out about 1 frame over 34 ms. Desktop: 2-6 frames over 34 ms
in, long frames up to 96 ms. The run after the changes did not finish; the real phone test is the user's.

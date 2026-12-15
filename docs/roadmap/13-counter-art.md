# Phase 13: counter art (rendered close-ups)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** the close-up views over the counter are code-drawn: `CounterMenu` (lacquer, coasters, a glass, the
booklet), `LastCall` (`Cocktail` shot glasses on a gradient plank), and on the bar scene the shaker, bar tools, card
holder and menu booklet in `BackBar.tsx`. They read, but look simplified next to the wall art and her sprite.

**User decision (2026-12-14):** the counter close-ups become rendered, detailed images, not simplified SVG/canvas
drawings. This is an exception to the "code-drawn first" art rule, for the close-up views only; the wall scene keeps
its pixel art and the art cost order still applies to everything else.

**Goal:** a view of the counter from the guest's stool, in perspective: the counter top with the glasses and things
on it, the bartender's upper body behind it, a bit of the bar behind her (shelf lights, neon). One finished scene the
close-up panels share.

## Stages
- **13a Art direction.** Collect references from games in this genre (bar and VN games, seated or top-down counter
  views; look at how they frame the counter, the bartender and the drinks) without copying their art. Decide:
  - the style: pixelated through `pixelate.py` like the rest of the site, or smoother painted art;
  - the canvas size and the camera (how much of her, how much of the bar behind);
  - the layers: an empty counter plate, her as a separate sprite (poses later), each prop on its own transparent
    sprite so a panel can place, hide and swap them.
- **13b Generation.** Extend `tools/art/generate.py` and `prompts.py`:
  - the empty counter plate (no people, no readable text: real text is drawn in code);
  - one sheet per batch, on flat `#00FF00`, cut with `slice.py --sheet`: glasses with drinks (each glass type with a
    few liquids), an empty glass of each type, shot glasses full and empty; shakers, the menu booklet closed and open,
    the card holder, coasters, the bar tools;
  - her behind the counter: a hero piece, one call with `relit-bar.png` as the reference so she stays the same.
- **13c Use it.** Rebuild the close-ups on these layers: `CounterMenu` first, the shot game in phase 14, and where it
  fits the shaker, menu booklet and card holder on the bar scene. Match the counter glasses with phase 11's
  redesigned shelf glasses and decanters.

## Decisions (user, 2026-12-15)
- Fine pixel art on a grid about 1024 px wide, like the arcade.
- One counter view shared by every panel, from a high viewpoint (the camera looks down by about 30 degrees): behind
  the counter only the floor where she stands and the foot of the back bar.
- Opening the menu tilts the camera down to the counter: a large booklet, her hands at the top.
- The bar tools are phase 11's sprites, not redrawn.
- Project glasses: one rendered empty glass per type and separate garnishes; code pours the project's colors in and
  drains them.
- One calm pose of her now, with a blink; phase 14 draws the reactions with it as the reference.
- Phones show a crop of the same view.

## Checklist
- [x] 13a: drafts of the empty view and the prop sheet, the user picks
- [x] 13b: final plate and prop sheet, her drawn behind the counter, the scene exploded into sprites
- [x] 13c: `counter.py` cuts the layers, `CounterScene` shows them
- [x] 13c: `CounterMenu` on the counter view
- [x] 13c: `ContactsPanel` on the counter view
- [x] 13c: project glasses on the rendered glassware (`GlassSprite`)
- [x] 13c: the booklet and card holder on the bar scene, the menu's pages and the business card from rendered art
- [x] Check desktop and phone; update `CLAUDE.md` (reduced motion checked in code only)

## Notes
- The bar dissolves into the counter view and back (`BarModal arrive`); a "sit down" lean and an eyelid blink were
  tried and dropped (user, 2026-12-15).
- The card holder was taken off the contacts view (user, 2026-12-15, maybe back later): pass
  `counterArt.cardHolder` to `CounterScene`'s `items` to set it on the counter again.
- The model redraws the whole frame when it adds her, so she is part of the scene picture, not a sprite; a blink is a
  patch over her eyes. Phase 14's reactions should be patches too, or whole pictures swapped.
- The shots on `tools/art/sheets/counter-sheet.png` are ready to be cut in phase 14.

**Done when:** the close-up panels read as one finished, good-looking scene on desktop and phone; text and links stay
plain HTML over the art; reduced motion still fine.

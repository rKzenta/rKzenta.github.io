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

## Open questions (discuss at the start of the session)
- Pixel or painted; one counter view for every panel or one per panel.
- Whether her counter sprite gets poses / expressions now or later (phase 14 wants reactions).
- Phones: crop of the same view or a separate framing.

**Done when:** the close-up panels read as one finished, good-looking scene on desktop and phone; text and links stay
plain HTML over the art; reduced motion still fine.

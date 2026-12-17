# Phase 21: menu, business card and shot scenes, second look (discuss first)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** the three close-ups share `CounterScene`: `CounterMenu` (the open booklet), `ContactsPanel` (the business
card) and `LastCall` (still a boxed panel, redrawn in [phase 14](14-last-call-v2.md)).

**Goal:** think these three scenes over again before building more on them (user request, 2026-12-17). Start with a
discussion: what does not work in each, variants with mock-ups, their art cost. Nothing is built before a variant is
picked.

The outcome may change phase 14 (the shot game) and [phase 22](22-card-animation.md) (the card).

## Decided so far (2026-12-17)

The close-ups are tried in a dev lab first (`?counter` in `npm run dev`, `src/dev/`), nothing on the site yet. The three
scenes are done one at a time: card, menu, shots; they are ported to the site together.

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
- **Shots:** other layouts than a straight row (half circle, revolver drum, tray).

## Checklist
- [ ] Menu: problems listed, variants compared, one picked
- [x] Business card: the same
- [ ] Shots: the same
- [ ] Phases 14 and 22 updated to match

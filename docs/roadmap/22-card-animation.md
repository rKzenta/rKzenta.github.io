# Phase 22: taking a business card

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Depends on phase 21.

**Done by [phase 21](21-counter-scenes-rethink.md) (2026-12-18):** the card is the `CardScene` close-up: she slides it
to you and your hand takes it. What is below was the old plan.

**Was:** a click on the card holder on the counter opened `ContactsPanel` with the card already there.

**Goal:** an animation of the card being taken out of the holder (user request, 2026-12-17).

- Who takes it (the visitor's hand, Vesper handing it over, or the card alone) follows from phase 21.
- Short, and it never delays reading the contacts for long; `#contact` links open the card too.
- Reduced motion: the card appears at once.

**Where it is (2026-12-17):** built and accepted in the phase 21 lab (`src/dev/lab/CardScene.tsx`): she takes the card
from the holder and slides it over, your hand picks it up. It reaches the site with the port of the three scenes; `#contact`
links, the site's `ContactsPanel` and the reduced motion check are still to do.

## Checklist
- [x] The motion and its art agreed
- [ ] Animation from the holder into the card view, and back on close
- [ ] Desktop, phone and reduced motion checked

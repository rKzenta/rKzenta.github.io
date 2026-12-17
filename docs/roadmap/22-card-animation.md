# Phase 22: taking a business card

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Depends on phase 21.

**Current:** a click on the card holder on the counter opens `ContactsPanel` with the card already there.

**Goal:** an animation of the card being taken out of the holder (user request, 2026-12-17).

- Who takes it (the visitor's hand, Vesper handing it over, or the card alone) follows from phase 21.
- Short, and it never delays reading the contacts for long; `#contact` links open the card too.
- Reduced motion: the card appears at once.

## Checklist
- [ ] The motion and its art agreed
- [ ] Animation from the holder into the card view, and back on close
- [ ] Desktop, phone and reduced motion checked

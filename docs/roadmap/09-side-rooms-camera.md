# Phase 09: side rooms camera (#10, #11)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Layout:** three 2D rooms side by side: **left** = arcade corner (2–3 cabinets, a sofa with a CRT TV and a console), **center** = the bar, **right** = the rest of the bar (second bartender, tables, NPCs).

**Camera (recommended practice):** real 75–90° rotation isn't feasible with flat pixel art. Use the 2D adventure approach:
- Edge peek: the cursor in the outer ~8% of the screen eases the camera 2–3% toward that side (parallax: counter moves faster than the wall) and shows a `◂ look left` / `look right ▸` arrow with a label.
- Click/arrow/key → **whip-pan**: ~450 ms horizontal slide, ease-in-out, layers at different speeds (feels like turning the head), a few frames of pixel smear. The new room is a separate scene with its own layers.
- Reduced motion → `DitherDissolve` cut. The blink transition is reserved for the tipsy blackout (phase 08), so each transition has one meaning.
- Phones: the existing 4 views + swipe; swiping past the edge view continues into the next room.

**Left room (arcade):** cabinets are separate props with attract-mode screens (code canvas). Games: original, dev-themed, in known genres (not recreations of specific games): e.g. "Memory Leak" (snake-like; the snake eats its way through the GitHub contribution graph, replacing the old footer's contribution snake, as the user asked in phase 03), "Segfault Invaders" (fixed shooter), "Merge Conflict" (falling-block puzzle with its own rules), "Deploy Runner" (endless runner). Shared kit: a 160x120 canvas loop, input, a CRT shader (curvature, scanlines, bloom, slight chromatic aberration), local high scores; each game lazy-loaded (`import()`), one game to start. The sofa TV can run one game in a couch-co-op style.

**Right room (rest of the bar):** a second bartender (a non-alcoholic bar: water/coffee = sobering), tables with faceless NPC silhouettes (phase 10), interactive ideas: a **notice board** (contacts, CV, "now open to..." — the employer path), a phone booth (call → mailto/Telegram), a dartboard minigame, overheard chatter when you click a table (clearly fictional dev banter, never fake testimonials).

**Art:** each room = an empty plate (1 precision call) + props via sprite sheets.

**Done when:** both side rooms are reachable by mouse edge, arrows, keyboard and swipe; transitions are smooth at 60 fps; one arcade game is playable.

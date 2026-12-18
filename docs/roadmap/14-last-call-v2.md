# Phase 14: Last Call v2

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Depends on phase 13.

**Done by [phase 21](21-counter-scenes-rethink.md) (2026-12-18):** the shot game is now the `ShotsScene` close-up
(`src/sections/closeup/`), the table with her behind it and the generated glasses; what is below was the old plan.

**Was:** `LastCall` was a boxed panel: six code-drawn `Cocktail` shot glasses in a row, one spiked; a clean shot is
a drink (`SHOT`), the spiked one shows a SIGSEGV glitch and blacks you out (phase 08).

**Goal:** the shot game redrawn on the phase 13 counter view (user request, 2026-12-14): the generated shot glasses,
full and empty, standing on the counter in perspective; her behind the counter reacting to each shot (a pose or an
expression); some of the bar's decor in view. It should look like a scene from a game, not a form with pictures.

- Keep the rules and the accessibility: each glass is a real button, the result goes to a live region, keys work.
- The crash keeps working with whatever the drinking system is at the time (phase 15 may replace the instant blackout
  with a concentration mini-game, its idea 4).
- Reduced motion: no glass animations, the result still shows.

**Done when:** the game looks like one rendered scene, plays the same, and reads on desktop and phone.

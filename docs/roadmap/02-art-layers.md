# Phase 02: art layers (prep)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Goal:** turn `bar-back.png` into a layered scene: a wall plate + independent prop sprites with known positions, z-order and states.

**Target layers (back → front):** 1) room plate: brick, window frame, ceiling lamps, cabinet carcass with EMPTY shelves, trim; 2) window content (rain/snow/city, code); 3) props: jukebox, lamp, books, lantern, plant(s), neon martini, neon cat, framed pictures, TV (screen stays code), chalkboard (text stays code); 4) bottles and featured decanters (code, phase 04/05); 5) bartender (2x grid); 6) counter (`bar-counter.png`) + counter props (tap, bottles, menu booklet, served glass).

**Cost strategy**
1. **Empty plate (1 precision call):** edits endpoint, current `bar-back.png` as the reference, prompt "same room, same camera, remove all bottles, glasses and loose props; keep architecture and lighting". Flat `#00FF00` window as today.
2. **Cut props from the current art for free:** a manifest `tools/art/layers.json` (`{name, rect, anchor}` in art px) + a new `tools/art/slice.py` that crops each prop from the original (with alpha from a hand-made mask or a magic-wand flood on the plate diff: original vs empty plate → the pixels that differ = the prop). The plate diff gives clean alpha almost automatically.
3. **New props as sprite sheets:** one call = a 3x3 grid of objects on `#00FF00` with spacing; `slice.py --sheet` keys the green, finds connected components, trims and names them. Use this for arcade cabinets, NPC silhouettes, tables and the "on" variants.
4. **Procedural where possible:** bottles and decanters as code templates, like `Cocktail` v2 (zero API cost, unlimited variants).

**Code:** `scenes.ts` gets `barLayers: {id, src, x, y, z, states?}` in art pixels (1x scene grid; characters stay at 2x). A `<SceneLayer>` component renders the plate + props as absolutely positioned pixelated images; `Hotspot`s bind to a prop id instead of hand-typed percents. Keep `glows` but anchor them to prop ids.

**Done when:** the bar renders pixel-identical (or better) from layers; any prop can be hidden, moved or swapped from data; `CLAUDE.md` art pipeline section documents `slice.py` and the layer manifest.

**Open:** whether to regenerate the cabinet bigger (more shelf space for bottles): decide after counting skills in phase 04.

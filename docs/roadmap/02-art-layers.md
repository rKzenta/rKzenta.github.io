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

**Checklist**
- [x] `generate.py bar-plate` (`prompts.BAR_PLATE`): one precision edit of the wall's source with the props removed.
- [x] Run it, pixelate to `tools/art/layers/bar-plate-ai.png`, slice, review `out/layers-preview.png` (dark props on
      the dark wall take `threshold: 14-18`; the cabinet plant's rect stops above the bottles so they hide whole).
- [x] `tools/art/layers/layers.json` (19 props) + `slice.py` (aligned plate diff masks, atlas, generated
      `src/data/barLayers.ts`, pixel-exact check, `--preview`, `--sheet`).
- [x] `SceneLayer` / `composeLayers` in the kit; the bar wall, the blinds mask, the radio hotspot, prop glows and the
      TV screen run on the layers; `?layers=-<id>` hides props in dev.
- [x] `CLAUDE.md` documents the layers and the pipeline.

Notes: the plate is the source outside the prop masks, so plate + props equal the old `bar-back.png` exactly; the AI
plate only shows under a hidden prop. Overlapping props may both hold a pixel, so keep a prop's rect off its neighbours where one should hide alone.
Hiding the cabinet's glasses or candle leaves a slightly blocky ledge (the AI cabinet top sits a few px higher). Hotspots
bind to props through `propRect(id)` (the radio); the board keeps its own inner rect (where the chalk is drawn).
States (`states?` on a prop) are left for phase 07.

**Open:** whether to regenerate the cabinet bigger (more shelf space for bottles): decide after counting skills in phase 04.

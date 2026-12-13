# Phase 07: object states (#9)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Objects × states:** jukebox off (dark) / on (lit dial + glow + code-drawn equalizer pixels); ceiling lamps / neon martini / neon cat (on, flicker, one broken letter at random); TV off/on (already code); window by weather; bottles full/taken; arcade cabinets attract mode / playing / off (phase 09); chalkboard plain / hover.

**Cheap method:** generate or slice the **off** sprite, derive **on** in code: an emissive mask (the pixels that differ between on/off, or a hand-painted mask) + `Glow`. Only when the difference is structural, make a second variant via the edits endpoint with the first one as reference (in a sprite sheet with other variants).

**Code:** layer manifest `states: {off: src, on: src | {mask, glow}}`; state from the hub (`on` from `useMixer` for the jukebox).

**Done when:** the jukebox visibly changes with music on/off; each interactive prop has a hover look plus at least one state where it makes sense.

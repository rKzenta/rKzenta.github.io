# Phase 07: object states (#9)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Objects × states:** jukebox off (dark) / on (lit dial + glow + code-drawn equalizer pixels); ceiling lamps / neon martini / neon cat (on, flicker, one broken letter at random); TV off/on (already code); window by weather; bottles full/taken; arcade cabinets attract mode / playing / off (phase 09); chalkboard plain / hover.

**Cheap method:** generate or slice the **off** sprite, derive **on** in code: an emissive mask (the pixels that differ between on/off, or a hand-painted mask) + `Glow`. Only when the difference is structural, make a second variant via the edits endpoint with the first one as reference (in a sprite sheet with other variants).

**Code:** layer manifest `states: {off: src, on: src | {mask, glow}}`; state from the hub (`on` from `useMixer` for the jukebox).

**Done when:** the jukebox visibly changes with music on/off; each interactive prop has a hover look plus at least one state where it makes sense.

**Checklist**
- [x] Lights from the art, no API: the art shows them on, so `slice.py` derives the off look (`layers.json` `light`:
      `core` luminance, `off: "dim"`, or `"plate"` with `keep` for a neon on a wall, whose baked spill goes with it) and
      keeps the lit pixels as an emit cell; the check covers plate + props off + emit (0 px differ); `--preview` writes
      `out/lights-preview.png`. Only the jukebox is a light for now.
- [x] Kit: `SceneLayer` draws a light off, `PropLight` turns it on (a warm-up strike, a stepped fade off);
      `light-strike` in `bar.css`; the music bus `analyser` and `useMixer().spectrum`; `Tv` `handle` / `interactive`.
- [x] Jukebox: dark while the music is off (a faint warm-up under the pointer), lit with its light and a 5-bar
      equalizer from the real spectrum in its little window while it plays; tag `▸ play music` / `▸ stop music`.
- [x] Hover looks: TV (a hotspot over the set, brighter picture, `▸ switch channel`), chalkboard (chalk brightens),
      card holder and booklet (lift a wall pixel); the rest already had theirs.
- [x] Checked in the browser at 1440 and on a phone: jukebox off → on → off, the equalizer moves with the music,
      TV hover and click, `?layers=-jukebox` hides the jukebox and its light.

**Done (2026-12-13):** only the jukebox changes state (the user's call). Flickering neon sprites, a broken neon piece
and a broken letter on the door sign were tried and dropped at review: the signs stay plain art. The counter's bottle
hides most of the jukebox grille, so the equalizer plays in the lit window above it. Not done here: window by weather
(phase 12), arcade cabinets (phase 09). Reduced motion (the light just switches, a still equalizer frame) was checked
in the code only.

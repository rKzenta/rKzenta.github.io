# Phase 09c: the back room (#10)

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Split off from
[phase 09](09-side-rooms-camera.md), which builds the camera turn and the left room; this room uses the same strip. It comes after
[phase 09b](09b-bartender-character.md): the bar belongs to rKzenta and its staff are characters of their own, so the
second bartender gets a name and voice in the same way, and the notice board speaks about the owner, not in the owner's voice.

**Deferred (user decision, 2026-12-14):** moved to the end of the roadmap, after phase 15: the API budget does not
cover another full room for now. Phase 10 no longer waits for it; the right room's crowd and its louder murmur come
with this phase.

[Phase 26](26-outside-place.md), a new place outside, follows this one (user decision, 2026-12-22).

**Right room (rest of the bar):** a second bartender (a non-alcoholic bar: water/coffee = sobering), tables with faceless NPC silhouettes (phase 10), interactive ideas: a **notice board** (contacts, CV, "now open to..." — the employer path), a phone booth (call → mailto/Telegram), a dartboard minigame, overheard chatter when you click a table (clearly fictional dev banter, never fake testimonials).

**Waiting here from phase 10:** Okke, a regular leaning on a wall with a beer (`crowd.json` `lean`,
`public/art/crowd/lean-{idle,raise}.png`, 2x sprites); in the arcade he crowded the corner. Her line about him was:
"Okke holds up that corner. One beer all night; says he's keeping an eye on the cabinets for the boss. Nobody asked
him to."

**Art:** an empty plate (1 precision call) + props via sprite sheets, the same pipeline as the arcade
(`generate.py`, `slice.py` with its own manifest).

**Done when:** the room is reachable to the right of the bar by mouse edge, arrows, keyboard and swipe, like the
arcade; the notice board gives the employer path in 2 clicks.

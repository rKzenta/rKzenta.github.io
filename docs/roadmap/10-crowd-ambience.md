# Phase 10: crowd ambience (#10)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**NPCs:** faceless silhouettes with neon rim light, a few body shapes × poses (sitting, leaning, holding a glass), from one sprite sheet, with palette swaps in code for variety; idle motion = 1 px bob/sway, an occasional glass raise. Density: a few in the center (bar stools) and in the arcade corner; the right room's crowd comes with the deferred [phase 09c](09c-back-room.md).

**Sound (stay synthesized, as `audio/` today):** extend `room.ts`: crowd murmur with a per-room level (quiet left with arcade bleeps; loud right once phase 09c exists), random laughs, chair creaks, glass clinks synced to NPC gestures, pan via `StereoPanner` by which room you look at; arcade bloops on the left.

**Done when:** the bar feels populated without hurting performance (frame budget checked on a phone).

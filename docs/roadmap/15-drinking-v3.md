# Phase 15: drinking v3 (ideas to discuss, then build)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current (phase 08):** a continuous `bac` with tiers; the scene sways, sees double, the hotspots drift; at 0.8 she
cuts you off (water, or "One more. Please." for a double); at 1.0 the eyelids close and you wake up on the street,
where the door stays locked until the level drops under 0.4. The spiked Last Call shot blacks you out at once.

**Why a v3 (user review, 2026-12-14):** the blackout transition works well, but being thrown out of the bar and made
to wait every time is not fun. The current behavior stays until this phase.

**This phase starts with a discussion:** for each point below, compare a few variants, then pick. These are the
user's picks and thoughts so far, not decisions on the details.

## Ideas
1. **Morning.** Overdrinking can end in the morning: the bar closed, the sign off, daylight on the street, a note on
   the door, a way to wait for the night. Not the only consequence of drinking; open question: when exactly it comes.
2. **Bar time.** Time ticks in the bar and shows on the TV now and then (today the time there is static). Every
   overdrink moves the clock forward; enough of them reach the morning (ties to 1).
3. **Soft warnings.** She warns more and more firmly but still pours: overdrinking is the guest's choice. Watering the
   drinks down after the cutoff is worth trying if it doesn't drag the way to a blackout out; discuss variants (how
   much weaker, whether she owns up to it).
4. **Concentration mini-game.** A bad drink (the spiked shot) doesn't black you out at once: a short game to keep
   your focus, harder the higher the current level; lose it and you end up outside. Comes after phase 14.
5. **Outside as a place.** Options to compare:
   - improve the existing street (the standalone view from phase 08);
   - a separate outdoor location (a rainy back alley: a bench, a cat, a vending machine, posters; the user's mood
     reference is a screenshot from another game, mood only, no copying);
   - a second floor of the bar with vending machines and a view of the night city.
   The guest can step out on purpose (a door or stairs hotspot), and the drinks wear off faster there. The bartender
   may go out for a smoke break when the guest does; after an overdrink she keeps an eye on you out there. Ties to
   phase 09 (side rooms, camera).
6. **Sobering mini-game.** Outside, a quick game to "pull yourself together": an active, fast way to drop the level
   instead of waiting by a locked door.
7. **Hangover and immersion.** After coming back: a minute of muted colors and sound, she talks softly. Maybe a short
   ringing in the ears after a blackout (find the good practice: short, quiet, under the master volume, nothing while
   the sound is off). While drinking, the music also gets quieter or duller with the level (a lowpass on the `music`
   bus), not only the picture.
8. **Retro crash (optional).** Maybe a chance of a pixel BSOD for a couple of seconds after the eyes close, then an old
   PC booting (BIOS device init, an XP-like loading screen) before the eyes open; or a retrowave look for the
   mini-games. Not required: discuss whether and where it fits.

## Hard rules (unchanged)
Effects on the scene only; menus, cards and dialog text stay readable; reduced motion = tints and straight cuts;
sober mode turns every effect and consequence off; no information lives only inside a game or an effect.

**Done when:** decided in the phase's discussion.

# Phase 09b: the bartender as her own character

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Comes right after
[phase 09](09-side-rooms-camera.md) and before the back room ([phase 09c](09c-back-room.md)), which adds more staff
and should be written in this voice from the start.

**Current:** the bartender speaks as if she were rKzenta. The dialog's speaker plate is `profile.handle` ("rKzenta"),
"Who are you?" answers "I'm Alex...", the shelves are "everything I work with", the business card is hers, and the
stories and pitches talk about "my shelves" and "nights" spent on the projects.

**User decision (2026-12-14):** she is her own character with her own name and voice. rKzenta is the owner and
founder of the bar; she works there. Every line follows from that: she talks about the owner, the owner's drinks
(projects) and the owner's bottles (skills), never as the owner.

## Stages
- **09b-1 Her name.** Start the session by proposing 5-6 names that fit a small neon bar in a rainy night city,
  inspired by VA-11 Hall-A but original (no names from that game or any other): short, easy to read on the speaker
  plate in the pixel font, with a line each on why it fits (sound, meaning, how it sits next to "rKzenta"). The user
  picks one. Write it down in `profile.ts` (a `bartender` entry next to the owner's) and in this file.
- **09b-2 The HUD.** `BartenderDialog`: `speaker` becomes her name, `aside` something of hers (`// on shift` can stay
  or become e.g. `// rKzenta's bar`). The drawer's "your tab" and the jukebox keep their texts unless they say "I".
- **09b-3 The script (`src/data/dialog.ts`).**
  - `greetingLine`: by hour, visits and tier, in her voice; a first visit can say whose bar this is.
  - "Who are you?" → about her: her name, how long she has worked here, what she likes behind the counter. No facts
    about the owner here.
  - A new root reply "Who owns this place?" → rKzenta as owner and founder: the name, the role (`profile.role`), since
    when (`profile.since`), GitHub; with choices on to the menu, the shelves and the business card. This is the
    "about" path now, so it must stay one click from the root.
  - Projects are the owner's house drinks: "the boss's recipes", "rKzenta came up with this one"; `making:`,
    `served:` and `story:` nodes stop saying "I made".
  - Skills are the owner's bottles: "What do you pour?" and the `skill:<id>` nodes talk about what the owner works
    with; her own taste may show ("I'd skip the beer").
  - "How do I reach you?" becomes "How do I reach the owner?" (or keeps the label and she points to the owner's card).
  - The `REMARK` and `ARCADE` lines: read every one, rewrite the ones in the owner's voice ("I drew the olive" can be
    hers, or the owner's poster; decide per line). The `tool:<id>` lines too.
- **09b-4 Stories and pitches.** `src/data/stories.ts` (`orderLines`) and each `Project.pitch` / `stories` in
  `src/data/projects.ts`: she tells them as the owner's work and as bar lore ("the boss remade this one nine
  times"); keep `{drink}`/`{name}` working.
- **09b-5 Around the page.**
  - The business card (`ContactsPanel`, `contacts` in `profile.ts`): the owner's card, says so ("rKzenta · owner").
  - The street title block in `Story.tsx` (`profile.name`, `profile.handle`, role, "on GitHub since"): it introduces
    the owner and the bar; decide whether it reads as the bar's sign ("rKzenta's" / the bar's name) or stays the
    owner's name. The neon sign over the door says "rKzenta" and can stay: it is the owner's bar.
  - Alt texts: `POSE_ALT` in `src/sections/Story.tsx` and the street poses' `alt` use her name where it helps
    ("Her name, behind the counter, polishing a glass").
  - `LabelCard`, `CounterMenu`, `ChalkboardPanel`: any "my" or "I" in their texts.

## Open questions (discuss at the start of the session)
- The GitHub avatar (`avatar.png`) shows her. Keep it as the bar's face, or make an avatar of the bar / the sign for
  the owner's profile.
- The page title and meta (`index.html`: "rKzenta · neon bar", the description): the owner's bar, her name in it,
  or unchanged.
- Whether the owner ever appears (a photo behind the counter, a note on the board, a mention in the back room) or
  stays off-screen.

## Checklist
- [ ] Name options proposed, the user's pick recorded here and in `profile.ts`
- [ ] Speaker plate and `aside`
- [ ] Greetings, "Who are you?", "Who owns this place?"
- [ ] Projects, skills, contacts branches, `REMARK`, `ARCADE`, `tool:` lines
- [ ] `stories.ts`, `projects.ts` pitches and stories
- [ ] Business card, street title block, alt texts, panels
- [ ] Open questions settled
- [ ] `npm run build`, a check in the browser, `CLAUDE.md` updated

**Done when:** no line on the page says "I" as rKzenta; she has a name and a voice of her own and the owner is
always spoken about; every reply still reaches projects, skills, about (now "Who owns this place?") and contacts
within 2 clicks from her dialog.

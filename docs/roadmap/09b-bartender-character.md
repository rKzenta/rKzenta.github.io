# Phase 09b: the bartender as her own character

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Comes right after
[phase 09](09-side-rooms-camera.md) and before the back room ([phase 09c](09c-back-room.md), deferred to the end of the roadmap), which adds more staff
and should be written in this voice from the start.

**Current:** the bartender speaks as if she were rKzenta. The dialog's speaker plate is `profile.handle` ("rKzenta"),
"Who are you?" answers "I'm Alex...", the shelves are "everything I work with", the business card is hers, and the
stories and pitches talk about "my shelves" and "nights" spent on the projects.

**User decision (2026-12-14):** she is her own character with her own name and voice. rKzenta is the owner and
founder of the bar; she works there. Every line follows from that: she talks about the owner, the owner's drinks
(projects) and the owner's bottles (skills), never as the owner.

**Status: done (2026-12-14).** Her name is **Vesper** (evening, the night shift; also a classic martini), in
`profile.ts` as `bartender` next to the owner's `profile`. Settled: the GitHub avatar keeps showing her (the bar's
face); the page title stays "rKzenta · neon bar" and the descriptions say the bar is rKzenta's and Vesper pours; the
owner stays off-screen, only spoken about (her lines, the business card, the street title).

What changed: the speaker plate says Vesper with the aside `// rKzenta's bar`; a first visit's greeting says whose
bar it is; "Who are you?" is about her, the new root reply "Who owns this place?" (`owner` node) is the about path
(name, role, since, then the menu, the shelves, the card, GitHub); "How do I reach the owner?" points to the boss's
cards. Projects are "the boss's recipes", skills "something the boss works with", the label notes and her skill lines
say "the owner"; `orderLines` and NeoDock's pitch and stories tell them as the owner's work. Around the page: the card
reads "rKzenta · owner", the street title adds "owner of the bar", the alt texts and the blackout and shot game lines
name Vesper, and the skills and menu panels say "the owner's".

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
- [x] Name options proposed, the user's pick recorded here and in `profile.ts`
- [x] Speaker plate and `aside`
- [x] Greetings, "Who are you?", "Who owns this place?"
- [x] Projects, skills, contacts branches, `REMARK`, `ARCADE`, `tool:` lines
- [x] `stories.ts`, `projects.ts` pitches and stories
- [x] Business card, street title block, alt texts, panels
- [x] Open questions settled
- [x] `npm run build`, a check in the browser, `CLAUDE.md` updated

**Done when:** no line on the page says "I" as rKzenta; she has a name and a voice of her own and the owner is
always spoken about; every reply still reaches projects, skills, about (now "Who owns this place?") and contacts
within 2 clicks from her dialog.

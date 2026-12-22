import { effectOf } from "../bar/effects";
import { OUT_TIER, TIPSY_LINES, WARN_TIER } from "../bar/tipsy";
import { bartender, profile } from "./profile";
import type { Project } from "./projects";
import { barTools, skills, strength } from "./skills";
import { SHOWPIECES_ART } from "./spriteArt";
import { drawStory, firstServe, firstTime, wasSaid } from "./stories";
import type { DialogChoice as Choice, DialogNode as Node, DialogScript as Script } from "../bar/VnDialog";

/*
 * A node's `pose` is her pose while she says it (`BarHub` `BartenderPose`; one without art falls back to a drawn one).
 * Without it she talks; an order's own steps and the serve override it.
 */

/** Things a reply can make happen outside the dialog. `BartenderDialog` wires them up. */
export type DialogAction =
  | "music"
  | "github"
  | "drink"
  /** A glass of water: the level drops (`useTipsy().water`). */
  | "water"
  /** Open a panel over the bar: the menu booklet, the chalkboard, the skills, the business card, the shot game. */
  | "projects"
  | "board"
  | "skills"
  | "contacts"
  | "lastcall"
  /** The glass on the counter: its page in the menu, its project, its repo, drink it, put it back on the shelf. */
  | "card"
  | "open"
  | "repo"
  | "sip"
  | "putBack"
  /** The bottle on the counter: its label card, put it back on the shelf. */
  | "label"
  | "shelve"
  /** Turn to the arcade corner; play its working cabinet up close. */
  | "arcade"
  | "game";

export type DialogChoice = Choice<DialogAction>;
export type DialogNode = Node<DialogAction>;
export type DialogScript = Script<DialogAction>;

export const START = "start";
/** Where every branch comes back to: "Anything else?" and the main choices again. */
export const MORE = "more";

export type Greeting = {
  /** The hour by the bar's clock, 0..23: it only runs from 23:47 into the night. */
  hour: number;
  /** Visits before this one (localStorage `bar.visits`). */
  visits: number;
  /** How drunk, from `useTipsy().tier`. */
  tipsy: number;
};

/**
 * The first line, picked by how the visitor walked in. She is Vesper, who works the bar; the bar is rKzenta's, and a
 * first visit hears whose it is.
 */
export function greetingLine({ hour, visits, tipsy }: Greeting): string {
  if (tipsy > 0) return TIPSY_LINES[Math.min(tipsy, WARN_TIER)];
  if (visits > 0) return "Back again? Your stool's still warm.";
  const bar = `Welcome to ${profile.handle}'s.`;
  if (hour < 6) return `Late one, huh? ${bar} Grab a stool.`;
  return `Evening. Rain's not letting up, huh? ${bar} Grab a stool.`;
}

/** When the drink is served: her pitch (the first time this session) and a story. */
export const servedNode = (slug: string) => `served:${slug}`;
/** "Tell me more": another story about the drink. */
export const storyNode = (slug: string) => `story:${slug}`;

/** The node a skill bottle leads to. */
export const skillNode = (id: string) => `skill:${id}`;
/** The node a bar tool on the counter leads to. */
export const toolNode = (id: string) => `tool:${id}`;

/** Short remarks for the things in the room; `BarScene` hotspots jump to these. */
export const REMARK = {
  blindsDown: "blinds:down",
  blindsUp: "blinds:up",
  blindsHalf: "blinds:half",
  radioOn: "radio:on",
  radioOff: "radio:off",
  board: "board",
  /** Back in after a blackout on the street. */
  backIn: "back-in",
} as const;

/**
 * The bar's own show cocktails on the display shelf, the ones no project is served as: a name for the tag and her line
 * (roadmap phase 11b: nothing on the shelf looks clickable and does nothing). An id without an entry gets a plain one.
 */
export const DECOR: Record<string, { name: string; line: string }> = {
  negroni: { name: "Negroni", line: "Negroni. Mine, not the boss's. Bitter enough to keep the regulars honest. Not on the menu." },
  mojito: { name: "Mojito", line: "A mojito, for looks. The mint's real, the rest is dust by now. The boss keeps saying it'll be a project someday." },
  margarita: { name: "Margarita", line: "Salt rim, no tequila in it. A display piece. The real drinks are on the menu." },
  oldfashioned: { name: "Old Fashioned", line: "Old fashioned, like the code the boss swears never to write again. Decor." },
  lagoon: { name: "Blue Lagoon", line: "The blue one. Nobody ever orders it, so it stays up there glowing. Not for sale." },
};
export const decorNode = (id: string) => `decor:${id}`;
export const decorName = (id: string) => DECOR[id]?.name ?? id[0].toUpperCase() + id.slice(1);

/** The arcade corner's things (`Arcade` hotspots), and her line when the camera turns there. */
export const ARCADE = {
  corner: "arcade",
  leak: "arcade:memory-leak",
  merge: "arcade:merge-conflict",
  vending: "arcade:vending",
  soda: "arcade:soda",
  sofa: "arcade:sofa",
  robot: "arcade:poster-robot",
  city: "arcade:poster-city",
  martini: "arcade:poster-martini",
  night: "arcade:poster-night",
  music: "arcade:poster-music",
  figurine: "arcade:figurine",
  handheld: "arcade:handheld",
  cocktails: "arcade:cocktails",
  cartridges: "arcade:cartridges",
  boxes: "arcade:game-boxes",
  // the regulars (phase 10)
  juno: "arcade:juno",
  tam: "arcade:tam",
} as const;

/**
 * What she says as you drink another one at `tier`: the line is picked before the drink lands, so it looks one tier
 * ahead. The last one warns of a blackout, which sober mode has none of.
 */
function drinkLines(tier: number, sober: boolean): string[] {
  if (tier === 0) return ["One on the house. Careful, they're stronger than they look."];
  return [TIPSY_LINES[Math.min(tier + 1, sober ? WARN_TIER : OUT_TIER)]];
}

/** She owns up to the short pours (`skills.ts` `poured`), once a session. */
const SHORT_POUR = "Between us: I'm pouring yours at three quarters now. The boss would do the same.";

const SHORT_POUR_KEY = "short-pour";

/** Her lines over a drink poured at `tier`, the admission among them until it has been seen (`lineShown`). */
function pourLines(tier: number, sober: boolean): string[] {
  return [...drinkLines(tier, sober), ...(tier >= WARN_TIER && !wasSaid(SHORT_POUR_KEY) ? [SHORT_POUR] : [])];
}

/**
 * A line of hers has come up in the box. The admission counts as made only now: a pour that knocks you out covers the box
 * before she gets to it.
 */
export function lineShown(line: string) {
  if (line === SHORT_POUR) firstTime(SHORT_POUR_KEY);
}

/**
 * The bartender's script. `greeting` is fixed when she starts talking; `tipsy` (the tier), `hangover`, `musicOn` and
 * `served` are read live, so the drink lines and the reply list follow the room. From `WARN_TIER` on she still pours (a
 * little short, and says so once), and the replies after a drink offer water first.
 */
export function bartenderScript({
  greeting,
  firstVisit = false,
  tipsy,
  hangover = false,
  sober = false,
  musicOn,
  projects,
  served,
}: {
  greeting: string;
  /** No visit before this one: her first lines point at the menu, the bottles and the board (roadmap phase 11b). */
  firstVisit?: boolean;
  tipsy: number;
  /** The minute after a blackout: she talks softly. */
  hangover?: boolean;
  /** Sober mode: no blackout to warn of. */
  sober?: boolean;
  musicOn: boolean;
  /** Every project on the menu; each gets its order nodes. */
  projects: readonly Project[];
  /** The project glass on the counter, if any (its signature effect is announced when it is drunk). */
  served?: Project | null;
}): DialogScript {
  const water: DialogChoice = { label: "Water, please", action: "water", to: "water" };
  // The root: projects, skills, about and contacts are always one reply away (roadmap phase 11).
  const main: DialogChoice[] = [
    { label: "What's on the menu?", to: "menu" },
    { label: "What do you pour?", to: "pour" },
    { label: "Who are you?", to: "who" },
    { label: "Who owns this place?", to: "owner" },
    { label: "How do I reach the owner?", to: "reach" },
    ...(musicOn ? [] : [{ label: "Put some music on", to: "music" }]),
    // water also ends a hangover, which can outlast the drink
    ...(tipsy > 0 || hangover ? [water] : []),
    { label: "Just a drink", action: "drink", to: "drink" },
  ];
  const afterDrink: DialogChoice[] = [
    ...(tipsy >= WARN_TIER ? [water] : []),
    { label: "Another one", action: "drink", to: "drink" },
    { label: "Last call?", to: "lastcall" },
    { label: "Got any games?", action: "arcade", to: ARCADE.corner },
    { label: "Something else", to: MORE },
  ];
  const nodes: DialogNode[] = [
    {
      id: START,
      lines: [
        greeting,
        `I'm ${bartender.name}. I pour, the boss writes the recipes.`,
        ...(firstVisit
          ? [
              "First time? The menu on the counter is the boss's projects, one drink each.",
              "The bottles behind me are what the boss works with, strongest on top. The chalkboard has the house signatures.",
              "Point at anything that catches your eye.",
            ]
          : ["Look around. Everything behind me is on the menu."]),
      ],
      choices: main,
    },
    { id: MORE, lines: [hangover ? "*softly* Anything else? No hurry." : "Anything else?"], choices: main },
    {
      id: "who",
      // about her; the owner's facts live in "owner"
      lines: [
        `${bartender.name}. I've worked this counter since the first neon went up.`,
        "Best part of the job: rain on the window and somebody asking what's in the glass.",
        "Worst part: regulars explaining my own shelves to me.",
      ],
      choices: [
        { label: "Who owns this place?", to: "owner" },
        { label: "What do you pour?", to: "pour" },
        { label: "Something else", to: MORE },
      ],
    },
    {
      // the "about" path: one reply from the root, and on to the menu, the shelves and the card
      id: "owner",
      lines: [
        `${profile.handle}. ${profile.name} on paper. Owner, founder, and the one who writes every recipe here.`,
        `${profile.role}. On GitHub since ${profile.since}, and it shows in the bottles.`,
        "C# and .NET mostly, C++ when something has to go fast or deep. Every drink on the menu is one of the boss's projects.",
      ],
      choices: [
        { label: "What's on the menu?", to: "menu" },
        { label: "What's on the shelves?", to: "pour" },
        { label: "Take a card", action: "contacts", to: MORE },
        { label: "GitHub", action: "github", to: MORE },
        { label: "Something else", to: MORE },
      ],
    },
    {
      id: "menu",
      lines: [
        "Small, fast native things. Apps that start before you finish clicking, binaries you can mail on a floppy.",
        "Every drink is one of the boss's projects. The menu's on the counter, the house signatures stand on the lit shelf.",
        "Order anything and I'll tell you what's in it.",
      ],
      choices: [
        { label: "Open the menu", action: "projects", to: MORE },
        { label: "What's the house special?", action: "board", to: MORE },
        { label: "Something else", to: MORE },
      ],
    },
    {
      id: "pour",
      lines: [
        "Everything on the shelves behind me. Every bottle is something the boss works with.",
        "The stronger it is, the deeper it goes. Top shelf is the hard stuff. Pick one and I'll pour you the story.",
        "After hours the boss messes with cryptography and chat bots. The tools on the counter are the boss's too; I just keep them clean.",
      ],
      choices: [
        { label: "Show me the shelves", action: "skills", to: MORE },
        { label: "Later", to: MORE },
      ],
    },
    {
      id: "reach",
      lines: [`The boss's cards are on the counter, take one. Or try GitHub: ${profile.handle} is there more than here.`],
      choices: [
        { label: "Take a card", action: "contacts", to: MORE },
        { label: "GitHub", action: "github", to: MORE },
        { label: "Something else", to: MORE },
      ],
    },
    { id: "music", lines: ["Jukebox takes no coins tonight."], action: "music", next: MORE },
    // the drink is poured by the reply that leads here, so the line is picked at the level before it
    { id: "drink", lines: () => [...pourLines(tipsy, sober), "Last call's coming, by the way."], choices: afterDrink, pose: "laugh" },
    { id: "water", lines: ["Here. Water's always on the house. Drink all of it."], next: MORE },
    {
      id: REMARK.backIn,
      // only ever said at the start of a hangover
      lines: ["*softly* There you are. Slept it off out in the rain, did you?", "Sit down, easy. Water first. I'll keep my voice down."],
      next: MORE,
    },
    // the arcade corner, left of the bar
    {
      id: ARCADE.corner,
      lines: ["The corner past the arch. Two cabinets, a sofa, a vending machine. One of the cabinets even works."],
      choices: [
        { label: "Play Memory Leak", to: ARCADE.leak },
        { label: "Something else", to: MORE },
      ],
    },
    {
      id: ARCADE.leak,
      // the cabinet only gets her talking: the game starts from the reply
      lines: [
        "Memory Leak. It eats a year of commits and never frees a byte. High score's on the wall of shame.",
        "Steer it round the graph. The walls and your own tail are a segfault.",
      ],
      choices: [
        { label: "Play", action: "game", to: MORE },
        { label: "Not now", to: MORE },
      ],
    },
    { id: ARCADE.merge, lines: ["Merge Conflict. Out of order till somebody resolves it. Don't look at me."], next: MORE },
    {
      id: ARCADE.vending,
      lines: ["Soda and cold brew, for the ones pacing themselves. No booze in that one, I checked."],
      choices: [
        { label: "Grab a soda", action: "water", to: ARCADE.soda },
        { label: "Something else", to: MORE },
      ],
    },
    { id: ARCADE.soda, lines: ["Good call. Sugar and fizz, zero proof."], next: MORE },
    // sitting a minute works like a glass of water (the sofa's hotspot calls `water()` itself)
    { id: ARCADE.sofa, lines: ["Sit a while. The leather's cold and the room stops spinning. Boots off the cushions."], next: MORE },
    { id: ARCADE.robot, lines: ["Mech poster. A regular brought it; swears the game had the best soundtrack to code to."], next: MORE },
    { id: ARCADE.city, lines: ["The city from the river. Looks better on paper than out in the rain."], next: MORE },
    { id: ARCADE.martini, lines: ["Our own poster. I drew the olive."], next: MORE },
    { id: ARCADE.night, lines: ["Same skyline, later at night. The lights stay on because nobody ships on time."], next: MORE },
    { id: ARCADE.music, lines: ["Records and notes. The jukebox's fan club."], next: MORE },
    { id: ARCADE.figurine, lines: ["The little mech guards the shelf. Touch it and it files a bug report."], next: MORE },
    { id: ARCADE.handheld, lines: ["Still runs on two batteries and spite."], next: MORE },
    { id: ARCADE.cocktails, lines: ["Somebody left two drinks there and went to fight the high score. Not yours."], next: MORE },
    { id: ARCADE.cartridges, lines: ["Blow on them first. It never helped, but it's tradition."], next: MORE },
    { id: ARCADE.boxes, lines: ["Boxes only. The discs walked off years ago."], next: MORE },
    // the regulars in the corner: bar lore only, nothing a visitor needs lives here
    {
      id: ARCADE.juno,
      lines: ["That's Juno. Same end of the sofa, same pink drink, every night. Says she's waiting for someone. Three years now."],
      next: MORE,
    },
    {
      id: ARCADE.tam,
      lines: ["Tam. Plays one round of Memory Leak, loses, sulks at the rail for an hour. Then one more round."],
      next: MORE,
    },
    {
      id: "lastcall",
      lines: ["Six shots. One of them is spiked with a segfault. Feeling lucky?"],
      pose: "laugh",
      choices: [
        { label: "Line them up", action: "lastcall", to: MORE },
        { label: "Not tonight", to: MORE },
      ],
    },
    ...projects.flatMap((p): DialogNode[] => {
      const onTheBox: DialogChoice[] = [
        { label: "Drink it", action: "sip", to: "sipped" },
        { label: "Tell me more", to: storyNode(p.slug) },
        { label: "Open the project", action: "open", to: "served" },
        { label: "GitHub", action: "repo", to: "served" },
        { label: "Read the recipe", action: "card", to: "served" },
        { label: "Put it back", action: "putBack", to: MORE },
      ];
      return [
        {
          id: servedNode(p.slug),
          lines: () => [...(firstServe(p.slug) ? (p.pitch ?? [`${p.drink}. ${p.tagline}`]) : [`Your ${p.drink}.`]), drawStory(p.slug)],
          choices: onTheBox,
        },
        { id: storyNode(p.slug), lines: () => [drawStory(p.slug)], choices: onTheBox },
      ];
    }),
    ...skills.map((s) => ({
      id: skillNode(s.id),
      lines: [s.line ?? `${s.name}. ${s.abv}%: ${strength(s.abv).meaning}.`],
      choices: [
        { label: "Read the label", action: "label", to: "bottle" },
        { label: "Put it back", action: "shelve", to: MORE },
      ] satisfies DialogChoice[],
    })),
    {
      id: "bottle",
      lines: ["Take your time with it."],
      choices: [
        { label: "Read the label", action: "label", to: "bottle" },
        { label: "Put it back", action: "shelve", to: MORE },
      ],
    },
    ...barTools.map((t) => ({ id: toolNode(t.id), lines: [t.line], next: MORE })),
    {
      id: "served",
      lines: ["It's yours as long as you like."],
      choices: [
        { label: "Drink it", action: "sip", to: "sipped" },
        { label: "Read the recipe", action: "card", to: "served" },
        { label: "Put it back", action: "putBack", to: MORE },
      ],
    },
    {
      id: "sipped",
      lines: () => [...pourLines(tipsy, sober), effectOf(served?.effect)?.line ?? "I'll put a fresh one on the shelf."],
      next: MORE,
      pose: "laugh",
    },
    ...Object.keys(SHOWPIECES_ART)
      .filter((id) => !projects.some((p) => p.showpiece === id))
      .map((id) => ({
        id: decorNode(id),
        lines: [DECOR[id]?.line ?? `${decorName(id)}. Just for show; the boss's drinks are on the menu.`],
        choices: [
          { label: "What's on the menu?", to: "menu" },
          { label: "Something else", to: MORE },
        ] satisfies DialogChoice[],
      })),
    { id: REMARK.blindsDown, lines: ["Fine, no city tonight. Just us and the neon."], next: MORE },
    { id: REMARK.blindsUp, lines: ["There she is. Still raining."], next: MORE },
    { id: REMARK.blindsHalf, lines: ["Halfway. Just enough city to know it's still out there."], next: MORE },
    { id: REMARK.radioOn, lines: ["Jukebox takes no coins tonight. Turn the knobs if it's too loud."], next: MORE },
    { id: REMARK.radioOff, lines: ["Quiet's good too. You can hear the rain."], next: MORE },
    {
      id: REMARK.board,
      lines: ["House signatures up top. What people order most, under them."],
      next: MORE,
    },
  ];
  return Object.fromEntries(nodes.map((n) => [n.id, n]));
}

import { MAX_TIPSY, TIPSY_LINES } from "../bar/tipsy";
import type { Project } from "./projects";
import type { DialogChoice as Choice, DialogNode as Node, DialogScript as Script } from "../bar/VnDialog";

/** Things a reply can make happen outside the dialog. `BartenderDialog` wires them up. */
export type DialogAction =
  | "music"
  | "shelves"
  | "menu"
  | "github"
  | "drink"
  /** The glass on the counter: open its project, its repo, drink it, put it back on the shelf. */
  | "open"
  | "repo"
  | "sip"
  | "putBack";

export type DialogChoice = Choice<DialogAction>;
export type DialogNode = Node<DialogAction>;
export type DialogScript = Script<DialogAction>;

export const START = "start";
/** Where every branch comes back to: "Anything else?" and the main choices again. */
export const MORE = "more";

export type Greeting = {
  /** Local hour, 0..23. */
  hour: number;
  /** Visits before this one (localStorage `bar.visits`). */
  visits: number;
  /** Drinks in, from `useTipsy().level`. */
  tipsy: number;
};

/** The first line, picked by how the visitor walked in. */
export function greetingLine({ hour, visits, tipsy }: Greeting): string {
  if (tipsy > 0) return TIPSY_LINES[Math.min(tipsy, MAX_TIPSY)];
  if (visits > 0) return "Back again? Your stool's still warm.";
  if (hour < 6) return "Late one, huh? Grab a stool.";
  if (hour < 18) return "Bars don't really do daytime, but the door was open. Sit.";
  return "Evening. Rain's not letting up, huh? Grab a stool.";
}

/** The node a glass on the back bar leads to. */
export const projectNode = (slug: string) => `project:${slug}`;

/** Short remarks for the things in the room; `BarScene` hotspots jump to these. */
export const REMARK = {
  blindsDown: "blinds:down",
  blindsUp: "blinds:up",
  blindsHalf: "blinds:half",
  radioOn: "radio:on",
  radioOff: "radio:off",
  board: "board",
} as const;

/** What she says when you order another one at `level` drinks in. */
function drinkLines(level: number): string[] {
  if (level === 0) return ["One on the house. Careful, they're stronger than they look."];
  return [TIPSY_LINES[Math.min(level + 1, MAX_TIPSY)]];
}

/**
 * The bartender's script. `greeting` is fixed when she starts talking; `tipsy` and `musicOn` are read live, so the
 * drink line and the reply list follow the room.
 */
export function bartenderScript({
  greeting,
  tipsy,
  musicOn,
  projects,
  overflow,
}: {
  greeting: string;
  tipsy: number;
  musicOn: boolean;
  /** Projects on the back bar, each gets a node. */
  projects: readonly Project[];
  /** More projects than the display shelf holds: the rest are on the shelf below. */
  overflow: boolean;
}): DialogScript {
  const main: DialogChoice[] = [
    { label: "Who are you?", to: "who" },
    { label: "What do you build?", to: "build" },
    { label: "What's on tap?", to: "tap" },
    ...(musicOn ? [] : [{ label: "Put some music on", to: "music" }]),
    { label: "Just a drink", to: "drink" },
  ];
  const nodes: DialogNode[] = [
    {
      id: START,
      lines: [
        greeting,
        "I'm Alex. Nights I pour drinks here. Days I write software for Windows.",
        "Look around. Everything behind me is on the menu.",
      ],
      choices: main,
    },
    { id: MORE, lines: ["Anything else?"], choices: main },
    {
      id: "who",
      lines: [
        "Alex Semachkin, from Ukraine. Coding for Windows since before it was cool to hate it.",
        "C# and .NET mostly. C++ when something has to go fast or deep.",
      ],
      choices: [
        { label: "What else is on the menu?", action: "menu", to: MORE },
        { label: "Got a GitHub?", action: "github", to: MORE },
        { label: "Something else", to: MORE },
      ],
    },
    {
      id: "build",
      lines: [
        "Small, fast native things. Apps that start before you finish clicking, binaries you can mail on a floppy.",
        "Off shift I mess with cryptography and chat bots.",
      ],
      choices: [
        { label: "Show me", to: "tap" },
        { label: "Something else", to: MORE },
      ],
    },
    {
      id: "tap",
      lines: [
        "See the lit shelf behind me? Every glass on it is a project.",
        overflow ? "Pick one and I'll tell you what's in it. The rest are on the shelf downstairs." : "Pick one and I'll tell you what's in it.",
      ],
      choices: overflow
        ? [
            { label: "Show me the shelf downstairs", action: "shelves", to: MORE },
            { label: "Something else", to: MORE },
          ]
        : undefined,
      next: MORE,
    },
    { id: "music", lines: ["Jukebox takes no coins tonight."], action: "music", next: MORE },
    { id: "drink", lines: drinkLines(tipsy), action: "drink", next: MORE },
    ...projects.map((p) => ({
      id: projectNode(p.slug),
      lines: p.pitch ?? [`${p.drink}. ${p.tagline}`],
      choices: [
        { label: "Open the project", action: "open", to: "served" },
        { label: "GitHub", action: "repo", to: "served" },
        { label: "Drink it", action: "sip", to: "sipped" },
        { label: "Put it back", action: "putBack", to: MORE },
      ] satisfies DialogChoice[],
    })),
    {
      id: "served",
      lines: ["It's yours as long as you like."],
      choices: [
        { label: "Drink it", action: "sip", to: "sipped" },
        { label: "Put it back", action: "putBack", to: MORE },
      ],
    },
    { id: "sipped", lines: [...drinkLines(tipsy), "I'll put a fresh one on the shelf."], next: MORE },
    { id: REMARK.blindsDown, lines: ["Fine, no city tonight. Just us and the neon."], next: MORE },
    { id: REMARK.blindsUp, lines: ["There she is. Still raining."], next: MORE },
    { id: REMARK.blindsHalf, lines: ["Halfway. Just enough city to know it's still out there."], next: MORE },
    { id: REMARK.radioOn, lines: ["Jukebox takes no coins tonight. Turn the knobs if it's too loud."], next: MORE },
    { id: REMARK.radioOff, lines: ["Quiet's good too. You can hear the rain."], next: MORE },
    {
      id: REMARK.board,
      lines: ["Today's menu. Not drinks, the stuff I can do. Have a look."],
      choices: [
        { label: "Show me", action: "menu", to: MORE },
        { label: "Later", to: MORE },
      ],
    },
  ];
  return Object.fromEntries(nodes.map((n) => [n.id, n]));
}

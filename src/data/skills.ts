import type { BottleShape, BottleSpec } from "../bar/Bottle";
import type { Glass } from "../bar/Cocktail";
import { WARN_TIER } from "../bar/tipsy";
import { projects, type Project } from "./projects";

/*
 * The skills, as bottles on the cabinet shelves behind the bartender. Strength (ABV) is how fundamental a skill is:
 * beer for narrow libraries, wine for supporting tech, liqueur for frameworks, spirits for languages and runtimes, cask
 * strength for the foundations. The bottle's shape follows the strength, its label color the category.
 */

export type SkillId =
  | "csharp"
  | "dotnet"
  | "nativeaot"
  | "cpp"
  | "com"
  | "win32"
  | "wpf"
  | "avalonia"
  | "winforms"
  | "aspnetcore"
  | "blazor"
  | "rest"
  | "crypto"
  | "pqc"
  | "telegram"
  | "discord";

export type SkillCategory = "language" | "platform" | "framework" | "library" | "tool" | "domain";

export type Skill = {
  id: SkillId;
  name: string;
  category: SkillCategory;
  /** 4..70: how fundamental the skill is. 40 and up stand on the top shelf. */
  abv: number;
  /** What I did with it, printed on the label card. */
  note: string;
  /** What she says when she takes the bottle down; defaults to the name and what its strength means. */
  line?: string;
  /** The year the owner started with it; the card shows the years only when it is set. */
  since?: number;
  /** Look overrides: shape, liquid, label or cap color. */
  bottle?: Partial<BottleSpec>;
};

export const skills: Skill[] = [
  {
    id: "crypto", name: "Cryptography", category: "domain", abv: 66,
    note: "Applied cryptography off the clock: AES, hashing, key handling, and getting the boring details right.",
    line: "Cryptography. Absinthe: one wrong drop and the whole thing is poison.",
    bottle: { liquid: ["#86efac", "#15803d"] },
  },
  {
    id: "win32", name: "Win32", category: "platform", abv: 62,
    note: "The layer under every Windows UI: windows, messages, hooks, monitors. NeoDock talks to it directly.",
    line: "Win32. The oldest bottle on the shelf, and still the one everything else is made from.",
    bottle: { liquid: ["#7dd3fc", "#0369a1"] },
  },
  {
    id: "com", name: "COM shell extensions", category: "platform", abv: 58,
    note: "Shell extensions in C++: context menus and handlers that run inside Explorer itself.",
    bottle: { liquid: ["#fb923c", "#9a3412"] },
  },
  {
    id: "nativeaot", name: "NativeAOT", category: "platform", abv: 55,
    note: ".NET compiled ahead of time into one native binary: no runtime to install, instant start. NeoDock ships this way.",
    line: "NativeAOT. Distilled down to one binary. Starts before you finish clicking.",
    bottle: { liquid: ["#fde68a", "#d97706"] },
  },
  {
    id: "pqc", name: "Post-quantum crypto", category: "domain", abv: 55,
    note: "Reading up on the new post-quantum standards and trying them out.",
    line: "Post-quantum. Still in the lab flask. Ask me again in a few years.",
    bottle: { liquid: ["#a5f3fc", "#0e7490"] },
  },
  {
    id: "cpp", name: "C++", category: "language", abv: 45,
    note: "For when something has to go fast or deep: native code next to the .NET side.",
    bottle: { liquid: ["#fbbf24", "#b45309"] },
  },
  {
    id: "csharp", name: "C#", category: "language", abv: 42,
    note: "The owner's main language: desktop apps, tools and services. NeoDock is all C#.",
    line: "C#. The house spirit. The boss puts it in nearly everything.",
    bottle: { liquid: ["#d8b4fe", "#7e22ce"] },
  },
  {
    id: "dotnet", name: ".NET", category: "platform", abv: 40,
    note: "The runtime under most of what the owner builds, from WinForms tools to ASP.NET Core services.",
    bottle: { liquid: ["#c084fc", "#5b21b6"] },
  },
  {
    id: "aspnetcore", name: "ASP.NET Core", category: "framework", abv: 30,
    note: "Web backends and APIs on .NET.",
    bottle: { liquid: ["#c4b5fd", "#4c1d95"] },
  },
  {
    id: "wpf", name: "WPF", category: "framework", abv: 28,
    note: "XAML desktop UI for Windows apps.",
    bottle: { liquid: ["#93c5fd", "#1d4ed8"] },
  },
  {
    id: "avalonia", name: "Avalonia", category: "framework", abv: 26,
    note: "Cross-platform XAML UI. NeoDock's dock is drawn with it.",
    bottle: { liquid: ["#f9a8d4", "#be185d"] },
  },
  {
    id: "winforms", name: "WinForms", category: "framework", abv: 22,
    note: "The classic: quick Windows tools and utilities.",
    line: "WinForms. Vermouth: old-fashioned, but half the classics need it.",
    bottle: { liquid: ["#fca5a5", "#991b1b"] },
  },
  {
    id: "blazor", name: "Blazor", category: "framework", abv: 14,
    note: "Web UI in C# instead of JavaScript.",
    bottle: { liquid: ["#e9d5ff", "#7e22ce"] },
  },
  {
    id: "rest", name: "REST APIs", category: "domain", abv: 12,
    note: "HTTP APIs, to build and to talk to.",
    bottle: { liquid: ["#fef3c7", "#ca8a04"] },
  },
  {
    id: "telegram", name: "Telegram bots", category: "library", abv: 5,
    note: "Chat bots for Telegram.",
    bottle: { liquid: ["#7dd3fc", "#0284c7"] },
  },
  {
    id: "discord", name: "Discord bots", category: "library", abv: 5,
    note: "Chat bots for Discord.",
    bottle: { liquid: ["#a5b4fc", "#4338ca"] },
  },
];

const byId = new Map(skills.map((s) => [s.id, s]));
export const skillById = (id: string): Skill | undefined => byId.get(id as SkillId);

/** What a strength means: the drink it pours like and the kind of skill. */
export function strength(abv: number): { drink: string; meaning: string } {
  if (abv < 10) return { drink: "beer", meaning: "a narrow library or SDK" };
  if (abv < 18) return { drink: "wine", meaning: "supporting tech" };
  if (abv < 35) return { drink: "liqueur", meaning: "a framework" };
  if (abv < 50) return { drink: "spirit", meaning: "a language or runtime" };
  return { drink: "cask strength", meaning: "a foundation: everything else stands on it" };
}

/** A strength in plain words, for the quick read (`src/cv/`): the top shelf is core, frameworks and up strong. */
export function skillLevel(abv: number): "core" | "strong" | "working" {
  return abv >= 40 ? "core" : abv >= 18 ? "strong" : "working";
}

/** The categories' headings in plain words, in reading order. */
export const CATEGORY_TITLE: Record<SkillCategory, string> = {
  language: "Languages",
  platform: "Platforms",
  framework: "Frameworks",
  domain: "Areas",
  library: "Libraries",
  tool: "Tools",
};

/** The skills by category (`CATEGORY_TITLE` order), each group strongest first; empty groups left out. */
export const skillGroups = () =>
  (Object.keys(CATEGORY_TITLE) as SkillCategory[])
    .map((category) => ({ category, title: CATEGORY_TITLE[category], list: skills.filter((s) => s.category === category).sort((a, b) => b.abv - a.abv) }))
    .filter((g) => g.list.length);

/** The strength scale, weakest first, for the legend. */
export const STRENGTHS = [5, 12, 25, 42, 60].map((abv) => ({ abv, ...strength(abv) }));

/** The bottle shape of a strength: a beer, a wine, a liqueur, a spirit; cask strength takes turns between three. */
const CASK: BottleShape[] = ["absinthe", "whisky", "decanter"];
function shapeOf(s: Skill): BottleShape {
  if (s.abv < 10) return "beer";
  if (s.abv < 18) return "wine";
  if (s.abv < 35) return "liqueur";
  if (s.abv < 50) return "spirit";
  return CASK[skills.filter((o) => o.abv >= 50).indexOf(s) % CASK.length];
}

export const LABEL_COLOR: Record<SkillCategory, string> = {
  language: "#ff5fb8",
  platform: "#c084fc",
  framework: "#fbbf24",
  library: "#22d3ee",
  tool: "#e9dcff",
  domain: "#4ade80",
};

const specs = new Map<SkillId, BottleSpec>();
/** The bottle a skill is poured from: shape and cap by strength, label by category, overrides from `skill.bottle`. */
export function bottleOf(s: Skill): BottleSpec {
  let spec = specs.get(s.id);
  if (!spec) {
    spec = {
      shape: shapeOf(s),
      liquid: ["#fbbf24", "#b45309"],
      label: LABEL_COLOR[s.category],
      cap: s.abv >= 50 ? "#7a3a1c" : s.abv >= 35 ? "#3a3048" : s.abv >= 18 ? "#9d1d5a" : s.abv >= 10 ? "#5a1a3a" : "#c8a040",
      seed: s.id,
      // bottles of one shape take turns through its silhouettes, so no two neighbours look alike
      variant: skills.filter((o) => shapeOf(o) === shapeOf(s)).indexOf(s),
      ...s.bottle,
    };
    specs.set(s.id, spec);
  }
  return spec;
}

/** The two bottle shelves of the cabinet, top first: 40% and up on top, strongest first, then by category. */
export const shelves: [Skill[], Skill[]] = (() => {
  const order: SkillCategory[] = ["language", "platform", "framework", "domain", "library", "tool"];
  const sorted = [...skills].sort((a, b) => b.abv - a.abv || order.indexOf(a.category) - order.indexOf(b.category));
  return [sorted.filter((s) => s.abv >= 40), sorted.filter((s) => s.abv < 40)];
})();

/** The projects (cocktails) a skill goes into. */
export const projectsWith = (id: SkillId) => projects.filter((p) => p.ingredients.includes(id));

/**
 * A cocktail's strength: the mean of its ingredients' ABVs, the base (the first ingredient) counted twice. Shown in the
 * menu and on the plates; drives how hard a drink hits (roadmap phase 08).
 */
export function cocktailAbv(p: Project): number {
  let sum = 0;
  let parts = 0;
  p.ingredients.forEach((id, i) => {
    const s = byId.get(id);
    if (!s) return;
    const w = i === 0 ? 2 : 1;
    sum += s.abv * w;
    parts += w;
  });
  return parts ? Math.round(sum / parts) : 0;
}

/**
 * How much a drink raises the visitor's level (`tipsy.tsx` `bac`): its strength times how much the glass holds, so a
 * stronger cocktail hits harder and a shot less than a full glass.
 */
export function dose(abv: number, glass: Glass = "martini"): number {
  return (abv / 100) * (glass === "shot" ? 0.35 : 0.6);
}
/** What she pours of a `dose` at your `tier`: three quarters from `WARN_TIER` on. The shot game's shots stay full. */
export const poured = (dose: number, tier: number) => (tier >= WARN_TIER ? dose * 0.75 : dose);
/** "Just a drink": the house pour. */
export const HOUSE_POUR = dose(30, "rocks");
/** One shot of the last call roulette. */
export const SHOT = dose(40, "shot");
/** A project's cocktail. */
export const projectDose = (p: Project) => dose(cocktailAbv(p), "glass" in p.cocktail ? p.cocktail.glass : "martini");

/** Dev tools are not bottles: they are the bar tools on the counter. */
export type BarToolKind = "shaker" | "spoon" | "jigger" | "strainer" | "tipjar" | "bucket";
export type BarTool = { id: string; name: string; tool: BarToolKind; line: string };

export const barTools: BarTool[] = [
  { id: "visualstudio", name: "Visual Studio", tool: "shaker", line: "Visual Studio. The big shaker: anything heavy gets mixed in there." },
  { id: "vscode", name: "VS Code", tool: "spoon", line: "VS Code. The bar spoon: light, quick, always within reach." },
  { id: "git", name: "Git", tool: "jigger", line: "Git. The jigger: every pour measured, every change on record." },
  { id: "githubactions", name: "GitHub Actions", tool: "strainer", line: "GitHub Actions. The strainer: nothing reaches the glass until the checks pass." },
  { id: "github", name: "GitHub", tool: "tipjar", line: "GitHub. The tip jar. Stars are welcome." },
  { id: "windows", name: "Windows", tool: "bucket", line: "Windows. The ice bucket: it goes into everything served here." },
];

/** What a bar tool is, for its tag and the panel. */
export const TOOL_NAMES: Record<BarToolKind, string> = {
  shaker: "shaker",
  spoon: "bar spoon",
  jigger: "jigger",
  strainer: "strainer",
  tipjar: "tip jar",
  bucket: "ice bucket",
};

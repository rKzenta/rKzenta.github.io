import type { CocktailSpec } from "../bar/Cocktail";
import type { SkillId } from "./skills";

export type Project = {
  slug: string;
  /** Project name, written on the shelf label. */
  name: string;
  /** The drink this project is served as. */
  drink: string;
  tagline: string;
  /** What the bartender says when she serves it; defaults to the drink and the tagline. */
  pitch?: string[];
  description: string;
  /** Project page; falls back to the repository. */
  url?: string;
  repo: string;
  /** Show a "Latest release" button (GitHub releases of the repo). */
  releases?: boolean;
  /** The skill bottles it is made from (`skills.ts` ids), shown as the recipe's ingredients. */
  ingredients: SkillId[];
  /** Short tags, shown as the drink's flavor. */
  flavor: string[];
  /** Procedural pixel cocktail, or a generated image in public/art/cocktails/. */
  cocktail: CocktailSpec | { art: string };
};

/*
 * The back bar. To put a new project on the shelves, add an entry here and push:
 * pick a glass (martini, coupe, rocks, highball, flute, shot), two liquid colors and a garnish.
 */
export const projects: Project[] = [
  {
    slug: "neodock",
    name: "NeoDock",
    drink: "Dock Flight",
    tagline: "A fast, lightweight dock launcher for Windows.",
    pitch: [
      "Dock Flight. My best seller.",
      "A dock launcher for Windows: one native binary, starts before you let go of the mouse. Docks on any edge of any monitor.",
    ],
    description:
      "Docks on any edge of any monitor, hover magnification, drag and drop, built-in updates. " +
      "One NativeAOT executable: no .NET runtime to install, starts instantly.",
    url: "https://rkzenta.github.io/NeoDock/",
    repo: "https://github.com/rKzenta/NeoDock",
    releases: true,
    ingredients: ["csharp", "nativeaot", "avalonia", "win32"],
    flavor: ["light", "instant", "neon"],
    cocktail: { glass: "martini", liquid: ["#ff5fb8", "#c2185b"], garnish: "cherry" },
  },
];

/** Minimum dusty bottles in the empty shelf slots, so the bar never looks bare; the last shelf is filled up. */
export const dustyBottles = 7;

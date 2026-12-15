import type { BottleSpec } from "../bar/Bottle";
import type { CocktailSpec } from "../bar/Cocktail";
import type { EffectId } from "../bar/effects";
import type { SkillId } from "./skills";

export type Project = {
  slug: string;
  /** Project name, written on the shelf label. */
  name: string;
  /** The drink this project is served as. */
  drink: string;
  tagline: string;
  /** What the bartender says when she serves it (the owner's drink, in her words); defaults to the drink and the tagline. */
  pitch?: string[];
  description: string;
  /** Project page; falls back to the repository. */
  url?: string;
  repo: string;
  /** Show a "Latest release" button (GitHub releases of the repo). */
  releases?: boolean;
  /** The skill bottles it is made from (`skills.ts` ids), base first; shown as the recipe's ingredients. */
  ingredients: SkillId[];
  /** A house signature: a decanter on the lit display shelf and a line on the chalkboard (up to the shelf's slots). */
  pinned?: boolean;
  /** Look overrides for the signature decanter (shape `carafe` or `crystal`, liquid, label, cap). */
  decanter?: Partial<BottleSpec>;
  /**
   * A signature's show cocktail on the display shelf (an id of `SHOWPIECES_ART`, `tools/art/sprites.json`): it stays
   * on the shelf when ordered; without one the signature stands there as a decanter.
   */
  showpiece?: string;
  /** Lore she tells when she serves it ("rumor has it..."), mixed with the generic lines of `stories.ts`. */
  stories?: string[];
  /** A signature effect (`bar/effects.ts`) that plays over the scene for a while once the drink is drunk. */
  effect?: EffectId;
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
      "Dock Flight. The boss's recipe, and the house best seller.",
      "A dock launcher for Windows: one native binary, starts before you let go of the mouse. Docks on any edge of any monitor.",
    ],
    description:
      "Docks on any edge of any monitor, hover magnification, drag and drop, built-in updates. " +
      "One NativeAOT executable: no .NET runtime to install, starts instantly.",
    url: "https://rkzenta.github.io/NeoDock/",
    repo: "https://github.com/rKzenta/NeoDock",
    releases: true,
    ingredients: ["csharp", "nativeaot", "avalonia", "win32"],
    pinned: true,
    decanter: { shape: "crystal" },
    showpiece: "signature",
    stories: [
      "Rumor has it the boss couldn't stand waiting for a dock to load. So rKzenta mixed one that doesn't.",
      "The first batch came out a hundred megabytes. It got boiled down until it fit in one small binary.",
      "Regulars put it on whichever edge of the screen they like. Some put it on two monitors at once.",
      "No runtime in it. Nothing to install, nothing to update by hand. It updates itself while you're not looking.",
    ],
    effect: "dock-flight",
    flavor: ["light", "instant", "neon"],
    cocktail: { glass: "martini", liquid: ["#ff5fb8", "#c2185b"], garnish: "cherry" },
  },
];

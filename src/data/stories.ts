import type { Glass } from "../bar/Cocktail";
import { projects, type Project } from "./projects";
import { cocktailAbv } from "./skills";

/*
 * What she says over a served drink, in her voice (the owner's recipes, the bar's lore, never "I made"): the project's own lore (`Project.stories`) mixed with generic lines that fit its
 * glass or strength. Lines come out of a shuffle bag kept in sessionStorage, so none repeats before the pool is spent.
 */

type OrderLine = {
  line: string;
  /** Only for drinks in this glass. */
  glass?: Glass;
  /** Only for drinks at least / at most this strong (`cocktailAbv`). */
  minAbv?: number;
  maxAbv?: number;
};

/** The generic pool. `{drink}` and `{name}` are filled in. */
export const orderLines: OrderLine[] = [
  { line: "Funny thing about {drink}: everyone orders it for the looks and stays for what's in it." },
  { line: "I've poured {drink} for people who swore they only drink water. They came back." },
  { line: "Somebody once asked the boss what's in {name}. The answer was: nights. A lot of nights." },
  { line: "Every bottle in that glass came off the boss's own shelves. No mixers from the store." },
  { line: "Don't ask how many times the boss remade this one before it tasted right. The bin out back knows." },
  { line: "rKzenta came up with {drink}. I just make sure it's cold." },
  { line: "{drink} got its name at three in the morning. Most good things here did." },
  { line: "A martini glass: you hold it by the stem so your hands don't warm it. Same with good code.", glass: "martini" },
  { line: "Served in a coupe, like in the old days. Some things don't need changing.", glass: "coupe" },
  { line: "On the rocks. The ice is the slow part, everything else is quick.", glass: "rocks" },
  { line: "Careful, it's stronger than it looks. The base is the hard stuff from the top shelf.", minAbv: 40 },
  { line: "Light one. Good for a long night, you can have a few.", maxAbv: 25 },
];

const KEY = "bar.stories";
type Bag = { order: number[]; pos: number; served?: boolean };
type Bags = Record<string, Bag>;

function load(): Bags {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Bags | null;
    return stored && typeof stored === "object" ? stored : {};
  } catch {
    return {};
  }
}
/** Kept in memory too, for when storage is blocked. */
let bags: Bags | null = null;
function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(bags));
  } catch {
    // storage blocked: the bag lives as long as the page
  }
}

/** Every line that can be said over `p`, placeholders filled. */
function pool(p: Project): string[] {
  const abv = cocktailAbv(p);
  const glass = "art" in p.cocktail ? undefined : p.cocktail.glass;
  const generic = orderLines.filter(
    (l) => (!l.glass || l.glass === glass) && (l.minAbv === undefined || abv >= l.minAbv) && (l.maxAbv === undefined || abv <= l.maxAbv),
  );
  return [...(p.stories ?? []), ...generic.map((l) => l.line)].map((l) => l.replaceAll("{drink}", p.drink).replaceAll("{name}", p.name));
}

function shuffled(n: number, avoidFirst?: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // the next round doesn't start with the line the last one ended on
  if (n > 1 && a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

/** The next story line for a project's drink; the bag refills, reshuffled, once every line was told. */
export function drawStory(slug: string): string {
  const p = projects.find((x) => x.slug === slug);
  if (!p) return "";
  const lines = pool(p);
  if (!lines.length) return p.tagline;
  bags ??= load();
  let bag = bags[slug];
  if (!bag || bag.order.length !== lines.length || bag.pos >= bag.order.length) {
    const last = bag && bag.order.length === lines.length ? bag.order[bag.order.length - 1] : undefined;
    bag = { order: shuffled(lines.length, last), pos: 0, served: bag?.served };
  }
  const line = lines[bag.order[bag.pos]];
  bags[slug] = { ...bag, pos: bag.pos + 1 };
  save();
  return line;
}

/** Whether `key` has had its first time this session (`firstTime`), without marking it. */
export function wasSaid(key: string): boolean {
  bags ??= load();
  return !!bags[key]?.served;
}

/** True the first time `key` comes up this session (something she says only once); marks it. */
export function firstTime(key: string): boolean {
  if (wasSaid(key)) return false;
  bags ??= load();
  const bag = bags[key];
  bags[key] = { order: bag?.order ?? [], pos: bag?.pos ?? 0, served: true };
  save();
  return true;
}

/** True the first time a project's drink is served this session (she gives her pitch only then); marks it served. */
export const firstServe = (slug: string) => firstTime(slug);

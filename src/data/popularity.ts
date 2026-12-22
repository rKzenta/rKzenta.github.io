import { projects, type Project } from "./projects";
import stats from "./projects.stats.json";
import { cocktailAbv, skillById } from "./skills";

/*
 * How popular each drink is: its GitHub numbers, fetched at build time (`tools/stats.ts`), plus what this visitor has
 * ordered here (localStorage). A static site has no orders of its own, so downloads are the orders and stars the tips.
 */

export type RepoStats = { stars: number; downloads: number; createdAt: string; pushedAt: string };
const repos = stats.repos as Record<string, RepoStats | undefined>;
export const statsOf = (slug: string): RepoStats | undefined => repos[slug];

const ORDERS = "bar.orders";
/** How many of each drink this visitor ordered, on any visit. */
export function localOrders(): Record<string, number> {
  try {
    const stored = JSON.parse(localStorage.getItem(ORDERS) ?? "{}") as Record<string, number> | null;
    return stored && typeof stored === "object" ? stored : {};
  } catch {
    return {};
  }
}
export function countOrder(slug: string) {
  const all = localOrders();
  all[slug] = (all[slug] ?? 0) + 1;
  try {
    localStorage.setItem(ORDERS, JSON.stringify(all));
  } catch {
    // storage blocked: the count isn't kept
  }
}

/** A star weighs as much as this many downloads. */
const STAR = 20;
export const score = (p: Project) => {
  const s = statsOf(p.slug);
  return s ? s.downloads + STAR * s.stars : 0;
};

export type SortMode = "popular" | "newest" | "ingredient";
export const SORT_MODES: { mode: SortMode; label: string }[] = [
  { mode: "popular", label: "popular" },
  { mode: "newest", label: "newest" },
  { mode: "ingredient", label: "by base" },
];

const index = (p: Project) => projects.indexOf(p);
const created = (p: Project) => Date.parse(statsOf(p.slug)?.createdAt ?? "") || 0;
const base = (p: Project) => skillById(p.ingredients[0] ?? "");

/** The drinks in menu order. `ingredient` groups them under their base spirit, strongest base first. */
export function sortProjects(mode: SortMode, orders = localOrders()): Project[] {
  const list = [...projects];
  if (mode === "popular") return list.sort((a, b) => score(b) - score(a) || (orders[b.slug] ?? 0) - (orders[a.slug] ?? 0) || index(a) - index(b));
  if (mode === "newest") return list.sort((a, b) => created(b) - created(a) || index(a) - index(b));
  return list.sort(
    (a, b) => (base(b)?.abv ?? 0) - (base(a)?.abv ?? 0) || (base(a)?.name ?? "").localeCompare(base(b)?.name ?? "") || cocktailAbv(b) - cocktailAbv(a),
  );
}

/** The house signatures: the pinned projects, as many as the display shelf holds. */
export const signatures = (slots: number) => projects.filter((p) => p.pinned).slice(0, slots);

/** The most ordered drinks, up to three; none when there is only one drink (a ranking of one says nothing). */
export const topOrdered = (): Project[] => (projects.length < 2 ? [] : sortProjects("popular").slice(0, 3));

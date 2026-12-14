/** Local high scores per game: the top 5 in localStorage `bar.arcade.<game>`, each with 3-letter initials. */
export type HighScore = { name: string; score: number };

export const TOP = 5;
const key = (game: string) => `bar.arcade.${game}`;

export function loadScores(game: string): HighScore[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key(game)) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s): s is HighScore => typeof s?.name === "string" && typeof s?.score === "number")
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP);
  } catch {
    return [];
  }
}

/** Whether `score` makes the table (a zero never does). */
export function qualifies(game: string, score: number) {
  if (score <= 0) return false;
  const list = loadScores(game);
  return list.length < TOP || score > list[list.length - 1].score;
}

/** Adds a score, keeps the top 5 and returns the new table. */
export function addScore(game: string, name: string, score: number): HighScore[] {
  const list = [...loadScores(game), { name: name.slice(0, 3).toUpperCase(), score }]
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP);
  try {
    localStorage.setItem(key(game), JSON.stringify(list));
  } catch {
    // private mode or full storage: the table just doesn't persist
  }
  return list;
}

import type { GameModule } from "./useGameLoop";

/** One arcade cabinet: its game is loaded only when someone plays it. */
export type GameEntry = { id: string; name: string; blurb: string; load: () => Promise<GameModule> };

export const GAMES: GameEntry[] = [
  {
    id: "memory-leak",
    name: "Memory Leak",
    blurb: "Eat the contribution graph. Every lit day you allocate grows you, and nothing is ever freed.",
    load: () => import("./games/memoryLeak"),
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);

/*
 * Memory Leak: a snake that eats its way through rKzenta's GitHub contribution calendar. The year is laid out as
 * GitHub draws it (weeks are columns, days rows, Sunday on top), in two bands of weeks; every lit day is an allocation:
 * eating one scores its level and grows the snake by as many cells, and nothing is ever freed. Walls and your own
 * tail are a SEGFAULT. Eat the whole year and the heap is exhausted: the next round runs faster.
 */
import contributions from "../../../data/contributions.json";
import { drawSmall, drawText, smallWidth, textWidth } from "../../pixelFont";
import { seeded } from "../../random";
import type { Direction, Game, GameInput } from "../useGameLoop";

const COLS = 40;
const ROWS = 26;
const CELL = 4;
const TOP = 16; // the HUD strip above the field
const START_LEN = 4;
const START = { x: 4, y: 12, dir: "right" as Direction };
// the two bands of weeks (rows 3..9 and 15..21), centered; the snake starts in the gap between them
const BAND_ROWS = [3, 15];

// GitHub's dark-mode greens, level 0..4, and the rest of the screen
const LEVEL = ["#14231a", "#0e4429", "#006d32", "#26a641", "#39d353"];
const WALL = "#1c3826";
const HUD_DIM = "#5f9c72";
const HUD = "#9dffb8";
const HEAD = "#ffd6ec";
const BODY = ["#ff5fb8", "#d9449a"];
const DEAD = "#6b5a66";

const STEP: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

type Day = [string, number];

/** A believable year when there's no data: quiet weekends, busy streaks. */
function fakeYear(): Day[] {
  const rng = seeded(2026);
  const end = Date.UTC(2026, 11, 14);
  const days: Day[] = [];
  let streak = 0;
  for (let i = 365; i >= 0; i--) {
    const t = new Date(end - i * 86400000);
    const weekend = t.getUTCDay() === 0 || t.getUTCDay() === 6;
    if (streak > 0) streak--;
    else if (rng.next() < 0.06) streak = rng.int(3, 12);
    const busy = streak > 0 ? 0.85 : weekend ? 0.12 : 0.3;
    const level = rng.next() < busy ? rng.pick([1, 1, 2, 2, 3, 4]) : 0;
    days.push([t.toISOString().slice(0, 10), level]);
  }
  return days;
}

const real = (contributions as unknown as { days?: Day[] }).days ?? [];
const year: Day[] = real.length ? real.slice(-371) : fakeYear();

/** Lays the year out on the field: one level per cell, -1 where no day is. */
function layout(days: Day[]) {
  const grid = new Int8Array(COLS * ROWS).fill(-1);
  const first = new Date(`${days[0][0]}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((first + days.length) / 7);
  const bandA = Math.ceil(weeks / 2);
  days.forEach(([, level], i) => {
    const week = Math.floor((first + i) / 7);
    const row = (first + i) % 7;
    const band = week < bandA ? 0 : 1;
    const span = band ? weeks - bandA : bandA;
    const x = Math.floor((COLS - span) / 2) + week - (band ? bandA : 0);
    grid[(BAND_ROWS[band] + row) * COLS + x] = level;
  });
  return grid;
}

const monthLabel = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

export function create(ctx: CanvasRenderingContext2D, input: GameInput, onEnd: (score: number) => void): Game {
  let state: "title" | "play" | "exhausted" | "dying" | "over" = "title";
  let grid = layout(year);
  const lit = (g: Int8Array) => g.reduce((n, l) => n + (l > 0 ? 1 : 0), 0);
  let allocs = lit(grid);
  let left = allocs;
  let snake: number[] = []; // cell indices, head last
  let body = new Uint8Array(COLS * ROWS);
  let dir: Direction = START.dir;
  let queue: Direction[] = [];
  let grow = 0;
  let score = 0;
  let round = 1;
  let clock = 0; // ticks since the last move
  let timer = 0; // ticks in the current state
  let tick = 0;

  const interval = () => Math.max(2, Math.max(3, 9 - Math.floor(snake.length / 12)) - (round - 1));

  function reset(newGame: boolean) {
    if (newGame) {
      score = 0;
      round = 1;
    }
    grid = layout(year);
    allocs = left = lit(grid);
    body = new Uint8Array(COLS * ROWS);
    snake = [];
    for (let i = START_LEN - 1; i >= 0; i--) {
      const c = START.y * COLS + START.x - i;
      snake.push(c);
      body[c] = 1;
    }
    dir = START.dir;
    queue = [];
    grow = 0;
    clock = 0;
  }
  reset(true);

  function die() {
    state = "dying";
    timer = 0;
  }

  function move() {
    const turn = queue.shift();
    if (turn) dir = turn;
    const head = snake[snake.length - 1];
    const [dx, dy] = STEP[dir];
    const x = (head % COLS) + dx;
    const y = Math.floor(head / COLS) + dy;
    if (x < 1 || y < 1 || x > COLS - 2 || y > ROWS - 2) return die();
    const next = y * COLS + x;
    if (grow > 0) grow--;
    else body[snake.shift()!] = 0;
    if (body[next]) return die();
    snake.push(next);
    body[next] = 1;
    const level = grid[next];
    if (level > 0) {
      score += level * round;
      grow += level;
      grid[next] = 0;
      if (--left === 0) {
        state = "exhausted";
        timer = 0;
      }
    }
  }

  function update() {
    tick++;
    timer++;
    if (state === "title") {
      if (input.pressed("a") || input.events.some((b) => b !== "pause")) {
        reset(true);
        state = "play";
        const d = input.events.find((b): b is Direction => b in STEP);
        if (d && d !== OPPOSITE[dir]) queue.push(d);
      }
      return;
    }
    if (state === "play") {
      for (const b of input.events) {
        if (!(b in STEP)) continue;
        const d = b as Direction;
        const last = queue.at(-1) ?? dir;
        if (d !== last && d !== OPPOSITE[last] && queue.length < 3) queue.push(d);
      }
      if (++clock >= interval()) {
        clock = 0;
        move();
      }
      return;
    }
    if (state === "exhausted" && timer > 120) {
      round++;
      reset(false);
      state = "play";
    }
    if (state === "dying" && timer > 100) {
      state = "over";
      onEnd(score);
    }
  }

  const cell = (c: number) => [(c % COLS) * CELL, TOP + Math.floor(c / COLS) * CELL] as const;

  function drawField() {
    // the walls: the outer ring of cells, a checker of dim bricks
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1) continue;
        ctx.fillStyle = WALL;
        ctx.fillRect(x * CELL, TOP + y * CELL, 3, (x + y) % 2 ? 3 : 2);
      }
    for (let c = 0; c < grid.length; c++) {
      const level = grid[c];
      if (level < 0) continue;
      const [px, py] = cell(c);
      ctx.fillStyle = LEVEL[level];
      ctx.fillRect(px, py, 3, 3);
    }
  }

  function drawSnake() {
    const dead = state === "dying" || state === "over";
    const flash = dead && Math.floor(timer / 8) % 2 === 0;
    for (let i = 0; i < snake.length; i++) {
      const [px, py] = cell(snake[i]);
      const head = i === snake.length - 1;
      ctx.fillStyle = dead ? (flash ? DEAD : BODY[1]) : head ? HEAD : BODY[(snake.length - i) % 2];
      ctx.fillRect(px, py, 3, 3);
      // bridge the 1 px gap to the next segment, so the body reads as one line
      const next = snake[i + 1];
      if (next === undefined) continue;
      const [nx, ny] = cell(next);
      if (nx > px) ctx.fillRect(px + 3, py, 1, 3);
      else if (nx < px) ctx.fillRect(nx + 3, py, 1, 3);
      else if (ny > py) ctx.fillRect(px, py + 3, 3, 1);
      else if (ny < py) ctx.fillRect(px, ny + 3, 3, 1);
    }
  }

  function banner(title: string, sub: string, color: string) {
    const w = Math.max(textWidth(title), smallWidth(sub)) + 12;
    const x = Math.round((160 - w) / 2);
    ctx.fillStyle = "rgb(4 8 6 / 0.94)";
    ctx.fillRect(x, 54, w, 24);
    ctx.fillStyle = color;
    ctx.fillRect(x, 54, w, 1);
    ctx.fillRect(x, 77, w, 1);
    drawText(ctx, title, Math.round((160 - textWidth(title)) / 2), 58, color);
    drawSmall(ctx, sub, Math.round((160 - smallWidth(sub)) / 2), 69, HUD_DIM);
  }

  function drawHud() {
    ctx.fillStyle = WALL;
    ctx.fillRect(0, 14, 160, 1);
    if (state === "title") {
      drawText(ctx, "MEMORY LEAK", 3, 4, "#ff5fb8");
      const range = `${monthLabel(year[0][0])}-${monthLabel(year[year.length - 1][0])}`;
      drawSmall(ctx, range, 157 - smallWidth(range), 5, HUD_DIM);
      return;
    }
    drawText(ctx, String(score).padStart(5, "0"), 3, 4, HUD);
    drawSmall(ctx, `LEN ${snake.length}`, 40, 5, HUD_DIM);
    drawSmall(ctx, `HEAP ${allocs - left}/${allocs}`, 76, 5, HUD_DIM);
    const r = `R${round}`;
    drawSmall(ctx, r, 157 - smallWidth(r), 5, round > 1 ? "#ff5fb8" : HUD_DIM);
  }

  function draw() {
    ctx.clearRect(0, 0, 160, 120); // transparent: the CRT's glass is behind, and only lit pixels bloom
    drawHud();
    drawField();
    if (state === "title") {
      if (Math.floor(tick / 30) % 2 === 0) {
        const t = "PRESS START";
        drawText(ctx, t, Math.round((160 - textWidth(t)) / 2), 58, HUD);
      }
      const s = `${allocs} ALLOCATIONS. NOTHING FREED.`;
      drawSmall(ctx, s, Math.round((160 - smallWidth(s)) / 2), 68, HUD_DIM);
      return;
    }
    drawSnake();
    if (state === "exhausted") banner("HEAP EXHAUSTED", `ROUND ${round + 1}: FASTER`, "#ff5fb8");
    if (state === "dying" || state === "over") banner("SEGFAULT", "CORE DUMPED", "#ff5fb8");
  }

  return {
    update,
    draw,
    get score() {
      return score;
    },
    get playing() {
      return state === "play";
    },
  };
}

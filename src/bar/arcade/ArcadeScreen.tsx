import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { drawSmall, drawText, smallWidth, textWidth } from "../pixelFont";
import { Crt } from "./Crt";
import { DPad, useCoarsePointer } from "./DPad";
import { gameById } from "./games";
import { addScore, loadScores, qualifies, type HighScore } from "./scores";
import { GameInput, SCREEN_H, SCREEN_W, swipeHandlers, useGameLoop, useKeyboard, type Game, type GameModule } from "./useGameLoop";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const INITIALS_KEY = "bar.arcade.initials";
const TABLE_STEPS = 60 * 5; // the table shows 5 s after a round, or until A

type Mode =
  | { kind: "loading" }
  | { kind: "game" }
  | { kind: "paused" }
  | { kind: "entry"; score: number; letters: number[]; slot: number }
  | { kind: "table"; steps: number; mark: number };

const pad = (n: number, w = 5) => String(n).padStart(w, "0");

function lastInitials() {
  let s = "AAA";
  try {
    s = (localStorage.getItem(INITIALS_KEY) ?? s).toUpperCase();
  } catch {
    // storage blocked: the default initials
  }
  return [...s.padEnd(3, "A").slice(0, 3)].map((c) => Math.max(0, LETTERS.indexOf(c)));
}

/** A dark box in the middle of the screen for the kit's own overlays. */
function panel(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const x = Math.round((SCREEN_W - w) / 2);
  const y = Math.round((SCREEN_H - h) / 2);
  ctx.fillStyle = "rgb(4 8 6 / 0.96)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#3d7a52";
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  return { x, y };
}

const center = (ctx: CanvasRenderingContext2D, text: string, y: number, color: string) =>
  drawText(ctx, text, Math.round((SCREEN_W - textWidth(text)) / 2), y, color);
const centerSmall = (ctx: CanvasRenderingContext2D, text: string, y: number, color: string) =>
  drawSmall(ctx, text, Math.round((SCREEN_W - smallWidth(text)) / 2), y, color);

/**
 * One arcade game, ready to place anywhere (it fills its parent): lazy-loads the game by id, runs it in a `Crt`,
 * pauses it (P, or when the tab hides), asks for 3-letter initials when a round makes the top 5 and shows the
 * table, with the score and the table under the screen and a d-pad on touch screens. `cabinet` sets the screen into a
 * drawn cabinet: it gets the bezel-less `Crt` and returns what to show in its place; `infoClassName` places the score
 * and the table (beside the cabinet on wide screens, say).
 */
export function ArcadeGame({
  id,
  className = "",
  infoClassName = "",
  cabinet,
}: {
  id: string;
  className?: string;
  infoClassName?: string;
  cabinet?: (screen: ReactNode) => ReactNode;
}) {
  const entry = gameById(id);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useMemo(() => new GameInput(), []);
  const coarse = useCoarsePointer();
  // swipes anywhere in the game's box (a thumb near the d-pad steers too); only a tap on the screen is A
  const swipe = useMemo(() => swipeHandlers(input, () => canvas.current), [input]);
  const [mod, setMod] = useState<GameModule | null>(null);
  const [failed, setFailed] = useState(false);
  const [score, setScore] = useState(0);
  const [table, setTable] = useState<HighScore[]>(() => loadScores(id));
  const game = useRef<Game | null>(null);
  const mode = useRef<Mode>({ kind: "loading" });
  const shown = useRef(0);
  useKeyboard(input);

  useEffect(() => {
    let live = true;
    setTable(loadScores(id));
    entry
      ?.load()
      .then((m) => live && setMod(m))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [entry, id]);

  // a fresh game whenever the module arrives or a round has ended (`start` is called again)
  const start = useRef<() => void>(() => {});
  start.current = () => {
    const ctx = canvas.current?.getContext("2d");
    if (!mod || !ctx) return;
    game.current?.destroy?.();
    input.reset();
    game.current = mod.create(ctx, input, (final) => {
      if (qualifies(id, final)) mode.current = { kind: "entry", score: final, letters: lastInitials(), slot: 0 };
      else mode.current = { kind: "table", steps: TABLE_STEPS, mark: -1 };
    });
    mode.current = { kind: "game" };
  };
  useEffect(() => {
    start.current();
    return () => {
      game.current?.destroy?.();
      game.current = null;
    };
  }, [mod]);

  const update = () => {
    // the canvas can mount after the module arrives (a screen set into a cabinet waits for its size): start then
    if (!game.current) start.current();
    const m = mode.current;
    const g = game.current;
    if (m.kind === "game" && g) {
      if (g.playing && input.pressed("pause")) mode.current = { kind: "paused" };
      else g.update();
    } else if (m.kind === "paused") {
      if (input.pressed("pause") || input.pressed("a")) mode.current = { kind: "game" };
    } else if (m.kind === "entry") {
      for (const b of input.events) {
        const l = m.letters;
        if (b === "up") l[m.slot] = (l[m.slot] + 1) % 26;
        else if (b === "down") l[m.slot] = (l[m.slot] + 25) % 26;
        else if (b === "left") m.slot = Math.max(0, m.slot - 1);
        else if (b === "right") m.slot = Math.min(2, m.slot + 1);
        else if (b === "a") {
          if (m.slot < 2) m.slot++;
          else {
            const name = l.map((i) => LETTERS[i]).join("");
            try {
              localStorage.setItem(INITIALS_KEY, name);
            } catch {
              // storage blocked: they aren't remembered
            }
            const list = addScore(id, name, m.score);
            setTable(list);
            mode.current = { kind: "table", steps: TABLE_STEPS, mark: list.findIndex((s) => s.name === name && s.score === m.score) };
            break;
          }
        }
      }
    } else if (m.kind === "table") {
      if (--m.steps <= 0 || input.pressed("a")) start.current();
    }
    input.endStep();
  };

  const draw = () => {
    const ctx = canvas.current?.getContext("2d");
    const g = game.current;
    if (!ctx || !g) return;
    g.draw();
    if (g.score !== shown.current) setScore((shown.current = g.score));
    const m = mode.current;
    if (m.kind === "paused") {
      panel(ctx, 84, 30);
      center(ctx, "PAUSED", 49, "#9dffb8");
      centerSmall(ctx, "P OR A: GO ON", 62, "#5f9c72");
    } else if (m.kind === "entry") {
      const { y } = panel(ctx, 112, 66);
      center(ctx, "HIGH SCORE", y + 6, "#ff5fb8");
      centerSmall(ctx, pad(m.score), y + 17, "#f4dcea");
      m.letters.forEach((l, i) => {
        const x = 62 + i * 14;
        const on = i === m.slot;
        drawText(ctx, LETTERS[l], x + 2, y + 30, on ? "#9dffb8" : "#5f9c72");
        ctx.fillStyle = on ? "#9dffb8" : "#2c5a3a";
        ctx.fillRect(x, y + 39, 9, 1);
        if (on && Math.floor(performance.now() / 300) % 2) {
          drawSmall(ctx, "-", x + 3, y + 24, "#9dffb8");
          drawSmall(ctx, "-", x + 3, y + 42, "#9dffb8");
        }
      });
      centerSmall(ctx, "UP DOWN: LETTER", y + 49, "#5f9c72");
      centerSmall(ctx, "A: NEXT", y + 56, "#5f9c72");
    } else if (m.kind === "table") {
      const { y } = panel(ctx, 96, 70);
      center(ctx, "TOP 5", y + 6, "#ff5fb8");
      const list = table;
      if (!list.length) centerSmall(ctx, "NO SCORES YET", y + 30, "#5f9c72");
      list.forEach((s, i) => {
        const c = i === m.mark ? "#ff5fb8" : "#9dffb8";
        drawSmall(ctx, `${i + 1}. ${s.name}`, 44, y + 20 + i * 9, c);
        drawSmall(ctx, pad(s.score), 96, y + 20 + i * 9, c);
      });
    }
  };

  useGameLoop(update, draw, () => {
    if (mode.current.kind === "game" && game.current?.playing) mode.current = { kind: "paused" };
    input.reset();
  });

  const best = Math.max(score, table[0]?.score ?? 0);
  return (
    <div
      // where a dialog's focus lands (`autofocus`, which React won't set itself), so Space and Enter are the game's
      ref={(el) => el?.setAttribute("autofocus", "")}
      tabIndex={-1}
      className={`flex h-full min-h-0 flex-col gap-3 font-pixel text-text outline-none ${className}`}
      style={{ touchAction: "none" }}
      {...swipe}
    >
      {cabinet ? (
        cabinet(<Crt canvasRef={canvas} bezel={false} className="h-full w-full" aria-label={entry ? `${entry.name}, arcade game` : "Arcade game"} role="img" />)
      ) : (
        <Crt canvasRef={canvas} className="min-h-0 flex-1" aria-label={entry ? `${entry.name}, arcade game` : "Arcade game"} role="img" />
      )}
      <div className={`flex flex-wrap items-start justify-center gap-x-8 gap-y-2 text-xs ${infoClassName}`}>
        <div className="flex gap-4" aria-live="off">
          <span>
            <span className="text-dim">score </span>
            <span className="text-hot">{pad(score)}</span>
          </span>
          <span>
            <span className="text-dim">hi </span>
            <span className="text-pink">{pad(best)}</span>
          </span>
        </div>
        <ol className="flex flex-wrap gap-x-4 gap-y-1 text-dim" aria-label="High scores">
          {table.length ? (
            table.map((s, i) => (
              <li key={i}>
                {i + 1}. <span className="text-lilac-2">{s.name}</span> {pad(s.score)}
              </li>
            ))
          ) : (
            <li>no high scores yet</li>
          )}
        </ol>
        {!coarse && <span className="text-dim">arrows/wasd · space · p pause · esc leave</span>}
      </div>
      {failed && <p className="text-center text-xs text-pink">the cabinet won't boot (couldn't load the game)</p>}
      {coarse && <DPad input={input} className="mx-auto w-full max-w-xs" />}
    </div>
  );
}

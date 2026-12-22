import { useCallback, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { behindModal } from "./behindModal";
import { DialogBox } from "./DialogBox";

export type DialogChoice<A extends string = string> = {
  label: string;
  /** Node to go to; defaults to the start node. */
  to?: string;
  /** Fired when the choice is picked, before moving on. */
  action?: A;
};

export type DialogNode<A extends string = string> = {
  id: string;
  /** What she says; a function is called once each time the node is entered (a line drawn fresh per visit). */
  lines: readonly string[] | (() => readonly string[]);
  /** Shown as buttons once the last line is out. */
  choices?: readonly DialogChoice<A>[];
  /** Without choices: the node to go to when the last line is clicked; defaults to the start node. */
  next?: string;
  /** Without choices: fired when the visitor clicks past the last line. */
  action?: A;
  /** Without choices: clicking past the last line ends the chat (`onFinish`, instead of going to `next`). */
  end?: boolean;
  /** A hint for the scene: the speaker's pose while she says this node (see `onState`). */
  pose?: string;
};

/** What the dialog is doing: the node, its pose hint, and whether its lines are still being said. */
export type DialogState = { id: string; pose?: string; speaking: boolean };

export type DialogScript<A extends string = string> = Record<string, DialogNode<A>>;

/** Lets the page make her speak: `go(id)` jumps to a node, as if a reply had led there. */
export type VnDialogHandle = { go(id: string): void };

type Props<A extends string> = {
  ref?: Ref<VnDialogHandle>;
  speaker: string;
  script: DialogScript<A>;
  start: string;
  onAction: (action: A) => void;
  /** Called when the visitor clicks past the last line of an `end` node; without it that node goes to `next`. */
  onFinish?: () => void;
  /** Called when the node or the speaking state changes, so the scene can pose the speaker. */
  onState?: (state: DialogState) => void;
  /** Called as each line comes up in the box; keep it stable. */
  onLine?: (line: string) => void;
  aside?: string;
  active?: boolean;
  speed?: number;
  className?: string;
};

/** The node being said. Lines are frozen on entry, so a script that changes mid-sentence doesn't rewrite it. */
type At = { id: string; lines: readonly string[]; visit: number };

const linesOf = (node: DialogNode | undefined): readonly string[] =>
  !node ? [] : typeof node.lines === "function" ? node.lines() : node.lines;

const CHOICE = "data-vn-choice";

/**
 * A branching visual-novel dialog on top of `DialogBox`: it plays a node's lines, then offers its choices as pixel
 * buttons inside the box. Keys 1-9 pick a choice while the box is on screen, arrows move between them. The current line
 * is announced through a polite live region; choices are read live from `script`, so they can follow app state.
 */
export function VnDialog<A extends string>({ ref, speaker, script, start, onAction, onFinish, onState, onLine, aside, active, speed, className }: Props<A>) {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<At>(() => ({ id: start, lines: linesOf(script[start]), visit: 0 }));
  const [live, setLive] = useState("");
  const refocus = useRef(false);
  const node = script[at.id];
  const choices = node?.choices;

  const go = useCallback(
    (to: string | undefined) => {
      const id = to && script[to] ? to : start;
      refocus.current = !!root.current?.contains(document.activeElement);
      // resolved here, not in the updater (StrictMode runs that twice, and a line function draws from a bag)
      const lines = linesOf(script[id]);
      setAt((a) => ({ id, lines, visit: a.visit + 1 }));
    },
    [script, start],
  );

  useImperativeHandle(ref, () => ({ go }), [go]);

  const choose = useCallback(
    (c: DialogChoice<A>) => {
      if (c.action) onAction(c.action);
      go(c.to);
    },
    [go, onAction],
  );

  // Picking a choice unmounts its button: hand focus to the new line so the keyboard isn't dropped on <body>.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [at.visit]);

  const choiceButtons = () => [...(root.current?.querySelectorAll<HTMLButtonElement>(`[${CHOICE}]`) ?? [])];

  // Number keys pick a reply while the box is on screen and nothing else wants the key.
  const pick = useRef<(n: number) => boolean>(() => false);
  pick.current = (n) => {
    const shown = choiceButtons();
    if (n < 1 || n > shown.length) return false;
    shown[n - 1].click();
    return true;
  };
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^[1-9]$/.test(e.key)) return;
      const el = root.current;
      const t = e.target as HTMLElement | null;
      if (!el || el.closest("[inert]") || behindModal(el) || t?.closest("input, textarea, select, [contenteditable], dialog")) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.bottom <= 0 || r.top >= window.innerHeight) return;
      if (pick.current(Number(e.key))) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const shown = choiceButtons();
    if (shown.length === 0) return;
    const i = shown.indexOf(document.activeElement as HTMLButtonElement);
    const next = i < 0 ? (step > 0 ? 0 : shown.length - 1) : (i + step + shown.length) % shown.length;
    shown[next].focus();
    e.preventDefault();
  };

  // A node without choices moves on when its last line is clicked. With choices, that click only moves focus to the
  // first reply (never picks one), so mashing Enter through the lines can't fire an action by accident.
  const onEnd = () => {
    if (choices?.length) choiceButtons()[0]?.focus({ preventScroll: true });
    else {
      if (node?.action) onAction(node.action);
      if (node?.end && onFinish) onFinish();
      else go(node?.next);
    }
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} className={className}>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
      <DialogBox key={at.visit} speaker={speaker} aside={aside} lines={at.lines} active={active} speed={speed} onEnd={onEnd} label="Continue">
        {({ index, done, last }) => (
          <>
            <Announce text={`${speaker}: ${at.lines[index] ?? ""}`} onText={setLive} />
            {onLine && <Shown line={at.lines[index] ?? ""} onLine={onLine} />}
            {onState && <Report id={at.id} pose={node?.pose} speaking={!(last && done)} onState={onState} />}
            {last && done && choices && choices.length > 0 && (
              <Choices choices={choices} onPick={choose} />
            )}
          </>
        )}
      </DialogBox>
    </div>
  );
}

/** Feeds the live region, which lives outside the keyed box so a new node doesn't remount it (and go unheard). */
function Announce({ text, onText }: { text: string; onText: (t: string) => void }) {
  useEffect(() => onText(text), [text, onText]);
  return null;
}

function Shown({ line, onLine }: { line: string; onLine: (line: string) => void }) {
  useEffect(() => onLine(line), [line, onLine]);
  return null;
}

/** Tells the scene what the dialog is doing; reported from inside the box, where the typing state is known. */
function Report({ id, pose, speaking, onState }: DialogState & { onState: (s: DialogState) => void }) {
  useEffect(() => onState({ id, pose, speaking }), [id, pose, speaking, onState]);
  return null;
}

function Choices<A extends string>({ choices, onPick }: { choices: readonly DialogChoice<A>[]; onPick: (c: DialogChoice<A>) => void }) {
  return (
    <ul className="relative mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:flex sm:flex-wrap sm:gap-3" aria-label="Replies">
      {choices.map((c, i) => (
        <li key={c.label} className="flex">
          <button
            type="button"
            {...{ [CHOICE]: "" }}
            onClick={() => onPick(c)}
            className="pixel-bevel w-full cursor-pointer bg-cell px-2 py-1.5 text-left font-pixel text-[10px] leading-snug text-text hover:bg-edge hover:text-hot focus-visible:bg-edge focus-visible:text-hot sm:w-auto sm:px-3 sm:py-2 sm:text-sm"
          >
            {i < 9 && <span className="mr-2 text-pink">{i + 1}</span>}
            {c.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

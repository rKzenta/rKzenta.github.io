import { useEffect, useMemo, useRef, useState } from "react";
import { Cocktail, type CocktailSpec } from "../bar/Cocktail";
import { NeonSign } from "../bar/NeonSign";
import { useTipsy } from "../bar/tipsy";
import { bartender } from "../data/profile";
import { SHOT } from "../data/skills";

const SHOTS = 6;
/** How long the crash shows before the lights go out, in ms. */
const CRASH_MS = 1400;
/** The spiked shot puts you out at least this drunk, so the door stays locked for a little while. */
const SPIKED_BAC = 0.6;
const COLORS: [string, string][] = [
  ["#ff5fb8", "#c2185b"], ["#c084fc", "#9d4edd"], ["#22d3ee", "#0e7490"],
  ["#fde68a", "#fb923c"], ["#4ade80", "#15803d"], ["#ffd6ec", "#ff5fb8"],
];

type State = "pick" | "safe" | "crash";

/**
 * Last call roulette: six shots, one of them spiked with a segfault. Drink them one by one;
 * every safe shot is a drink, the spiked one crashes you: core dumped, you wake up outside (`useTipsy().blackout`). She
 * offers it at the counter ("Last call?"), in a panel; later maybe an arcade cabinet.
 */
export function LastCall() {
  const { drink, blackout, sober } = useTipsy();
  const crash = useRef(0);
  useEffect(() => () => clearTimeout(crash.current), []);
  const [round, setRound] = useState(0);
  const [drunk, setDrunk] = useState<number[]>([]);
  const [state, setState] = useState<State>("pick");
  const spiked = useMemo(() => Math.floor(Math.random() * SHOTS), [round]);

  const take = (i: number) => {
    if (state === "crash" || drunk.includes(i)) return;
    setDrunk([...drunk, i]);
    if (i === spiked) {
      setState("crash");
      crash.current = window.setTimeout(() => blackout(SPIKED_BAC), CRASH_MS);
    } else {
      setState("safe");
      drink({ dose: SHOT });
    }
  };
  const again = () => {
    setRound(round + 1);
    setDrunk([]);
    setState("pick");
  };
  const survived = drunk.length === SHOTS - 1 && state !== "crash";

  return (
    <div className="px-4 pt-8 pb-8 text-center sm:px-8">
      <h2 id="last-title" className="flex flex-col items-center gap-3">
        <NeonSign text="LAST CALL" px={5} />
        <span className="sr-only">Last call</span>
        <span className="font-mono text-sm text-dim">six shots. one of them is spiked with a segfault. feeling lucky?</span>
      </h2>

      <div className="relative mt-8 rounded-xl border border-edge bg-panel px-4 pt-8 pb-6">
        <ul className="flex flex-wrap justify-center gap-2 sm:gap-4">
          {Array.from({ length: SHOTS }, (_, i) => {
            const spec: CocktailSpec = { glass: "shot", liquid: COLORS[i] };
            const gone = drunk.includes(i);
            return (
              <li key={`${round}-${i}`}>
                <button
                  type="button"
                  disabled={gone || state === "crash" || survived}
                  onClick={() => take(i)}
                  className="cursor-pointer rounded-lg p-1 transition-transform enabled:hover:-translate-y-1 disabled:cursor-default"
                  aria-label={gone ? `Shot ${i + 1}, empty` : `Drink shot ${i + 1}`}
                >
                  <Cocktail spec={spec} px={5} level={gone ? 0 : 1} glow={!gone} />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mx-auto mt-2 h-2 max-w-md rounded-sm bg-[linear-gradient(#3a2352,#1c1028)]" />
        <p className="mt-5 min-h-6 font-mono text-sm" aria-live="polite">
          {state === "pick" && "Go on. Pick one."}
          {state === "safe" && !survived && "Clean. Another?"}
          {survived && "You found every clean shot. Respect. The spiked one stays on the shelf."}
          {state === "crash" && <span className="text-pink">Segmentation fault (core dumped). {sober ? `${bartender.name} hands you water.` : "The lights go out…"}</span>}
        </p>
        {(state === "crash" || survived) && (
          <button type="button" onClick={again} className="mt-4 cursor-pointer rounded bg-pink px-4 py-2 font-pixel text-xs text-bg hover:bg-hot">
            another round
          </button>
        )}

        {state === "crash" && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl" aria-hidden>
            <div className="glitch absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,95,184,0.18)_0_2px,transparent_2px_6px)]" />
            <div className="glitch absolute inset-x-0 top-1/3 py-2 font-pixel text-lg text-pink neon-text">SIGSEGV</div>
          </div>
        )}
      </div>
    </div>
  );
}

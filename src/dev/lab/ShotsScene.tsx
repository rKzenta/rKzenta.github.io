import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useMixer } from "../../bar/audio/useMixer";
import { ditherStyle } from "../../bar/DitherDissolve";
import clasp from "./art/hands-clasp.png";
import push from "./art/hands-push.png";
import rest from "./art/hands-rest.png";
import top from "./art/counter-top.png";
import empty from "./art/shot-empty.png";
import shot0 from "./art/shot-0.png";
import shot1 from "./art/shot-1.png";
import shot2 from "./art/shot-2.png";
import shot3 from "./art/shot-3.png";
import shot4 from "./art/shot-4.png";
import shot5 from "./art/shot-5.png";
import { close, lerp, part, standing, between, type StageView } from "./stage";

/* The shot game seen from above: the camera tips down to the counter, the lamp comes on, her hands deal six glasses. */

const SHOTS = [shot0, shot1, shot2, shot3, shot4, shot5];
const HANDS = { w: 561, h: 351 };
/** Wall row that becomes the counter's far edge, and where that edge sits on the screen. */
const EDGE_ROW = 262;
const EDGE_AT = 0.22;

function moment(W: number, H: number, t: number) {
  const tip = part(t, 0, 0.55);
  const down = close(W, H, 1.06, 0.5);
  down.y = H * EDGE_AT - EDGE_ROW * down.s;
  return { tip, camera: between(standing(W, H), down, tip) };
}

export function shotsStage(W: number, H: number, t: number): StageView {
  const { tip, camera } = moment(W, H, t);
  // the tip of the head smears the room for a moment
  return { camera, gone: tip, her: t < 0.3, filter: tip > 0.15 && tip < 0.85 ? "url(#tip-smear)" : undefined };
}

export function ShotsScene({ W, H, narrow, t, slow }: { W: number; H: number; narrow: boolean; t: number; slow: number }) {
  const { clink } = useMixer();
  const { tip, camera } = moment(W, H, t);
  const edge = camera.y + EDGE_ROW * camera.s;
  const s = standing(W, H).s;
  const k = Math.min(s / 2, W / 640);
  const hands = part(t, 0.45, 0.72);
  const dark = part(t, 0.65, 1);

  const [dealt, setDealt] = useState(0);
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState<number[]>([]);
  const [drinking, setDrinking] = useState<number | null>(null);
  const [crash, setCrash] = useState(false);
  const spiked = useMemo(() => Math.floor(Math.random() * SHOTS.length), [round]);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  // one glass at a time once her hands are on the counter
  useEffect(() => {
    if (t < 1 || dealt >= SHOTS.length) return;
    const id = window.setTimeout(() => {
      setDealt(dealt + 1);
      clink({ vel: 0.6, pan: (dealt - 2.5) / 6 });
    }, 230 * slow);
    return () => clearTimeout(id);
  }, [t, dealt, slow, clink]);

  const take = (i: number) => {
    if (drinking !== null || crash || gone.includes(i) || dealt < SHOTS.length) return;
    setDrinking(i);
    timer.current = window.setTimeout(() => {
      setDrinking(null);
      setGone((g) => [...g, i]);
      clink({ vel: 0.8 });
      if (i === spiked) setCrash(true);
    }, 750 * slow);
  };
  const again = () => {
    setRound(round + 1);
    setGone([]);
    setCrash(false);
    setDealt(0);
  };
  const survived = gone.length === SHOTS.length - 1 && !crash;
  const pose = t >= 1 && dealt < SHOTS.length ? push : SHOTS.length - gone.length <= 2 && !survived ? clasp : rest;

  // glasses: one row, or two of three on a narrow screen, in perspective on the top
  const gk = narrow ? Math.min(W / 300, s / 2) : (s / 2) * 0.95;
  const spot = (i: number) =>
    narrow
      ? { x: W / 2 + ((i % 3) - 1) * W * 0.26, y: H * (i < 3 ? 0.64 : 0.78) }
      : { x: W / 2 + (i - 2.5) * Math.min(W * 0.1, 80 * gk), y: H * 0.72 + Math.abs(i - 2.5) * -H * 0.012 };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="tip-smear" y="-5%" height="110%">
          <feGaussianBlur stdDeviation="0 7" />
        </filter>
      </svg>

      {/* the top unfolds from its far edge */}
      {tip > 0 && (
        <div className="absolute left-0 w-full origin-top" style={{ top: edge, height: H, transform: `scaleY(${tip})` }}>
          <div className="pixelated h-full w-full" style={{ backgroundImage: `url(${top})`, backgroundSize: `${512 * s}px ${341 * s}px` }} />
          <div className="absolute inset-x-0 top-0 bg-[#ff5fb8]" style={{ height: s }} />
          <div className="absolute inset-x-0 bg-[#4a1a48]" style={{ top: s, height: s * 2 }} />
        </div>
      )}

      {hands > 0 && (
        <img
          src={pose}
          alt=""
          draggable={false}
          className="pixelated pointer-events-none absolute max-w-none"
          style={{ width: HANDS.w * k, height: HANDS.h * k, left: W / 2 - (HANDS.w * k) / 2, top: edge - HANDS.h * k * 0.52, ...(hands < 1 ? ditherStyle(Math.max(hands, 1 / 16), 4) : {}) }}
        />
      )}

      {/* one lamp over the game */}
      <div
        className={`pointer-events-none absolute inset-0 ${crash ? "animate-blink" : ""}`}
        style={{ opacity: dark, background: "radial-gradient(ellipse 62% 72% at 50% 48%, rgba(255,196,128,0.14), rgba(5,2,12,0.12) 55%, rgba(3,1,8,0.82) 100%)" }}
      />

      {SHOTS.map((src, i) => {
        if (i >= dealt) return null;
        const at = spot(i);
        const up = drinking === i;
        const isGone = gone.includes(i);
        const style: CSSProperties = {
          left: up ? W / 2 : at.x,
          top: up ? H * 1.02 : at.y,
          translate: "-50% -50%",
          scale: up ? "3" : "1",
          zIndex: up ? 5 : 1,
          transition: `left ${520 * slow}ms ease-in, top ${620 * slow}ms cubic-bezier(.5,-0.9,.7,1), scale ${520 * slow}ms ease-in`,
        };
        return (
          <button key={`${round}-${i}`} type="button" onClick={() => take(i)} aria-label={isGone ? `Shot ${i + 1}, empty` : `Drink shot ${i + 1}`} className="group absolute cursor-pointer" style={style}>
            <span className="absolute -bottom-1 left-[5%] h-3 w-[90%] rounded-[50%] bg-black/60 blur-[3px]" />
            <img src={isGone ? empty : src} alt="" draggable={false} className={`pixelated relative max-w-none ${isGone ? "" : "group-hover:-translate-y-2 group-hover:brightness-125"}`} style={{ height: 72 * gk }} />
          </button>
        );
      })}

      {t >= 1 && (
        <p className="absolute inset-x-4 bottom-4 text-center font-mono text-sm text-text" aria-live="polite">
          {crash ? (
            <span className="text-pink">Segmentation fault (core dumped). On the site the lights go out here.</span>
          ) : survived ? (
            "You found every clean shot. The spiked one stays with me."
          ) : gone.length ? (
            "Clean. Another?"
          ) : (
            "Six shots. One of them is spiked."
          )}
          {(crash || survived) && (
            <button type="button" onClick={again} className="ml-3 cursor-pointer rounded bg-pink px-3 py-1.5 font-pixel text-xs text-bg">
              another round
            </button>
          )}
        </p>
      )}
      {crash && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="glitch absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,95,184,0.14)_0_2px,transparent_2px_7px)]" />
          <p className="glitch absolute inset-x-0 text-center font-pixel text-4xl neon-text" style={{ top: lerp(0, H, 0.4) }}>
            SIGSEGV
          </p>
        </div>
      )}
    </div>
  );
}

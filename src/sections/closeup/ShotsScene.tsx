import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { createPortal } from "react-dom";
import { useMixer } from "../../bar/audio/useMixer";
import { useTipsy } from "../../bar/tipsy";
import { bartender } from "../../data/profile";
import { SHOT } from "../../data/skills";
import meta from "../../data/closeupArt.json";
import { calmFor, CloseRoom, framing, quick, room, roomView, SoftShadow, walk, type Pose } from "./closeup";
import { HoldOn } from "./HoldOn";
import { clamp01, G, HER_X, lerp, part, type Camera, type StageView } from "./stage";
import { useReducedMotion } from "../../bar/useScrollProgress";

const coasterArt = "/art/closeup/coaster.png";
const gloveDown = "/art/closeup/glass-down.png";
const gloveReach = "/art/closeup/glove-reach.png";
const emptyShot = "/art/closeup/shot-empty.png";
const shot0 = "/art/closeup/shot-0.png";
const shot1 = "/art/closeup/shot-1.png";
const shot2 = "/art/closeup/shot-2.png";
const shot3 = "/art/closeup/shot-3.png";
const shot4 = "/art/closeup/shot-4.png";
const shot5 = "/art/closeup/shot-5.png";
const trayArt = "/art/closeup/tray.png";
/** Your glove with a shot, held and tipped up to you: the drink is drawn green and poured in the shot's colours. */
const holdArt = "/art/closeup/glass-hold.png";
const tipArt = "/art/closeup/glass-tip.png";
/** The six drinks, light and dark, in the order of the shot sprites. */
const DRINKS: [string, string][] = [["#ff5fb8", "#c2185b"], ["#c084fc", "#9d4edd"], ["#22d3ee", "#0e7490"], ["#fde68a", "#fb923c"], ["#4ade80", "#15803d"], ["#ffd6ec", "#ff5fb8"]];
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/**
 * The glove picture with its green drink in a shot's colours (`closeup.py` used to bake six of each this way): the
 * drink is the greenish pixels, its colour runs from dark to light with their green, darker where the wall is seen
 * through, and the bright glints go toward white.
 */
function pour(from: ImageData, [light, dark]: [string, string]) {
  const out = new ImageData(new Uint8ClampedArray(from.data), from.width, from.height);
  const d = out.data;
  const hi = rgb(light);
  const lo = rgb(dark);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (!d[i + 3] || !(g > 45 && g > r * 1.15 && g > b * 1.25)) continue;
    const t = Math.min(1, Math.max(0, (g - 90) / 150));
    const deep = Math.min(1, Math.max(0.35, g / 90));
    const glint = r > 140 && g > 200;
    for (let c = 0; c < 3; c++) {
      let v = (lo[c] + (hi[c] - lo[c]) * t) * deep;
      if (glint) v = v * 0.3 + 255 * 0.7;
      d[i + c] = Math.floor(v);
    }
  }
  return out;
}

/** A picture's pixels, once it has loaded. */
function usePixels(src: string) {
  const [px, setPx] = useState<ImageData | null>(null);
  useEffect(() => {
    let live = true;
    const im = new Image();
    im.src = src;
    im.decode()
      .then(() => {
        const c = document.createElement("canvas");
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(im, 0, 0);
        if (live) setPx(ctx.getImageData(0, 0, c.width, c.height));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [src]);
  return px;
}

/** The glove with the shot being drunk, poured as it is picked (on a canvas: drawn before the frame that shows it). */
function PouredGlove({ px, drink, className, style }: { px: ImageData | null; drink: number | null; className: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c || !px || drink === null) return;
    c.width = px.width;
    c.height = px.height;
    c.getContext("2d")!.putImageData(pour(px, DRINKS[drink % DRINKS.length]), 0, 0);
  }, [px, drink]);
  return <canvas ref={ref} aria-hidden className={className} style={style ?? { visibility: "hidden" }} />;
}

/*
 * The shot game on one clock (ms), then on the game's own: the same way in as the card, the counter closer under your
 * eyes; an empty tray flies in from the right and is loaded like a revolver's drum, a shot at a time, the tray turning
 * one place after each; then she spins it. You pick one: your glove takes it up to you, tips it, and sets it down
 * upside down. One of the six is spiked.
 */

export const SHOTS_MS = 3800;
export const SHOTS_TIME = SHOTS_MS * 0.85;
/** When each pose starts on the way in, ms. */
const POSES: [number, Pose][] = [[0, "lean"]];
const ALL: Pose[] = ["lean", "arms", "chin", "cheek", "far"];
const N = 6;
/** The tray flies in, then is loaded: a glass every `STEP` ms, dropped on the place nearest her, the tray turning on. */
const FLY = { from: 900, to: 1500 };
const LOAD = { from: 1550, step: 360 };
/** The angle the tray rests at: glass 0 on the place at the back. */
const BASE = -Math.PI / 2;
const SHOTS = [shot0, shot1, shot2, shot3, shot4, shot5];
/** The tray sprite: the middle of its top and the ring the glasses stand on, sprite px. */
const TRAY = { ...meta.shots.tray, cx: 212, cy: 122, rx: 142, ry: 70 };
const GLASS = { w: 55, h: 72 };
/** Her frames stand with the counter edge they were drawn on at the table's far edge. */
const SINK = 0;
/** How far her forearms lie on the table, wall px: the tray starts past them. */
const REACH = 14;
/** The spin: how long, and the pause before it while she pushes the tray. */
const SPIN_MS = 2400;
const PUSH_MS = 350;
/** A drink, ms: reach, lift, tip, set down, draw back. */
const D = { take: 260, up: 640, tip: 720, down: 1150, put: 1550, end: 1800 };
const CRASH_MS = 1100;
/** The spiked shot puts you out at least this drunk, past what you keep on waking (`WAKE_BAC`). */
const SPIKED_BAC = 0.6;
/** A spiked shot you hold down counts double, but never lifts the level past this: short of a blackout. */
const CAUGHT_MAX = 0.95;

function layout(W: number, H: number) {
  const narrow = 1.5 * H > 1.2 * W;
  // closer over the counter than for the card: its edge is half way down
  const edge = H * (narrow ? 0.46 : 0.5);
  const s = (Math.max(W, 1.5 * H) / G.w) * 1.04;
  const x = Math.min(-8, Math.max(W - G.w * s + 8, W * (narrow ? 0.5 : 0.44) - HER_X * s));
  const camera: Camera = { s, x, y: edge - 262 * s };
  const her = meta.her;
  // she leans on the far edge of the table, her arms just on its wood
  const k = Math.min(s * 0.5, (edge + SINK * s - H * 0.03) / her.base);
  const framed = framing(camera, edge, k, SINK);
  // the tray: all of it on the wood, between the far edge and the lip, with room under it for the line of text
  const depth = Math.min(meta.shots.table.wood * s, H - edge - 64) - REACH * s;
  const S = Math.min(k * 1.1, (W * 0.94) / TRAY.w, (depth * 0.9) / TRAY.h);
  const herAt = x + HER_X * s;
  const tray = { x: narrow ? W / 2 : herAt + (W * 0.5 - herAt) * 0.35, y: edge + REACH * s + depth * 0.5, S };
  return { ...framed, narrow, tray, take: framed.tip(her.take), near: framed.tip(her.near) };
}

function moment(W: number, H: number, t: number, out: number, pointer: [number, number]) {
  const ms = t * SHOTS_MS;
  const u = out * 1200;
  const end = layout(W, H);
  const r = room(ms, u, calmFor(W, H));
  return { ms, u, end, ...r, ...walk(W, H, end, r.p, pointer) };
}

export function shotsStage(W: number, H: number, t: number, out: number, pointer: [number, number]): StageView {
  return roomView(moment(W, H, t, out, pointer));
}

/** Milliseconds since `key` last changed, up to `length`; null key: not running. */
function useRun(key: string | number | null, length: number) {
  const [state, setState] = useState<{ key: typeof key; ms: number }>({ key: null, ms: 0 });
  useEffect(() => {
    if (key === null || !length) return setState({ key, ms: 0 });
    const start = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const ms = Math.min(length, Math.max(0, now - start));
      setState({ key, ms });
      if (ms < length) raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [key, length]);
  return key === null || state.key !== key ? 0 : state.ms;
}

type Box = { x: number; y: number; h: number };
const move = (a: Box, b: Box, f: number): Box => ({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), h: lerp(a.h, b.h, f) });
/** A glove picture placed so that its glass fills `box`. */
function holding(art: { w: number; h: number; glass: number[] }, box: Box): CSSProperties {
  const [gx, gy, gw, gh] = art.glass;
  const g = box.h / gh;
  return { left: box.x - (gx + gw / 2) * g, top: box.y - (gy + gh / 2) * g, width: art.w * g, height: art.h * g };
}

/** The spiked shot: the skill check running, won, or lost (in sober mode straight to lost). */
type Hit = null | "holding" | "caught" | "out";

export function ShotsScene({
  W,
  H,
  t,
  out,
  pointer,
  layer,
  guard,
  leaving,
}: {
  W: number;
  H: number;
  t: number;
  out: number;
  pointer: [number, number];
  /** Where the line of text and the skill check are drawn: over the scene, still. */
  layer: HTMLDivElement | null;
  /** Set here: called before a way out, true keeps the scene. */
  guard: MutableRefObject<(() => boolean) | null>;
  /** On the way out: the drink's timers still run, but open nothing. */
  leaving: boolean;
}) {
  const m = moment(W, H, t, out, pointer);
  const { ms, u, end } = m;
  const { rattle, ratchet, bang, slam, slide, gulp, ring } = useMixer();
  const reduced = useReducedMotion();
  const { drink, water, blackout, sober } = useTipsy();
  const ready = t >= 1 && out === 0;

  const [round, setRound] = useState(1);
  const [spun, setSpun] = useState(false);
  const [gone, setGone] = useState<number[]>([]);
  const [drinking, setDrinking] = useState<number | null>(null);
  const holdPx = usePixels(holdArt);
  const tipPx = usePixels(tipArt);
  const [hit, setHit] = useState<Hit>(null);
  // the same, at once: two presses before the next render settle it only once
  const hitNow = useRef<Hit>(null);
  const mark = (h: Hit) => {
    hitNow.current = h;
    setHit(h);
  };
  // a blackout is due: it comes even if the scene is torn down first
  const owed = useRef(false);
  const leavingNow = useRef(leaving);
  leavingNow.current = leaving;
  const [cheek, setCheek] = useState(false);
  // where the tray stands after the spin and the steps since, radians
  const [rest, setRest] = useState({ from: BASE, to: BASE, id: 0 });
  const spiked = useRef(0);
  // two presses in one tick both see no drink yet: the lock takes only the first
  const lock = useRef(false);

  // the spin: she pushes, the tray goes round twice and more and settles with a glass in each place
  const spinKey = ready && !spun ? round : null;
  const spinTime = reduced ? 0 : PUSH_MS + SPIN_MS;
  const spin = useRun(spinKey, spinTime);
  const turns = useRef(0);
  useEffect(() => {
    if (spinKey === null) return;
    spiked.current = Math.floor(Math.random() * N);
    turns.current = 2 * Math.PI * 2 + (Math.floor(Math.random() * N) * Math.PI * 2) / N;
    const done = window.setTimeout(() => {
      setRest({ from: BASE + turns.current, to: BASE + turns.current, id: 0 });
      setSpun(true);
    }, spinTime);
    const push = window.setTimeout(() => !reduced && rattle(1.2), PUSH_MS);
    return () => {
      clearTimeout(done);
      clearTimeout(push);
    };
  }, [spinKey, spinTime, reduced, rattle]);
  const spinPart = spinTime ? clamp01((spin - PUSH_MS) / SPIN_MS) : 1;
  const spinAngle = BASE + turns.current * (1 - (1 - spinPart) ** 3);
  // a soft click as each glass passes
  const notch = Math.floor((spinAngle - BASE) / ((Math.PI * 2) / N));
  useEffect(() => {
    if (spinKey !== null && notch > 0) ratchet(0.45);
  }, [notch, spinKey, ratchet]);

  // after a clean shot the tray steps on by one glass
  const stepTime = reduced ? 0 : 360;
  const step = useRun(rest.id || null, stepTime);
  const stepped = rest.id && stepTime ? lerp(rest.from, rest.to, part(step, 0, stepTime)) : rest.to;

  // one drink on its own clock
  const drinkKey = drinking === null ? null : `${round}:${drinking}`;
  const run = useRun(drinkKey, reduced ? 0 : D.end);
  const d = run;
  useEffect(() => {
    if (drinking === null) return;
    const after = (at: number, fn: () => void) => window.setTimeout(fn, reduced ? 0 : at);
    const timers =
      drinking === spiked.current
        ? [
            after(D.tip, gulp),
            after(D.down - 150, () => {
              if (leavingNow.current) return;
              bang();
              if (sober) {
                water();
                mark("out");
              } else {
                owed.current = true;
                mark("holding");
              }
            }),
            after(D.down + 100, () => !leavingNow.current && ring(2, 0.5)),
          ]
        : [
            after(D.tip, gulp),
            after(D.put, () => slam(1)),
            after(D.end - 200, () => ratchet(0.9)),
            after(D.end, () => {
              lock.current = false;
              drink({ dose: SHOT });
              setGone((g) => [...g, drinking]);
              setDrinking(null);
              setCheek(true);
              setRest((r) => ({ from: r.to, to: r.to + (Math.PI * 2) / N, id: r.id + 1 }));
            }),
          ];
    return () => timers.forEach(clearTimeout);
  }, [drinkKey]);
  useEffect(() => {
    if (!cheek) return;
    const id = window.setTimeout(() => setCheek(false), 1400);
    return () => clearTimeout(id);
  }, [cheek]);

  const survived = gone.length === N - 1 && !hit;
  // the last one she takes for herself
  const takeTime = reduced ? 0 : 900;
  const taking = useRun(survived ? round : null, takeTime);
  const took = survived ? (takeTime ? quick(taking, 250, 800) : 1) : 0;

  const take = (i: number) => {
    if (!ready || !spun || lock.current || hit || survived || gone.includes(i)) return;
    lock.current = true;
    setCheek(false);
    setDrinking(i);
  };
  const again = () => {
    lock.current = false;
    setRound(round + 1);
    setGone([]);
    owed.current = false;
    mark(null);
    setDrinking(null);
    setSpun(false);
    setRest({ from: BASE, to: BASE, id: 0 });
  };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const n = Number(e.key);
    if (n >= 1 && n <= N) take(n - 1);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  /** The skill check's end: a hit on the last mark keeps you in, anything else is the blackout. */
  const settle = (won: boolean) => {
    if (hitNow.current !== "holding") return;
    if (!won) return mark("out");
    owed.current = false;
    mark("caught");
    drink({ dose: SHOT * 2, max: CAUGHT_MAX });
    if (drinking !== null) setGone((g) => [...g, drinking]);
    setDrinking(null);
  };
  // closing the scene during the check is giving up, and the blackout after it is not to be closed away
  const settleRef = useRef(settle);
  settleRef.current = settle;
  useEffect(() => {
    guard.current = () => {
      if (hitNow.current === "holding") {
        settleRef.current(false);
        return true;
      }
      return hitNow.current === "out" && !sober;
    };
    return () => void (guard.current = null);
  }, [guard, sober]);

  // the look goes up to the bar as the glass tips
  const look = drinking === null || reduced ? 0 : Math.round(Math.sin(Math.PI * clamp01((d - D.tip + 80) / (D.down - D.tip))) * H * 0.09);
  useEffect(() => {
    document.documentElement.style.setProperty("--look", `${look}px`);
  }, [look]);
  useEffect(() => () => void document.documentElement.style.removeProperty("--look"), []);
  // where the table begins, for the panel: a click above it leaves, a click on the table does not
  useEffect(() => {
    document.documentElement.style.setProperty("--table-top", `${Math.round(end.edge)}px`);
    return () => void document.documentElement.style.removeProperty("--table-top");
  }, [end.edge]);

  // her: the way in, then the game
  const entry = POSES.reduce((n, [from], i) => (ms >= from ? i : n), 0);
  // she does not move for the spin: the tray goes round by itself
  const playing: Pose = !spun
    ? "chin"
    : survived
      ? took < 1
        ? "far"
        : "cheek"
      : hit === "caught"
        ? "cheek"
        : hit || drinking === spiked.current || N - gone.length <= 2
          ? "arms"
          : cheek
            ? "cheek"
            : "chin";
  const pose = ready ? playing : POSES[entry][1];

  // the tray: it flies in from the right, empty; leaving, it goes back the way it came
  const { tray } = end;
  const fly = quick(ms, FLY.from, FLY.to);
  const off = W + TRAY.w * tray.S * 0.6;
  const at = { x: lerp(off, tray.x, fly) + part(u, 0, 430) * (off - tray.x), y: tray.y, S: tray.S };
  const shown = ms >= FLY.from && u < 425;

  // loading: glass j drops on the place at the back, then the tray turns on by one place
  const x = (ms - LOAD.from) / LOAD.step;
  const loading = x >= 0 && x < N;
  const j = Math.min(N - 1, Math.max(0, Math.floor(x)));
  const f = x - Math.floor(x);
  const fall = x < 0 ? 0 : x >= N ? 1 : quick(f, 0, 0.4);
  const turned = x < 0 ? 0 : x >= N ? N : j + part(f, 0.45, 1);
  const landed = x < 0 ? 0 : x >= N ? N : j + (f >= 0.4 ? 1 : 0);
  const sounded = useRef(0);
  useEffect(() => {
    // the click and the knock of each glass as it lands; a jump to the end sounds once
    if (landed > sounded.current && !reduced && out === 0) {
      ratchet(0.9);
      slam(0.35);
    }
    sounded.current = landed;
  }, [landed, reduced, out, ratchet, slam]);
  const flown = useRef(false);
  useEffect(() => {
    if (shown && !flown.current && !reduced) slide(0.6, 0.9);
    flown.current = shown;
  }, [shown, reduced, slide]);
  const left = useRef(false);
  useEffect(() => {
    // the tray goes out the way it came
    if (out > 0 && !left.current && !reduced) slide(0.43, 0.8);
    left.current = out > 0;
  }, [out, reduced, slide]);
  const angle = x < N ? BASE - turned * ((Math.PI * 2) / N) : spun ? stepped : spinAngle;

  /** The place of glass `i` on the tray, sprite px, and its size by how near it is. */
  const spot = (i: number) => {
    const a = (i * Math.PI * 2) / N + angle;
    const depth = Math.sin(a);
    return { x: TRAY.cx + Math.cos(a) * TRAY.rx, y: TRAY.cy + depth * TRAY.ry, size: 1.3 + depth * 0.2, z: Math.round(100 + depth * 90) };
  };
  /** The box of glass `i` on the screen: its middle and height. */
  const glassAt = (i: number): Box => {
    const p = spot(i);
    return { x: at.x + (p.x - TRAY.w / 2) * at.S, y: at.y + (p.y + 8 - (GLASS.h * p.size) / 2 - TRAY.h / 2) * at.S, h: GLASS.h * p.size * at.S };
  };

  // your glove
  let holdStyle: CSSProperties | null = null;
  let tipStyle: CSSProperties | null = null;
  let downStyle: CSSProperties | null = null;
  let reachStyle: CSSProperties | null = null;
  // the glass on the tray: gone while it is in your hand, upside down once it is back
  let inAir = false;
  let emptied = false;
  // leaving mid-drink, your hand is simply gone
  if (drinking !== null && !reduced && out === 0) {
    const home = glassAt(drinking);
    const lifted = { x: W * (end.narrow ? 0.5 : 0.52), y: H * 0.56, h: H * 0.2 };
    const g = at.S * 0.9;
    const reachAt = (rise: number): CSSProperties => ({
      left: home.x - meta.reach.tip[0] * g,
      top: home.y - meta.reach.tip[1] * g + (1 - rise) * H * 0.7,
      width: meta.reach.w * g,
      height: meta.reach.h * g,
    });
    if (d < D.take) reachStyle = reachAt(quick(d, 0, D.take));
    else if (d < D.tip) {
      inAir = true;
      holdStyle = holding(meta.shots.hold, move(home, lifted, quick(d, D.take, D.up)));
    } else if (d < D.down) {
      inAir = true;
      const closer = part(d, D.tip, D.down);
      const mouth = Math.min(H * 0.56, W * 0.86);
      tipStyle = holding(meta.shots.tip, { x: W * 0.5, y: H * (0.45 - 0.05 * closer), h: mouth * (1 + 0.14 * closer) });
    } else if (d < D.put) {
      inAir = true;
      downStyle = holding(meta.shots.down, move(lifted, home, quick(d, D.down, D.put - 60)));
    } else {
      emptied = true;
      reachStyle = reachAt(1 - part(d, D.put, D.end));
    }
  }

  const message =
    hit === "holding"
      ? "Segmentation fault. Hold on! Tap or press Space when the stick is on the amber."
      : hit === "caught"
        ? "Segfault caught. That one counts double."
        : hit === "out"
          ? `Segmentation fault (core dumped). ${sober ? `${bartender.name} hands you water.` : "The lights go out…"}`
          : survived
            ? "You found every clean shot. Respect. The spiked one stays with me."
            : !spun
              ? "Six shots. One of them is spiked."
              : gone.length
                ? "Clean. Another?"
                : "Six shots. One of them is spiked. Pick one.";
  // the crash's shake and glitch, for its first moments
  const dark = useRun(hit ? round : null, CRASH_MS);
  const crashing = hit !== null && dark < CRASH_MS;
  // leaving a blackout, your eyes open again on the way out
  const lids = hit === "out" && sober ? (reduced ? 1 : part(dark, 350, CRASH_MS)) * (1 - part(u, 0, 400)) : 0;
  // losing to the spiked shot puts you out: after a beat of it the bar blacks you out (nothing in sober mode)
  useEffect(() => {
    if (hit !== "out" || sober) return;
    const id = window.setTimeout(() => {
      owed.current = false;
      blackout(SPIKED_BAC);
    }, reduced ? 400 : 650);
    return () => clearTimeout(id);
  }, [hit, sober, reduced, blackout]);
  // torn down with it still due (the dialog forced shut)
  useEffect(
    () => () => {
      if (!owed.current) return;
      owed.current = false;
      blackout(SPIKED_BAC);
    },
    [blackout],
  );
  const busy = (drinking !== null && !hit) || hit === "holding" || (hit === "out" && !sober);
  const glove = "pixelated absolute max-w-none";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-clip" data-busy={busy || undefined}>
      <h2 id="last-title" className="sr-only">
        Last call: six shots, one of them spiked
      </h2>
      <div className="absolute inset-0" style={{ translate: crashing && !reduced && lids < 0.4 ? `${Math.round(Math.sin(dark / 23) * 9)}px ${Math.round(Math.cos(dark / 17) * 5)}px` : undefined }}>
        <CloseRoom W={W} H={H} m={m} end={end} pose={pose} poses={ALL} deep>
          <div
            data-menu
            className="absolute"
            style={{ visibility: shown ? "visible" : "hidden", left: at.x - (TRAY.w / 2) * at.S, top: at.y - (TRAY.h / 2) * at.S, width: TRAY.w, height: TRAY.h, transform: `scale(${at.S})`, transformOrigin: "0 0" }}
          >
            <SoftShadow dy={10} blur={6} round />
            <img src={trayArt} alt="" draggable={false} className="pixelated absolute inset-0" />
            {SHOTS.map((src, i) => {
              const p = spot(i);
              const drunk = gone.includes(i) || (emptied && drinking === i);
              const last = survived && !drunk;
              const lift = last ? took : 0;
              const can = ready && spun && drinking === null && !drunk && !hit && !survived;
              // not yet put on the tray, or on its way down onto it
              const loadedIn = x >= N || i < landed || (loading && i === j);
              const dropping = loading && i === j ? (1 - fall) * 150 : 0;
              return (
                <div key={i} className="absolute" style={{ left: p.x, top: p.y, zIndex: p.z }}>
                  <img src={coasterArt} alt="" draggable={false} className="pixelated absolute max-w-none" hidden={!loadedIn} style={{ width: 70 * p.size, height: 49 * p.size, left: -35 * p.size, top: -22 * p.size }} />
                  <button
                    type="button"
                    disabled={!can}
                    onClick={() => take(i)}
                    aria-label={drunk ? `Shot ${i + 1}, empty` : `Drink shot ${i + 1}`}
                    className={`group absolute ${can ? "pointer-events-auto cursor-pointer" : ""}`}
                    style={{
                      width: GLASS.w * p.size,
                      height: GLASS.h * p.size,
                      left: (-GLASS.w * p.size) / 2,
                      top: 8 - GLASS.h * p.size - dropping,
                      visibility: (drinking === i && inAir) || !loadedIn ? "hidden" : undefined,
                      // the last one goes up to her hand
                      translate: `${lift * (TRAY.cx - p.x)}px ${-lift * 150}px`,
                      opacity: last ? 1 - clamp01((took - 0.8) * 5) : undefined,
                    }}
                  >
                    <img
                      src={drunk ? emptyShot : src}
                      alt=""
                      draggable={false}
                      className={`pixelated block h-full w-full ${can ? "group-hover:-translate-y-3 group-hover:brightness-125 group-focus-visible:-translate-y-3 group-focus-visible:brightness-125" : ""}`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </CloseRoom>
      </div>

      {/* all your gloves are on the page from the start, so none appears blank; the held ones are poured as a shot is picked */}
      <PouredGlove px={holdPx} drink={drinking} className={glove} style={holdStyle ?? undefined} />
      <PouredGlove px={tipPx} drink={drinking} className={glove} style={tipStyle ?? undefined} />
      <img src={gloveDown} alt="" draggable={false} className={glove} style={downStyle ?? { visibility: "hidden" }} />
      <img src={gloveReach} alt="" draggable={false} className={glove} style={reachStyle ?? { visibility: "hidden" }} />

      {crashing && (
        <div aria-hidden className="absolute inset-0 overflow-clip">
          <div className="glitch absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,95,184,0.16)_0_2px,transparent_2px_7px)]" />
          <p className="glitch absolute inset-x-0 text-center font-pixel text-4xl neon-text" style={{ top: H * 0.36 }}>
            SIGSEGV
          </p>
        </div>
      )}
      {/* your eyelids (sober mode; a lost check's are its own) */}
      {lids > 0 && (
        <div aria-hidden className="absolute inset-0 overflow-clip">
          <div className="absolute inset-x-0 top-0 bg-black" style={{ height: `${lids * 51}%` }} />
          <div className="absolute inset-x-0 bottom-0 bg-black" style={{ height: `${lids * 51}%` }} />
        </div>
      )}

      {/* out of the drinks' and the look's reach, so it stays on the screen; over the check's dark and your eyelids */}
      {layer &&
        ready &&
        createPortal(
          <div className="absolute inset-x-4 bottom-4 z-1 flex flex-col items-center gap-3 text-center">
            <p className="rounded bg-bg/80 px-3 py-1 font-mono text-sm" aria-live="polite">
              <span className={hit ? "text-pink" : ""}>{message}</span>
            </p>
            {(lids >= 1 || took >= 1 || (hit === "caught" && !crashing)) && (
              <button
                type="button"
                onClick={again}
                // the key that made the last hit may still be down
                onKeyDown={(e) => e.repeat && e.preventDefault()}
                autoFocus={hit === "caught"}
                className="pointer-events-auto cursor-pointer rounded bg-pink px-4 py-2 font-pixel text-xs text-bg hover:bg-hot"
              >
                another round
              </button>
            )}
          </div>,
          layer,
        )}
      {/* it stays mounted after a loss, for the eyelids */}
      {layer &&
        !sober &&
        !crashing &&
        drinking !== null &&
        (hit === "holding" || hit === "out") &&
        createPortal(<HoldOn key={round} W={W} H={H} drink={DRINKS[drinking % DRINKS.length]} over={hit === "out"} onEnd={settle} />, layer)}
    </div>
  );
}

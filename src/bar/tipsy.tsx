import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/*
 * How much the visitor has had: a blood alcohol level `bac` (0..1.2) that each drink raises by its dose and that wears
 * off every second, much faster outside. It lives in a ref and is written to `--bac` on <html>, so the page reacts to
 * it without React re-rendering every second; only the tier (sober .. out) is state. Persisted for the session.
 */

/** Where each tier starts: sober, buzzed (sway), tipsy (vignette, aberration), drunk (double vision, drift), cut off, out. */
export const TIERS = [0, 0.15, 0.35, 0.55, 0.8, 1] as const;
export const TIER_NAMES = ["sober", "buzzed", "tipsy", "drunk", "cut off", "out"] as const;
/** From this tier on she pours nothing but water. */
export const CUTOFF_TIER = 4;
/** At this tier the visitor blacks out and wakes up outside. */
export const OUT_TIER = 5;
export const MAX_BAC = 1.2;
/** Under this, the bar's door opens again after a blackout. */
export const DOOR_BAC = 0.4;
/** What a glass of water takes off. */
export const WATER = 0.3;
/** Wearing off per second, inside the bar and outside in the rain. */
const INSIDE_RATE = 0.005;
const OUTSIDE_RATE = 0.018;
/** Sober mode keeps the level under a blackout. */
const SOBER_CAP = 0.95;
const STORE = "bar.tipsy";
const SOBER = "bar.sober";

export const tierOf = (bac: number) => {
  let t = 0;
  TIERS.forEach((from, i) => {
    if (bac >= from) t = i;
  });
  return t;
};

/** A signature effect running on the scene (`effects.ts`), until a `Date.now()` time. */
export type ActiveEffect = { id: string; until: number };

export type Tipsy = {
  /** 0..5, see `TIERS`. */
  tier: number;
  /** Drinks had this session. */
  drinks: number;
  /** Blacked out: the visitor is outside (the scene is replaced by the street until `comeBack`). */
  out: boolean;
  /** Sober mode: no visual effects, no blackout (her lines and the cutoff still follow the real level). */
  sober: boolean;
  effect: ActiveEffect | null;
  /** The current level, read live. */
  bac(): number;
  /** Called every tick (and on every change) with the level; returns the unsubscribe. */
  subscribe(fn: (bac: number) => void): () => void;
  /** One drink: `dose` is the level it adds; `effect` starts a signature effect for `ms`. */
  drink(d: { dose: number; effect?: { id: string; ms: number } }): void;
  water(): void;
  /** Out cold at once (the spiked shot), at least at `minBac`; nothing in sober mode. */
  blackout(minBac?: number): void;
  comeBack(): void;
  /** On the street: the drinks wear off faster. */
  setOutside(outside: boolean): void;
  setSober(sober: boolean): void;
};

const noop = () => {};
const TipsyContext = createContext<Tipsy>({
  tier: 0, drinks: 0, out: false, sober: false, effect: null,
  bac: () => 0, subscribe: () => noop, drink: noop, water: noop, blackout: noop, comeBack: noop, setOutside: noop, setSober: noop,
});

type Saved = { bac: number; drinks: number; at: number; effect: ActiveEffect | null };

function load(): Saved {
  const fresh = { bac: 0, drinks: 0, at: Date.now(), effect: null };
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as Saved | null;
    if (!s || typeof s.bac !== "number") return fresh;
    const gone = Number.isFinite(s.at) ? Math.max(0, (Date.now() - s.at) / 1000) * INSIDE_RATE : 0;
    const bac = Math.min(SOBER_CAP, Math.max(0, s.bac - gone));
    const effect = s.effect && s.effect.until > Date.now() ? s.effect : null;
    return { bac, drinks: Math.max(0, s.drinks | 0), at: Date.now(), effect };
  } catch {
    return fresh;
  }
}

function loadSober() {
  try {
    return localStorage.getItem(SOBER) === "1";
  } catch {
    return false;
  }
}

export function TipsyProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(load);
  const level = useRef(saved.bac);
  const outside = useRef(false);
  const listeners = useRef(new Set<(bac: number) => void>());
  const [tier, setTier] = useState(() => tierOf(saved.bac));
  const [drinks, setDrinks] = useState(saved.drinks);
  const [out, setOut] = useState(false);
  const [sober, setSoberState] = useState(loadSober);
  const [effect, setEffect] = useState<ActiveEffect | null>(saved.effect);
  // the latest of these for the ticker and the callbacks, without re-creating them
  const live = useRef({ drinks, out, sober, effect });
  live.current = { drinks, out, sober, effect };

  /** Writes the level everywhere it shows: <html>, the tier, storage, the subscribers. */
  const commit = useCallback(() => {
    const { sober: s, drinks: n, effect: e } = live.current;
    const bac = level.current;
    const t = tierOf(bac);
    const root = document.documentElement;
    root.dataset.tipsy = String(s ? 0 : t);
    root.style.setProperty("--bac", s ? "0" : bac.toFixed(2));
    setTier(t);
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ bac, drinks: n, at: Date.now(), effect: e } satisfies Saved));
    } catch {
      // storage blocked: the level just doesn't survive a reload
    }
    listeners.current.forEach((fn) => fn(bac));
  }, []);

  useEffect(() => {
    commit();
  }, [sober, drinks, effect, commit]);

  // The ticker: a drink wears off, the signature effect runs out.
  useEffect(() => {
    const t = window.setInterval(() => {
      const { out: o, effect: e } = live.current;
      if (e && e.until <= Date.now()) setEffect(null);
      if (level.current <= 0) return;
      level.current = Math.max(0, level.current - (outside.current || o ? OUTSIDE_RATE : INSIDE_RATE));
      commit();
    }, 1000);
    return () => clearInterval(t);
  }, [commit]);

  const drink = useCallback(
    ({ dose, effect: fx }: { dose: number; effect?: { id: string; ms: number } }) => {
      const { sober: s } = live.current;
      level.current = Math.min(s ? SOBER_CAP : MAX_BAC, level.current + dose);
      const n = live.current.drinks + 1;
      live.current.drinks = n;
      setDrinks(n);
      if (fx && !s) {
        const e = { id: fx.id, until: Date.now() + fx.ms };
        live.current.effect = e;
        setEffect(e);
      }
      // out cold: you sleep a little of it off before you wake up outside
      if (!s && tierOf(level.current) >= OUT_TIER) {
        level.current = 1;
        setOut(true);
      }
      commit();
    },
    [commit],
  );

  const water = useCallback(() => {
    level.current = Math.max(0, level.current - WATER);
    commit();
  }, [commit]);

  const blackout = useCallback(
    (minBac = 0) => {
      if (live.current.sober) return;
      level.current = Math.min(MAX_BAC, Math.max(level.current, minBac));
      commit();
      setOut(true);
    },
    [commit],
  );

  const comeBack = useCallback(() => setOut(false), []);
  const setOutside = useCallback((o: boolean) => void (outside.current = o), []);
  const setSober = useCallback(
    (s: boolean) => {
      setSoberState(s);
      if (s) {
        level.current = Math.min(level.current, SOBER_CAP);
        setEffect(null);
      }
      try {
        localStorage.setItem(SOBER, s ? "1" : "0");
      } catch {
        // storage blocked: the setting lasts this visit
      }
    },
    [],
  );
  const bac = useCallback(() => level.current, []);
  const subscribe = useCallback((fn: (bac: number) => void) => {
    listeners.current.add(fn);
    fn(level.current);
    return () => void listeners.current.delete(fn);
  }, []);

  const value = useMemo<Tipsy>(
    () => ({ tier, drinks, out, sober, effect, bac, subscribe, drink, water, blackout, comeBack, setOutside, setSober }),
    [tier, drinks, out, sober, effect, bac, subscribe, drink, water, blackout, comeBack, setOutside, setSober],
  );
  return <TipsyContext.Provider value={value}>{children}</TipsyContext.Provider>;
}

export const useTipsy = () => useContext(TipsyContext);

/** The level, re-rendering the caller whenever it changes by `step` or more (for meters). */
export function useBac(step = 0.01): number {
  const { subscribe, bac } = useTipsy();
  const [v, setV] = useState(() => Math.round(bac() / step) * step);
  useEffect(() => subscribe((b) => setV(Math.round(b / step) * step)), [subscribe, step]);
  return v;
}

/** What the bartender says at each tier. */
export const TIPSY_LINES = [
  "",
  "Easy now. That one's on the house.",
  "The shelves are starting to wobble, aren't they?",
  "*hic*? Bless you. Maybe slow down a little.",
  "That's it, I'm cutting you off. Water's on me.",
  "That's it, I'm cutting you off. Water's on me.",
];

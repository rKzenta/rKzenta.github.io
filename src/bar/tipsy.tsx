import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/*
 * How much the visitor has had: a blood alcohol level `bac` (0..1.2) that each drink raises by its dose and that wears
 * off every second, much faster outside. It lives in a ref and is written to `--bac` on <html>, so the page reacts to
 * it without React re-rendering every second; only the tier (sober .. out) is state. Persisted for the session.
 *
 * With it goes what the drinks do to the night: the bar's own clock (it starts at 23:47 and runs while the page is
 * looked at; a drink and a blackout move it on), waking from a blackout, and the hangover after it.
 */

/** Where each tier starts: sober, buzzed (sway), tipsy (vignette, aberration), drunk (double vision), hammered, out. */
export const TIERS = [0, 0.15, 0.35, 0.55, 0.8, 1] as const;
export const TIER_NAMES = ["sober", "buzzed", "tipsy", "drunk", "hammered", "out"] as const;
/** From this tier on she warns you, and pours a little short. */
export const WARN_TIER = 4;
/** At this tier the visitor blacks out and wakes up outside. */
export const OUT_TIER = 5;
export const MAX_BAC = 1.2;
/** The most that is left in you when you wake from a blackout. */
export const WAKE_BAC = 0.35;
/** What a glass of water takes off. */
export const WATER = 0.3;
/** Wearing off per second, inside the bar and outside in the rain. */
const INSIDE_RATE = 0.005;
const OUTSIDE_RATE = 0.018;
/** Sober mode keeps the level under a blackout. */
const SOBER_CAP = 0.95;
const STORE = "bar.tipsy";
const SOBER = "bar.sober";

/** The bar's clock: kept in minutes since 23:47, and it goes no further than 04:50. */
const CLOCK_START = 23 * 60 + 47;
const CLOCK_LAST = 303;
/** Seconds with the page in sight to one bar minute. */
const MINUTE_S = 10;
const DRINK_MINUTES = 10;
const SLEEP_MINUTES = 120;
/** The hangover, from the moment you are back in. */
const HANGOVER_MS = 60_000;

const later = (minutes: number, by: number) => Math.min(CLOCK_LAST, minutes + by);
const two = (n: number) => String(n).padStart(2, "0");
/** The bar clock's face, "HH:MM". */
const clockText = (minutes: number) => {
  const m = (CLOCK_START + minutes) % (24 * 60);
  return `${two(Math.floor(m / 60))}:${two(m % 60)}`;
};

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
  /** Sober mode: no visual effects, no blackout, no hangover (her lines and the short pours still follow the real level). */
  sober: boolean;
  effect: ActiveEffect | null;
  /** The minute after coming back from a blackout; water or sober mode ends it. */
  hangover: boolean;
  /** The current level, read live. */
  bac(): number;
  /** The time in the bar now, "HH:MM", read live. */
  clock(): string;
  /** Called with the level whenever it or the clock changes; returns the unsubscribe. */
  subscribe(fn: (bac: number) => void): () => void;
  /**
   * One drink: `dose` is the level it adds, never lifting it past `max` (and never lowering it); `effect` starts a
   * signature effect for `ms`.
   */
  drink(d: { dose: number; max?: number; effect?: { id: string; ms: number } }): void;
  water(): void;
  /** Out cold at once (the spiked shot), at least at `minBac`; nothing in sober mode. */
  blackout(minBac?: number): void;
  /** You come to outside: the drinks mostly slept off, two hours gone. Once per blackout. */
  wake(): void;
  comeBack(): void;
  /** On the street: the drinks wear off faster. */
  setOutside(outside: boolean): void;
  setSober(sober: boolean): void;
};

const noop = () => {};
const TipsyContext = createContext<Tipsy>({
  tier: 0, drinks: 0, out: false, sober: false, effect: null, hangover: false,
  bac: () => 0, clock: () => clockText(0), subscribe: () => noop, drink: noop, water: noop, blackout: noop, wake: noop, comeBack: noop,
  setOutside: noop, setSober: noop,
});

/** As stored; the optional fields are missing from a save made before the bar had its clock. */
type Saved = {
  bac: number;
  drinks: number;
  at: number;
  effect: ActiveEffect | null;
  minutes?: number;
  /** Blacked out and not woken yet. */
  asleep?: boolean;
  /** Woken on the street and not back in yet. */
  woken?: boolean;
  hangoverUntil?: number;
};

function load() {
  const fresh = { bac: 0, drinks: 0, effect: null as ActiveEffect | null, minutes: 0, hangoverUntil: 0 };
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as Saved | null;
    if (!s || typeof s.bac !== "number") return fresh;
    const gone = Number.isFinite(s.at) ? Math.max(0, (Date.now() - s.at) / 1000) * INSIDE_RATE : 0;
    let bac = Math.min(SOBER_CAP, Math.max(0, s.bac - gone));
    let minutes = Number.isFinite(s.minutes) ? later(Math.max(0, Math.floor(s.minutes!)), 0) : 0;
    let hangoverUntil = s.hangoverUntil && s.hangoverUntil > Date.now() ? s.hangoverUntil : 0;
    // a reload while asleep counts as having woken up; either way it puts you back in the bar, with the hangover
    if (s.asleep) {
      bac = Math.min(bac, WAKE_BAC);
      minutes = later(minutes, SLEEP_MINUTES);
    }
    if (s.asleep || s.woken) hangoverUntil = loadSober() ? 0 : Date.now() + HANGOVER_MS;
    const effect = s.effect && s.effect.until > Date.now() ? s.effect : null;
    return { bac, drinks: Math.max(0, s.drinks | 0), effect, minutes, hangoverUntil };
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
  const minutes = useRef(saved.minutes);
  /** Seconds in sight towards the next bar minute. */
  const seen = useRef(0);
  /** Blacked out and not woken yet. */
  const asleep = useRef(false);
  /** Woken on the street and not back in yet. */
  const woken = useRef(false);
  const hangoverUntil = useRef(saved.hangoverUntil);
  const outside = useRef(false);
  const listeners = useRef(new Set<(bac: number) => void>());
  const [tier, setTier] = useState(() => tierOf(saved.bac));
  const [drinks, setDrinks] = useState(saved.drinks);
  const [out, setOut] = useState(false);
  const [sober, setSoberState] = useState(loadSober);
  const [effect, setEffect] = useState<ActiveEffect | null>(saved.effect);
  const [hangover, setHangover] = useState(saved.hangoverUntil > 0);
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
      const saved: Saved = {
        bac,
        drinks: n,
        at: Date.now(),
        effect: e,
        minutes: minutes.current,
        asleep: asleep.current,
        woken: woken.current,
        hangoverUntil: hangoverUntil.current,
      };
      sessionStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      // storage blocked: the level just doesn't survive a reload
    }
    listeners.current.forEach((fn) => fn(bac));
  }, []);

  useEffect(() => {
    commit();
  }, [sober, drinks, effect, commit]);

  const endHangover = useCallback(() => {
    hangoverUntil.current = 0;
    setHangover(false);
  }, []);

  useEffect(() => void document.documentElement.toggleAttribute("data-hangover", hangover), [hangover]);

  // The ticker: the bar clock runs, a drink wears off, the signature effect and the hangover run out.
  useEffect(() => {
    const t = window.setInterval(() => {
      const { out: o, effect: e } = live.current;
      if (e && e.until <= Date.now()) setEffect(null);
      if (hangoverUntil.current && hangoverUntil.current <= Date.now()) endHangover();
      // the clock runs sober or not, so ahead of the early return below
      let ticked = false;
      if (document.visibilityState === "visible" && ++seen.current >= MINUTE_S) {
        seen.current = 0;
        const next = later(minutes.current, 1);
        ticked = next !== minutes.current;
        minutes.current = next;
      }
      if (level.current <= 0) {
        if (ticked) commit();
        return;
      }
      level.current = Math.max(0, level.current - (outside.current || o ? OUTSIDE_RATE : INSIDE_RATE));
      commit();
    }, 1000);
    return () => clearInterval(t);
  }, [commit, endHangover]);

  const drink = useCallback(
    ({ dose, max, effect: fx }: { dose: number; max?: number; effect?: { id: string; ms: number } }) => {
      const { sober: s } = live.current;
      const cap = Math.min(s ? SOBER_CAP : MAX_BAC, max ?? Infinity);
      level.current = Math.max(level.current, Math.min(cap, level.current + dose));
      minutes.current = later(minutes.current, DRINK_MINUTES);
      const n = live.current.drinks + 1;
      live.current.drinks = n;
      setDrinks(n);
      if (fx && !s) {
        const e = { id: fx.id, until: Date.now() + fx.ms };
        live.current.effect = e;
        setEffect(e);
      }
      // out cold: you come to outside (`wake`)
      if (!s && tierOf(level.current) >= OUT_TIER) {
        level.current = 1;
        asleep.current = true;
        setOut(true);
      }
      commit();
    },
    [commit],
  );

  const water = useCallback(() => {
    level.current = Math.max(0, level.current - WATER);
    endHangover();
    commit();
  }, [commit, endHangover]);

  const blackout = useCallback(
    (minBac = 0) => {
      if (live.current.sober) return;
      level.current = Math.min(MAX_BAC, Math.max(level.current, minBac));
      asleep.current = true;
      commit();
      setOut(true);
    },
    [commit],
  );

  const wake = useCallback(() => {
    // the ref makes it once a blackout: StrictMode runs the effect that calls this twice
    if (!asleep.current) return;
    asleep.current = false;
    woken.current = true;
    level.current = Math.min(level.current, WAKE_BAC);
    minutes.current = later(minutes.current, SLEEP_MINUTES);
    commit();
  }, [commit]);

  const comeBack = useCallback(() => {
    setOut(false);
    woken.current = false;
    if (!live.current.sober) {
      hangoverUntil.current = Date.now() + HANGOVER_MS;
      setHangover(true);
    }
    commit();
  }, [commit]);
  const setOutside = useCallback((o: boolean) => void (outside.current = o), []);
  const setSober = useCallback(
    (s: boolean) => {
      setSoberState(s);
      if (s) {
        level.current = Math.min(level.current, SOBER_CAP);
        setEffect(null);
        endHangover();
      }
      try {
        localStorage.setItem(SOBER, s ? "1" : "0");
      } catch {
        // storage blocked: the setting lasts this visit
      }
    },
    [endHangover],
  );
  const bac = useCallback(() => level.current, []);
  const clock = useCallback(() => clockText(minutes.current), []);
  const subscribe = useCallback((fn: (bac: number) => void) => {
    listeners.current.add(fn);
    fn(level.current);
    return () => void listeners.current.delete(fn);
  }, []);

  const value = useMemo<Tipsy>(
    () => ({ tier, drinks, out, sober, effect, hangover, bac, clock, subscribe, drink, water, blackout, wake, comeBack, setOutside, setSober }),
    [tier, drinks, out, sober, effect, hangover, bac, clock, subscribe, drink, water, blackout, wake, comeBack, setOutside, setSober],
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

/** The time in the bar, "HH:MM", re-rendering the caller when the minute changes. */
export function useBarClock(): string {
  const { subscribe, clock } = useTipsy();
  const [v, setV] = useState(clock);
  useEffect(() => subscribe(() => setV(clock())), [subscribe, clock]);
  return v;
}

/** What the bartender says at each tier, firmer as they go. */
export const TIPSY_LINES = [
  "",
  "Easy now. That one's on the house.",
  "The shelves are starting to wobble, aren't they?",
  "*hic*? Bless you. Slow down now, and sip this one.",
  "That's a lot of glass for one night. Water next, I mean it. I'll still pour, but think first.",
  "One more like that and you're asleep out on the gallery. Your call. Mine would be water.",
];

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { useTipsy } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import type { VnDialogHandle } from "../bar/VnDialog";
import { makingNode, REMARK, servedNode, skillNode } from "../data/dialog";
import { countOrder } from "../data/popularity";

/*
 * The bar as a point-and-click hub: what is going on in the room, shared by the scene (hotspots, the back bar, the
 * blinds), the dialog (she talks about what you click) and the HUD (hide the UI).
 */

const BLINDS = "bar.blinds";
/** Half-lowered with the slats open (the default), shut, or pulled all the way up. A click goes to the next one. */
export type BlindsState = "half" | "down" | "up";
const NEXT_BLINDS: Record<BlindsState, BlindsState> = { half: "down", down: "up", up: "half" };

/**
 * The in-bar panels (modals over the scene): the menu booklet on the counter (every project), the chalkboard (house
 * signatures, most ordered), the skills, the business card, the shot game.
 */
export type PanelKind = "projects" | "board" | "skills" | "contacts" | "lastcall";

/**
 * An order in the making, step by step: she reaches for the ingredient bottles (they light up), shakes, pours; then the
 * glass is served. Phase 06 maps the steps to her poses.
 */
export type OrderStep = "reach" | "shake" | "pour";
export type Making = { slug: string; step: OrderStep };
/** How long each step takes, in ms. */
export const ORDER_MS: Record<OrderStep, number> = { reach: 1100, shake: 1200, pour: 650 };

export type Hub = {
  /** The dialog and the drawer are put away so the scene can be looked at. */
  uiHidden: boolean;
  setUiHidden(hidden: boolean): void;
  /** The project glass she served (shown on the dialog box), and how full it still is. */
  served: string | null;
  fill: number;
  /** Orders a project's drink: she makes it (`making`), then serves it. Closes the panels. */
  order(slug: string): void;
  making: Making | null;
  putBack(): void;
  sip(): void;
  /** The skill bottle she took off the cabinet shelf (shown on the dialog box instead of a glass). */
  bottle: string | null;
  /** Takes a bottle down: it goes on the box, she talks about it and its label card opens. */
  takeBottle(id: string): void;
  shelveBottle(): void;
  blinds: BlindsState;
  /** Next blinds state: half → down → up → half. */
  toggleBlinds(): void;
  radio(): void;
  /** Make her say a node of the script; brings the UI back. */
  say(id: string): void;
  dialog: RefObject<VnDialogHandle | null>;
  /** The open panel, if any; `card` is the drink the menu booklet is open on (null: its contents). */
  panel: PanelKind | null;
  card: string | null;
  openPanel(kind: PanelKind): void;
  /** Opens the menu on a drink's page. */
  openCard(slug: string): void;
  /** Turns the open menu to a drink's page, or back to its contents. */
  turnTo(slug: string | null): void;
  /** The skill whose label card is open (on top of everything). */
  label: string | null;
  openLabel(id: string): void;
  closeLabel(): void;
  /** Closes the panel and any card over it. */
  closePanel(): void;
  /** Phones see a third of the wall: which part (0 window, 1 her, 2 display shelf, 3 TV and board). */
  view: number;
  setView(view: number): void;
};

const HubContext = createContext<Hub | null>(null);

function loadBlinds(): BlindsState {
  try {
    const v = localStorage.getItem(BLINDS);
    return v === "down" || v === "up" ? v : "half";
  } catch {
    return "half";
  }
}

export function BarHub({ children }: { children: ReactNode }) {
  const { on, toggle, setJukeboxOpen, clink, rattle } = useMixer();
  const reduced = useReducedMotion();
  const { drink } = useTipsy();
  const dialog = useRef<VnDialogHandle>(null);
  const [uiHidden, setUiHidden] = useState(false);
  const [served, setServed] = useState<string | null>(null);
  const [fill, setFill] = useState(1);
  const [blinds, setBlinds] = useState(loadBlinds);
  const [view, setView] = useState(1);
  const [panel, setPanel] = useState<PanelKind | null>(null);
  const [card, setCard] = useState<string | null>(null);
  const [bottle, setBottle] = useState<string | null>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [making, setMaking] = useState<Making | null>(null);
  const sipping = useRef(0);
  const takeAway = useRef(0);
  const steps = useRef<number[]>([]);

  /** Stops whatever is going on with the glass: a sip, the take-away, an order in the making. */
  const stopAll = useCallback(() => {
    cancelAnimationFrame(sipping.current);
    clearTimeout(takeAway.current);
    steps.current.forEach(clearTimeout);
    steps.current = [];
    setMaking(null);
  }, []);

  useEffect(() => stopAll, [stopAll]);

  const say = useCallback((id: string) => {
    setUiHidden(false);
    dialog.current?.go(id);
  }, []);

  // The glass lands on the dialog box (the shelf glass dithers off) and she talks about it.
  const serve = useCallback(
    (slug: string) => {
      setMaking(null);
      setServed(slug);
      setFill(1);
      clink();
      countOrder(slug);
      say(servedNode(slug));
    },
    [clink, say],
  );

  const order = useCallback(
    (slug: string) => {
      stopAll();
      setServed(null);
      setBottle(null);
      setLabel(null);
      setCard(null);
      setPanel(null);
      if (reduced) return serve(slug);
      setMaking({ slug, step: "reach" });
      say(makingNode(slug));
      const at = (ms: number, f: () => void) => steps.current.push(window.setTimeout(f, ms));
      const { reach, shake, pour } = ORDER_MS;
      at(reach, () => {
        setMaking({ slug, step: "shake" });
        rattle(shake / 1000);
      });
      at(reach + shake, () => setMaking({ slug, step: "pour" }));
      at(reach + shake + pour, () => {
        steps.current = [];
        serve(slug);
      });
    },
    [stopAll, reduced, serve, say, rattle],
  );

  // The glass leaves the dialog box (it dithers out there) and the shelf slot fills up again. Also cancels an order.
  const putBack = useCallback(() => {
    stopAll();
    setServed(null);
  }, [stopAll]);

  const sip = useCallback(() => {
    cancelAnimationFrame(sipping.current);
    const start = performance.now();
    const step = (t: number) => {
      const f = Math.max(0, 1 - (t - start) / 900);
      setFill(f);
      if (f > 0) sipping.current = requestAnimationFrame(step);
      else {
        drink();
        // a beat with the empty glass, then she takes it away; a fresh one is back on the shelf
        takeAway.current = window.setTimeout(putBack, 800);
      }
    };
    setFill(1);
    sipping.current = requestAnimationFrame(step);
  }, [drink, putBack]);

  // One thing on the box at a time: taking a bottle puts the glass back.
  const takeBottle = useCallback(
    (id: string) => {
      stopAll();
      setServed(null);
      setBottle(id);
      clink();
      say(skillNode(id));
      setLabel(id);
    },
    [stopAll, clink, say],
  );
  const shelveBottle = useCallback(() => setBottle(null), []);

  const toggleBlinds = useCallback(() => {
    const next = NEXT_BLINDS[blinds];
    setBlinds(next);
    try {
      localStorage.setItem(BLINDS, next);
    } catch {
      // storage blocked: the blinds just don't stay put
    }
    say({ down: REMARK.blindsDown, up: REMARK.blindsUp, half: REMARK.blindsHalf }[next]);
  }, [blinds, say]);

  const radio = useCallback(() => {
    toggle();
    setJukeboxOpen(!on);
    say(on ? REMARK.radioOff : REMARK.radioOn);
  }, [on, toggle, setJukeboxOpen, say]);

  const openPanel = useCallback((kind: PanelKind) => {
    setLabel(null);
    setCard(null);
    setPanel(kind);
  }, []);
  const openCard = useCallback((slug: string) => {
    setLabel(null);
    setPanel("projects");
    setCard(slug);
  }, []);
  const turnTo = useCallback((slug: string | null) => setCard(slug), []);
  const openLabel = useCallback((id: string) => setLabel(id), []);
  const closeLabel = useCallback(() => setLabel(null), []);
  const closePanel = useCallback(() => {
    setLabel(null);
    setCard(null);
    setPanel(null);
  }, []);

  const value = useMemo<Hub>(
    () => ({
      uiHidden, setUiHidden, served, fill, order, making, putBack, sip, bottle, takeBottle, shelveBottle, blinds,
      toggleBlinds, radio, say, dialog, panel, card, openPanel, openCard, turnTo, closePanel, label, openLabel, closeLabel,
      view, setView,
    }),
    [
      uiHidden, served, fill, order, making, putBack, sip, bottle, takeBottle, shelveBottle, blinds, toggleBlinds, radio,
      say, panel, card, openPanel, openCard, turnTo, closePanel, label, openLabel, closeLabel, view,
    ],
  );
  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
}

export function useHub(): Hub {
  const h = useContext(HubContext);
  if (!h) throw new Error("useHub needs a <BarHub> above it");
  return h;
}

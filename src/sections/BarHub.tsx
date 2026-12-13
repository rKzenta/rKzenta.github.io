import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { useTipsy } from "../bar/tipsy";
import type { VnDialogHandle } from "../bar/VnDialog";
import { projectNode, REMARK, skillNode } from "../data/dialog";

/*
 * The bar as a point-and-click hub: what is going on in the room, shared by the scene (hotspots, the back bar, the
 * blinds), the dialog (she talks about what you click) and the HUD (hide the UI).
 */

const BLINDS = "bar.blinds";
/** Half-lowered with the slats open (the default), shut, or pulled all the way up. A click goes to the next one. */
export type BlindsState = "half" | "down" | "up";
const NEXT_BLINDS: Record<BlindsState, BlindsState> = { half: "down", down: "up", up: "half" };

/** The in-bar panels (modals over the scene): the full list of projects, the skills, the business card, the shot game. */
export type PanelKind = "projects" | "skills" | "contacts" | "lastcall";

export type Hub = {
  /** The dialog and the drawer are put away so the scene can be looked at. */
  uiHidden: boolean;
  setUiHidden(hidden: boolean): void;
  /** The project glass she took off the shelf (shown on the dialog box), and how full it still is. */
  served: string | null;
  fill: number;
  serve(slug: string): void;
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
  /** The open panel, if any; `card` is the project whose recipe card is open (over the panel, or on its own). */
  panel: PanelKind | null;
  card: string | null;
  openPanel(kind: PanelKind): void;
  openCard(slug: string): void;
  closeCard(): void;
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
  const { on, toggle, setJukeboxOpen, clink } = useMixer();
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
  const sipping = useRef(0);
  const takeAway = useRef(0);

  useEffect(
    () => () => {
      cancelAnimationFrame(sipping.current);
      clearTimeout(takeAway.current);
    },
    [],
  );

  const say = useCallback((id: string) => {
    setUiHidden(false);
    dialog.current?.go(id);
  }, []);

  const serve = useCallback(
    (slug: string) => {
      cancelAnimationFrame(sipping.current);
      clearTimeout(takeAway.current);
      setBottle(null);
      setServed(slug);
      setFill(1);
      clink();
      say(projectNode(slug));
    },
    [clink, say],
  );

  // The glass leaves the dialog box (it dithers out there) and the shelf slot fills up again.
  const putBack = useCallback(() => {
    cancelAnimationFrame(sipping.current);
    clearTimeout(takeAway.current);
    setServed(null);
  }, []);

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
      cancelAnimationFrame(sipping.current);
      clearTimeout(takeAway.current);
      setServed(null);
      setBottle(id);
      clink();
      say(skillNode(id));
      setLabel(id);
    },
    [clink, say],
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
    setCard(slug);
  }, []);
  const openLabel = useCallback((id: string) => setLabel(id), []);
  const closeLabel = useCallback(() => setLabel(null), []);
  const closeCard = useCallback(() => setCard(null), []);
  const closePanel = useCallback(() => {
    setLabel(null);
    setCard(null);
    setPanel(null);
  }, []);

  const value = useMemo<Hub>(
    () => ({
      uiHidden, setUiHidden, served, fill, serve, putBack, sip, bottle, takeBottle, shelveBottle, blinds, toggleBlinds,
      radio, say, dialog, panel, card, openPanel, openCard, closeCard, closePanel, label, openLabel, closeLabel, view, setView,
    }),
    [
      uiHidden, served, fill, serve, putBack, sip, bottle, takeBottle, shelveBottle, blinds, toggleBlinds, radio, say,
      panel, card, openPanel, openCard, closeCard, closePanel, label, openLabel, closeLabel, view,
    ],
  );
  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
}

export function useHub(): Hub {
  const h = useContext(HubContext);
  if (!h) throw new Error("useHub needs a <BarHub> above it");
  return h;
}

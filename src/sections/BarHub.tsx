import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { effectOf } from "../bar/effects";
import { tierOf, useTipsy, WARN_TIER } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import type { DialogState, VnDialogHandle } from "../bar/VnDialog";
import { REMARK, servedNode, skillNode } from "../data/dialog";
import { countOrder } from "../data/popularity";
import { poseArt, type PoseName } from "../data/poseArt";
import { projects } from "../data/projects";
import { HOME_VIEW, type RoomId } from "../data/rooms";
import { poured, projectDose } from "../data/skills";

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
 * signatures, most ordered), the skills, the business card, the shot game, an arcade cabinet up close (`game`).
 */
export type PanelKind = "projects" | "board" | "skills" | "contacts" | "lastcall" | "arcade";

/**
 * An order in the making, step by step: she reaches for the ingredient bottles (they light up), shakes, pours; then the
 * glass is served. Each step is her pose (`ORDER_POSE`).
 */
export type OrderStep = "reach" | "shake" | "pour";
export type Making = { slug: string; step: OrderStep };
/** How long each step takes, in ms. */
export const ORDER_MS: Record<OrderStep, number> = { reach: 1100, shake: 1200, pour: 650 };

/**
 * Her poses behind the bar. Those without art yet stand in with a drawn one (`POSE_FALLBACK`), so a later batch of
 * sprites only adds files to `tools/art/poses.json`.
 */
export type BartenderPose = PoseName | "listen" | "laugh" | "cutoff" | "wave";
const POSE_FALLBACK: Record<BartenderPose, BartenderPose> = {
  idle: "idle", talk: "talk", shake: "idle", serve: "talk", reach: "idle", pour: "idle",
  listen: "idle", laugh: "talk", cutoff: "talk", wave: "talk",
};
/** The drawn pose to show for `pose`. */
export function poseSprite(pose: BartenderPose): PoseName {
  for (let p = pose, i = 0; i < 4; p = POSE_FALLBACK[p], i++) if (p in poseArt) return p as PoseName;
  return "idle";
}
const ORDER_POSE: Record<OrderStep, BartenderPose> = { reach: "reach", shake: "shake", pour: "pour" };
/** How long she keeps facing you after the dialog last moved, before she goes back to wiping glasses, in ms. */
const CHAT_MS = 12000;
/** A pose change waits this long for the target to hold still, and comes at least `HOLD_MS` after the last one. */
const SETTLE_MS = 300;
const HOLD_MS = 1000;

/**
 * The pose actually shown: `urgent` targets (the order's steps, the serve) switch at once; any other change waits
 * until it has held for `SETTLE_MS` and the last switch is `HOLD_MS` old, and a newer target replaces a waiting one,
 * so a burst of changes ends in one switch. A change between poses drawn by the same sprite is free.
 */
function useSettledPose(target: BartenderPose, urgent: boolean): BartenderPose {
  const [shown, setShown] = useState(target);
  const last = useRef(0);
  useEffect(() => {
    if (target === shown) return;
    if (poseSprite(target) === poseSprite(shown)) return setShown(target);
    const wait = urgent ? 0 : Math.max(SETTLE_MS, last.current + HOLD_MS - performance.now());
    const t = window.setTimeout(() => {
      last.current = performance.now();
      setShown(target);
    }, wait);
    return () => clearTimeout(t);
  }, [target, urgent, shown]);
  return shown;
}

/**
 * The dialog box: up (`open`), lowered to its top edge with the speaker plate (`low`), or closed (`closed`: her next
 * lines come only when something in the scene, or she, is clicked).
 */
export type TalkMode = "open" | "low" | "closed";

export type Hub = {
  /** The dialog and the drawer are put away so the scene can be looked at. */
  uiHidden: boolean;
  setUiHidden(hidden: boolean): void;
  /** The dialog box's mode; `say` and a blackout put it back up. */
  talk: TalkMode;
  setTalk(mode: TalkMode): void;
  /** The project glass she served, and how full it still is. */
  served: string | null;
  /**
   * She still holds the served glass out (the serve pose) until the dialog moves past `served:<slug>`; then it stands
   * on the counter.
   */
  handing: boolean;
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
  /** Make her say a node of the script; brings the UI and the dialog box back. */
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
  /**
   * Her pose, by priority: the order in the making (reach, shake, pour), the glass held out (serve), the conversation
   * (the current node's `pose`, else talk; cutoff from `WARN_TIER` on) until `CHAT_MS` after the dialog last moved
   * or while the UI is hidden or a panel is open, else idle, now and then pouring for someone else. Settled by
   * `useSettledPose`, so she never flips back and forth.
   */
  pose: BartenderPose;
  /** Fed by the dialog (`VnDialog` `onState`). */
  setDialogState(state: DialogState): void;
  /** Phones see a third of a wall: which part of the current room (`ROOM_VIEWS`; the bar's 1 is her). */
  view: number;
  setView(view: number): void;
  /** The room the camera faces (`Rooms`): the bar, or the arcade corner on its left. */
  room: RoomId;
  /** Turns the camera to a room, on phones to one of its views (default: the bar's view of her, a room's first). */
  goRoom(room: RoomId, view?: number): void;
  /** The arcade game open up close (panel `arcade`). */
  game: string | null;
  openGame(id: string): void;
};

const HubContext = createContext<Hub | null>(null);
/** How full the served glass is, apart from the hub: it changes every frame of a sip. */
const FillContext = createContext(1);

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
  const { drink, bac, tier, out } = useTipsy();
  const dialog = useRef<VnDialogHandle>(null);
  const [uiHidden, setUiHidden] = useState(false);
  const [talkMode, setTalk] = useState<TalkMode>("open");
  const [served, setServed] = useState<string | null>(null);
  const [fill, setFill] = useState(1);
  const [blinds, setBlinds] = useState(loadBlinds);
  const [view, setView] = useState(HOME_VIEW);
  const [room, setRoom] = useState<RoomId>("bar");
  const [game, setGame] = useState<string | null>(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const [panel, setPanel] = useState<PanelKind | null>(null);
  const [card, setCard] = useState<string | null>(null);
  const [bottle, setBottle] = useState<string | null>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [making, setMaking] = useState<Making | null>(null);
  const [talk, setDialogState] = useState<DialogState | null>(null);
  const [serving, setServing] = useState<{ slug: string; seen: boolean } | null>(null);
  const [chatting, setChatting] = useState(true);
  const [elsewhere, setElsewhere] = useState(false);
  const sipping = useRef(0);
  const takeAway = useRef(0);
  const steps = useRef<number[]>([]);
  const servedRef = useRef(served);
  servedRef.current = served;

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
    setTalk("open");
    dialog.current?.go(id);
  }, []);

  // She holds the glass out (the shelf glass dithers off) and talks about it; it goes on the counter after.
  const serve = useCallback(
    (slug: string) => {
      setMaking(null);
      setServing({ slug, seen: false });
      setServed(slug);
      setFill(1);
      clink();
      countOrder(slug);
      say(servedNode(slug));
    },
    [clink, say],
  );

  const goRoom = useCallback((to: RoomId, v?: number) => {
    setRoom(to);
    setView(v ?? (to === "bar" ? HOME_VIEW : 0));
  }, []);

  const order = useCallback(
    (slug: string) => {
      // she makes it behind the bar: the camera turns back to her
      if (roomRef.current !== "bar") goRoom("bar");
      stopAll();
      setServed(null);
      setBottle(null);
      setLabel(null);
      setCard(null);
      setPanel(null);
      if (reduced) return serve(slug);
      setMaking({ slug, step: "reach" });
      // no line while she works (it would be cut off by the serve): the box goes down to its plate, and the serve's
      // lines bring it back up
      setTalk((t) => (t === "open" ? "low" : t));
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
    [stopAll, reduced, serve, say, rattle, goRoom],
  );

  // The glass leaves the dialog box (it dithers out there) and the shelf slot fills up again. Also cancels an order.
  const putBack = useCallback(() => {
    stopAll();
    setServed(null);
  }, [stopAll]);

  const sip = useCallback(() => {
    cancelAnimationFrame(sipping.current);
    // how much was poured goes by the state you pick the glass up in, as her line does
    const before = tierOf(bac());
    const start = performance.now();
    const step = (t: number) => {
      const f = Math.max(0, 1 - (t - start) / 900);
      setFill(f);
      if (f > 0) sipping.current = requestAnimationFrame(step);
      else {
        const p = projects.find((q) => q.slug === servedRef.current);
        const fx = effectOf(p?.effect);
        if (p) drink({ dose: poured(projectDose(p), before), effect: fx && p.effect ? { id: p.effect, ms: fx.ms } : undefined });
        // a beat with the empty glass, then she takes it away; a fresh one is back on the shelf
        takeAway.current = window.setTimeout(putBack, 800);
      }
    };
    setFill(1);
    sipping.current = requestAnimationFrame(step);
  }, [drink, bac, putBack]);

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
  const openGame = useCallback((id: string) => {
    setLabel(null);
    setCard(null);
    setGame(id);
    setPanel("arcade");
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
    setGame(null);
    setPanel(null);
  }, []);

  // Blacking out: everything goes back on the shelf and the panels close (a native <dialog> would stay in the top
  // layer, over the street).
  useEffect(() => {
    if (!out) return;
    stopAll();
    setServed(null);
    setBottle(null);
    setLabel(null);
    setCard(null);
    setGame(null);
    setPanel(null);
    setUiHidden(false);
    setTalk("open");
    // you come back in at the bar
    setRoom("bar");
    setView(HOME_VIEW);
  }, [out, stopAll]);

  // The serve pose lasts while she talks about the served drink: it ends once the dialog has been there and left.
  useEffect(() => {
    if (!serving || !talk) return;
    const there = talk.id === servedNode(serving.slug);
    if (there && !serving.seen) setServing({ ...serving, seen: true });
    else if (!there && serving.seen) setServing(null);
  }, [talk, serving]);
  const handing = !!serving && serving.slug === served;

  // She faces you while you talk, and for a while after the dialog last moved.
  useEffect(() => {
    setChatting(true);
    const t = window.setTimeout(() => setChatting(false), CHAT_MS);
    return () => clearTimeout(t);
  }, [talk]);
  const talking = chatting && !uiHidden && talkMode === "open" && !panel;
  const resting = !making && !handing && !talking;
  // Left alone, she wipes a glass and now and then pours one for someone down the bar.
  useEffect(() => {
    setElsewhere(false);
    if (!resting || reduced) return;
    let timer = 0;
    const rest = () => (timer = window.setTimeout(pourOne, 12000 + Math.random() * 8000));
    const pourOne = () => {
      setElsewhere(true);
      timer = window.setTimeout(() => {
        setElsewhere(false);
        rest();
      }, 3500);
    };
    rest();
    return () => clearTimeout(timer);
  }, [resting, reduced]);

  const target: BartenderPose = making
    ? ORDER_POSE[making.step]
    : handing
      ? "serve"
      : talking
        ? ((talk?.pose as BartenderPose | undefined) ?? (tier >= WARN_TIER ? "cutoff" : "talk"))
        : elsewhere
          ? "pour"
          : "idle";
  const pose = useSettledPose(target, !!making || handing);
  const value = useMemo<Hub>(
    () => ({
      uiHidden, setUiHidden, talk: talkMode, setTalk, served, handing, order, making, putBack, sip, bottle, takeBottle, shelveBottle, blinds,
      toggleBlinds, radio, say, dialog, panel, card, openPanel, openCard, turnTo, closePanel, label, openLabel, closeLabel,
      view, setView, pose, setDialogState, room, goRoom, game, openGame,
    }),
    [
      uiHidden, talkMode, served, handing, order, making, putBack, sip, bottle, takeBottle, shelveBottle, blinds, toggleBlinds, radio,
      say, panel, card, openPanel, openCard, turnTo, closePanel, label, openLabel, closeLabel, view, pose, room, goRoom, game,
      openGame,
    ],
  );
  return (
    <HubContext.Provider value={value}>
      <FillContext.Provider value={fill}>{children}</FillContext.Provider>
    </HubContext.Provider>
  );
}

export const useFill = () => useContext(FillContext);

export function useHub(): Hub {
  const h = useContext(HubContext);
  if (!h) throw new Error("useHub needs a <BarHub> above it");
  return h;
}

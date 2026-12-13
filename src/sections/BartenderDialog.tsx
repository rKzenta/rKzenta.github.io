import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { useTipsy } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import { VnDialog } from "../bar/VnDialog";
import { ditherStyle } from "../bar/DitherDissolve";
import { bartenderScript, greetingLine, START, type DialogAction } from "../data/dialog";
import { profile } from "../data/profile";
import { projects } from "../data/projects";
import { bottleOf, skillById } from "../data/skills";
import { Bottle } from "../bar/Bottle";
import { GlassArt, shelfOverflow, shelfProjects } from "./BackBar";
import { useHub } from "./BarHub";
import { BrassPlate } from "./BrassPlate";

const VISITS = "bar.visits";
let previousVisits: number | null = null;

/** Visits before this page load; counts this one once per load (StrictMode renders twice). */
function visitsBefore(): number {
  if (previousVisits !== null) return previousVisits;
  let n = 0;
  try {
    n = Math.max(0, Number(localStorage.getItem(VISITS)) || 0);
    localStorage.setItem(VISITS, String(n + 1));
  } catch {
    // storage blocked: every visit is a first one
  }
  previousVisits = n;
  return n;
}

/**
 * The bartender's branching talk in the bar HUD, with replies wired to the jukebox, the drinks and the panels. The scene
 * makes her speak through the hub (`say`); a project glass she took off the shelf stands on the box's top edge.
 */
export function BartenderDialog({ active, className }: { active?: boolean; className?: string }) {
  const { on, toggle } = useMixer();
  const { level, drink } = useTipsy();
  const hub = useHub();
  const glass = projects.find((p) => p.slug === hub.served);
  // Fixed when she starts talking, so the time, visit count or a wearing-off drink doesn't rewrite her first line.
  const [greeting] = useState(() => greetingLine({ hour: new Date().getHours(), visits: visitsBefore(), tipsy: level }));
  const script = useMemo(
    () => bartenderScript({ greeting, tipsy: level, musicOn: on, projects: shelfProjects, overflow: shelfOverflow }),
    [greeting, level, on],
  );

  const onAction = useCallback(
    (a: DialogAction) => {
      const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
      switch (a) {
        case "music":
          if (!on) toggle();
          break;
        case "drink":
          drink();
          break;
        case "projects":
        case "skills":
        case "contacts":
        case "lastcall":
          hub.openPanel(a);
          break;
        case "card":
          if (glass) hub.openCard(glass.slug);
          break;
        case "github":
          open(profile.github);
          break;
        case "open":
          if (glass) open(glass.url ?? glass.repo);
          break;
        case "repo":
          if (glass) open(glass.repo);
          break;
        case "sip":
          hub.sip();
          break;
        case "putBack":
          hub.putBack();
          break;
        case "label":
          if (hub.bottle) hub.openLabel(hub.bottle);
          break;
        case "shelve":
          hub.shelveBottle();
          break;
      }
    },
    [on, toggle, drink, glass, hub],
  );

  return (
    <div className="relative">
      <ServedGlass />
      <ServedBottle />
      <VnDialog
      ref={hub.dialog}
      speaker={profile.handle}
      aside="// on shift"
      script={script}
      start={START}
      onAction={onAction}
      active={active}
      className={className}
    />
    </div>
  );
}

/**
 * Dithers a thing onto the dialog box while `value` is set and off when it is cleared; the last value is kept for the
 * exit. Returns what to show and the dither progress.
 */
function useOnTheBox(value: string | null) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const [p, setPState] = useState(0);
  const pNow = useRef(0);
  useEffect(() => {
    const setP = (v: number) => {
      pNow.current = v;
      setPState(v);
    };
    if (value) setShown(value);
    const target = value ? 1 : 0;
    if (reduced) {
      setP(target);
      if (!value) setShown(null);
      return;
    }
    const start = performance.now();
    const from = pNow.current;
    let timer = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / 420);
      setP(from + (target - from) * t);
      if (t < 1) timer = window.setTimeout(tick, 420 / 16);
      else if (!value) setShown(null);
    };
    tick();
    return () => clearTimeout(timer);
  }, [value, reduced]);
  return [shown, p] as const;
}

const ON_THE_BOX = "pointer-events-none absolute right-6 bottom-full -mb-1 flex flex-col items-center sm:right-10";

/**
 * The glass she took off the shelf, standing on the dialog box's top edge with its brass plate. It dithers in when
 * served and out when it goes back (put back, or taken away after it was drunk).
 */
function ServedGlass() {
  const { served, fill } = useHub();
  const [shown, p] = useOnTheBox(served);
  const last = useRef(fill);
  if (served) last.current = fill;
  const glass = projects.find((x) => x.slug === shown);
  if (!glass) return null;
  return (
    <div className={`${ON_THE_BOX} w-20 sm:w-24`} style={ditherStyle(p, 4)} aria-hidden>
      <div className="aspect-[20/24] w-full drop-shadow-[0_0_10px_rgba(255,95,184,0.45)]">
        <GlassArt project={glass} fill={served ? fill : last.current} />
      </div>
      <div className="-mt-0.5 mb-1">
        <BrassPlate>{glass.name}</BrassPlate>
      </div>
    </div>
  );
}

/** The skill bottle she took down from the cabinet, in the same place on the box. */
function ServedBottle() {
  const { bottle } = useHub();
  const [shown, p] = useOnTheBox(bottle);
  const skill = shown ? skillById(shown) : undefined;
  if (!skill) return null;
  return (
    <div className={`${ON_THE_BOX} w-24 sm:w-28`} style={ditherStyle(p, 4)} aria-hidden>
      <div className="h-28 drop-shadow-[0_0_10px_rgba(255,95,184,0.35)] sm:h-32">
        <Bottle spec={bottleOf(skill)} style={{ height: "100%", width: "auto", display: "block" }} />
      </div>
      <div className="-mt-0.5 mb-1">
        <BrassPlate>{skill.name}</BrassPlate>
      </div>
    </div>
  );
}

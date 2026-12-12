import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { useTipsy } from "../bar/tipsy";
import { useReducedMotion } from "../bar/useScrollProgress";
import { VnDialog } from "../bar/VnDialog";
import { ditherStyle } from "../bar/DitherDissolve";
import { bartenderScript, greetingLine, START, type DialogAction } from "../data/dialog";
import { profile } from "../data/profile";
import { projects } from "../data/projects";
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
 * The bartender's branching talk in the bar HUD, with replies wired to the jukebox, the drinks and the page. The scene
 * makes her speak through the hub (`say`); a project glass she took off the shelf stands on the box's top edge.
 */
export function BartenderDialog({ active, className }: { active?: boolean; className?: string }) {
  const { on, toggle } = useMixer();
  const { level, drink } = useTipsy();
  const reduced = useReducedMotion();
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
      const scrollTo = (id: string) =>
        document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      switch (a) {
        case "music":
          if (!on) toggle();
          break;
        case "drink":
          drink();
          break;
        case "shelves":
          scrollTo("on-tap");
          break;
        case "menu":
          scrollTo("menu");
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
      }
    },
    [on, toggle, drink, reduced, glass, hub],
  );

  return (
    <div className="relative">
      <ServedGlass />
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
 * The glass she took off the shelf, standing on the dialog box's top edge with its brass plate. It dithers in when
 * served and out when it goes back (put back, or taken away after it was drunk); the last glass is kept for the exit.
 */
function ServedGlass() {
  const { served, fill } = useHub();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(served);
  const [p, setPState] = useState(0);
  const pNow = useRef(0);
  const setP = (v: number) => {
    pNow.current = v;
    setPState(v);
  };
  const last = useRef(fill);
  if (served) last.current = fill;

  useEffect(() => {
    if (served) setShown(served);
    const target = served ? 1 : 0;
    if (reduced) {
      setP(target);
      if (!served) setShown(null);
      return;
    }
    const start = performance.now();
    const from = pNow.current;
    let timer = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / 420);
      setP(from + (target - from) * t);
      if (t < 1) timer = window.setTimeout(tick, 420 / 16);
      else if (!served) setShown(null);
    };
    tick();
    return () => clearTimeout(timer);
  }, [served, reduced]);

  const glass = projects.find((x) => x.slug === shown);
  if (!glass) return null;
  return (
    <div className="pointer-events-none absolute right-6 bottom-full -mb-1 flex w-20 flex-col items-center sm:right-10 sm:w-24" style={ditherStyle(p, 4)} aria-hidden>
      <div className="aspect-[20/24] w-full drop-shadow-[0_0_10px_rgba(255,95,184,0.45)]">
        <GlassArt project={glass} fill={served ? fill : last.current} />
      </div>
      <div className="-mt-0.5 mb-1">
        <BrassPlate>{glass.name}</BrassPlate>
      </div>
    </div>
  );
}

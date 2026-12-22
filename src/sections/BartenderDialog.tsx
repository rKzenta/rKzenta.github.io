import { useCallback, useMemo, useState } from "react";
import { useMixer } from "../bar/audio/useMixer";
import { PoseSprite } from "../bar/PoseSprite";
import { useTipsy } from "../bar/tipsy";
import { VnDialog } from "../bar/VnDialog";
import { bartenderScript, greetingLine, lineShown, START, type DialogAction } from "../data/dialog";
import { bartender, profile } from "../data/profile";
import { POSE_SIZE, poseArt } from "../data/poseArt";
import { projects } from "../data/projects";
import { HOUSE_POUR, poured } from "../data/skills";
import { useHub } from "./BarHub";
import { OnTheBox } from "./CounterTop";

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

/** Whether this page load is the visitor's first one in the bar (the first-visit lines and the hotspot pulse). */
export function isFirstVisit(): boolean {
  return visitsBefore() === 0;
}

/**
 * The bartender's branching talk in the bar HUD, with replies wired to the jukebox, the drinks and the panels. The scene
 * makes her speak through the hub (`say`); what she serves stands on the counter (`CounterTop`), on phones on the
 * box's top edge (`OnTheBox`).
 */
export function BartenderDialog({ active = true, className }: { active?: boolean; className?: string }) {
  const { on, toggle } = useMixer();
  const { tier, hangover, sober, clock, drink, water } = useTipsy();
  const hub = useHub();
  // in another room her bust stands behind the box; in the bar she is in the scene, or just out of a phone's view
  const away = hub.room !== "bar";
  const glass = projects.find((p) => p.slug === hub.served);
  // Fixed when she starts talking, so the time, visit count or a wearing-off drink doesn't rewrite her first line.
  const [greeting] = useState(() => greetingLine({ hour: Number(clock().slice(0, 2)), visits: visitsBefore(), tipsy: tier }));
  const firstVisit = isFirstVisit();
  const script = useMemo(
    () => bartenderScript({ greeting, firstVisit, tipsy: tier, hangover, sober, musicOn: on, projects, served: glass }),
    [greeting, firstVisit, tier, hangover, sober, on, glass],
  );

  const onAction = useCallback(
    (a: DialogAction) => {
      const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
      switch (a) {
        case "music":
          if (!on) toggle();
          break;
        case "drink":
          drink({ dose: poured(HOUSE_POUR, tier) });
          break;
        case "water":
          water();
          break;
        case "projects":
        case "board":
        case "skills":
        case "contacts":
        case "lastcall":
          hub.openPanel(a);
          // the reply has done its job: closing the panel leaves the chat closed
          hub.setTalk("closed");
          break;
        case "card":
          if (glass) {
            hub.openCard(glass.slug);
            hub.setTalk("closed");
          }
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
        case "arcade":
          hub.goRoom("arcade");
          break;
        case "game":
          hub.openGame("memory-leak");
          hub.setTalk("closed");
          break;
      }
    },
    [on, toggle, tier, drink, water, glass, hub],
  );

  return (
    <div className="relative" data-bar-dialog>
      {/* as in a visual novel: large, behind the box (which hides her below the chest), a rim of light round her; what
          she serves (`OnTheBox`, after her) stands in front of her */}
      {away && hub.talk === "open" && (
        <div
          data-hud
          aria-hidden
          className="pointer-events-none absolute right-0 bottom-[calc(100%-1.5rem)] aspect-[300/265] w-[170px] overflow-hidden [filter:drop-shadow(2px_0_0_#e9c8ff)_drop-shadow(-2px_0_0_#e9c8ff)_drop-shadow(0_-2px_0_#e9c8ff)] sm:w-[300px]"
        >
          <PoseSprite poses={poseArt} pose="talk" size={POSE_SIZE} alt="" className="absolute top-0 left-0 w-full" />
        </div>
      )}
      <OnTheBox />
      <VnDialog
      ref={hub.dialog}
      speaker={bartender.name}
      aside={bartender.aside}
      script={script}
      start={START}
      onAction={onAction}
      onFinish={() => hub.setTalk("closed")}
      onState={hub.setDialogState}
      onLine={lineShown}
      active={active && hub.talk === "open"}
      // she talks slower to a sore head
      speed={hangover ? 26 : undefined}
      className={className}
    />
    </div>
  );
}

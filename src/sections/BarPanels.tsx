import { useEffect, useRef } from "react";
import { gameById } from "../bar/arcade/games";
import { ArcadePanel } from "./ArcadePanel";
import { projects } from "../data/projects";
import { useHub, type PanelKind } from "./BarHub";
import { BarModal } from "./BarModal";
import { ChalkboardPanel } from "./ChalkboardPanel";
import { CloseUpModal } from "./closeup/CloseUpModal";
import { LabelCard } from "./LabelCard";
import { skillById } from "../data/skills";
import { whenScreenGone } from "../ready";
import { SkillsPanel } from "./SkillsPanel";

/*
 * The panels that open over the bar (`BarHub.panel`), and the links into them: the old section anchors still work,
 * they now land in the bar with the right panel open. `#on-tap` is the menu booklet, `#specials` the chalkboard,
 * `#drink/<slug>` the menu open on a drink, `#bottle/<id>` a skill bottle's label card. `#arcade` turns the camera to
 * the arcade corner, `#arcade/<game>` plays a cabinet up close.
 */

const HASH: Record<PanelKind, string> = {
  projects: "#on-tap",
  board: "#specials",
  skills: "#menu",
  contacts: "#contact",
  lastcall: "#last-call",
  arcade: "#arcade",
};
// the arcade panel always has a game: `#arcade` alone is the room, not a panel
const ROUTES = Object.fromEntries(
  Object.entries(HASH).filter(([k]) => k !== "arcade").map(([k, h]) => [h, k as PanelKind]),
) as Record<string, PanelKind>;
const GAME = /^#arcade\/(.+)$/;
const DRINK = /^#drink\/(.+)$/;
const BOTTLE = /^#bottle\/(.+)$/;
/** A link's part as it was meant; nothing for a mangled one (`%` with no two hex digits after it throws). */
function decoded(part: string | undefined) {
  try {
    return part ? decodeURIComponent(part) : undefined;
  } catch {
    return undefined;
  }
}
/** A hash this component owns (and may clear when the panel closes). */
const ours = (h: string) => h in ROUTES || DRINK.test(h) || BOTTLE.test(h) || h === HASH.arcade || GAME.test(h);

export function BarPanels() {
  const { panel, card, label, openPanel, openCard, openLabel, closePanel, room, goRoom, game, openGame } = useHub();

  // a link's panel waits for the loading screen to go; the address is left as it is meanwhile
  const pending = useRef(false);

  // Links in: go to the bar, then open what the hash names. On a fresh load the browser looks for the anchor before the
  // page is rendered, so the jump is done here. The panel itself opens only once the loading screen is gone: a modal
  // escapes the `inert` under the screen, and Esc would close it unseen.
  useEffect(() => {
    let live = true;
    const fromHash = () => {
      const h = location.hash;
      const slug = decoded(h.match(DRINK)?.[1]);
      const project = slug ? projects.find((p) => p.slug === slug) : undefined;
      const id = decoded(h.match(BOTTLE)?.[1]);
      const skill = id ? skillById(id) : undefined;
      const kind = ROUTES[h];
      const playing = decoded(h.match(GAME)?.[1]);
      const arcadeGame = playing ? gameById(playing) : undefined;
      const arcade = h === HASH.arcade || !!arcadeGame;
      // `#inside` alone (the quick read's "come in", the summary's skip link) only goes to the bar
      if (h === "#inside") return document.getElementById("inside")?.scrollIntoView({ behavior: "instant", block: "start" });
      if (!project && !skill && !kind && !arcade) return;
      document.getElementById("inside")?.scrollIntoView({ behavior: "instant", block: "start" });
      if (arcade) {
        goRoom("arcade");
        if (!arcadeGame) return;
      }
      pending.current = true;
      whenScreenGone().then(() => {
        if (!live) return;
        pending.current = false;
        if (skill) openLabel(skill.id);
        else if (project) openCard(project.slug);
        else if (kind) openPanel(kind);
        else if (arcadeGame) openGame(arcadeGame.id);
      });
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => {
      live = false;
      removeEventListener("hashchange", fromHash);
    };
  }, [openPanel, openCard, openLabel, goRoom, openGame]);

  // What is open is kept in the address, so it can be linked; replaced, not pushed, so Back still leaves the page.
  useEffect(() => {
    if (pending.current) return;
    const want = label
      ? `#bottle/${label}`
      : panel === "projects" && card
        ? `#drink/${card}`
        : panel === "arcade" && game
          ? `#arcade/${game}`
          : panel
            ? HASH[panel]
            : room === "arcade"
              ? HASH.arcade
              : "";
    const now = location.hash;
    if (now === want || (!want && !ours(now))) return;
    const url = new URL(location.href);
    url.hash = want;
    history.replaceState(null, "", url);
  }, [panel, card, label, game, room]);

  return (
    <>
      <CloseUpModal scene="menu" open={panel === "projects"} />
      <BarModal open={panel === "board"} onClose={closePanel} labelledBy="board-title" full>
        <ChalkboardPanel />
      </BarModal>
      <BarModal open={panel === "skills"} onClose={closePanel} labelledBy="skills-title" className="w-[min(94vw,860px)]">
        <SkillsPanel />
      </BarModal>
      <CloseUpModal scene="card" open={panel === "contacts"} />
      <CloseUpModal scene="shots" open={panel === "lastcall"} />
      <BarModal open={panel === "arcade"} onClose={closePanel} labelledBy="arcade-title" full>
        <ArcadePanel />
      </BarModal>
      {/* the label card goes over everything, the menu included */}
      <LabelCard />
    </>
  );
}

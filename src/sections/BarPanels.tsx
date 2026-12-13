import { useEffect } from "react";
import { projects } from "../data/projects";
import { useHub, type PanelKind } from "./BarHub";
import { BarModal } from "./BarModal";
import { ChalkboardPanel } from "./ChalkboardPanel";
import { ContactsPanel } from "./ContactsPanel";
import { CounterMenu } from "./CounterMenu";
import { LabelCard } from "./LabelCard";
import { skillById } from "../data/skills";
import { LastCall } from "./LastCall";
import { SkillsPanel } from "./SkillsPanel";

/*
 * The panels that open over the bar (`BarHub.panel`), and the links into them: the old section anchors still work,
 * they now land in the bar with the right panel open. `#on-tap` is the menu booklet, `#specials` the chalkboard,
 * `#drink/<slug>` the menu open on a drink, `#bottle/<id>` a skill bottle's label card.
 */

const HASH: Record<PanelKind, string> = {
  projects: "#on-tap",
  board: "#specials",
  skills: "#menu",
  contacts: "#contact",
  lastcall: "#last-call",
};
const ROUTES = Object.fromEntries(Object.entries(HASH).map(([k, h]) => [h, k as PanelKind])) as Record<string, PanelKind>;
const DRINK = /^#drink\/(.+)$/;
const BOTTLE = /^#bottle\/(.+)$/;
/** A hash this component owns (and may clear when the panel closes). */
const ours = (h: string) => h in ROUTES || DRINK.test(h) || BOTTLE.test(h);

export function BarPanels() {
  const { panel, card, label, openPanel, openCard, openLabel, closePanel } = useHub();

  // Links in: go to the bar, then open what the hash names. On a fresh load the browser looks for the anchor before the
  // page is rendered, so the jump is done here.
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash;
      const slug = h.match(DRINK)?.[1];
      const project = slug ? projects.find((p) => p.slug === decodeURIComponent(slug)) : undefined;
      const id = h.match(BOTTLE)?.[1];
      const skill = id ? skillById(decodeURIComponent(id)) : undefined;
      const kind = ROUTES[h];
      if (!project && !skill && !kind) return;
      document.getElementById("inside")?.scrollIntoView({ behavior: "instant", block: "start" });
      if (skill) openLabel(skill.id);
      else if (project) openCard(project.slug);
      else openPanel(kind);
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, [openPanel, openCard, openLabel]);

  // What is open is kept in the address, so it can be linked; replaced, not pushed, so Back still leaves the page.
  useEffect(() => {
    const want = label ? `#bottle/${label}` : panel === "projects" && card ? `#drink/${card}` : panel ? HASH[panel] : "";
    const now = location.hash;
    if (now === want || (!want && !ours(now))) return;
    const url = new URL(location.href);
    url.hash = want;
    history.replaceState(null, "", url);
  }, [panel, card, label]);

  return (
    <>
      <BarModal open={panel === "projects"} onClose={closePanel} labelledBy="menu-title" full>
        <CounterMenu />
      </BarModal>
      <BarModal open={panel === "board"} onClose={closePanel} labelledBy="board-title" full>
        <ChalkboardPanel />
      </BarModal>
      <BarModal open={panel === "skills"} onClose={closePanel} labelledBy="skills-title" className="w-[min(94vw,860px)]">
        <SkillsPanel />
      </BarModal>
      <BarModal open={panel === "contacts"} onClose={closePanel} labelledBy="contacts-title" className="w-[min(92vw,460px)]">
        <ContactsPanel />
      </BarModal>
      <BarModal open={panel === "lastcall"} onClose={closePanel} labelledBy="last-title" className="w-[min(94vw,640px)]">
        <LastCall />
      </BarModal>
      {/* the label card goes over everything, the menu included */}
      <LabelCard />
    </>
  );
}

import { memo, useEffect, useRef, useState } from "react";
import { BottleArt, bottleSize } from "./SpriteArt";
import { ditherStyle } from "../bar/DitherDissolve";
import { Hotspot } from "../bar/Hotspot";
import { useReducedMotion } from "../bar/useScrollProgress";
import { skillNode } from "../data/dialog";
import { projects } from "../data/projects";
import { barBack } from "../data/scenes";
import { skillById } from "../data/skills";
import { GlassArt } from "./BackBar";
import { GLASS_H, GLASS_W } from "./GlassSprite";
import { useFill, useHub } from "./BarHub";
import { NamePlate } from "../bar/NamePlate";

const G = barBack.grid;
const C = barBack.counter;
const pct = (x: number, y: number, w: number, h: number) => ({ x: (x / G.w) * 100, y: (y / G.h) * 100, w: (w / G.w) * 100, h: (h / G.h) * 100 });

/**
 * Dithers a thing onto the counter while `value` is set and off when it is cleared; the last value is kept for the
 * exit. Returns what to show and the dither progress.
 */
export function useSetDown(value: string | null) {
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

/** Wall px between the dialog box and what stands right of it. */
const GAP = 3;
/** With the dialog box lowered or closed: the counter right in front of her, a little to her left hand (wall px). */
const FREE_X = Math.round((barBack.bartender.x / 100) * G.w) + 12;

/** Room for the glass itself (its box, `GLASS_W`, is wider and empty at the sides) and how far the box starts left of it. */
const GLASS_SPOT = 20;
const GLASS_PAD = (GLASS_W - GLASS_SPOT) / 2;
/** Room for the widest bottle sprite on the counter, in wall pixels. */
const BOTTLE_SPOT = 24;

/**
 * Where on the counter a thing `w` wall px wide can stand clear of the dialog box: its left edge in wall px, just right
 * of the box, or null when the box leaves no room before the card holder, or that spot is off the screen (phones, where
 * the wall runs past it, narrow windows); then it stands on the box instead. Measured from the wall (`data-bar-wall`)
 * and the box (`data-bar-dialog`'s HUD frame) on resize and after the camera moves (a phone view, a room).
 */
function useCounterSpot(w: number): number | null {
  const { talk, view, room } = useHub();
  const [x, setX] = useState<number | null>(null);
  useEffect(() => {
    let wall: HTMLElement | null = null;
    let box: HTMLElement | null = null;
    let retry = 0;
    const measure = () => {
      if (!wall || !box) return;
      const r = wall.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (!r.width || !b.width) return;
      const left = Math.ceil(((b.right - r.left) / r.width) * G.w) + GAP;
      // the thing's right edge on the screen: it must be in view, or it goes on the box
      const right = r.left + ((left + w) / G.w) * r.width;
      setX(left + w <= C.xMax && right <= innerWidth - 8 ? left : null);
    };
    const ro = new ResizeObserver(measure);
    // the dialog box may mount after the scene: look again until both are there
    const find = () => {
      wall = document.querySelector<HTMLElement>("[data-bar-wall]");
      box = document.querySelector("[data-bar-dialog]")?.closest<HTMLElement>("[data-hud]") ?? null;
      if (!wall || !box) return void (retry = window.setTimeout(find, 500));
      ro.observe(wall);
      ro.observe(box);
      measure();
    };
    find();
    window.addEventListener("resize", measure);
    // the camera slides (a transform, which the observer doesn't see): measure again once it has settled
    const settle = window.setTimeout(measure, 700);
    return () => {
      clearTimeout(retry);
      clearTimeout(settle);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [w, view, room]);
  // the box lowered to its top edge or closed covers no counter: things stand in front of her
  return talk === "open" ? x : FREE_X;
}

/**
 * What she set down on the counter right of the dialog box (`barBack.counter`): the served glass once she stops
 * holding it out (it drains as you drink, dithers off when she takes it away or it goes back), or the skill bottle she
 * took down. One wall pixel per sprite pixel, standing on the lacquer; a click brings back her lines about it. Where
 * the box leaves no room on the counter (phones, narrow windows) they stand on the box's top edge instead (`OnTheBox`);
 * with the box lowered or closed, on the counter in front of her.
 */
export const CounterTop = memo(function CounterTop({ live }: { live: boolean }) {
  const { served, handing, bottle, say, openLabel } = useHub();
  const fill = useFill();
  const glassX = useCounterSpot(GLASS_SPOT);
  const bottleX = useCounterSpot(BOTTLE_SPOT);
  const [glassSlug, gp] = useSetDown(served && !handing ? served : null);
  const [bottleId, bp] = useSetDown(bottle);
  const last = useRef(fill);
  if (served) last.current = fill;
  const glass = projects.find((x) => x.slug === glassSlug);
  const skill = bottleId ? skillById(bottleId) : undefined;
  return (
    // marked so a counter close-up can take what stands here down with the counter
    <div className="contents" data-counter-things>
      {glass && glassX !== null && (
        <Hotspot
          rect={pct(glassX - GLASS_PAD, C.y - GLASS_H, GLASS_W, GLASS_H)}
          label={`Your ${glass.drink}`}
          tag={<NamePlate name={glass.name} />}
          onClick={() => say("served")}
          live={live && gp > 0.5 && !!served}
        >
          <span className="pointer-events-none absolute inset-0" style={ditherStyle(gp, 2)}>
            <GlassArt project={glass} fill={served ? fill : last.current} />
          </span>
        </Hotspot>
      )}
      {skill && bottleX !== null && (
        <Hotspot
          rect={pct(bottleX, C.y - bottleSize(skill).h, bottleSize(skill).w, bottleSize(skill).h)}
          label={`${skill.name}: read the label`}
          tag={<NamePlate name={skill.name} abv={`${skill.abv}%`} />}
          onClick={() => {
            say(skillNode(skill.id));
            openLabel(skill.id);
          }}
          live={live && bp > 0.5 && !!bottle}
        >
          <span className="pointer-events-none absolute inset-0" style={ditherStyle(bp, 2)}>
            <BottleArt skill={skill} />
          </span>
        </Hotspot>
      )}
    </div>
  );
});

const ON_THE_BOX = "pointer-events-none absolute right-6 bottom-full -mb-1 flex flex-col items-center sm:right-10";

/**
 * Where the open box leaves no room on the counter: the served glass (once she sets it down) or the taken bottle on the
 * dialog box's top edge with its name plate. Rendered by `BartenderDialog`.
 */
export function OnTheBox() {
  const { served, handing, bottle } = useHub();
  const fill = useFill();
  const glassX = useCounterSpot(GLASS_SPOT);
  const bottleX = useCounterSpot(BOTTLE_SPOT);
  const [glassSlug, gp] = useSetDown(served && !handing ? served : null);
  const [bottleId, bp] = useSetDown(bottle);
  const last = useRef(fill);
  if (served) last.current = fill;
  const glass = projects.find((x) => x.slug === glassSlug);
  const skill = bottleId ? skillById(bottleId) : undefined;
  return (
    <>
      {glass && glassX === null && (
        <div className={`${ON_THE_BOX} w-max`} style={ditherStyle(gp, 4)} aria-hidden>
          <div className="aspect-[28/36] w-24 drop-shadow-[0_0_10px_rgba(255,95,184,0.45)]">
            <GlassArt project={glass} fill={served ? fill : last.current} />
          </div>
          <div className="-mt-0.5 mb-1">
            <NamePlate name={glass.name} />
          </div>
        </div>
      )}
      {skill && bottleX === null && (
        <div className={`${ON_THE_BOX} w-max`} style={ditherStyle(bp, 4)} aria-hidden>
          <div className="h-28 drop-shadow-[0_0_10px_rgba(255,95,184,0.35)]">
            <BottleArt skill={skill} className="h-full" style={{ aspectRatio: `${bottleSize(skill).w} / ${bottleSize(skill).h}` }} />
          </div>
          <div className="-mt-0.5 mb-1">
            <NamePlate name={skill.name} abv={`${skill.abv}%`} />
          </div>
        </div>
      )}
    </>
  );
}

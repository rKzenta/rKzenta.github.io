import type { CSSProperties } from "react";
import { Bottle, BOTTLE_H, BOTTLE_W } from "../bar/Bottle";
import { useOutlined } from "../bar/outline";
import { BOTTLES_ART, type SpriteArt } from "../data/spriteArt";
import { bottleOf, type Skill } from "../data/skills";

/** The hover outline's neon. */
export const LIT = "#ff7ac8";

/** A skill bottle's size in wall pixels: its generated sprite, else the procedural bottle's grid. */
export function bottleSize(skill: Skill): { w: number; h: number } {
  const art = BOTTLES_ART[skill.id];
  return art ? { w: art.w, h: art.h } : { w: BOTTLE_W, h: BOTTLE_H };
}

/**
 * A generated sprite (`spriteArt.ts`) as an image: at `px` CSS px per sprite pixel, or filling its box when `px` is
 * left out; `lit` lays its neon outline over it (shown with the parent's hover through `litClassName`).
 */
export function ArtImg({
  art,
  px,
  lit = false,
  litClassName = "",
  className = "",
  style,
  sink = false,
}: {
  /** One of the counter's things a close-up takes down out of its way (`closeup.css`, `data-sink`). */
  sink?: boolean;
  art: SpriteArt;
  px?: number;
  lit?: boolean;
  litClassName?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const outlined = useOutlined(lit ? art.src : undefined, LIT);
  const size: CSSProperties = px ? { width: art.w * px, height: art.h * px } : { width: "100%", height: "100%" };
  return (
    <span className={`relative block ${className}`} style={{ ...size, ...style }} aria-hidden>
      {/* on the picture, not the box: the box may have a hover lift with a transition, which would lag behind the close-up */}
      <img data-sink={sink ? "" : undefined} src={art.src} alt="" draggable={false} className="pixelated block h-full w-full" />
      {outlined && <img src={outlined} alt="" draggable={false} className={`pixelated absolute inset-0 h-full w-full ${litClassName}`} />}
    </span>
  );
}

/** A skill's bottle: its generated sprite, or the procedural `Bottle` for a skill without one. */
export function BottleArt({
  skill,
  px,
  lit = false,
  litClassName = "",
  className = "",
  style,
}: {
  skill: Skill;
  px?: number;
  lit?: boolean;
  litClassName?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const art = BOTTLES_ART[skill.id];
  if (art) return <ArtImg art={art} px={px} lit={lit} litClassName={litClassName} className={className} style={style} />;
  const fill = px ? undefined : { width: "100%", height: "100%", display: "block" };
  return (
    <span className={`relative block ${className}`} style={style} aria-hidden>
      <Bottle spec={bottleOf(skill)} px={px} style={fill} />
      {lit && <Bottle spec={bottleOf(skill)} px={px} lit className={`absolute inset-0 ${litClassName}`} style={fill} />}
    </span>
  );
}

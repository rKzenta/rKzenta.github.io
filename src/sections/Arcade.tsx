import { memo, useRef, type CSSProperties } from "react";
import { AttractScreen } from "../bar/arcade/Attract";
import { useMixer } from "../bar/audio/useMixer";
import { Guest } from "../bar/Guest";
import { Glow } from "../bar/Glow";
import { Hotspot } from "../bar/Hotspot";
import { PropCopy, PropLight, SceneLayer } from "../bar/SceneLayer";
import { useTipsy } from "../bar/tipsy";
import { TipsyGhost } from "../bar/TipsyScene";
import { Tv, type TvHandle } from "../bar/Tv";
import { crowdArt } from "../data/crowdArt";
import { ARCADE } from "../data/dialog";
import { arcadeBack, arcadeBox, arcadeRect, arcadeWall } from "../data/scenes";
import { useHub } from "./BarHub";

/*
 * The arcade corner, left of the bar through the archway: a recess over a chesterfield, two cabinets in attract mode
 * (Memory Leak plays, Merge Conflict is out of order), a vending machine of soft drinks, a TV high in the corner and a
 * drink rail. Drawn on one wall the size of the bar's (`Rooms` places it); every thing in it is a hotspot with her line.
 */

/** Hover looks for a prop copy (`PropCopy`), shown only while its hotspot is hovered or focused. */
const SHOW = "opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100";
/** Lifted by one wall pixel (`--lift`, set per prop). */
const LIFT = `${SHOW} group-hover:[translate:0_var(--lift)] group-focus-visible:[translate:0_var(--lift)]`;
/** A brighter picture. */
const BRIGHT = `${SHOW} brightness-125 saturate-110`;
/** A cabinet's screen, brighter while its hotspot is hovered. */
const SCREEN = "transition-[filter] duration-150 group-hover:brightness-150 group-focus-visible:brightness-150";
/**
 * A cabinet's marquee warming up on hover: a light blended over the marquee (`box`, wall px) that strikes on like the
 * bar's lights (`light-strike`), in the marquee's own colour. No outline: a traced edge over painted art looks crooked.
 */
function Marquee({ box, frame, color }: { box: Box; frame: Box; color: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute opacity-0 mix-blend-screen group-hover:opacity-100 group-hover:[animation:light-strike_0.55s_steps(1)_1] group-focus-visible:opacity-100"
      style={{
        left: `${((box.x - frame.x) / frame.w) * 100}%`,
        top: `${((box.y - frame.y) / frame.h) * 100}%`,
        width: `${(box.w / frame.w) * 100}%`,
        height: `${(box.h / frame.h) * 100}%`,
        background: `radial-gradient(ellipse at center, ${color}, transparent 75%)`,
      }}
    />
  );
}
type Box = { x: number; y: number; w: number; h: number };

const lift = (id: string): CSSProperties => {
  const p = arcadeWall.props.find((q) => q.id === id);
  return { "--lift": `-${(100 / (p?.h ?? 100)).toFixed(3)}%` } as CSSProperties;
};

type Thing = {
  id: string;
  label: string;
  node: string;
  look: string;
  tagAt?: "top" | "bottom" | "inside";
  sober?: boolean;
  /** A clickable part of the prop only (wall px), when a guest takes the rest; its hover look still covers the prop. */
  area?: Box;
};

/** The things that only make her talk, back to front (later ones win where boxes overlap). */
const THINGS: Thing[] = [
  { id: "poster-robot", label: "mech poster", node: ARCADE.robot, look: BRIGHT },
  { id: "poster-city", label: "city poster", node: ARCADE.city, look: BRIGHT },
  { id: "poster-martini", label: "martini poster", node: ARCADE.martini, look: BRIGHT },
  { id: "poster-night", label: "night poster", node: ARCADE.night, look: BRIGHT },
  { id: "poster-music", label: "record poster", node: ARCADE.music, look: BRIGHT },
  { id: "cartridges", label: "cartridges", node: ARCADE.cartridges, look: LIFT },
  { id: "figurine", label: "mech figurine", node: ARCADE.figurine, look: LIFT },
  { id: "cocktails", label: "someone's drinks", node: ARCADE.cocktails, look: BRIGHT },
  { id: "game-boxes", label: "game boxes", node: ARCADE.boxes, look: LIFT },
  { id: "handheld", label: "handheld", node: ARCADE.handheld, look: LIFT },
  // sitting down a minute sobers you up like a glass of water; Juno has the left cushion, you get the free ones
  { id: "sofa", label: "sit on the sofa", node: ARCADE.sofa, look: BRIGHT, tagAt: "inside", sober: true, area: { x: 126, y: 189, w: 101, h: 113 } },
];

const LIGHTS = ["cabinet-teal", "cabinet-amber", "vending"];

/** What she says about each regular. */
const REGULAR: Record<(typeof arcadeBack.guests)[number]["id"], string> = { juno: ARCADE.juno, stool: ARCADE.tam };
const W = arcadeWall.grid.w;
const H = arcadeWall.grid.h;

/** A guest's box in wall px: a guest drawn into the room carries its own place; a 2x sprite is half its size. */
function guestBox(g: (typeof arcadeBack.guests)[number]) {
  const c = crowdArt[g.id];
  if ("at" in c) return { x: c.at[0], y: c.at[1], w: c.size[0], h: c.size[1] };
  const w = c.size[0] / 2;
  const h = c.size[1] / 2;
  return "x" in g ? { x: g.x - w / 2, y: g.foot - h, w, h } : { x: 0, y: 0, w, h };
}

/**
 * The regulars: each a `Guest` with its own hotspot over it (her line about them), brighter while hovered. Each sits in
 * a box raised to `z-30` after every other hotspot, so a hovered sofa (raised to `z-30` earlier in the page) stays
 * under Juno. They sip only while the arcade is the room on screen; a sip clinks on their side of the room.
 */
const Regulars = memo(function Regulars({ live }: { live: boolean }) {
  const { say } = useHub();
  const { clink } = useMixer();
  return arcadeBack.guests.map((g) => {
    const { size, art } = crowdArt[g.id];
    const b = guestBox(g);
    const flip = "flip" in g && g.flip;
    return (
      <div
        key={g.id}
        className="group/guest absolute z-30"
        style={{ left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: `${(b.w / W) * 100}%`, height: `${(b.h / H) * 100}%` }}
      >
        <Guest
          art={art}
          size={size}
          alt={g.label}
          still={!live}
          onRaise={() => live && clink({ vel: 0.45, pan: (((b.x + b.w / 2) / W) * 2 - 1) * 0.8 })}
          className={`pointer-events-none absolute inset-0 transition-[filter] duration-150 group-hover/guest:brightness-125 group-has-[:focus-visible]/guest:brightness-125 ${flip ? "-scale-x-100" : ""}`}
        />
        <Hotspot rect={{ x: 0, y: 0, w: 100, h: 100 }} label={g.label} live={live} onClick={() => say(REGULAR[g.id])} />
      </div>
    );
  });
});

/** The arcade wall's content, filling its positioned parent (the room's box). `live`: the room can be clicked. */
export const ArcadeWall = memo(function ArcadeWall({ live }: { live: boolean }) {
  const { say, openGame, goRoom } = useHub();
  const { water } = useTipsy();
  const tv = useRef<TvHandle>(null);
  const screens = arcadeBack.screens;
  return (
    <>
      <SceneLayer
        scene={arcadeWall}
        label="The arcade corner of the bar: a leather sofa under a lit recess of games and figures, two arcade cabinets, a vending machine, a TV in the corner and a drink rail by the archway"
        className="absolute inset-0 h-full w-full"
      />
      {/* the cabinets and the vending machine are lights in the layers: lit while the bar is open */}
      {LIGHTS.map((id) => (
        <PropLight key={id} scene={arcadeWall} id={id} on />
      ))}
      <TipsyGhost scene={arcadeWall} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_40%,rgba(5,2,12,0.45))]" />
      <Glow spots={arcadeBack.glows} />

      {THINGS.map((t) => (
        <Hotspot key={t.id} rect={t.area ? pct(t.area) : arcadeRect(t.id)} label={t.label} tagAt={t.tagAt} live={live} style={lift(t.id)} onClick={() => {
            if (t.sober) water();
            say(t.node);
          }}
        >
          {t.area ? (
            <span className="absolute" style={within(arcadeBox(t.id), t.area)}>
              <PropCopy scene={arcadeWall} id={t.id} className={t.look} />
            </span>
          ) : (
            <PropCopy scene={arcadeWall} id={t.id} className={t.look} />
          )}
        </Hotspot>
      ))}
      <Hotspot rect={arcadeRect("tv")} label="TV" live={live} onClick={() => tv.current?.next()}>
        <Tv quad={relQuad(arcadeBack.tv, arcadeRect("tv"))} interactive={false} handle={tv} className="transition-[filter] duration-150 group-hover:brightness-125 group-focus-visible:brightness-125" />
      </Hotspot>
      <Hotspot
        rect={arcadeRect("vending")}
        label="vending machine"
        live={live}
        onClick={() => say(ARCADE.vending)}
      >
        <PropCopy scene={arcadeWall} id="vending" className={BRIGHT} />
      </Hotspot>
      <Hotspot rect={arcadeRect("cabinet-amber")} label="Merge Conflict · out of order" live={live} onClick={() => say(ARCADE.merge)}>
        <Marquee box={arcadeBack.marquees["cabinet-amber"]} frame={arcadeBox("cabinet-amber")} color="rgb(251 191 36 / 0.7)" />
        <AttractScreen scene={arcadeWall} quad={screens["cabinet-amber"]} frame={arcadeBox("cabinet-amber")} game="merge-conflict" className={SCREEN} />
      </Hotspot>
      <Hotspot
        rect={arcadeRect("cabinet-teal")}
        label="play Memory Leak"
        live={live}
        onClick={() => {
          say(ARCADE.leak);
          openGame("memory-leak");
        }}
      >
        <Marquee box={arcadeBack.marquees["cabinet-teal"]} frame={arcadeBox("cabinet-teal")} color="rgb(94 234 212 / 0.7)" />
        <AttractScreen scene={arcadeWall} quad={screens["cabinet-teal"]} frame={arcadeBox("cabinet-teal")} game="memory-leak" className={SCREEN} />
      </Hotspot>
      <Regulars live={live} />
      <Hotspot rect={arcadeBack.arch} label="back to the bar" tagAt="inside" live={live} onClick={() => goRoom("bar")}>
        <span className={`absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,95,184,0.25))] ${SHOW}`} />
      </Hotspot>
      <div className="scanlines pointer-events-none absolute inset-0" />
    </>
  );
});

/** A box in wall px as percent of the wall. */
const pct = (b: Box) => ({ x: (b.x / W) * 100, y: (b.y / H) * 100, w: (b.w / W) * 100, h: (b.h / H) * 100 });
/** A box placed in percent of another box (both wall px): a whole prop's copy inside a hotspot over part of it. */
const within = (b: Box, frame: Box): CSSProperties => ({
  left: `${((b.x - frame.x) / frame.w) * 100}%`,
  top: `${((b.y - frame.y) / frame.h) * 100}%`,
  width: `${(b.w / frame.w) * 100}%`,
  height: `${(b.h / frame.h) * 100}%`,
});

/** A quad in wall percent, re-expressed in percent of a box on the wall (to draw it inside that box's hotspot). */
function relQuad(quad: readonly (readonly [number, number])[], box: { x: number; y: number; w: number; h: number }) {
  return quad.map(([x, y]) => [((x - box.x) / box.w) * 100, ((y - box.y) / box.h) * 100] as const) as unknown as readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
}

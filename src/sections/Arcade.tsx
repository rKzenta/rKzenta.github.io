import { memo, useRef, type CSSProperties } from "react";
import { AttractScreen } from "../bar/arcade/Attract";
import { Glow } from "../bar/Glow";
import { Hotspot } from "../bar/Hotspot";
import { PropCopy, PropLight, SceneLayer } from "../bar/SceneLayer";
import { useTipsy } from "../bar/tipsy";
import { TipsyGhost } from "../bar/TipsyScene";
import { Tv, type TvHandle } from "../bar/Tv";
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

type Thing = { id: string; label: string; node: string; look: string; tagAt?: "top" | "bottom" | "inside"; sober?: boolean };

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
  { id: "rail-glasses", label: "drink rail", node: ARCADE.rail, look: BRIGHT },
  // sitting down a minute sobers you up like a glass of water
  { id: "sofa", label: "sit on the sofa", node: ARCADE.sofa, look: BRIGHT, tagAt: "inside", sober: true },
];

const LIGHTS = ["cabinet-teal", "cabinet-amber", "vending"];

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
        <Hotspot key={t.id} rect={arcadeRect(t.id)} label={t.label} tagAt={t.tagAt} live={live} style={lift(t.id)} onClick={() => {
            if (t.sober) water();
            say(t.node);
          }}
        >
          <PropCopy scene={arcadeWall} id={t.id} className={t.look} />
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
      <Hotspot rect={arcadeBack.arch} label="back to the bar" tagAt="inside" live={live} onClick={() => goRoom("bar")}>
        <span className={`absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,95,184,0.25))] ${SHOW}`} />
      </Hotspot>
      <div className="scanlines pointer-events-none absolute inset-0" />
    </>
  );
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

import { counterArt } from "./counterArt";
import type { GlowSpot } from "../bar/Glow";
import type { SceneLayers, SceneProp } from "../bar/SceneLayer";
import { ARCADE_ATLAS, ARCADE_PLATE, ARCADE_PROPS } from "./arcadeLayers";
import { BAR_ATLAS, BAR_PLATE, BAR_PROPS } from "./barLayers";
import { RAILING_X } from "./trainPlace";

/*
 * Overlay coordinates for the generated scenes, in percent of each layer (measured on public/art/*.png).
 * If the art is regenerated, look at the new images and move these.
 */

/**
 * The street: three 3:1 layers on one art grid (1152x384), far (sky + skyline), mid (buildings across the canal,
 * viaduct) and near (the gallery). Sprites are snapped to the art-pixel height they occupy here, so one art pixel is
 * the same size on screen for the walls and for her. Y values are art pixels from the top; x is percent of the layer.
 */
export const street = {
  grid: { w: 1152, h: 384 },
  /** Top of the railing's top rail and the walkway line under it (street-near.png). */
  railTopY: 180,
  floorY: 308,
  /**
   * Pose at the railing: 200 scene px tall, hands at 32.5% from the top rest on the top rail. Sprites are snapped at
   * 2x the scene grid (bartender-railing.png is 400 px tall), so her pixels are half the size of the walls'.
   */
  railing: { x: RAILING_X, feetY: 316, height: 200 },
  /** Pose at the bar door: 185 scene px (the door is about 210); bartender-street.png is 370 px. */
  door: { x: 79.5, feetY: 313, height: 185 },
  /** The bar's door itself with its frame (percent of the near layer): the way back in after a blackout. */
  doorRect: { x: 77, y: 25.8, w: 11.1, h: 56.3 },
  /** The blank board over the door, where the neon name goes (percent of the near layer). */
  sign: { x: 81.6, y: 13.5, w: 15.5, h: 12 },
  nearGlows: [
    { x: 67.1, y: 27, w: 7, h: 20, color: "#ff5fb8", mode: "flicker", strength: 0.55 },
    { x: 72.8, y: 50, w: 9, h: 46, color: "#22d3ee", mode: "pulse", delay: 1.2, strength: 0.3 },
    { x: 82.5, y: 25, w: 9, h: 14, color: "#fbbf24", mode: "steady", strength: 0.45 },
    { x: 97, y: 39, w: 5, h: 22, color: "#ff5fb8", mode: "pulse", delay: 2.4, strength: 0.45 },
    { x: 81.6, y: 13.5, w: 18, h: 18, color: "#ff5fb8", mode: "flicker", delay: 2.5, strength: 0.4 },
  ] satisfies GlowSpot[],
  midGlows: [
    { x: 7.5, y: 34, w: 5, h: 26, color: "#ff5fb8", mode: "pulse", strength: 0.4 },
    { x: 25.6, y: 37, w: 5, h: 20, color: "#22d3ee", mode: "blink", delay: 1, strength: 0.35 },
    { x: 37.7, y: 38, w: 3, h: 20, color: "#ff5fb8", mode: "flicker", delay: 2, strength: 0.4 },
    { x: 52.5, y: 35, w: 5, h: 26, color: "#c084fc", mode: "pulse", delay: 3.1, strength: 0.4 },
    // (the amber glow of the painted train's windows went with it: the train is a moving sprite now, phase 16)
  ] satisfies GlowSpot[],
};

const BAR_GRID = { w: 512, h: 341 };

/** Props of the art that code draws instead: the cabinet's bottles are the skill bottles (`BackBar`). */
const CODE_DRAWN = ["bottles-top", "bottles-bottom"];
/** Left out of the bar wall: the code-drawn ones, and in dev `?layers=-tv,-lantern`. */
const hiddenProps = new Set([
  ...CODE_DRAWN,
  ...(import.meta.env.DEV
    ? (new URLSearchParams(location.search).get("layers") ?? "")
        .split(",")
        .filter((s) => s.startsWith("-"))
        .map((s) => s.slice(1))
    : []),
]);

/** The bar's back wall as layers: the empty room plate and its props (`tools/art/slice.py`, `barLayers.ts`). */
export const barWall: SceneLayers = { grid: BAR_GRID, plate: BAR_PLATE, atlas: BAR_ATLAS, props: BAR_PROPS, hidden: hiddenProps };

const propById = new Map<string, SceneProp>(BAR_PROPS.map((p) => [p.id, p]));
/** Whether a prop of the bar wall is drawn. */
export const propShown = (id: string) => propById.has(id) && !hiddenProps.has(id);
/** A bar wall prop's box in percent of the wall, for `Hotspot`s and overlays. */
export function propRect(id: string) {
  const p = propById.get(id);
  if (!p) throw new Error(`no bar prop "${id}"`);
  return { x: (p.x / BAR_GRID.w) * 100, y: (p.y / BAR_GRID.h) * 100, w: (p.w / BAR_GRID.w) * 100, h: (p.h / BAR_GRID.h) * 100 };
}

/** A light spot that belongs to a prop: x/y in percent of the prop's box, so it moves and hides with it. */
type PropGlow = GlowSpot & { prop?: string };
/** The glows in wall percent, without those of hidden props. */
function wallGlows(spots: PropGlow[]): GlowSpot[] {
  return spots.flatMap(({ prop, ...g }) => {
    if (!prop) return [g];
    if (!propShown(prop)) return [];
    const r = propRect(prop);
    return [{ ...g, x: r.x + (g.x / 100) * r.w, y: r.y + (g.y / 100) * r.h }];
  });
}

/** A thing standing on the counter, its foot centred at (cx, foot) in wall px, as a box in percent. */
const standing = (cx: number, foot: number, art: { w: number; h: number }) => ({
  x: ((cx - art.w / 2) / BAR_GRID.w) * 100,
  y: ((foot - art.h) / BAR_GRID.h) * 100,
  w: (art.w / BAR_GRID.w) * 100,
  h: (art.h / BAR_GRID.h) * 100,
});

/**
 * The bar's back wall (512x341), the point-and-click hub. Its window is transparent; the display shelf, the blind
 * slats and the chalkboard word are drawn in code. Rects are {x, y, w, h} from the top-left, in percent.
 */
export const barBack = {
  grid: BAR_GRID,
  window: { left: 2.9, top: 17.3, right: 17.8, bottom: 55.7 },
  /**
   * What the window looks onto: the street of the intro (`street`, its three layers) from `x` (street px) on, `scale`
   * of the window's height and standing on its sill (the gallery's railing in front, the viaduct and its lit train
   * behind, clear of the bar's own door), the night sky (`sky`) above it.
   */
  windowView: { x: 380, scale: 0.7, sky: "#020211" },
  /** The blinds' headrail over the window (art), where the code-drawn slats hang from. */
  headrail: { x: 1.8, y: 13.6, w: 17.2, h: 3.4 },
  /** TV screen corners (x, y) in percent of the back wall, clockwise from top-left (the TV hangs at an angle); the
   * screen is drawn only while the `tv` prop is. */
  tv: [[82.6, 11.7], [96.6, 8.5], [98, 23.3], [84, 25.3]] as const,
  /** The blank chalkboard under the TV (its dark inside). */
  board: { x: 84.6, y: 34.9, w: 12.7, h: 14.1 },
  /** The jukebox radio on the back counter under the window. */
  radio: propRect("jukebox"),
  /**
   * The jukebox's little lit window between the dome and the grille (wall px; the counter's bottle hides most of the
   * grille), where the equalizer plays while the music does; its light (only while it plays).
   */
  jukebox: {
    eq: { x: 33, y: 209, w: 9, h: 5 },
    glow: wallGlows([{ prop: "jukebox", x: 50, y: 45, w: 10, h: 14, color: "#fbbf24", mode: "pulse", delay: 2.2, strength: 0.35 }]),
  },
  /**
   * The lit display shelf in the cabinet, left empty in the art for the project glasses: its inner span (x0..x1),
   * the LED strip at its top and the plank the glasses stand on (y, percent from the top).
   */
  display: { x0: 48.5, x1: 79.5, top: 30.5, y: 44.2, slots: 5 },
  /**
   * The cabinet's two bottle shelves (wall pixels): the inner span between the side posts and the top of each plank,
   * top shelf first. The skill bottles stand on them.
   */
  cabinet: { x0: 250, x1: 404, planks: [95, 217] as const },
  /** Where she stands (center, percent): on the plain wall left of the cabinet, so the display shelf stays in view. */
  bartender: { x: 34.5 },
  /** Middle of the display shelf, the third phone view. */
  shelves: { x: 64, y: 37.5 },
  /**
   * The business-card holder (`counterArt.barCardHolder`) standing on the counter top (`bar-counter.png`, its top edge
   * at wall y 261) left of the two bottles on the right, where the dialog box doesn't cover it on desktop.
   */
  cardHolder: standing(429, 271, counterArt.barCardHolder),
  /**
   * The bar mat with the bar tools (code-drawn, wall pixels), on the back counter in front of the cabinet's drawers
   * (its top at wall y 238), clear of her and above the dialog box; 2 px of headroom for the shaker when it shakes.
   */
  barTools: { x: 306, y: 220, w: 98, h: 21 },
  /**
   * The menu booklet (code-drawn, 24x9 wall px) lying on the counter top (its lacquer spans wall y 262..275), right of
   * the tap's pink reflection and left of the dialog box on wide screens.
   */
  /**
   * Where the served glass or the taken bottle stands on the counter (wall px): just right of the dialog box (measured
   * live, `CounterTop`), no further right than `xMax` (the card holder starts at 420); the foot y on the lacquer.
   */
  counter: { xMax: 416, y: 268 },
  booklet: standing(105, 271, counterArt.barBooklet),
  /** Lights over the art: the ceiling, pendant and display ones belong to the plate, the rest to their prop. */
  glows: wallGlows([
    { x: 24.7, y: 23, w: 12, h: 16, color: "#ff5fb8", mode: "pulse" },
    { x: 39.7, y: 23, w: 12, h: 16, color: "#ff5fb8", mode: "pulse", delay: 1.4 },
    { prop: "neon-martini", x: 51, y: 49, w: 10, h: 16, color: "#ff5fb8", mode: "flicker", strength: 0.6 },
    { prop: "neon-cat", x: 42, y: 50, w: 8, h: 12, color: "#e879f9", mode: "flicker", delay: 3.1, strength: 0.6 },
    { x: 64, y: 37.5, w: 36, h: 18, color: "#fb923c", mode: "pulse", delay: 0.7, strength: 0.22 },
    { prop: "lantern", x: 48, y: 54, w: 6, h: 12, color: "#fbbf24", mode: "flicker", delay: 1.9, strength: 0.5 },
    { x: 57.3, y: 4, w: 10, h: 10, color: "#ff5fb8", mode: "pulse", delay: 2.8, strength: 0.4 },
    { x: 94.4, y: 4, w: 8, h: 10, color: "#c084fc", mode: "pulse", delay: 0.4, strength: 0.4 },
  ]),
  /** The light the window throws into the room; dims when the blinds are down. */
  windowGlow: { x: 10.4, y: 36.5, w: 22, h: 46, color: "#22d3ee", mode: "steady", strength: 0.12 } satisfies GlowSpot,
};

/** A prop's box in percent of its scene, for `Hotspot`s and overlays. */
function sceneRect(scene: SceneLayers, id: string) {
  const p = scene.props.find((q) => q.id === id);
  if (!p) throw new Error(`no prop "${id}"`);
  const G = scene.grid;
  return { x: (p.x / G.w) * 100, y: (p.y / G.h) * 100, w: (p.w / G.w) * 100, h: (p.h / G.h) * 100 };
}

/** Wall pixels to percent of a 512x341 wall. */
const pt = (x: number, y: number) => [(x / BAR_GRID.w) * 100, (y / BAR_GRID.h) * 100] as const;

/**
 * The arcade corner left of the bar (1024x682, twice the bar wall's grid, so its small things hold as much detail as
 * the bar's big ones; `arcadeLayers.ts`): a recess over a chesterfield,
 * two cabinets and a vending machine, a TV high in the corner, a drink rail by the archway back to the bar (its right
 * edge meets the bar wall's left edge). The cabinet and TV screens are black in the art; code draws on them.
 */
const ARCADE_SCALE = 2;
const ARCADE_GRID = { w: BAR_GRID.w * ARCADE_SCALE, h: BAR_GRID.h * ARCADE_SCALE };
/** A point given on the bar wall's grid, on the arcade's (the coordinates below were measured on 512x341). */
const fine = (x: number, y: number) => [x * ARCADE_SCALE, y * ARCADE_SCALE] as const;

export const arcadeWall: SceneLayers = { grid: ARCADE_GRID, plate: ARCADE_PLATE, atlas: ARCADE_ATLAS, props: ARCADE_PROPS };

/** A prop of the arcade in percent of its wall. */
export const arcadeRect = (id: string) => sceneRect(arcadeWall, id);
/** A prop of the arcade in wall pixels. */
export function arcadeBox(id: string) {
  const p = ARCADE_PROPS.find((q) => q.id === id);
  if (!p) throw new Error(`no prop "${id}"`);
  return { x: p.x, y: p.y, w: p.w, h: p.h };
}

export const arcadeBack = {
  /**
   * The cabinets' screens: the glass's corners clockwise from top-left, in wall pixels (given halved, `fine`) (`AttractScreen` fills the black
   * glass inside them): slanted parallelograms under the bezel line, the top shifted right.
   */
  screens: {
    "cabinet-teal": [fine(273, 140), fine(298, 140), fine(290, 174), fine(267, 174)],
    "cabinet-amber": [fine(315, 141), fine(343, 142), fine(336, 175), fine(310, 175)],
  } as Record<string, readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]]>,
  /** The cabinets' lit marquees (wall px), where their hover light warms up. */
  marquees: {
    "cabinet-teal": { x: 536, y: 232, w: 62, h: 28 },
    "cabinet-amber": { x: 610, y: 228, w: 74, h: 36 },
  } as Record<string, { x: number; y: number; w: number; h: number }>,
  /** The TV high in the corner, hanging at an angle. */
  tv: [pt(257, 37.5), pt(307.5, 24), pt(314, 63.5), pt(264, 73)] as const,
  /**
   * The regulars (phase 10, `crowdArt`). Juno is drawn into the room itself (her sprite is at the wall's grid and
   * carries its place, `at`); a sprite guest stands at `x` (the figure's centre, wall px) on `foot` (the line its feet
   * or its stool's foot stand on), `flip` mirrors it (Tam faces the rail). Juno on the sofa's left cushion, Tam at the
   * drink rail on his own stool (the art's stool is gone). (Okke, `lean`, waits for the back room, phase 09c.)
   */
  guests: [
    { id: "juno", label: "Juno, a regular" },
    { id: "stool", label: "Tam, a regular", x: 894, foot: 540, flip: true },
  ] as const,
  /** The archway post at the right edge, the way back into the bar. */
  arch: { x: 95.5, y: 0, w: 4.5, h: 100 },
  glows: [
    // the cabinets' marquees, the cans in the vending machine's window, the recess strip
    { x: 54.3, y: 36.4, w: 8, h: 7, color: "#5eead4", mode: "pulse", strength: 0.35 },
    { x: 62.3, y: 36.4, w: 9, h: 7, color: "#fbbf24", mode: "pulse", delay: 1.3, strength: 0.35 },
    { x: 72.8, y: 47.4, w: 8, h: 22, color: "#ff5fb8", mode: "flicker", delay: 0.6, strength: 0.25 },
    { x: 22, y: 44, w: 42, h: 12, color: "#fb923c", mode: "steady", strength: 0.18 },
  ] satisfies GlowSpot[],
} as const;

/** A box in pixels of a 256x384 image, in percent of it. */
const cab = (x: number, y: number, w: number, h: number) => ({ x: (x / 256) * 100, y: (y / 384) * 100, w: (w / 256) * 100, h: (h / 384) * 100 });

/**
 * The Memory Leak cabinet up close (`public/art/arcade-cabinet.png`, 256x384, the `arcade` panel): its screen is a
 * transparent hole where the game's CRT goes, its marquee is blank for the game's name in neon.
 */
export const arcadeCabinet = {
  src: "/art/arcade-cabinet.png",
  w: 256,
  h: 384,
  /** The rows the close-up shows: from the marquee's top to just under the joystick and buttons (a big screen). */
  top: 8,
  bottom: 222,
  /** The phones' close-up: only the screen in its bezel (px of the image). */
  tight: { x0: 62, x1: 194, y0: 62, y1: 176 },
  screen: cab(74, 73, 108, 91),
  marquee: cab(60, 13, 137, 32),
} as const;

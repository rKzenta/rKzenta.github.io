import { useEffect, useState, type ReactNode } from "react";
import meta from "../../data/closeupArt.json";
import { useReducedMotion } from "../../bar/useScrollProgress";
import { between, clamp01, G, HER_X, lerp, part, Reflections, ROOM_HEAD, standing, WallSpace, type Camera, type StageView } from "./stage";

/*
 * What the card, the menu and the shots share (roadmap phase 21). One clock brings the room into a close-up: the camera
 * pushes in, the bar's counter grows a little, the one you lean on is laid under it and falls into place, and she leans
 * down on it. Leaving has its own clock and takes each of them back.
 */

const deepArt = "/art/closeup/counter-table.png";
const counterArt = "/art/closeup/counter-front.png";

/** Her frames. On one canvas: leaning, reaching to her side, pressing something down near her, pushing it to you. */
const FRAMES: Record<string, string> = {
  lean: "/art/closeup/her-lean.png",
  take: "/art/closeup/her-take.png",
  near: "/art/closeup/her-near.png",
  far: "/art/closeup/her-far.png",
};
/**
 * The shot game's own frames (`meta.shots.her`): drawn leaning on a counter, so her body ends at its far edge and her
 * forearms lie whole on it. Each is placed with that edge on her canvas's base row.
 */
const SHOTS_FRAMES: Record<string, string> = {
  lean: "/art/closeup/her-shots-lean.png",
  chin: "/art/closeup/her-shots-chin.png",
  arms: "/art/closeup/her-shots-arms.png",
  cheek: "/art/closeup/her-shots-cheek.png",
};
const SHOTS_HER = meta.shots.her as Record<string, number[]>;
export type Pose = "lean" | "take" | "near" | "far" | "arms" | "chin" | "cheek";
/** The shots' own frame where there is one (her last reach is the card's `far`, cut at the table's edge). */
const frame = (pose: Pose, deep: boolean) => (deep && SHOTS_FRAMES[pose]) || FRAMES[pose];
const CARD_POSES: Pose[] = ["lean", "take", "near", "far"];

/** Her head in the idle pose, sprite px: the close-up frames of height 340 have it as big. */
const HEAD = 175;
/** The row of the counter's edge on the bar wall. */
export const EDGE_ROW = 261;
const FRONT_H = 97;
/** The shot game's table: its wood in perspective and the lip, for a camera tilted down at it. */
const DEEP_H = meta.shots.table.h;
/** How much the bar's counter grows before it falls: its top corners, cut 19 px in, then stand off the screen. */
const BAR_GROWTH = 1.13;

/** A move that starts at once and settles: things in a hand don't wait for it. */
export const quick = (ms: number, a: number, b: number) => 1 - (1 - clamp01((ms - a) / (b - a))) ** 3;

/** Where the pointer is, -1..1 from the middle of the screen, for the parallax. */
export function usePointer() {
  const reduced = useReducedMotion();
  const [at, setAt] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    if (reduced) return;
    const on = (e: PointerEvent) => setAt([(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]);
    addEventListener("pointermove", on);
    return () => removeEventListener("pointermove", on);
  }, [reduced]);
  return at;
}

/** The close-up's final framing: the camera, the counter's edge on the screen, and her `k` screen px per sprite px. She stands `sink` wall px in on the counter. */
export function framing(camera: Camera, edge: number, k: number, sink = 6) {
  const her = meta.her;
  const bottom = edge + sink * camera.s;
  const box = { left: camera.x + HER_X * camera.s - her.mid * k, top: bottom - her.base * k, w: her.w * k, h: her.h * k };
  /** A point of her canvas on the screen. */
  const tip = ([x, y]: number[]) => [box.left + x * k, box.top + y * k] as const;
  return { camera, edge, k, box, tip };
}
export type Framing = ReturnType<typeof framing>;

/** What the room does at `ms` of the way in and `u` of the way out. */
export function room(ms: number, u: number) {
  // the push in: the wall, the counter and she all move at their own rate; leaving takes each of them back
  const p = part(ms, 80, 700) * (1 - part(u, 450, 1150));
  // she leans in only once the counter has come up over her, and straightens while it still covers her. Poses cut,
  // as in the room: a dissolve between two drawings of her reads as a ghost
  const herIn = ms >= 790 && u < 425;
  // the bar's counter grows a little first, just past both sides of the screen; only then is the one you lean on laid
  // under it, so nothing of it shows round the bar's cut corners. Then the grown one falls away. Leaving runs the
  // other way round
  const grow = part(ms, 0, 260) * (1 - part(u, 800, 1180));
  const drop = part(ms, 280, 700) * (1 - part(u, 450, 800));
  const under = ms >= 280 && u < 800;
  // the room dims only behind her: not before she is in front of it, and it is light again before she goes back
  const dim = 0.28 * part(ms, 800, 1100) * (1 - part(u, 100, 420));
  return { p, herIn, grow, drop, under, dim, moved: p > 0 || grow > 0 };
}

/** The camera on its way to `end`, and her head walking from the room's figure to the lean frames. */
export function walk(W: number, H: number, end: Framing, p: number, [px, py]: [number, number], pan = 0) {
  const stand = standing(W, H);
  const her = meta.her;
  const pushed = between(stand, end.camera, p);
  // the wall behind her drifts against the pointer
  const camera = { s: pushed.s, x: pushed.x - pan - Math.round(px * 6 * p), y: pushed.y - Math.round(py * 4 * p) };
  // her head is where the room's figure walks to, and what the lean frames are placed by
  const roomHead = [pushed.x + ROOM_HEAD.x * pushed.s, pushed.y + ROOM_HEAD.y * pushed.s];
  const headX = lerp(roomHead[0], end.box.left + her.headX * end.k, p);
  const headY = lerp(roomHead[1], end.box.top + her.headY * end.k, p);
  const head = lerp(ROOM_HEAD.size * pushed.s, HEAD * (300 / 340) * end.k, p);
  return { stand, pushed, camera, headX, headY, head, pan };
}

export type Moment = ReturnType<typeof room> & ReturnType<typeof walk>;

/** How the one wall of the bar stands under a close-up. */
export function roomView(m: Moment): StageView {
  return {
    camera: m.camera,
    gone: m.moved ? 1 : 0,
    her: !m.herIn,
    dim: m.dim,
    head: m.p > 0 ? { x: m.headX - m.pan, y: m.headY, size: m.head } : undefined,
  };
}

/** A thing of the bar's counter drawn again where the bar has it, by its box in percent of the wall. */
export function BarThing({ rect, src }: { rect: { x: number; y: number; w: number; h: number }; src: string }) {
  return <img src={src} alt="" draggable={false} className="pixelated absolute" style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.w}%`, height: `${rect.h}%` }} />;
}

/**
 * The counter you lean on, the bar's own one falling away in front of it, and her. `children` lie on the counter, under
 * her hands; `onBar` stands on the bar's counter and goes down with it. `wide` is how far the screen's content reaches
 * past its right edge, for a camera that pans. `deep` lays the counter with all its wood; `poses` are the frames of her
 * the scene uses. `below` lies on the counter beneath her hands and arms (what she pushes across); `children` are over her.
 */
export function CloseRoom({ W, H, m, end, pose, wide = 0, deep = false, poses = CARD_POSES, onBar, below, children }: { W: number; H: number; m: Moment; end: Framing; pose: Pose; wide?: number; deep?: boolean; poses?: Pose[]; onBar?: ReactNode; below?: ReactNode; children?: ReactNode }) {
  const { p, herIn, grow, drop, under, moved, stand, pushed, camera, headX, headY, head, pan } = m;
  const her = meta.her;
  const edge = lerp(stand.y + EDGE_ROW * stand.s, end.edge, p);
  const lk = head / (HEAD * (300 / 340));
  const herBox = { left: headX - her.headX * lk, top: headY - her.headY * lk, width: her.w * lk, height: her.h * lk };
  const newS = end.camera.s * lerp(1.15, 1, p);
  const frontH = deep ? DEEP_H : FRONT_H;
  /** A frame's box on the screen: the card's share one canvas, the others sit on it. */
  const boxOf = (name: Pose) => {
    const own = deep ? SHOTS_HER[name] : undefined; // frames of the shot game only; the card's share one canvas
    return own ? { left: herBox.left + own[0] * lk, top: herBox.top + own[1] * lk, width: own[2] * lk, height: own[3] * lk } : herBox;
  };
  const herAt = pushed.x + HER_X * pushed.s;

  // the bar's own counter once more, pixel for pixel over itself, so it can fall away above the new one
  const scale = lerp(1, BAR_GROWTH, grow);
  const sink = drop * (H - edge + 91 * camera.s);
  const counterRows = `inset(${(EDGE_ROW / G.h) * 100}% 0 0 0)`;

  return (
    <div className="absolute inset-0" style={{ translate: `${-pan}px 0` }}>
      {/* mounted all along, so nothing is decoded on the frame it is first shown */}
      <div className="absolute inset-0" style={{ visibility: under ? "visible" : "hidden" }}>
        {/* under the rail, where a tall screen runs on */}
        <div className="absolute bottom-0 bg-[#12061c]" style={{ left: 0, right: -wide, top: edge + (frontH - 1) * newS }} />
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: G.w, height: frontH, transform: `translate(${herAt - HER_X * newS}px, ${edge}px) scale(${newS})` }}>
          <img src={deep ? deepArt : counterArt} alt="" draggable={false} className="pixelated absolute top-0 left-0 max-w-none" style={{ width: G.w, height: frontH }} />
          <Reflections edge={262} h={58} style={{ top: 3 }} />
        </div>
      </div>
      <div className="absolute inset-0" style={{ visibility: moved && drop < 1 ? "visible" : "hidden", translate: `0 ${sink}px` }}>
        <WallSpace W={W} H={H} camera={pushed}>
          <div
            className="absolute inset-0"
            style={{ transform: scale > 1 ? `scale(${scale})` : undefined, transformOrigin: `${(HER_X / G.w) * 100}% ${(EDGE_ROW / G.h) * 100}%` }}
          >
            <img src="/art/bar-counter.png" alt="" draggable={false} className="pixelated absolute bottom-0 left-0 w-full" />
            {onBar}
            {/* the room's scanlines, over the counter only */}
            <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgb(255_255_255/0.035)_0_1px,transparent_1px_3px)]" style={{ clipPath: counterRows }} />
          </div>
        </WallSpace>
      </div>

      <div
        className="absolute rounded-[50%] bg-black/55 blur-md"
        style={{ visibility: herIn ? "visible" : "hidden", left: headX - (her.leanW / 2) * lk * 0.9, width: her.leanW * lk * 0.9, top: herBox.top + her.base * lk - 8 * pushed.s, height: 14 * pushed.s }}
      />
      {below}
      {poses.map((name) => (
        <img key={name} src={frame(name, deep)} alt="" draggable={false} className="pixelated pointer-events-none absolute max-w-none" style={{ ...boxOf(name), visibility: herIn && pose === name ? "visible" : "hidden" }} />
      ))}
      {children}
    </div>
  );
}

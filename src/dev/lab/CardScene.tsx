import { useEffect, useMemo, useState } from "react";
import { quadMatrix } from "../../bar/perspective";
import { useReducedMotion } from "../../bar/useScrollProgress";
import { contacts, profile } from "../../data/profile";
import { barBack } from "../../data/scenes";
import { counterArt as bar } from "../../data/counterArt";
import cardArt from "./art/card.png";
import holderArt from "./art/card-holder.png";
import counterArt from "./art/counter-front.png";
import gloveHold from "./art/glove-hold.png";
import gloveReach from "./art/glove-reach.png";
import meta from "./art/poses.json";
import { between, G, HER_X, clamp01, lerp, lying, mix, OnQuad, part, Reflections, ROOM_HEAD, standing, upright, WallSpace, type Camera, type Quad, type StageView } from "./stage";

/*
 * The business card on one clock (ms): the camera pushes in on the counter while she leans down on it; she reaches to
 * the holder on her right, takes a card, slides it across the counter to you, and your gloved hand picks it up and
 * turns it face up. Leaving has its own clock: you keep the card (it goes down into your pocket), she straightens and
 * the camera pulls back. The framing is measured from the screen (the counter's edge always at the same height), and
 * the wall is fitted under it.
 */

export const CARD_MS = 3370;
/** How long the way in really takes: the whole clock played a little faster, its rhythm kept. */
export const CARD_TIME = CARD_MS * 0.85;
export const EXIT_MS = 1200;
/** The holder sprite: the bar's own one up close, its front card written on. */
const HOLDER = { w: 102, h: 72 };

/** Her frames, all on one canvas: leaning, reaching to the holder, the card pressed near her, and pushed to you. */
const FRAMES = import.meta.glob<string>("./art/her-{lean,take,near,far}.png", { eager: true, import: "default" });
type Pose = "lean" | "take" | "near" | "far";
const frame = (pose: Pose) => FRAMES[`./art/her-${pose}.png`];
/** When each pose starts, ms. */
const POSES: [number, Pose][] = [[0, "lean"], [1130, "take"], [1630, "near"], [2030, "far"], [2530, "lean"]];
/** A move that starts at once and settles: things in a hand don't wait for it. */
const quick = (ms: number, a: number, b: number) => 1 - (1 - clamp01((ms - a) / (b - a))) ** 3;

/** Her head in the idle pose, sprite px: the close-up frames of height 340 have it as big. */
const HEAD = 175;
/** The row of the counter's edge on the bar wall. */
const EDGE_ROW = 261;
const FRONT_H = 97;
/** How much the bar's counter grows before it falls: its top corners, cut 19 px in, then stand off the screen. */
const BAR_GROWTH = 1.13;
const CARD = { w: 380, h: 220 };

const at = (c: Camera, x: number, y: number) => [c.x + x * c.s, c.y + y * c.s] as const;

function layout(W: number, H: number) {
  const narrow = 1.5 * H > 1.2 * W;
  const edge = H * (narrow ? 0.6 : 0.72);
  const s = (Math.max(W, 1.5 * H) / G.w) * 1.04;
  // a margin of wall on both sides, for the parallax
  const x = Math.min(-8, Math.max(W - G.w * s + 8, W * (narrow ? 0.38 : 0.39) - HER_X * s));
  const camera: Camera = { s, x, y: edge - 262 * s };
  const her = meta.her;
  const bottom = edge + 6 * s;
  const cx = x + HER_X * s;
  const reach = her.take[0] - her.mid;
  // she fits under the top of the screen; on a narrow one she is smaller and the camera follows her hand instead
  const k = Math.min(s * 0.5, (bottom - H * 0.03) / her.base, narrow ? (W * 0.88) / reach : (W * 0.96 - cx) / reach);
  const box = { left: cx - her.mid * k, top: bottom - her.base * k, w: her.w * k, h: her.h * k };
  const tip = ([tx, ty]: number[]) => [box.left + tx * k, box.top + ty * k] as const;
  const hw = (HOLDER.w / 2) * s * (narrow ? 0.8 : 1);
  const hh = (hw * HOLDER.h) / HOLDER.w;
  const take = tip(her.take);
  const holder = { cx: take[0] + hw * 0.12, bottom: Math.max(edge + 22 * s, take[1] + hh * 0.8), w: hw };
  const pan = Math.max(0, holder.cx + hw / 2 + 6 - W);
  return { narrow, edge, camera, k, box, take, near: tip(her.near), far: tip(her.far), holder, pan };
}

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

/** The card's back: the owner's emblem, a neon glass, in pixels. */
function useBack() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 144;
    canvas.height = 80;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fbe3cf";
    ctx.fillRect(0, 0, 144, 80);
    ctx.fillStyle = "#4a1a6a";
    ctx.fillRect(0, 0, 144, 3), ctx.fillRect(0, 77, 144, 3), ctx.fillRect(0, 0, 3, 80), ctx.fillRect(141, 0, 3, 80);
    ctx.fillRect(7, 7, 130, 66);
    ctx.fillStyle = "#ff5fb8";
    for (let y = 0; y < 16; y += 2) ctx.fillRect(56 + y, 22 + y, 32 - y * 2, 2);
    ctx.fillRect(71, 36, 2, 18);
    ctx.fillRect(62, 54, 20, 2);
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(80, 16, 2, 8);
    ctx.fillRect(84, 14, 4, 4);
    return canvas.toDataURL();
  }, []);
}

function CardText() {
  return (
    <>
      <p className="font-pixel text-xs text-[#9d4edd]">{profile.handle} · owner</p>
      <h2 className="selectable mt-2 font-pixel text-2xl leading-tight">{profile.name}</h2>
      <p className="selectable mt-2 font-mono text-sm">{profile.role}</p>
      {/* printed like the rest of the card, from the left: your thumb holds the bottom right corner */}
      <ul className="mt-3 border-t-2 border-dashed border-[#c9b3d6] pt-2">
        {contacts.map((c) => (
          <li key={c.label}>
            <a href={c.href} target="_blank" rel="noopener noreferrer" className="group flex w-fit items-baseline gap-3 py-2 pr-2 font-mono text-sm text-[#4a1a6a] hover:text-[#c2185b]">
              <span className="font-pixel text-[10px] text-[#7a5aa0] uppercase">{c.label}</span>
              <span className="selectable border-b-2 border-dotted border-[#c9b3d6] pb-0.5 group-hover:border-[#c2185b]">{c.value}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

const face = { background: `url(${cardArt}) center / 100% 100% no-repeat` };

/** The moment of the scene, worked out once for the wall under it and for what lies over it. */
function moment(W: number, H: number, t: number, out: number, [px, py]: [number, number]) {
  const ms = t * CARD_MS;
  const u = out * EXIT_MS;
  const end = layout(W, H);
  const stand = standing(W, H);
  const her = meta.her;
  // the push in: the wall, the counter and she all move at their own rate; leaving takes each of them back
  const p = part(ms, 80, 700) * (1 - part(u, 450, 1150));
  const pushed = between(stand, end.camera, p);
  // where the screen is too narrow for her reach, the camera follows her hand to the holder and back
  const pan = end.pan * (part(ms, 980, 1230) - part(ms, 1630, 1930)) * (1 - part(u, 0, 300));
  // the wall behind her drifts against the pointer
  const camera = { s: pushed.s, x: pushed.x - pan - Math.round(px * 6 * p), y: pushed.y - Math.round(py * 4 * p) };
  // she leans in only once the counter has come up over her, and straightens while it still covers her. Poses cut,
  // as in the room: a dissolve between two drawings of her reads as a ghost
  const herIn = ms >= 790 && u < 425;
  // the bar's counter grows a little first, just past both sides of the screen; only then is the one you lean on laid
  // under it, so nothing of it shows round the bar's cut corners. Then the grown one falls away. Leaving runs the
  // other way round
  const grow = part(ms, 0, 260) * (1 - part(u, 800, 1180));
  const drop = part(ms, 280, 700) * (1 - part(u, 450, 800));
  const under = ms >= 280 && u < 800;
  const moved = p > 0 || grow > 0;
  // her head is where the room's figure walks to, and what the lean frames are placed by
  const roomHead = [pushed.x + ROOM_HEAD.x * pushed.s, pushed.y + ROOM_HEAD.y * pushed.s];
  const headX = lerp(roomHead[0], end.box.left + her.headX * end.k, p);
  const headY = lerp(roomHead[1], end.box.top + her.headY * end.k, p);
  const head = lerp(ROOM_HEAD.size * pushed.s, HEAD * (300 / 340) * end.k, p);
  return { ms, u, end, stand, p, pushed, pan, camera, herIn, headX, headY, head, grow, drop, under, moved };
}

export function cardStage(W: number, H: number, t: number, out: number, pointer: [number, number]): StageView {
  const m = moment(W, H, t, out, pointer);
  return {
    camera: m.camera,
    gone: m.moved ? 1 : 0,
    her: !m.herIn,
    // the room dims only behind her: not before she is in front of it, and it is light again before she goes back
    dim: 0.28 * part(m.ms, 800, 1100) * (1 - part(m.u, 100, 420)),
    head: m.p > 0 ? { x: m.headX - m.pan, y: m.headY, size: m.head } : undefined,
  };
}

export function CardScene({ W, H, t, out, pointer }: { W: number; H: number; t: number; out: number; pointer: [number, number] }) {
  const back = useBack();
  const [px, py] = pointer;
  const { ms, u, end, stand, p, pushed, pan, camera, herIn, headX, headY, head, grow, drop, under, moved } = moment(W, H, t, out, pointer);
  const her = meta.her;
  const k = end.k;

  const edge = lerp(stand.y + EDGE_ROW * stand.s, end.edge, p);
  const lk = head / (HEAD * (300 / 340));
  const herBox = { left: headX - her.headX * lk, top: headY - her.headY * lk, width: her.w * lk, height: her.h * lk };
  const newS = end.camera.s * lerp(1.15, 1, p);
  const herAt = pushed.x + HER_X * pushed.s;

  // the holder is the small one on the bar until the middle of the push, then the big one, on its way
  const [smallX, smallFoot] = at(pushed, 429, 271);
  const hw = lerp(20 * pushed.s, end.holder.w, p);
  const holderX = lerp(smallX, end.holder.cx, p);
  const holderFoot = lerp(smallFoot, end.holder.bottom, p);
  const bigHolder = p >= 0.5;
  const hh = bigHolder ? (hw * HOLDER.h) / HOLDER.w : (hw * bar.barCardHolder.h) / bar.barCardHolder.w;

  const now = POSES.reduce((n, [from], i) => (ms >= from ? i : n), 0);

  // the card: out of the stack into her fingers → pressed to the counter → pushed to you → up in your hand. It sets
  // off a moment before her drawing changes, so the two read as one motion
  const fromStack = upright(end.holder.cx, end.holder.bottom - hh * 0.62, hw * 0.7, hw * 0.38);
  const inFingers = upright(end.take[0] - 6 * k, end.take[1] + 8 * k, 52 * k, 28 * k);
  const pressed = lying(end.near[0], end.near[1] + 2 * k, 62 * k, 28 * k, 0.84);
  const pushedTo = lying(end.far[0] + 4 * k, end.far[1] + 2 * k, 88 * k, 42 * k, 0.84);
  const lies = mix(mix(mix(fromStack, inFingers, quick(ms, 1290, 1460)), pressed, quick(ms, 1570, 1730)), pushedTo, quick(ms, 1970, 2190));
  const gloveUp = quick(ms, 2620, 2870);
  const rise = quick(ms, 2820, CARD_MS - 20);
  const gripping = ms >= 2870;

  const fit = end.narrow ? Math.min(1, (W - 44) / CARD.w) : Math.min(1.25, (W * 0.4) / CARD.w);
  const rx = end.narrow ? W / 2 : W * 0.73;
  const ry = H * (end.narrow ? 0.73 : 0.46);
  const reading: Quad = upright(rx, ry, CARD.w * fit, CARD.h * fit);

  // eight drawn frames of a turn: the card narrows to its edge and widens again with the other face
  const turn = Math.round(rise * 8) / 8;
  const flat = mix(pushedTo, reading, rise);
  const midX = (flat[0][0] + flat[1][0] + flat[2][0] + flat[3][0]) / 4;
  const squash = Math.max(0.06, Math.abs(Math.cos(turn * Math.PI)));
  const arc = Math.sin(Math.PI * rise) * H * 0.07;
  const turning = flat.map(([x, y], i) => {
    // the edge that comes toward you grows a little while the card stands on its side
    const grow = Math.sin(turn * Math.PI) * (i === 1 || i === 2 ? 0.1 : -0.04);
    const mid = i < 2 ? -1 : 1;
    return [midX + (x - midX) * squash, y - arc + mid * grow * CARD.h * fit * 0.5] as const;
  }) as unknown as Quad;

  const done = ms >= CARD_MS;
  const front = turn > 0.5;
  const rising = ms >= 2820;

  // your glove: it comes up to the card, then holds it by the lower right corner; its pixels are as big as hers
  const g = (CARD.w * fit) / meta.hold.cardW;
  const below = (1 - gloveUp) * H * 0.6;
  const aim = [(pushedTo[0][0] + pushedTo[2][0]) / 2, (pushedTo[0][1] + pushedTo[2][1]) / 2] as const;
  const held = done ? reading : turning;
  const gripLeft = (held[1][0] + held[2][0]) / 2 - meta.hold.cardRight * g;
  const gripTop = (held[2][1] + held[3][1]) / 2 - meta.hold.cardBottom * g;

  // leaving: what you hold goes down to your pocket; a card not yet taken just fades away
  const taken = t >= 1;
  const pocket = taken ? part(u, 0, 450) : 0;
  const cardOpacity = taken ? 1 : 1 - part(u, 0, 250);
  // the parallax of what you hold, nearest of all
  const drift = `${Math.round(px * 14) * rise}px ${Math.round(py * 9) * rise}px`;

  // the bar's own counter once more, pixel for pixel over itself, so it can fall away above the new one
  const scale = lerp(1, BAR_GROWTH, grow);
  const sink = drop * (H - edge + 91 * camera.s);
  const barThing = (rect: { x: number; y: number; w: number; h: number }, src: string) => (
    <img src={src} alt="" draggable={false} className="pixelated absolute" style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.w}%`, height: `${rect.h}%` }} />
  );
  const counterRows = `inset(${(EDGE_ROW / G.h) * 100}% 0 0 0)`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ translate: `${-pan}px 0` }}>
        {/* mounted all along, so nothing is decoded on the frame it is first shown */}
        <div className="absolute inset-0" style={{ visibility: under ? "visible" : "hidden" }}>
          {/* under the rail, where a tall screen runs on */}
          <div className="absolute bottom-0 bg-[#12061c]" style={{ left: 0, right: -end.pan, top: edge + (FRONT_H - 1) * newS }} />
          <div className="absolute top-0 left-0 origin-top-left" style={{ width: G.w, height: FRONT_H, transform: `translate(${herAt - HER_X * newS}px, ${edge}px) scale(${newS})` }}>
            <img src={counterArt} alt="" draggable={false} className="pixelated absolute top-0 left-0 max-w-none" style={{ width: G.w, height: FRONT_H }} />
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
              {barThing(barBack.booklet, bar.barBooklet.src)}
              {/* the room's scanlines, over the counter only */}
              <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgb(255_255_255/0.035)_0_1px,transparent_1px_3px)]" style={{ clipPath: counterRows }} />
            </div>
          </WallSpace>
        </div>

        <div
          className="absolute rounded-[50%] bg-black/55 blur-md"
          style={{ visibility: herIn ? "visible" : "hidden", left: headX - (her.leanW / 2) * lk * 0.9, width: her.leanW * lk * 0.9, top: herBox.top + her.base * lk - 8 * pushed.s, height: 14 * pushed.s }}
        />
        <img
          src={bigHolder ? holderArt : bar.barCardHolder.src}
          alt=""
          draggable={false}
          className="pixelated absolute max-w-none"
          style={{ visibility: moved ? "visible" : "hidden", left: holderX - hw / 2, top: holderFoot - hh, width: hw, height: hh, filter: "drop-shadow(0 6px 4px rgba(0,0,0,.55))" }}
        />
        {/* under her fingers while it is hers */}
        {ms >= 1290 && !rising && cardOpacity > 0 && (
          <div style={{ opacity: cardOpacity }}>
            <OnQuad quad={lies} w={144} h={80} style={{ filter: "drop-shadow(0 4px 3px rgba(0,0,0,.6))" }}>
              <img src={back} alt="" draggable={false} className="pixelated h-full w-full" />
            </OnQuad>
          </div>
        )}
        {(["lean", "take", "near", "far"] as const).map((pose) => (
          <img key={pose} src={frame(pose)} alt="" draggable={false} className="pixelated absolute max-w-none" style={{ ...herBox, visibility: herIn && POSES[now][1] === pose ? "visible" : "hidden" }} />
        ))}
      </div>

      {/* your hand and the card in it: they drift after the pointer, and sway a little once you hold it */}
      <div
        className="absolute inset-0"
        style={{ visibility: gloveUp > 0 && pocket < 1 && cardOpacity > 0 ? "visible" : "hidden", opacity: cardOpacity, translate: `0 ${pocket * H * 0.9}px`, scale: `${1 + pocket * 0.15}`, transformOrigin: `${rx}px ${ry}px` }}
      >
        <div className="absolute inset-0 transition-[translate] duration-300 ease-out" style={{ translate: drift }}>
          <div className={`absolute inset-0 ${done && !out ? "lab-sway" : ""}`}>
            {/* one card all the way: its face is there as it turns over, and it only stops being warped at the end */}
            {rising && (
              <div
                data-card
                className={`absolute top-0 left-0 origin-top-left ${done ? "pointer-events-auto" : ""}`}
                style={{
                  width: CARD.w,
                  height: CARD.h,
                  filter: "drop-shadow(0 14px 14px rgba(0,0,0,.62))",
                  ...(done ? { left: (rx - (CARD.w * fit) / 2) / fit, top: (ry - (CARD.h * fit) / 2) / fit, zoom: fit } : { transform: quadMatrix(CARD.w, CARD.h, turning) }),
                }}
              >
                {front ? (
                  <div className="pixelated h-full w-full px-8 py-6 text-[#1c1028]" style={face}>
                    <CardText />
                  </div>
                ) : (
                  <img src={back} alt="" draggable={false} className="pixelated h-full w-full" />
                )}
              </div>
            )}
            <img
              src={gloveReach}
              alt=""
              draggable={false}
              className="pixelated absolute max-w-none"
              style={{ visibility: gripping ? "hidden" : undefined, left: aim[0] - meta.reach.tip[0] * g, top: aim[1] - meta.reach.tip[1] * g + below, width: meta.reach.w * g, height: meta.reach.h * g }}
            />
            <img
              src={gloveHold}
              alt=""
              draggable={false}
              className="pixelated absolute max-w-none"
              style={{ visibility: gripping ? undefined : "hidden", left: gripLeft, top: gripTop, width: meta.hold.w * g, height: meta.hold.h * g }}
            />
          </div>
        </div>
      </div>

      {done && !out && (
        // under the card, clear of your hand on its right
        <p className="absolute rounded bg-bg/80 px-2 py-0.5 font-mono text-xs text-text/90" style={{ left: rx - (CARD.w * fit) / 2 + 4, top: ry + (CARD.h * fit) / 2 + 10 }}>
          take one. the bar is open every night.
        </p>
      )}
    </div>
  );
}

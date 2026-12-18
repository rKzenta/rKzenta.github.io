import { useMemo } from "react";
import { quadMatrix } from "../../bar/perspective";
import { contacts, profile } from "../../data/profile";
import { barBack } from "../../data/scenes";
import { counterArt as bar } from "../../data/counterArt";
import meta from "../../data/closeupArt.json";
import { BarThing, calmFor, CloseRoom, framing, quick, room, roomView, SoftShadow, walk, type Pose } from "./closeup";
import { G, HER_X, lerp, lying, mix, OnQuad, part, upright, type Camera, type Quad, type StageView } from "./stage";

const cardArt = "/art/closeup/card.png";
const holderArt = "/art/closeup/card-holder.png";
const gloveHold = "/art/closeup/glove-hold.png";
const gloveReach = "/art/closeup/glove-reach.png";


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

/** When each pose starts, ms. */
const POSES: [number, Pose][] = [[0, "lean"], [1130, "take"], [1630, "near"], [2030, "far"], [2530, "lean"]];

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
  const cx = x + HER_X * s;
  const reach = her.take[0] - her.mid;
  // she fits under the top of the screen; on a narrow one she is smaller and the camera follows her hand instead
  const k = Math.min(s * 0.5, (edge + 6 * s - H * 0.03) / her.base, narrow ? (W * 0.88) / reach : (W * 0.96 - cx) / reach);
  const framed = framing(camera, edge, k);
  const hw = (HOLDER.w / 2) * s * (narrow ? 0.8 : 1);
  const hh = (hw * HOLDER.h) / HOLDER.w;
  const take = framed.tip(her.take);
  const holder = { cx: take[0] + hw * 0.12, bottom: Math.max(edge + 22 * s, take[1] + hh * 0.8), w: hw };
  const pan = Math.max(0, holder.cx + hw / 2 + 6 - W);
  return { ...framed, narrow, take, near: framed.tip(her.near), far: framed.tip(her.far), holder, pan };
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
      <h2 id="contacts-title" className="selectable mt-2 font-pixel text-2xl leading-tight">{profile.name}</h2>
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
function moment(W: number, H: number, t: number, out: number, pointer: [number, number]) {
  const ms = t * CARD_MS;
  const u = out * EXIT_MS;
  const end = layout(W, H);
  // where the screen is too narrow for her reach, the camera follows her hand to the holder and back
  const pan = end.pan * (part(ms, 980, 1230) - part(ms, 1630, 1930)) * (1 - part(u, 0, 300));
  const r = room(ms, u, calmFor(W, H));
  return { ms, u, end, ...r, ...walk(W, H, end, r.p, pointer, pan) };
}

export function cardStage(W: number, H: number, t: number, out: number, pointer: [number, number]): StageView {
  return roomView(moment(W, H, t, out, pointer));
}

export function CardScene({ W, H, t, out, pointer }: { W: number; H: number; t: number; out: number; pointer: [number, number] }) {
  const back = useBack();
  const [px, py] = pointer;
  const m = moment(W, H, t, out, pointer);
  const { ms, u, end, p, pushed, moved } = m;
  const k = end.k;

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

  return (
    <div className="pointer-events-none absolute inset-0 overflow-clip">
      <CloseRoom
        W={W}
        H={H}
        m={m}
        end={end}
        pose={POSES[now][1]}
        wide={end.pan}
        onBar={<BarThing rect={barBack.booklet} src={bar.barBooklet.src} />}
        below={
          <>
            <div className="absolute" style={{ visibility: moved ? "visible" : "hidden", left: holderX - hw / 2, top: holderFoot - hh, width: hw, height: hh }}>
              <SoftShadow dy={6} blur={4} alpha={0.55} />
              <img src={bigHolder ? holderArt : bar.barCardHolder.src} alt="" draggable={false} className="pixelated absolute inset-0 h-full w-full max-w-none" />
            </div>
            {/* under her fingers while it is hers */}
            {ms >= 1290 && !rising && cardOpacity > 0 && (
              <div style={{ opacity: cardOpacity }}>
                <OnQuad quad={lies} w={144} h={80}>
                  <SoftShadow dy={4} blur={3} />
                  <img src={back} alt="" draggable={false} className="pixelated relative h-full w-full" />
                </OnQuad>
              </div>
            )}
          </>
        }
      />

      {/* your hand and the card in it: they drift after the pointer, and sway a little once you hold it */}
      <div
        className="absolute inset-0"
        style={{ visibility: gloveUp > 0 && pocket < 1 && cardOpacity > 0 ? "visible" : "hidden", opacity: cardOpacity, translate: `0 ${pocket * H * 0.9}px`, scale: `${1 + pocket * 0.15}`, transformOrigin: `${rx}px ${ry}px` }}
      >
        <div className="absolute inset-0 transition-[translate] duration-300 ease-out" style={{ translate: drift }}>
          <div className={`absolute inset-0 ${done && !out ? "closeup-sway" : ""}`}>
            {/* one card all the way: its face is there as it turns over, and it only stops being warped at the end */}
            {rising && (
              <div
                data-card
                className={`absolute top-0 left-0 origin-top-left ${done ? "pointer-events-auto" : ""}`}
                style={{
                  width: CARD.w,
                  height: CARD.h,
                  ...(done ? { left: (rx - (CARD.w * fit) / 2) / fit, top: (ry - (CARD.h * fit) / 2) / fit, zoom: fit } : { transform: quadMatrix(CARD.w, CARD.h, turning) }),
                }}
              >
                <SoftShadow dy={14} blur={14} alpha={0.62} />
                {front ? (
                  <div className="pixelated relative h-full w-full px-8 py-6 text-[#1c1028]" style={face}>
                    <CardText />
                  </div>
                ) : (
                  <img src={back} alt="" draggable={false} className="pixelated relative h-full w-full" />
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

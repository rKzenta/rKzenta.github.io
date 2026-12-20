import { TRAIN, VIADUCT } from "./trainArt";

/*
 * The street's layout and the opening camera move, worked out without React or the scene, so the loading screen can
 * draw the same picture before the street exists. `Story.tsx` lays the street out with the same numbers.
 *
 * Left of the street is the dark: only the viaduct goes on there (its tile repeated). The page opens with the camera
 * out in it, the train standing on the viaduct in the middle of the screen. Then the train speeds up to the right, the
 * camera goes with it, holds it in frame, eases out and stops where the street starts (her at the railing); the train
 * keeps its speed and leaves the frame. All of it is one shift `s` of the street's layers (CSS px, in the mid layer's
 * terms; the near layer moves 1/0.45 of it, the far one a third), from `S` down to 0.
 */

/** The street's layers are this much taller than the screen (the sky's top is cropped). */
export const STREET_ZOOM = 1.12;
/** Her place at the railing, % of the street's width: the camera centres on it at the top of the page. */
export const RAILING_X = 30;
/** The street's grid (all three layers). */
export const STREET_W = 1152;
export const STREET_H = 384;
/** How fast each layer follows the camera, and the mid layer's drop (a share of its height). */
export const PARALLAX = { far: 0.15, mid: 0.45, near: 1 } as const;
export const MID_DROP = 0.05;
/** No beam ahead of the nose any more (kept for the timetable's run lengths). */
export const BEAM = 0;
/** The canal's surface under the viaduct, and how far down the train's lit windows are mirrored in it (street px). */
export const WATER_Y = 308;
export const REFLECT_BOTTOM = 346;
/** The train's canvas, in street px: the sprite, and under it, down to the water, its reflection. */
export const TRAIN_BOX = { w: TRAIN.w, h: REFLECT_BOTTOM - TRAIN.y };
/** How far the viaduct goes on into the dark, street px (at most: `darkLength` is what a screen needs). */
export const TAIL = 2400;
/** At most this many street px of a layer's left edge fade into the dark. */
export const EDGE = 36;

/** The train's cruising speed (street px a second), how long it takes from standing, the camera's slowing down. */
export const SPEED = 140;
export const ACCEL_S = 3;
export const EASE_S = 2.6;

let laid: [number, number] | null = null;

/**
 * The viewport the street is laid out in: `[innerWidth, the px height of CSS 100vh]`. The street sizes itself in CSS
 * `vh` (`Story.tsx`), and on a phone `100vh` is the height with the address bar hidden, not `innerHeight`; the
 * opening's numbers have to come from the same height or the loading screen's shot and the street's differ. It is
 * also steady while the address bar comes and goes. Measured with a hidden probe (works before any stylesheet),
 * again after a resize.
 */
export function layoutViewport(): [number, number] {
  if (laid) return laid;
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;visibility:hidden;pointer-events:none";
  document.documentElement.append(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  laid = [innerWidth, h > 0 ? h : innerHeight];
  return laid;
}
addEventListener("resize", () => (laid = null));

/** The street's box for a viewport: its width and the size of one street px, in CSS px; the camera at the top. */
export function streetBox(vw: number, vh: number) {
  const sw = Math.max(3 * STREET_ZOOM * vh, vw);
  const cam = Math.min(Math.max(0, (sw * RAILING_X) / 100 - vw / 2), sw - vw);
  return { sw, sh: sw / 3, px: sw / STREET_W, cam };
}

/** How far each layer moves for a shift of the mid layer. */
export const SHIFT_K = { far: PARALLAX.far / PARALLAX.mid, mid: 1, near: PARALLAX.near / PARALLAX.mid } as const;

/**
 * The opening move for a viewport: `S`, the shift the camera starts at (CSS px), long enough that the street's mid and
 * near layers are past the screen's right edge and only the viaduct shows, and for the moves below; `x0`, where the
 * train stands (its left edge, street px; in the dark, so below 0); the times (s): speeding up, steady, slowing down;
 * `edge`, how much of each layer's left edge fades (street px; none of it is on screen once the camera stops).
 */
export function opening(vw: number, vh: number) {
  const { sh, px, cam } = streetBox(vw, vh);
  const v = SPEED * px;
  const midLeft = -PARALLAX.mid * cam;
  // A screen too narrow for the whole train (a phone) starts zoomed out around it, so the loading shows all of it, and
  // the camera comes in to the street's own scale on the way. `zoom` is that scale, `ox`/`oy` its centre (the train's
  // middle); `right`/`left`: how far the zoomed-out view reaches, in the street's unzoomed screen px.
  const zoom = Math.min(1, (FIT * vw) / (TRAIN.w * px));
  const ox = vw / 2;
  const oy = vh - sh + MID_DROP * sh + (TRAIN.y + TRAIN.h / 2) * px;
  const right = ox + (vw - ox) / zoom;
  const left = ox - ox / zoom;
  const reach = Math.max(right - midLeft, (right + cam) / SHIFT_K.near) + 8;
  const moves = (v * (ACCEL_S + EASE_S)) / 2;
  const S = Math.max(reach, moves);
  const steady = (S - moves) / v;
  const x0 = Math.round((vw / 2 - midLeft - S) / px - TRAIN.w / 2);
  const seen = (layer: keyof typeof PARALLAX) => Math.max(0, Math.min(EDGE, Math.floor((PARALLAX[layer] * cam) / px)));
  return {
    S,
    x0,
    px,
    v,
    accel: ACCEL_S,
    steady,
    ease: EASE_S,
    total: ACCEL_S + steady + EASE_S,
    edge: { mid: seen("mid"), near: seen("near") },
    zoom,
    ox,
    oy,
    viewLeft: left,
  };
}

/** The whole train takes at most this share of the screen's width in the opening shot. */
const FIT = 0.92;

/** A rect on the unzoomed screen as the zoomed-out opening shot shows it. */
function zoomed(o: Opening, r: { left: number; top: number; width: number; height: number }) {
  return { left: o.ox + (r.left - o.ox) * o.zoom, top: o.oy + (r.top - o.oy) * o.zoom, width: r.width * o.zoom, height: r.height * o.zoom };
}
export type Opening = ReturnType<typeof opening>;

/** The camera's shift `t` seconds into the move. */
export function shiftAt(o: Opening, t: number) {
  const { S, v, accel, steady, ease } = o;
  if (t <= 0) return S;
  if (t < accel) return S - (v * t * t) / (2 * accel);
  if (t < accel + steady) return S - (v * accel) / 2 - v * (t - accel);
  const u = Math.min(1, (t - accel - steady) / ease);
  return ((v * ease) / 2) * (1 - u) ** 2;
}

/**
 * The dark's layers, each a strip of the street's height left of its x=0, moving `k` times the mid layer's shift: the
 * mid layer's own (the viaduct's tail, the haze, the water), and two bands of city silhouettes further off in the fog.
 */
export const DARK = { far: 0.7, near: 0.85, mid: 1 } as const;
export type DarkLayer = keyof typeof DARK;

/** How much of a dark layer's strip a screen needs (street px left of x=0), and how far right of 0 it may reach
 * while staying off screen once the camera stops. */
export function darkSpan(vw: number, vh: number, layer: DarkLayer) {
  const { px, cam } = streetBox(vw, vh);
  const o = opening(vw, vh);
  const k = DARK[layer];
  const p = PARALLAX.mid * k;
  // from the zoomed-out view's left edge (left of the screen's) to x=0
  const left = Math.min(TAIL, Math.ceil((k * o.S - p * cam - o.viewLeft) / px) + 24);
  const right = Math.max(0, Math.min(140, Math.floor((p * cam) / px)));
  return { left, right, x0: o.x0 };
}

/** A box of a dark layer (street px, x below 0) on screen while the camera waits (CSS px), zoom included. */
export function darkRect(vw: number, vh: number, layer: DarkLayer, box: { x: number; y: number; w: number; h: number }) {
  const { sh, px, cam } = streetBox(vw, vh);
  const o = opening(vw, vh);
  const k = DARK[layer];
  const left = -PARALLAX.mid * k * cam + k * o.S;
  const top = vh - sh + MID_DROP * sh;
  return zoomed(o, { left: left + box.x * px, top: top + box.y * px, width: box.w * px, height: box.h * px });
}

/** The train's canvas on screen while the camera waits (CSS px). */
export function trainRect(vw: number, vh: number) {
  const o = opening(vw, vh);
  return darkRect(vw, vh, "mid", { x: o.x0, y: TRAIN.y, w: TRAIN_BOX.w, h: TRAIN_BOX.h });
}

export { VIADUCT };

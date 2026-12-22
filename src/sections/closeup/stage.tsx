import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { quadMatrix, type Pt } from "../../bar/perspective";
import { seeded } from "../../bar/random";
import { composeLayers } from "../../bar/SceneLayer";
import { barBack, barWall } from "../../data/scenes";

/*
 * The parts the three close-ups share (roadmap phase 21). The background is always the bar itself (the real one under
 * the clear panel), only moved by the camera; what is added over it is drawn apart: the near counter, its reflections
 * (from the composed wall, so they follow any change to the room) and the scene's own things.
 */

export const G = barBack.grid;
export const HER_X = (barBack.bartender.x / 100) * G.w;

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** The eased part of `t` between `a` and `b`, 0..1. */
export const part = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));

/** A number that walks to its target over `ms` for a whole unit. */
export function useTween(target: number, ms: number) {
  const [v, setV] = useState(target);
  const at = useRef(v);
  at.current = v;
  useEffect(() => {
    const from = at.current;
    if (from === target) return;
    if (!ms) return setV(target);
    const start = performance.now();
    const time = ms * Math.abs(target - from);
    let raf = requestAnimationFrame(function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / time));
      setV(from + (target - from) * t);
      if (t < 1) raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export type Quad = readonly [Pt, Pt, Pt, Pt];
export const mix = (a: Quad, b: Quad, t: number) => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)] as const) as unknown as Quad;
/** A sheet lying flat: its near edge `w` wide, `depth` deep around (cx, cy), the far edge narrower. */
export function lying(cx: number, cy: number, w: number, depth: number, taper = 0.82): Quad {
  const far = cy - depth / 2;
  const near = cy + depth / 2;
  const half = (w * taper) / 2;
  return [[cx - half, far], [cx + half, far], [cx + w / 2, near], [cx - w / 2, near]];
}
export const upright = (cx: number, cy: number, w: number, h: number): Quad => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];

/** Plain HTML of its own size laid onto a quad of the screen. */
export function OnQuad({ quad, w, h, children, style }: { quad: Quad; w: number; h: number; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, height: h, transform: quadMatrix(w, h, quad), ...style }}>
      {children}
    </div>
  );
}

/**
 * The neon of the room mirrored in a lacquered top, at the wall's grid: one light per column of the composed wall,
 * drawn as a vertical streak in three flat tones with a ragged end, rippled by a pixel here and there.
 */
export function Reflections({ edge, h, style }: { edge: number; h: number; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    composeLayers(barWall).then((wall) => {
      const ctx = ref.current?.getContext("2d");
      const from = wall.getContext("2d")?.getImageData(0, 0, G.w, G.h).data;
      if (!live || !ctx || !from) return;
      // the bright, saturated pixels of the wall above, summed per column
      const column = Array.from({ length: G.w }, (_, x) => {
        let r = 0, g = 0, b = 0, sum = 0;
        for (let y = 0; y < Math.min(G.h, edge); y++) {
          const i = (y * G.w + x) * 4;
          const max = Math.max(from[i], from[i + 1], from[i + 2]);
          const min = Math.min(from[i], from[i + 1], from[i + 2]);
          const power = max && from[i + 3] ? ((max - min) / max) ** 2 * (max / 255) ** 4 : 0;
          r += from[i] * power, g += from[i + 1] * power, b += from[i + 2] * power, sum += power;
        }
        return [r, g, b, sum] as const;
      });
      // neighbours share their light, so a streak is a few pixels wide
      const lights = column.map((_, x) => {
        const sum = [0, 0, 0, 0];
        for (let j = -2; j <= 2; j++) column[Math.min(G.w - 1, Math.max(0, x + j))].forEach((v, c) => (sum[c] += v));
        return { color: `rgb(${sum.slice(0, 3).map((v) => Math.round(v / (sum[3] || 1))).join(" ")})`, power: sum[3] };
      });
      const peak = Math.max(1e-6, ...lights.map((l) => l.power));
      const rnd = seeded(11);
      const shift = Array.from({ length: h }, () => rnd.int(-1, 2));
      const ragged = Array.from({ length: G.w }, () => rnd.range(0.82, 1.18));
      ctx.clearRect(0, 0, G.w, h);
      for (let x = 0; x < G.w; x++)
        for (let y = 0; y < h; y++) {
          // every fifth row is a seam of the lacquer
          if (y % 5 === 4) continue;
          const at = Math.min(G.w - 1, Math.max(0, x + shift[y]));
          const strength = Math.sqrt(lights[at].power / peak);
          if (strength < 0.3) continue;
          const t = y / (h * strength * ragged[x >> 1]);
          if (t > 1 || (t > 0.78 && (x + y) % 2)) continue;
          ctx.globalAlpha = t < 0.3 ? 0.42 : t < 0.6 ? 0.26 : 0.14;
          ctx.fillStyle = lights[at].color;
          ctx.fillRect(x, y, 1, 1);
        }
    }, () => {});
    return () => {
      live = false;
    };
  }, [edge, h]);
  return <canvas ref={ref} width={G.w} height={h} className="pixelated pointer-events-none absolute left-0 mix-blend-screen" style={{ width: G.w, height: h, ...style }} aria-hidden />;
}

export type Camera = {
  /** Screen px per wall px, and where the wall's top left corner is on the screen. */
  s: number;
  x: number;
  y: number;
};

/** The element of `Rooms` a close-up moves: the bar itself is the close-up's background. */
const cameraElement = () => document.querySelector<HTMLElement>("[data-bar-camera]");

/** The bar's wall as it stands on the screen, measured when a close-up is ready (and again on a resize). */
let stood: Camera | null = null;

/**
 * Measures where `Rooms` has the bar's wall, with the camera's own transform taken off for the reading. Read off the
 * page, not worked out from the screen size: on a phone CSS `100vh` (what `Rooms` sizes the wall by) is not
 * `innerHeight` while the address bar shows, and the last frame of the way out would not land on the bar.
 */
export function measureStanding(): Camera | null {
  const cam = cameraElement();
  const wall = document.querySelector<HTMLElement>("[data-bar-wall]");
  if (!cam || !wall || !wall.offsetWidth) return (stood = null);
  const kept = cam.style.transform;
  cam.style.transform = "";
  // by the boxes' centres and layout sizes, so the drinks' slight sway of the scene doesn't skew the reading
  const c = cam.getBoundingClientRect();
  const w = wall.getBoundingClientRect();
  const s = wall.offsetWidth / G.w;
  const x = (w.left + w.right) / 2 - ((c.left + c.right) / 2 - cam.offsetWidth / 2) - wall.offsetWidth / 2;
  const y = (w.top + w.bottom) / 2 - ((c.top + c.bottom) / 2 - cam.offsetHeight / 2) - wall.offsetHeight / 2;
  cam.style.transform = kept;
  return (stood = { s, x, y });
}
export const forgetStanding = () => void (stood = null);

/** The bar as `Rooms` shows it, standing at the counter (worked out from the screen until it has been measured). */
export function standing(W: number, H: number): Camera {
  if (stood) return stood;
  const bw = Math.max(W, 1.5 * H);
  return { s: bw / G.w, x: (W - bw) / 2, y: (H - bw / 1.5) / 2 };
}

export const between = (a: Camera, b: Camera, t: number): Camera => ({ s: lerp(a.s, b.s, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

/** The wall's own css box (as the bar shows it standing) put under the camera: what is drawn in it lines up with it. */
export function WallSpace({ W, H, camera, className = "", style, children }: { W: number; H: number; camera: Camera; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const at = standing(W, H);
  const bw = G.w * at.s;
  return (
    <div className="absolute top-0 left-0 origin-top-left" style={{ width: G.w, height: G.h, transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.s})` }}>
      <div className={`absolute top-0 left-0 origin-top-left ${className}`} style={{ width: bw, height: bw / 1.5, transform: `scale(${1 / at.s})`, ...style }}>
        {children}
      </div>
    </div>
  );
}

/** How a close-up wants the room: where the camera is, and what of the bar's own gets out of the way. */
export type StageView = {
  camera: Camera;
  /** 0..1: the bar's counter, stools and the things on it gone down out of the way. */
  gone: number;
  /** The room's bartender is shown; a close-up that draws her itself hides her. */
  her: boolean;
  dim?: number;
  /** Where her head should be on the screen and how big, when a close-up walks her toward it. */
  head?: { x: number; y: number; size: number };
};

/** Her head on the room's canvas: the point (wall px) and its height; and where that point is on the canvas. */
export const ROOM_HEAD = { x: HER_X - 75 + 185 * 0.5, y: 61.4 + 90 * 0.5, size: 175 * 0.5 };

const HELD = ["--gone", "--hx", "--hy", "--hk"];

/**
 * The bar itself under the camera: no copy of it (a second room mounted for each close-up came up with blank canvases
 * and doubled the live work); the real one is moved by a transform written straight onto `Rooms`' camera element each
 * frame, with what of it gets out of the way (`closeup.css`). Its bartender is moved, not swapped for a copy. Back at
 * the standing view the transform is gone, so the bar the panel closes onto is the one the last frame showed. `live`
 * false (the scene not ready yet) leaves the bar alone.
 */
export function Stage({ W, H, camera, gone, her, dim = 0, head, live = true }: StageView & { W: number; H: number; live?: boolean }) {
  const at = standing(W, H);
  useLayoutEffect(() => {
    const el = cameraElement();
    if (!el || !live) return;
    const k = camera.s / at.s;
    const tx = camera.x - k * at.x;
    const ty = camera.y - k * at.y;
    const rest = Math.abs(k - 1) < 1e-4 && Math.abs(tx) < 0.05 && Math.abs(ty) < 0.05 && !gone && her && !head;
    el.toggleAttribute("data-closeup", !rest);
    el.style.transform = rest ? "" : `translate(${tx}px, ${ty}px) scale(${k})`;
    el.style.setProperty("--gone", String(gone));
    el.toggleAttribute("data-closeup-nobody", !her);
    el.toggleAttribute("data-closeup-moving", !!head);
    if (head) {
      // css px of the wall's box per screen px
      const per = 1 / k;
      el.style.setProperty("--hx", `${(head.x - camera.x - ROOM_HEAD.x * camera.s) * per}px`);
      el.style.setProperty("--hy", `${(head.y - camera.y - ROOM_HEAD.y * camera.s) * per}px`);
      el.style.setProperty("--hk", String(head.size / (ROOM_HEAD.size * camera.s)));
    }
  });
  // a scene that goes (the panel closed by a blackout, say) leaves the bar as it stands
  useLayoutEffect(
    () => () => {
      const el = cameraElement();
      if (!el) return;
      el.style.transform = "";
      HELD.forEach((p) => el.style.removeProperty(p));
      ["data-closeup", "data-closeup-nobody", "data-closeup-moving"].forEach((a) => el.removeAttribute(a));
    },
    [],
  );
  return <div className="pointer-events-none absolute inset-0 bg-[#05020c]" style={{ opacity: dim }} />;
}

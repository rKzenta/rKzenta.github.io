/*
 * The loading screen, before any of the app is there: plain DOM and canvases, no React and no stylesheet. It is the
 * opening shot of the street: out in the dark left of it, where the viaduct runs out of the fog, city silhouettes stand
 * in the haze and the fog drifts, the train stands in the middle of the screen. Its windows light up car by car as the
 * site arrives, the destination board and the headlights come on last. The street is put up under it in the same shot
 * (`trainPlace.ts`, `voidDraw.ts`, then the street's own canvases measured), drawn from the same clock, so on the street
 * the screen is simply taken away and the train sets off with the camera (`boot.ts`); a page that opens elsewhere sees
 * the train roll off to the right and the screen fade.
 */
import { TRAIN } from "../data/trainArt";
import { darkRect, darkSpan, layoutViewport, STREET_H, TRAIN_BOX, trainRect, type DarkLayer } from "../data/trainPlace";
import { CANVAS_H, CANVAS_W, drawTrain, loadTile, loadTrainArt, WINDOW_COUNT, type TrainArt } from "../sections/trainDraw";
import { CITY_FOG, drawCityFog, drawDarkMid, drawFog, drawSkyline } from "../sections/voidDraw";

/** Frames a second. */
const FPS = 12;
/** The screen waits no longer than this for its picture to catch up with the loading. */
const CATCH_UP_MS = 300;
/** The share of the loading the windows stand for; the board blinks in over the rest. */
const WINDOWS_SHARE = 0.9;
/** The finished picture stays this long before it goes. */
const LIT_MS = 550;
/** Rolling off the screen when the page doesn't open on the street. */
const LEAVE_MS = 1400;
/** The street's train is followed only within this many CSS px of where the screen has it. */
const FOLLOW_PX = 2;
/** The street's own background: the dark the viaduct runs through. */
const DARK_BG = "linear-gradient(#05030c,#140a26 60%,#1d0f33)";

type Rect = { left: number; top: number; width: number; height: number };

function place(el: HTMLElement, r: Rect, shown: boolean) {
  el.style.cssText =
    `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;` +
    `image-rendering:pixelated;visibility:${shown ? "visible" : "hidden"}`;
}

/** `revealMs`: the drawing stays hidden this long, so a load done sooner never shows it. */
export function loadingScreen({ revealMs = 200 }: { revealMs?: number } = {}) {
  const root = document.createElement("div");
  root.dataset.loader = "";
  root.setAttribute("role", "progressbar");
  root.setAttribute("aria-label", "Loading the bar");
  root.setAttribute("aria-valuemin", "0");
  root.setAttribute("aria-valuemax", "100");
  root.style.cssText = `position:fixed;inset:0;z-index:100;overflow:hidden;background:#05030c ${DARK_BG} no-repeat`;
  // the street's own viewport (CSS 100vh, not `innerHeight`: on a phone they differ while the address bar shows), so
  // the shot drawn here is the street's; re-read on a resize (a turned phone), the strips keep the first one's size
  let [vw, vh] = layoutViewport();
  const span = (layer: DarkLayer) => darkSpan(vw, vh, layer);
  const make = (w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  const strip = (layer: DarkLayer, half = false) => {
    const s = span(layer);
    const w = s.left + s.right;
    return { s, c: half ? make(Math.ceil(w / 2), STREET_H / 2) : make(w, STREET_H), est: () => darkRect(vw, vh, layer, { x: -s.left, y: 0, w, h: STREET_H }) };
  };
  // the dark's pictures (the same the street draws), back to front, and the train
  const cityFog = {
    s: { left: CITY_FOG.left, right: CITY_FOG.right, x0: 0 },
    c: make(Math.ceil((CITY_FOG.left + CITY_FOG.right) / 2), STREET_H / 2),
    est: () => darkRect(vw, vh, "mid", { x: -CITY_FOG.left, y: 0, w: CITY_FOG.left + CITY_FOG.right, h: STREET_H }),
  };
  const layers = { far: strip("far"), near: strip("near"), mid: strip("mid"), fog: strip("mid", true), cityfog: cityFog };
  const canvas = make(CANVAS_W, CANVAS_H);
  // where things are: worked out from the screen's size until the street is there to be measured
  let follow: Record<string, Element> | null = null;
  let rect: Rect = trainRect(vw, vh);
  // nothing but the dark for a moment: when everything is cached the screen is gone before it shows
  let seen = false;
  let art: TrainArt | null = null;
  let tiled = false;
  const fit = () => {
    [vw, vh] = layoutViewport();
    rect = trainRect(vw, vh);
    const at: Record<string, Rect> = {};
    for (const [name, l] of Object.entries(layers)) at[name] = l.est();
    // the street's background is as tall as its stage (100vh), which on a phone isn't the window
    root.style.backgroundSize = `100% ${vh}px`;
    if (follow) {
      // the street's elements are taken over only where they stand where this screen has them: a street laid out
      // from other numbers must never make the shot jump (it would be cut off on a phone)
      const t = follow.train.getBoundingClientRect();
      const off = Math.max(Math.abs(t.left - rect.left), Math.abs(t.top - rect.top), Math.abs(t.width - rect.width));
      if (t.width > 0 && off <= FOLLOW_PX) {
        for (const [name, el] of Object.entries(follow)) {
          const r = el.getBoundingClientRect();
          if (r.width > 0) (name === "train" ? (rect = r) : (at[name] = r));
        }
      } else if (import.meta.env.DEV) console.warn(`loading screen: the street's train is ${off.toFixed(1)} px off, not followed`);
      const s = follow.street.getBoundingClientRect();
      if (s.height > 0) root.style.backgroundSize = `100% ${s.height}px`;
      root.style.backgroundPosition = `0 ${s.top}px`;
    }
    for (const [name, l] of Object.entries(layers)) place(l.c, at[name], seen && tiled);
    place(canvas, rect, seen && !!art);
  };
  // for those who won't wait for the train: the quick read (`/cv/`), beside the progress bar rather than in it (a
  // progress bar's content is hidden from assistive tech), shown with the picture
  const quick = document.createElement("a");
  quick.href = "/cv/";
  quick.textContent = "quick read \u25b8";
  quick.style.cssText =
    "position:fixed;right:16px;bottom:16px;z-index:101;padding:6px 10px;font:12px/1 monospace;color:#fde68a;" +
    "background:#05030ccc;border:1px solid #3a2352;text-decoration:none;visibility:hidden";
  fit();
  addEventListener("resize", fit);
  const reveal = setTimeout(() => {
    seen = true;
    quick.style.visibility = "visible";
    fit();
  }, revealMs);
  root.append(layers.far.c, layers.near.c, layers.mid.c, layers.fog.c, layers.cityfog.c, canvas);
  document.body.append(root, quick);
  drawCityFog(layers.cityfog.c.getContext("2d")!, vw, vh);
  drawSkyline(layers.far.c.getContext("2d")!, layers.far.s, false);
  drawSkyline(layers.near.c.getContext("2d")!, layers.near.s, true);
  const ctx = canvas.getContext("2d")!;
  const fogCtx = layers.fog.c.getContext("2d")!;
  const fogBuf = { img: undefined as unknown as ImageData };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  let target = 0;
  let shown = 0;

  /** The first window on screen: the ones behind it light at once, so a phone sees its part of the train fill up. */
  const firstSeen = () => {
    const px = rect.width / TRAIN_BOX.w;
    return Math.max(0, TRAIN.windows.findIndex(([x, , w]) => rect.left + (x + w) * px > 0));
  };
  const paint = () => {
    // the same clock as the street's, so the shot under the screen matches it
    const now = performance.now() / 1000;
    drawFog(fogCtx, layers.fog.s, now, fogBuf);
    if (!art) return;
    const first = firstSeen();
    const share = Math.min(1, shown / WINDOWS_SHARE);
    const windows = first + Math.floor(share * (WINDOW_COUNT - first));
    const t = still ? 0 : (performance.now() - t0) / 1000;
    const board = shown >= 1 || (shown > 0.92 && Math.floor(t * 9) % 2 === 0);
    drawTrain(ctx, art, { windows, cab: shown >= 1, board }, now, layers.mid.s.x0);
  };
  loadTrainArt().then((a) => {
    art = a;
    fit();
    paint();
  }, () => {});
  loadTile().then((im) => {
    drawDarkMid(layers.mid.c.getContext("2d")!, layers.mid.s, im);
    tiled = true;
    fit();
  }, () => {});
  // the picture follows the loading smoothly, so the windows don't come on all at once
  const tick = () => {
    const gap = target - shown;
    shown = gap < 0.02 ? target : shown + Math.max(0.02, gap * 0.35);
    paint();
  };
  const loop = still ? 0 : setInterval(tick, 1000 / FPS);
  paint();
  return {
    root,
    set(share: number) {
      target = share;
      root.setAttribute("aria-valuenow", String(Math.round(share * 100)));
      if (still) {
        shown = share;
        paint();
      }
    },
    /** From now on the shot follows the street under the screen: its train, the dark's canvases, its background. */
    follow() {
      const q = (sel: string) => document.querySelector(sel);
      const found = {
        train: q('[data-train="street"]'),
        far: q('[data-void="far"]'),
        near: q('[data-void="near"]'),
        mid: q('[data-void="mid"]'),
        fog: q('[data-void="fog"]'),
        cityfog: q('[data-void="cityfog"]'),
        street: q("[data-street]"),
      };
      if (Object.values(found).every(Boolean)) follow = found as Record<string, Element>;
      fit();
      paint();
    },
    /** Draws the finished picture, waiting a moment for it to get there, and a beat with it lit. */
    async finish() {
      target = 1;
      const from = performance.now();
      while (seen && !still && shown < 1 && performance.now() - from < CATCH_UP_MS) await new Promise((done) => setTimeout(done, 40));
      shown = 1;
      paint();
      if (seen && !still) await new Promise((done) => setTimeout(done, LIT_MS));
    },
    /** The train rolls off to the right (the page opens somewhere else than the street). */
    async leave() {
      if (still || !seen) return;
      const anim = canvas.animate([{ transform: "none" }, { transform: `translateX(${innerWidth - rect.left}px)` }], {
        duration: LEAVE_MS,
        easing: "cubic-bezier(0.55, 0, 0.9, 0.6)",
        fill: "forwards",
      });
      await anim.finished.catch(() => {});
    },
    /** Whether the drawing has been on screen at all. */
    seen: () => seen,
    remove: () => {
      clearTimeout(reveal);
      clearInterval(loop);
      removeEventListener("resize", fit);
      root.remove();
      quick.remove();
    },
  };
}

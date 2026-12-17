/*
 * The loading screen, before any of the app is there: plain DOM and one small canvas in the pixel font, no React and no
 * stylesheet. A dark skyline lights up window by window as the site arrives, and the bar's sign on the roof comes on
 * last.
 */
import { glyphRows, textWidth } from "../bar/pixelFont";
import { seeded } from "../bar/random";

const W = 128;
const H = 72;
const PINK = "#ff5fb8";
const HOT = "#ffd6ec";
const DIM = "#2c1a40";

const rect = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

/** `text` in the 5x7 font, its top-left corner at (x, y). */
function word(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  [...text].forEach((ch, i) =>
    glyphRows(ch).forEach((row, gy) => [...row].forEach((bit, gx) => bit === "1" && rect(ctx, color, x + i * 6 + gx, y + gy))),
  );
}

/** One frame: `share` of the loading done (0..1), `t` seconds on screen (held at 0 under reduced motion). */
function city(ctx: CanvasRenderingContext2D, share: number, t: number) {
  const r = seeded(7);
  const windows: { x: number; y: number; order: number; color: string }[] = [];
  for (let x = 0; x < W; ) {
    const w = r.int(9, 17);
    const h = r.int(18, 44);
    rect(ctx, r.pick(["#140c22", "#190f2b", "#1c1028"]), x, H - h, w, h);
    rect(ctx, "#2c1a40", x, H - h, w, 1);
    for (let wy = H - h + 3; wy < H - 3; wy += 4)
      for (let wx = x + 2; wx < x + w - 2; wx += 3)
        windows.push({ x: wx, y: wy, order: r.next(), color: r.pick(["#fde68a", "#fde68a", "#ff5fb8", "#c084fc", "#22d3ee"]) });
    x += w + 1;
  }
  for (const w of windows) rect(ctx, w.order < share * 0.6 ? w.color : "#241538", w.x, w.y, 1, 2);
  // the roof sign, on its two struts
  const text = "rKzenta";
  const x0 = Math.floor((W - textWidth(text)) / 2);
  rect(ctx, "#3a2352", x0 + 6, 18, 1, 14);
  rect(ctx, "#3a2352", x0 + textWidth(text) - 7, 18, 1, 14);
  rect(ctx, "#0a0510", x0 - 3, 7, textWidth(text) + 6, 11);
  const on = share >= 1 || (share > 0.92 && Math.floor(t * 9) % 2 === 0);
  word(ctx, text, x0, 9, on ? HOT : DIM);
  if (on) rect(ctx, PINK, x0 - 3, 19, textWidth(text) + 6, 1);
}

/** Frames a second. */
const FPS = 12;
/** The screen waits no longer than this for its picture to catch up with the loading. */
const CATCH_UP_MS = 300;

export function loadingScreen() {
  const root = document.createElement("div");
  root.dataset.loader = "";
  root.setAttribute("role", "progressbar");
  root.setAttribute("aria-label", "Loading the bar");
  root.setAttribute("aria-valuemin", "0");
  root.setAttribute("aria-valuemax", "100");
  root.style.cssText = "position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#0a0510";
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const fit = () => {
    // whole device pixels per canvas pixel, so a phone can use more of its width
    const dpr = devicePixelRatio || 1;
    const k = Math.max(1, Math.min(Math.floor(7 * dpr), Math.floor(Math.min((innerWidth * dpr) / W, (innerHeight * dpr) / H)))) / dpr;
    canvas.style.cssText = `width:${W * k}px;height:${H * k}px;image-rendering:pixelated;visibility:${seen ? "visible" : "hidden"}`;
  };
  // nothing but the dark for a moment: when everything is cached the screen is gone before it shows
  let seen = false;
  fit();
  addEventListener("resize", fit);
  const reveal = setTimeout(() => {
    seen = true;
    canvas.style.visibility = "visible";
  }, 200);
  root.append(canvas);
  document.body.append(root);
  const ctx = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  let target = 0;
  let shown = 0;
  const paint = () => {
    ctx.clearRect(0, 0, W, H);
    city(ctx, shown, still ? 0 : (performance.now() - t0) / 1000);
  };
  // the picture follows the loading smoothly, so the windows don't come on all at once
  const tick = () => {
    const gap = target - shown;
    shown = gap < 0.04 ? target : shown + Math.max(0.04, gap * 0.4);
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
    /** Draws the finished picture, waiting a moment for it to get there. */
    async finish() {
      target = 1;
      const from = performance.now();
      while (seen && !still && shown < 1 && performance.now() - from < CATCH_UP_MS) await new Promise((done) => setTimeout(done, 40));
      shown = 1;
      paint();
    },
    /** Whether the drawing has been on screen at all. */
    seen: () => seen,
    remove: () => {
      clearTimeout(reveal);
      clearInterval(loop);
      removeEventListener("resize", fit);
      root.remove();
    },
  };
}

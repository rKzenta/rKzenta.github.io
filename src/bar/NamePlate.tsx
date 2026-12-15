import { useEffect, useState } from "react";
import { drawSmall, drawTight, smallWidth, tightWidth } from "./pixelFont";

/*
 * Name plates: small neon signs in pixel art (the 5x7 font, proportional), one look for every tag. A lit tube runs
 * around near-black glass: pink for things (bottles, drinks, tools), cyan for actions ("▸ menu"), grey for what won't
 * work yet. A thing with a strength gets a second line: its ABV and a seven-segment meter, amber to pink. `ink` is the
 * dialog's speaker plate (solid pink, dark letters). The text is uppercased; the plate is aria-hidden, so the thing it
 * names carries its own accessible name.
 */
export type PlateTone = "thing" | "action" | "dim" | "ink";

const TONES: Record<Exclude<PlateTone, "ink">, { tube: string; glow: string; text: string }> = {
  thing: { tube: "#ff5fb8", glow: "#5c1f4a", text: "#ffe3f3" },
  action: { tube: "#22d3ee", glow: "#12485c", text: "#d5f8ff" },
  dim: { tube: "#57456b", glow: "#241a30", text: "#8f7da6" },
};
const GLASS = "#12081c";
const METER = ["#fbbf24", "#fbbf24", "#fb923c", "#fb923c", "#ff7a6b", "#ff5fb8", "#ff5fb8"];
const METER_OFF = "#3a2352";
const METER_W = METER.length * 3 - 1;
/** The ABV that fills the meter. */
const FULL = 70;
/** From the plate's edge to the letters. */
const PAD = 7;

type Ctx = CanvasRenderingContext2D;
const box = (ctx: Ctx, c: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
};
/** A filled box with its corners cut by `cut` px. */
function cutBox(ctx: Ctx, c: string, x: number, y: number, w: number, h: number, cut: number) {
  for (let i = 0; i < cut; i++) {
    box(ctx, c, x + cut - i, y + i, w - 2 * (cut - i), 1);
    box(ctx, c, x + cut - i, y + h - 1 - i, w - 2 * (cut - i), 1);
  }
  box(ctx, c, x, y + cut, w, h - 2 * cut);
}

const strengthWidth = (abv: string) => smallWidth(abv) + 3 + METER_W;

function drawSign(canvas: HTMLCanvasElement, tone: Exclude<PlateTone, "ink">, name: string, abv?: string) {
  const w = (canvas.width = Math.max(tightWidth(name), abv ? strengthWidth(abv) : 0) + 2 * PAD);
  const h = (canvas.height = abv ? 25 : 17);
  const ctx = canvas.getContext("2d")!;
  const { tube, glow, text } = TONES[tone];
  cutBox(ctx, glow, 0, 0, w, h, 2);
  cutBox(ctx, tube, 1, 1, w - 2, h - 2, 2);
  cutBox(ctx, glow, 2, 2, w - 4, h - 4, 1);
  cutBox(ctx, GLASS, 3, 3, w - 6, h - 6, 1);
  drawTight(ctx, name, Math.floor((w - tightWidth(name)) / 2), 5, text);
  if (!abv) return;
  const x = Math.floor((w - strengthWidth(abv)) / 2);
  drawSmall(ctx, abv, x, 15, "#fbbf24");
  const lit = Math.max(1, Math.round((parseInt(abv, 10) / FULL) * METER.length));
  METER.forEach((c, i) => box(ctx, i < lit ? c : METER_OFF, x + smallWidth(abv) + 3 + i * 3, 15, 2, 5));
}

function drawInk(canvas: HTMLCanvasElement, name: string) {
  const w = (canvas.width = tightWidth(name) + 12);
  const h = (canvas.height = 15);
  const ctx = canvas.getContext("2d")!;
  cutBox(ctx, "#0a0510", 0, 0, w, h, 1);
  box(ctx, "#f04aa8", 1, 1, w - 2, h - 2);
  box(ctx, "#ff6fc0", 1, 1, w - 2, 7);
  box(ctx, "#ffb3db", 1, 1, w - 2, 1);
  box(ctx, "#a3135a", 1, h - 2, w - 2, 1);
  drawTight(ctx, name, 6, 4, "#0a0510");
}

const plates = new Map<string, { url: string; w: number; h: number }>();
function plate(tone: PlateTone, name: string, abv?: string) {
  const key = `${tone}|${name}|${abv ?? ""}`;
  let hit = plates.get(key);
  if (!hit) {
    const canvas = document.createElement("canvas");
    if (tone === "ink") drawInk(canvas, name);
    else drawSign(canvas, tone, name, abv);
    plates.set(key, (hit = { url: canvas.toDataURL(), w: canvas.width, h: canvas.height }));
  }
  return hit;
}

/** The device pixel ratio, kept current (browser zoom, a window moved to another screen). */
function useDpr() {
  const [dpr, setDpr] = useState(() => window.devicePixelRatio || 1);
  useEffect(() => {
    const mq = matchMedia(`(resolution: ${dpr}dppx)`);
    const on = () => setDpr(window.devicePixelRatio || 1);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [dpr]);
  return dpr;
}

/**
 * A name plate; `abv` ("42%") adds the strength line. `scale` is the wanted CSS px per plate pixel, rounded to whole
 * device pixels (at least 2) so the pixels stay square and even.
 */
export function NamePlate({ name, abv, tone = "thing", scale = 2 }: { name: string; abv?: string; tone?: PlateTone; scale?: number }) {
  const dpr = useDpr();
  const { url, w, h } = plate(tone, name.toUpperCase(), abv);
  const k = Math.max(2, Math.round(scale * dpr)) / dpr;
  return <img src={url} alt="" aria-hidden draggable={false} decoding="sync" className="pixelated block max-w-none" style={{ width: w * k, height: h * k }} />;
}

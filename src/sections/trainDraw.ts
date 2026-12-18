/*
 * The train's picture, shared by the loading screen and the street (no React): the cut-out sprite at twice the street's
 * grid (so the destination board's 3x5 letters fit at half a street pixel), its windows lit one by one over the unlit
 * copy, each flickering a little on its own, the marker lamps blinking, the cab and the board, and under it, on the
 * water, its lit windows mirrored as rippling streaks. Everything is a function of the time `t` (seconds), so two
 * canvases drawing the same moment show the same picture.
 */
import { drawSmall, smallWidth } from "../bar/pixelFont";
import { TRAIN } from "../data/trainArt";
import { REFLECT_BOTTOM, TRAIN_BOX, WATER_Y } from "../data/trainPlace";

/** Canvas px per street px. */
export const TRAIN_K = 2;
export const CANVAS_W = TRAIN_BOX.w * TRAIN_K;
export const CANVAS_H = TRAIN_BOX.h * TRAIN_K;
/** Frames a second for the windows, lamps and ripples. */
export const TRAIN_FPS = 8;

const BOARD_TEXT = "RKZENTA";
const BOARD_ON = "#ff5fb8";
const BOARD_OFF = "#3a1a3e";
const BOARD_BG = "#0a0510";
/** Marker lamps (sprite px): a red one at the back, low; a pink one on the cab's roof. */
const LAMPS = [
  { x: 2, y: 19, w: 2, h: 2, color: "#ff3b4a", period: 1.4, on: 0.5, phase: 0 },
  { x: 344, y: 1, w: 3, h: 1, color: "#ff7ac8", period: 1.9, on: 0.18, phase: 0.4 },
] as const;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The pictures, loaded once for every train on the page. */
export interface TrainArt {
  lit: HTMLImageElement;
  dark: HTMLImageElement;
}

let art: Promise<TrainArt> | null = null;
export function loadTrainArt(): Promise<TrainArt> {
  art ??= new Promise((done, fail) => {
    const lit = new Image();
    const dark = new Image();
    let n = 0;
    const one = () => ++n === 2 && done({ lit, dark });
    for (const im of [lit, dark]) {
      im.onload = one;
      im.onerror = fail;
    }
    lit.src = "/art/train.png";
    dark.src = "/art/train-dark.png";
  });
  return art;
}

let tile: Promise<HTMLImageElement> | null = null;
/** The viaduct's tile, repeated left of the street into the dark. */
export function loadTile() {
  tile ??= new Promise((done, fail) => {
    const im = new Image();
    im.onload = () => done(im);
    im.onerror = fail;
    im.src = "/art/viaduct-tile.png";
  });
  return tile;
}

export interface TrainLook {
  /** How many passenger windows are lit, from the back (all of them by default). */
  windows?: number;
  /** The cab's windows and headlights. */
  cab?: boolean;
  /** The destination board: lit, its letters dark, or not there (`null`: the train as the art has it). */
  board?: boolean | null;
}

export const WINDOW_COUNT = TRAIN.windows.length;

/** A window's own light: a slow breathing of 0-24% (each its own pace), and now and then a dip of a third. */
function dim(i: number, t: number) {
  const phase = ((i * 7919) % 97) / 97;
  const slow = 0.12 + 0.12 * Math.sin((t * (0.22 + phase * 0.3) + phase) * Math.PI * 2);
  const dip = ((t * 0.08 + phase * 5.3) % 1) < 0.025 ? 0.33 : 0;
  return Math.max(0, slow) + dip;
}

const lampOn = (l: (typeof LAMPS)[number], t: number) => ((t / l.period + l.phase) % 1) < l.on;

function copy(ctx: CanvasRenderingContext2D, im: HTMLImageElement, [x, y, w, h]: readonly number[]) {
  ctx.drawImage(im, x, y, w, h, x * TRAIN_K, y * TRAIN_K, w * TRAIN_K, h * TRAIN_K);
}

/**
 * Draws the train and its reflection into a canvas of `CANVAS_W` x `CANVAS_H`, as it is at `t` seconds with its left
 * edge at `x` (street px): the reflection is the dark's, and fades out where the street's own canal (with its own
 * reflections) begins.
 */
export function drawTrain(ctx: CanvasRenderingContext2D, { lit, dark }: TrainArt, look: TrainLook = {}, t = 0, x = -Infinity) {
  const { windows = WINDOW_COUNT, cab = true, board = true } = look;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.drawImage(dark, 0, 0, TRAIN.w * TRAIN_K, TRAIN.h * TRAIN_K);
  const shown = Math.min(windows, WINDOW_COUNT);
  for (let i = 0; i < shown; i++) {
    const box = TRAIN.windows[i];
    copy(ctx, lit, box);
    ctx.globalAlpha = dim(i, t);
    copy(ctx, dark, box);
    ctx.globalAlpha = 1;
  }
  if (cab) TRAIN.cab.forEach((box) => copy(ctx, lit, box));
  for (const l of LAMPS) {
    if (!lampOn(l, t)) continue;
    ctx.fillStyle = l.color;
    ctx.fillRect(l.x * TRAIN_K, l.y * TRAIN_K, l.w * TRAIN_K, l.h * TRAIN_K);
  }
  // the destination board on the cab's side
  if (board !== null) {
    const [bx, by, bw, bh] = TRAIN.board.map((v) => v * TRAIN_K);
    ctx.fillStyle = BOARD_BG;
    ctx.fillRect(bx, by, bw, bh);
    drawSmall(ctx, BOARD_TEXT, bx + Math.floor((bw - smallWidth(BOARD_TEXT)) / 2), by, board ? BOARD_ON : BOARD_OFF);
  }
  reflection(ctx, shown, cab, t, x);
}

/** The reflection is whole out in the dark and gone this far into the street (street px from its x=0). */
const REFLECT_FROM = -80;
const REFLECT_TO = -15;

/** Rows of the reflection on the water, street px. */
const R0 = WATER_Y - TRAIN.y;
const RH = REFLECT_BOTTOM - WATER_Y;
let buffer: ImageData | null = null;
let scratch: HTMLCanvasElement | null = null;

/** The lit windows mirrored in the canal: amber streaks under each, thinning with depth, rippling row by row. */
function reflection(ctx: CanvasRenderingContext2D, windows: number, cab: boolean, t: number, at: number) {
  // the share of the reflection left at a column of the sprite
  const left = (col: number) => {
    const u = Math.max(0, Math.min(1, (at + col - REFLECT_FROM) / (REFLECT_TO - REFLECT_FROM)));
    return 1 - u * u * (3 - 2 * u);
  };
  if (!buffer) {
    scratch = document.createElement("canvas");
    scratch.width = TRAIN.w;
    scratch.height = RH;
    buffer = new ImageData(TRAIN.w, RH);
  }
  const px = new Uint32Array(buffer.data.buffer);
  px.fill(0);
  // little-endian ABGR
  const amber = 0xff2c6ac8;
  const pale = 0xff5aa6f0;
  const pink = 0xffb84fd8;
  // a narrow streak under the middle of each window, not the whole pane
  const boxes: { x: number; w: number; c: number; a: number }[] = TRAIN.windows
    .slice(0, windows)
    .map(([x, , w], i) => ({ x: x + Math.floor(w / 4), w: Math.max(2, Math.ceil(w / 2)), c: amber, a: 1 - dim(i, t) }));
  if (cab) TRAIN.cab.forEach(([x, , w]) => boxes.push({ x, w, c: pale, a: 1 }));
  for (const l of LAMPS) if (lampOn(l, t)) boxes.push({ x: l.x, w: l.w, c: pink, a: 1 });
  for (let r = 0; r < RH; r++) {
    const fade = (1 - r / RH) ** 2.4 * 0.26;
    const wobble = Math.round(Math.sin(r * 0.9 + t * 3.1) * 1.2 + Math.sin(r * 0.37 - t * 1.7));
    for (const b of boxes) {
      const shown = left(b.x + b.w / 2);
      if (shown <= 0) continue;
      const density = fade * b.a * shown;
      for (let dx = 0; dx < b.w; dx++) {
        const x = b.x + dx + wobble;
        if (x < 0 || x >= TRAIN.w) continue;
        if (density * 16 <= BAYER[((r + Math.floor(t * 4)) & 3) * 4 + (x & 3)] + 0.5) continue;
        px[r * TRAIN.w + x] = b.c;
      }
    }
  }
  scratch!.getContext("2d")!.putImageData(buffer, 0, 0);
  ctx.drawImage(scratch!, 0, R0 * TRAIN_K, TRAIN.w * TRAIN_K, RH * TRAIN_K);
}

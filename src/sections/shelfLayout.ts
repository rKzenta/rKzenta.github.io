import { SPRITE_H, SPRITE_W } from "../bar/Cocktail";
import { projects } from "../data/projects";
import { barBack } from "../data/scenes";

/*
 * Where the shelf glasses are, in screen px: zoomed (exactly where the bar wall's display shelf puts them when the
 * camera has moved in) and expanded (the shelf widened into the full list). `ShelfStage` moves each glass from one to
 * the other, so the hand-over from the wall raster to the list has no jump.
 */

const D = barBack.display;
const G = barBack.grid;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The bar wall box and the camera scale at the end of the zoom: the display shelf nearly fills the screen width. */
export function zoomEnd(vw: number, vh: number) {
  const BW = Math.max(vw, 1.5 * vh);
  const BH = BW / 1.5;
  const s = clamp((0.92 * vw) / (((D.x1 - D.x0) / 100) * BW), 2, 3.2);
  return { BW, BH, s, u: (BW / G.w) * s };
}

/**
 * A point on the wall (percent) on screen at the end of the zoom, when the zoom point sits at the screen center.
 * `vw` is `100vw` (it sizes the wall, scrollbar included); `cw` is the page width the stage is centered in.
 */
function wallToScreen(vw: number, vh: number, cw: number, x: number, y: number) {
  const { BW, BH, s } = zoomEnd(vw, vh);
  const { x: fx, y: fy } = barBack.shelves;
  return [cw / 2 + ((x - fx) / 100) * BW * s, vh / 2 + ((y - fy) / 100) * BH * s] as const;
}

export type Box = { x: number; y: number; w: number; h: number };
export type Slot = {
  index: number;
  /** Project here, or a spare glass ("soon"). */
  project: (typeof projects)[number] | null;
  page: number;
  row: number;
  /** Row on its page. */
  pageRow: number;
  /** On the wall (only the first `display.slots` are), at the end of the zoom. */
  zoomed: Box | null;
  expanded: Box;
};
export type Plank = { row: number; page: number; pageRow: number; y: number };

export type ShelfLayout = {
  slots: Slot[];
  planks: Plank[];
  pages: number;
  perRow: number;
  /** The display plank on screen at the end of the zoom: its ends and its line. */
  zoomedPlank: { x0: number; x1: number; y: number };
  /** Cabinet sides at the end of the zoom (left edge of the left post, right edge of the right one) and post width. */
  posts: { left: number; right: number; w: number };
  /** Screen margin the planks stretch to. */
  margin: number;
  titleH: number;
};

const PLANK_H = 24;

export function shelfLayout(vw: number, vh: number, cw = vw): ShelfLayout {
  const { u } = zoomEnd(vw, vh);
  const perRow = cw >= 1000 ? 5 : cw >= 620 ? 4 : 3;
  const rowsTotal = Math.max(2, Math.ceil(projects.length / perRow));
  const titleH = cw >= 620 ? 150 : 120;
  const margin = cw >= 620 ? 24 : 12;
  const slotW = (cw - 2 * margin) / perRow;
  // As many rows per page as fit; the glass is as big as the zoomed one at most, in whole sprite pixels.
  const room = vh - titleH - 40;
  const rowsPerPage = clamp(Math.floor(room / 190), 1, Math.min(3, rowsTotal));
  const byHeight = room / rowsPerPage - PLANK_H - 36;
  const px = Math.max(2, Math.floor(Math.min(u, (slotW * 0.72) / SPRITE_W, byHeight / SPRITE_H)));
  const gw = SPRITE_W * px;
  const gh = SPRITE_H * px;
  const rowH = gh + PLANK_H + 36;
  const pages = Math.ceil(rowsTotal / rowsPerPage);
  const n = rowsTotal * perRow;

  const slots: Slot[] = [];
  const planks: Plank[] = [];
  for (let row = 0; row < rowsTotal; row++) {
    const page = Math.floor(row / rowsPerPage);
    const pageRow = row % rowsPerPage;
    const rowsHere = Math.min(rowsPerPage, rowsTotal - page * rowsPerPage);
    const top = titleH + (vh - titleH - rowsHere * rowH) / 2;
    planks.push({ row, page, pageRow, y: top + pageRow * rowH + gh });
  }
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const plank = planks[row];
    const cx = plank.page * cw + margin + (col + 0.5) * slotW;
    let zoomed: Box | null = null;
    if (i < D.slots) {
      const zx = D.x0 + ((i + 0.5) * (D.x1 - D.x0)) / D.slots;
      const [sx, sy] = wallToScreen(vw, vh, cw, zx, D.y);
      zoomed = { x: sx - (SPRITE_W * u) / 2, y: sy - SPRITE_H * u, w: SPRITE_W * u, h: SPRITE_H * u };
    }
    slots.push({
      index: i,
      project: projects[i] ?? null,
      page: plank.page,
      row,
      pageRow: plank.pageRow,
      zoomed,
      expanded: { x: cx - gw / 2, y: plank.y - gh, w: gw, h: gh },
    });
  }

  const [px0, py] = wallToScreen(vw, vh, cw, D.x0, D.y);
  const [px1] = wallToScreen(vw, vh, cw, D.x1, D.y);
  const postW = 9 * u;
  return {
    slots,
    planks,
    pages,
    perRow,
    zoomedPlank: { x0: px0, x1: px1, y: py },
    posts: { left: px0 - postW, right: px1 + postW, w: postW },
    margin,
    titleH,
  };
}

export const PLANK_HEIGHT = PLANK_H;

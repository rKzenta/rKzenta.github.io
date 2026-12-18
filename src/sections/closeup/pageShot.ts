/*
 * Dev only (roadmap phase 21): a laid-out menu page as a picture, for the leaf that turns (`leaf.tsx`). The page's own
 * elements are walked and drawn where the browser put them: boxes, borders, inset shadows, halos, images, the neon
 * sign's squares and the text word by word. Only what these pages use; not a general renderer. (An SVG `foreignObject`
 * would do it in one call, but Safari is unreliable with pictures inside one.)
 */

type Origin = { left: number; top: number; zoom: number };

const images = new Map<string, Promise<HTMLImageElement>>();
export function picture(src: string) {
  let hit = images.get(src);
  if (!hit) {
    const im = new Image();
    im.src = src;
    images.set(src, (hit = im.decode().then(() => im)));
    hit.catch(() => images.delete(src));
  }
  return hit;
}

const clear = (color: string) => color === "transparent" || /(,\s*0\)|\/\s*0\))$/.test(color);

/** The parts of a computed `text-shadow` or `box-shadow`. */
function shadows(value: string) {
  if (!value || value === "none") return [];
  return value.split(/,(?![^(]*\))/).map((part) => {
    const color = /[a-z-]+\([^)]*\)|#\w+/.exec(part)?.[0] ?? "#000";
    const [x = 0, y = 0, blur = 0, spread = 0] = part.replace(color, "").match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
    return { color, x, y, blur, spread, inset: part.includes("inset") };
  });
}

function box(ctx: CanvasRenderingContext2D, el: Element, s: CSSStyleDeclaration, x: number, y: number, w: number, h: number) {
  const cast = shadows(s.boxShadow).filter((c) => !clear(c.color));
  for (const c of cast.filter((c) => !c.inset).reverse()) {
    ctx.fillStyle = c.color;
    ctx.fillRect(x + c.x - c.spread, y + c.y - c.spread, w + c.spread * 2, h + c.spread * 2);
  }
  if (!clear(s.backgroundColor)) {
    ctx.fillStyle = s.backgroundColor;
    ctx.fillRect(x, y, w, h);
  }
  // the glow behind a cocktail: an ellipse from the middle of its box
  const halo = el.getAttribute("data-halo");
  if (halo) {
    ctx.save();
    ctx.translate(x + w / 2, y + h * 0.55);
    ctx.scale((w / 2) * Math.SQRT2, h * 0.55 * Math.SQRT2);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.7);
    glow.addColorStop(0, halo);
    glow.addColorStop(1, `${halo}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // inset rings, the widest first so the narrow ones stay on top of it; they lie inside the border
  const border = (side: string) => parseFloat(s.getPropertyValue(`border-${side}-width`)) || 0;
  const [t, r, b, l] = ["top", "right", "bottom", "left"].map(border);
  for (const c of cast.filter((c) => c.inset).sort((a, z) => z.spread - a.spread)) {
    ctx.strokeStyle = c.color;
    ctx.lineWidth = c.spread;
    ctx.strokeRect(x + l + c.spread / 2, y + t + c.spread / 2, w - l - r - c.spread, h - t - b - c.spread);
  }
  const sides = [
    ["top", t, x, y + t / 2, x + w, y + t / 2],
    ["right", r, x + w - r / 2, y, x + w - r / 2, y + h],
    ["bottom", b, x, y + h - b / 2, x + w, y + h - b / 2],
    ["left", l, x + l / 2, y, x + l / 2, y + h],
  ] as const;
  for (const [side, width, x0, y0, x1, y1] of sides) {
    const style = s.getPropertyValue(`border-${side}-style`);
    const color = s.getPropertyValue(`border-${side}-color`);
    if (!width || style === "none" || clear(color)) continue;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(style === "dashed" ? [width * 3, width * 2] : style === "dotted" ? [width, width] : []);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** A text node, word by word where the browser broke its lines. */
function words(ctx: CanvasRenderingContext2D, node: Text, s: CSSStyleDeclaration, at: Origin, k: number) {
  ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  ctx.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
  ctx.textBaseline = "alphabetic";
  const glow = shadows(s.textShadow);
  const range = document.createRange();
  for (const match of node.data.matchAll(/\S+/g)) {
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const r = range.getBoundingClientRect();
    const word = s.textTransform === "uppercase" ? match[0].toUpperCase() : match[0];
    const size = ctx.measureText(word);
    const [up, down] = [size.fontBoundingBoxAscent, size.fontBoundingBoxDescent];
    const x = (r.left - at.left) / at.zoom;
    const y = (r.top - at.top) / at.zoom + (r.height / at.zoom - up - down) / 2 + up;
    ctx.fillStyle = s.color;
    for (const g of glow) {
      ctx.shadowColor = g.color;
      ctx.shadowBlur = g.blur * k;
      ctx.fillText(word, x, y);
    }
    ctx.shadowColor = "transparent";
    ctx.fillText(word, x, y);
  }
}

function walk(ctx: CanvasRenderingContext2D, el: Element, at: Origin, k: number, alpha: number) {
  const s = getComputedStyle(el);
  if (s.display === "none") return;
  const r = el.getBoundingClientRect();
  const [x, y, w, h] = [(r.left - at.left) / at.zoom, (r.top - at.top) / at.zoom, r.width / at.zoom, r.height / at.zoom];
  ctx.save();
  const here = alpha * parseFloat(s.opacity);
  ctx.globalAlpha = here;
  if (el instanceof SVGSVGElement) {
    // the neon sign: its squares, glowing as its drop shadows have it
    const [color] = /rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)/.exec(s.filter) ?? ["transparent"];
    for (const rect of el.querySelectorAll("rect")) {
      const q = rect.getBoundingClientRect();
      ctx.fillStyle = getComputedStyle(rect).fill;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8 * k;
      ctx.fillRect((q.left - at.left) / at.zoom, (q.top - at.top) / at.zoom, q.width / at.zoom, q.height / at.zoom);
    }
  } else {
    box(ctx, el, s, x, y, w, h);
    if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement) ctx.drawImage(el, x, y, w, h);
    if (s.overflowX !== "visible" || s.overflowY !== "visible") {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }
    for (const child of el.childNodes) {
      if (child instanceof Element) walk(ctx, child, at, k, here);
      else if (child instanceof Text && child.data.trim()) {
        ctx.save();
        ctx.globalAlpha = here;
        words(ctx, child, s, at, k);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

/**
 * The page's picture at `k` px per page px: its paper (`art`), the dip into the spine (`crease` px wide on its `side`)
 * and what `body` (laid out `size`) shows.
 */
export async function shoot(body: HTMLElement | null, size: { w: number; h: number }, k: number, art: string, side?: "left" | "right", crease = 0) {
  const paper = await picture(art);
  if (body) await Promise.all([...body.querySelectorAll("img")].map((im) => im.decode().catch(() => {})));
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(size.w * k);
  canvas.height = Math.round(size.h * k);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / size.w, canvas.height / size.h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(paper, 0, 0, size.w, size.h);
  if (side)
    // the same flat steps as `Crease` in the scene
    [
      [0, 0.18, 0.42],
      [0.18, 0.42, 0.26],
      [0.42, 0.7, 0.13],
      [0.7, 1, 0.05],
    ].forEach(([from, to, dark]) => {
      ctx.fillStyle = `rgb(5 2 12 / ${dark})`;
      const x = side === "right" ? from * crease : size.w - to * crease;
      ctx.fillRect(x, 0, (to - from) * crease, size.h);
    });
  if (body) {
    const r = body.getBoundingClientRect();
    walk(ctx, body, { left: r.left, top: r.top, zoom: r.width / size.w }, k, 1);
  }
  return canvas;
}

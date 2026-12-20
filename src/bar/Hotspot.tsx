import { NamePlate } from "./NamePlate";
import { hotspots, revealOn, type RevealEntry } from "./reveal";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Rect = { x: number; y: number; w: number; h: number };

type TagAt = "top" | "bottom" | "inside";

/** Space between the region and its tag, between a tag and the screen edge, and from the region's top when inside. */
const GAP = 6;
const MARGIN = 8;
const INSET = 12;

/**
 * Where the tag goes, in the button's own pixels: the preferred side if it is on screen and clear of the HUD (anything
 * marked `data-hud`), else another one, else inside the region under whatever covers it.
 */
type Box = { left: number; top: number; right: number; bottom: number };

function hudRects(): Box[] {
  return Array.from(document.querySelectorAll("[data-hud]"))
    .filter((el) => !el.closest("[inert]"))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width && r.height)
    .sort((p, q) => p.top - q.top);
}

/**
 * Where the tag goes: in the button's own pixels (`at`) and on screen (`box`). `taken` are more rects to keep clear of
 * (the tags already laid out by `placeAll`); with them, the tag may also slide sideways off the region's centre.
 */
function placeTag(button: HTMLElement, tag: HTMLElement, prefer: TagAt, hud: Box[] = hudRects(), taken: Box[] = []) {
  const b = button.getBoundingClientRect();
  const scale = b.width / button.offsetWidth || 1;
  const w = tag.offsetWidth * scale;
  const h = tag.offsetHeight * scale;
  const clampX = (x: number) => Math.max(MARGIN, Math.min(x, document.documentElement.clientWidth - MARGIN - w));
  const center = clampX(b.left + (b.width - w) / 2);
  const xs = taken.length ? [0, -0.5, 0.5].map((k) => clampX(center + k * (w + GAP))) : [center];
  const hits = (x: number, y: number, r: Box) => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top;
  // inside: near the region's top, slid down below whatever HUD covers it there
  let inside = Math.max(b.top, MARGIN) + INSET;
  for (const r of hud) if (hits(center, inside, r)) inside = r.bottom + GAP;
  inside = Math.min(inside, b.bottom - h, innerHeight - MARGIN - h);
  const spots = { top: b.top - GAP - h, bottom: b.bottom + GAP, inside };
  const order: TagAt[] = [prefer, "top", "bottom", "inside"];
  const free = (x: number, y: number) =>
    y >= MARGIN && y + h <= innerHeight - MARGIN && !hud.some((r) => hits(x, y, r)) && !taken.some((r) => hits(x, y, r));
  // a region wholly behind the dialog has no free side of its own: then the tag goes just above what covers it
  const above = hud.map((r) => r.top - GAP - h);
  const ys = [...order.map((at) => spots[at]), ...above];
  let x = center;
  let y = inside;
  let found = false;
  search: for (const cy of ys)
    for (const cx of xs)
      if (free(cx, cy)) {
        x = cx;
        y = cy;
        found = true;
        break search;
      }
  return { at: { left: (x - b.left) / scale, top: (y - b.top) / scale }, box: { left: x, top: y, right: x + w, bottom: y + h }, found };
}

/** Whether a hotspot takes part in the reveal: live, not in an inert room or panel, and on screen. */
function revealable(button: HTMLElement) {
  if (button.tabIndex < 0 || button.closest("[inert]")) return false;
  const r = button.getBoundingClientRect();
  return r.width > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
}

/**
 * Lays out the revealed hotspots' tags at once, each clear of the HUD and of the tags placed before it, and marks those
 * hotspots `data-revealed` (their brackets show, `bar.css`). The tags go out in order of importance: hotspots marked
 * `data-key` (the actions and the drinks) first, then the larger regions, so the many small bottles come last; a tag
 * with no free place left is not shown (`data-untagged`; its brackets are, and hovering it shows its tag as ever).
 * Off: the marks go.
 */
export function placeAll() {
  const entries = [...hotspots];
  if (!revealOn()) {
    for (const e of entries) {
      e.button.removeAttribute("data-revealed");
      e.button.removeAttribute("data-untagged");
    }
    return;
  }
  const hud = hudRects();
  const taken: Box[] = [];
  const shown = entries
    .filter((e) => {
      const ok = revealable(e.button);
      e.button.toggleAttribute("data-revealed", ok);
      if (!ok) e.button.removeAttribute("data-untagged");
      return ok;
    })
    .map((e) => ({ e, r: e.button.getBoundingClientRect(), key: e.button.hasAttribute("data-key") }))
    .sort((p, q) => Number(q.key) - Number(p.key) || q.r.width * q.r.height - p.r.width * p.r.height);
  for (const { e } of shown) {
    const tag = e.tag();
    if (!tag) continue;
    const { at, box, found } = placeTag(e.button, tag, e.prefer(), hud, taken);
    e.button.toggleAttribute("data-untagged", !found);
    if (!found) continue;
    taken.push(box);
    e.setAt(at);
  }
}

/**
 * A clickable region of a scene, point-and-click style: a real button over the art (rect in percent of its parent).
 * On hover or keyboard focus it shows pixel corner brackets and a small tag with its name. `live` false takes it out
 * of the tab order and lets clicks through (while the HUD is fading or the camera is moving). The tag is placed when it
 * shows, away from the screen edges and the HUD; `tagAt` is the side it takes when there is room.
 */
export function Hotspot({
  rect,
  label,
  tag,
  tagAt = "top",
  onClick,
  live = true,
  pressed,
  children,
  className = "",
  style,
  ...data
}: {
  rect: Rect;
  /** Accessible name, also the tag text unless `tag` is given. */
  label: string;
  tag?: ReactNode;
  /** Where the tag shows: above the region, under it, or just inside its top (for things near other hotspots). */
  tagAt?: TagAt;
  onClick: () => void;
  live?: boolean;
  pressed?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  [data: `data-${string}`]: string | undefined;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const prefer = useRef(tagAt);
  prefer.current = tagAt;
  const place = () => {
    // while every tag shows, `placeAll` keeps them apart: a hover doesn't move one onto another
    const b = button.current;
    if (revealOn() && b?.hasAttribute("data-revealed") && !b.hasAttribute("data-untagged")) return;
    if (button.current && tagRef.current) setAt(placeTag(button.current, tagRef.current, tagAt).at);
  };
  // a click can change the tag's text (and so its width) while it is showing
  useLayoutEffect(() => {
    if (button.current?.matches(":hover, :focus-visible")) place();
  }, [label]);
  useEffect(() => {
    if (!button.current) return;
    const entry: RevealEntry = {
      button: button.current,
      tag: () => tagRef.current,
      prefer: () => prefer.current,
      // laid out again every so often while revealed: a tag that stays put doesn't re-render
      setAt: (next) => setAt((prev) => (prev && next && Math.abs(prev.left - next.left) < 0.5 && Math.abs(prev.top - next.top) < 0.5 ? prev : next)),
    };
    hotspots.add(entry);
    return () => {
      hotspots.delete(entry);
    };
  }, []);
  return (
    <button
      ref={button}
      onPointerEnter={place}
      onFocus={place}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      tabIndex={live ? 0 : -1}
      data-hotspot
      className={`group absolute cursor-pointer outline-none hover:z-30 focus-visible:z-30 ${live ? "" : "pointer-events-none"} ${className}`}
      style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.w}%`, height: `${rect.h}%`, ...style }}
      {...data}
    >
      {children}
      <span
        data-hotspot-ui
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
        aria-hidden
      >
        {["top-0 left-0 border-t-2 border-l-2", "top-0 right-0 border-t-2 border-r-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-r-2 border-b-2"].map(
          (c) => (
            <span key={c} className={`absolute size-2 border-hot ${c} drop-shadow-[0_0_3px_#ff5fb8]`} />
          ),
        )}
        <span
          ref={tagRef}
          data-tag
          className={`absolute whitespace-nowrap ${
            at
              ? ""
              : `left-1/2 -translate-x-1/2 ${tagAt === "top" ? "-top-1.5 -translate-y-full" : tagAt === "bottom" ? "-bottom-1.5 translate-y-full" : "top-3"}`
          }`}
          style={at ?? undefined}
        >
          {tag ?? <NamePlate tone="action" name={`▸ ${label}`} />}
        </span>
      </span>
    </button>
  );
}

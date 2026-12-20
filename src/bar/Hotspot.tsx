import { NamePlate } from "./NamePlate";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Rect = { x: number; y: number; w: number; h: number };

type TagAt = "top" | "bottom" | "inside";

/** Space between the region and its tag, between a tag and the screen edge, and from the region's top when inside. */
const GAP = 6;
const MARGIN = 8;
const INSET = 12;

type Box = { left: number; top: number; right: number; bottom: number };

function hudRects(): Box[] {
  return Array.from(document.querySelectorAll("[data-hud]"))
    .filter((el) => !el.closest("[inert]"))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width && r.height)
    .sort((p, q) => p.top - q.top);
}

/**
 * Where the tag goes, in the button's own pixels: the preferred side if it is on screen and clear of the HUD (anything
 * marked `data-hud`), else another one, else inside the region under whatever covers it.
 */
function placeTag(button: HTMLElement, tag: HTMLElement, prefer: TagAt) {
  const hud = hudRects();
  const b = button.getBoundingClientRect();
  const scale = b.width / button.offsetWidth || 1;
  const w = tag.offsetWidth * scale;
  const h = tag.offsetHeight * scale;
  const x = Math.max(MARGIN, Math.min(b.left + (b.width - w) / 2, document.documentElement.clientWidth - MARGIN - w));
  const hits = (y: number, r: Box) => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top;
  // inside: near the region's top, slid down below whatever HUD covers it there
  let inside = Math.max(b.top, MARGIN) + INSET;
  for (const r of hud) if (hits(inside, r)) inside = r.bottom + GAP;
  inside = Math.min(inside, b.bottom - h, innerHeight - MARGIN - h);
  const spots = { top: b.top - GAP - h, bottom: b.bottom + GAP, inside };
  const order: TagAt[] = [prefer, "top", "bottom", "inside"];
  const free = (y: number) => y >= MARGIN && y + h <= innerHeight - MARGIN && !hud.some((r) => hits(y, r));
  // a region wholly behind the dialog has no free side of its own: then the tag goes just above what covers it
  const above = hud.map((r) => r.top - GAP - h);
  const y = [...order.map((at) => spots[at]), ...above].find(free) ?? inside;
  return { left: (x - b.left) / scale, top: (y - b.top) / scale };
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
  const place = () => {
    if (button.current && tagRef.current) setAt(placeTag(button.current, tagRef.current, tagAt));
  };
  // a click can change the tag's text (and so its width) while it is showing
  useLayoutEffect(() => {
    if (button.current?.matches(":hover, :focus-visible")) place();
  }, [label]);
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

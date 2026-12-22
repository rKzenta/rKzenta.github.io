import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type TouchEvent } from "react";
import { counterArt as bar } from "../../data/counterArt";
import { barBack } from "../../data/scenes";
import { sortProjects } from "../../data/popularity";
import { useHub } from "../BarHub";
import meta from "../../data/closeupArt.json";
import { Leaf, type LeafShape } from "./leaf";
import { shoot } from "./pageShot";
import { BarThing, calmFor, CloseRoom, framing, quick, room, roomView, SoftShadow, walk, type Pose } from "./closeup";
import { DrinkCard, Foot, InfoPage, ListPage, RecipePage, TitlePage } from "./menuPages";

import { G, HER_X, lerp, lying, mix, OnQuad, part, upright, type Camera, type Quad, type StageView } from "./stage";
import { useReducedMotion } from "../../bar/useScrollProgress";

const coverArt = "/art/closeup/menu-cover.png";
const boardArt = "/art/closeup/menu-clipboard.png";
const gloveLeft = "/art/closeup/menu-glove-left.png";
const gloveOne = "/art/closeup/menu-glove-one.png";
const gloveRight = "/art/closeup/menu-glove-right.png";
const pageLeft = "/art/closeup/menu-page-left.png";
const pageRight = "/art/closeup/menu-page-right.png";
const sheetArt = "/art/closeup/menu-sheet.png";
const spreadArt = "/art/closeup/menu-spread.png";
const gloveReach = "/art/closeup/glove-reach.png";

/*
 * The menu on one clock (ms): the same way in as the card, the bar's own booklet coming along to lie in front of her;
 * she puts her hand on it and pushes it to you, your glove picks it up, and with both hands you bring it up and open
 * it. Leaving closes it, lays it down and takes the room back. Wide screens hold a book: the title and the list first,
 * then a drink per spread; narrow ones a clipboard with one sheet. Pages and sheets bend as they turn (`Leaf`).
 */

export const MENU_MS = 2900;
export const MENU_TIME = MENU_MS * 0.85;

/** When each pose starts, ms. */
const POSES: [number, Pose][] = [[0, "lean"], [1080, "near"], [1500, "far"], [1960, "lean"]];
const ART = meta.menu;
/** The size a page's writing is laid out at; a whole page is then scaled to the screen. */
const PAGE = { w: 330, h: 518 };
const SHEET = { w: 340, h: 501 };
const CREASE = 34;
/** How long a page takes to turn, and in how many drawn steps. */
const TURN_MS = 600;
const TURN_STEPS = 14;

function layout(W: number, H: number) {
  const narrow = W < 1100 || 1.5 * H > 1.2 * W;
  // close enough that she can stand well left of the middle with the wall still covering the screen
  const s = Math.max((Math.max(W, 1.5 * H) / G.w) * 1.2, narrow ? (W / 2 + 8) / HER_X : 0);
  const her = meta.her;
  let u: number, cx: number, cy: number, edge: number, k: number;
  if (narrow) {
    const w = Math.min(W - 24, 520, (H * 0.68 * ART.board.w) / ART.board.h);
    u = w / ART.board.w;
    const top = H - 52 - ART.board.h * u;
    cx = W / 2;
    cy = top + (ART.board.h * u) / 2;
    // she is seen over the clipboard: her face stays above its clip
    k = Math.min(s * 0.5, Math.max(0.7, top / 170));
    const headY = Math.max(top - 74 * k, 66 * k);
    edge = headY + (her.base - her.headY) * k - 6 * s;
  } else {
    const w = Math.min(W * 0.61, (H * 0.9 * ART.spread.w) / ART.spread.h, 1200);
    u = w / ART.spread.w;
    cx = W * 0.975 - w / 2;
    // high enough that the hands under it are seen, not only the thumbs
    cy = H * 0.87 - (ART.spread.h * u) / 2;
    edge = H * 0.72;
    k = Math.min(s * 0.5, (edge + 6 * s - H * 0.03) / her.base);
  }
  const x = Math.min(-8, Math.max(W - G.w * s + 8, W * (narrow ? 0.5 : 0.21) - HER_X * s));
  const camera: Camera = { s, x, y: edge - 262 * s };
  const framed = framing(camera, edge, k);
  return { ...framed, narrow, u, cx, cy, near: framed.tip(her.near), far: framed.tip(her.far) };
}

/** The moment of the scene, worked out once for the wall under it and for what lies over it. */
function moment(W: number, H: number, t: number, out: number, pointer: [number, number]) {
  const ms = t * MENU_MS;
  const u = out * 1200;
  const end = layout(W, H);
  const r = room(ms, u, calmFor(W, H));
  // the way in: your glove goes to it, it comes up in your hands, the cover opens
  const reach = quick(ms, 1840, 2060);
  const taken = quick(ms, 2060, 2480);
  const opened = part(ms, 2520, 2860);
  // the way out: the cover closes, the booklet goes back down on the counter, your hands leave
  const open = opened * (1 - part(u, 0, 220));
  const rise = taken * (1 - part(u, 200, 450));
  const leaving = part(u, 230, 520);
  return { ms, u, end, ...r, ...walk(W, H, end, r.p, pointer), reach, taken, rise, open, leaving };
}

export function menuStage(W: number, H: number, t: number, out: number, pointer: [number, number]): StageView {
  return roomView(moment(W, H, t, out, pointer));
}

const steps = (t: number) => Math.round(t * 8) / 8;

/** A leaf swinging round an upright spine at `x`: its face while it is on the right, its back once it is over. */
function swing(x: number, turn: number, top: number, h: number, face: [number, number], back: [number, number]) {
  const angle = turn * Math.PI;
  const c = Math.cos(angle);
  const cos = Math.sign(c || 1) * Math.max(0.04, Math.abs(c));
  const front = cos > 0;
  const [inner, outer] = front ? face : back;
  const near = x + inner * cos;
  const far = x + outer * cos;
  // the free edge comes toward you as the leaf stands up
  const lift = Math.sin(angle) * h * 0.07;
  const quad: Quad = front
    ? [[near, top], [far, top - lift], [far, top + h + lift], [near, top + h]]
    : [[far, top - lift], [near, top], [near, top + h], [far, top + h + lift]];
  return { front, quad, shade: Math.sin(angle) * 0.4 };
}

/** A clipboard sheet (at `x`, `y`, `w` x `h`) flipping up round its top edge: its face, then its back above it. */
function flip(turn: number, x: number, y: number, w: number, h: number) {
  const angle = turn * Math.PI;
  const c = Math.cos(angle);
  const cos = Math.sign(c || 1) * Math.max(0.04, Math.abs(c));
  const front = cos > 0;
  const wide = Math.sin(angle) * w * 0.06;
  const free = y + h * cos;
  const quad: Quad = front
    ? [[x, y], [x + w, y], [x + w + wide, free], [x - wide, free]]
    : [[x - wide, free], [x + w + wide, free], [x + w, y], [x, y]];
  return { front, quad, shade: Math.sin(angle) * 0.35 };
}

const Shade = ({ a }: { a: number }) => <div className="pointer-events-none absolute inset-0 bg-[#05020c]" style={{ opacity: a }} />;

/** The dip of the paper into the spine, `w` px wide, in flat steps. */
function Crease({ side, w }: { side: "left" | "right"; w: number }) {
  const to = side === "right" ? "right" : "left";
  const dark = (a: number) => `rgb(5 2 12 / ${a})`;
  return (
    <div
      className="pointer-events-none absolute top-0 bottom-0"
      style={{ width: w, [side === "right" ? "left" : "right"]: 0, background: `linear-gradient(to ${to}, ${dark(0.42)} 0 18%, ${dark(0.26)} 0 42%, ${dark(0.13)} 0 70%, ${dark(0.05)} 0 100%)` }}
    />
  );
}

/** The writing of a page: what is on it, and its foot with the arrows. `shot` marks it for the turning leaf. */
function Body({ children, foot, shot }: { children: ReactNode; foot?: ReactNode; shot?: string }) {
  return (
    <div data-shot={shot} className="flex h-full flex-col px-6 pt-6 pb-2.5 text-text">
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">{children}</div>
      {foot}
    </div>
  );
}

type Content = { body: ReactNode; foot?: ReactNode };

/** One half of the open menu at `v` screen px per sprite px: its leather and page from the art, and the writing. */
function Half({ side, v, content, style, page, hidden }: { side: "left" | "right"; v: number; content: Content; style?: CSSProperties; page?: number; hidden?: boolean }) {
  const [x, y, w] = ART.spread[side];
  const half = (ART.spread.w / 2) * v;
  return (
    <div
      className="pixelated absolute top-0"
      inert={hidden}
      style={{
        // hidden ones stay laid out and decoded, so a turn only has to show them
        visibility: hidden ? "hidden" : undefined,
        left: 0,
        width: half,
        height: ART.spread.h * v,
        backgroundImage: `url(${spreadArt})`,
        backgroundSize: `${ART.spread.w * v}px ${ART.spread.h * v}px`,
        backgroundPosition: side === "left" ? "0 0" : `${-half}px 0`,
        ...style,
      }}
    >
      <div className="absolute" style={{ left: x * v - (side === "right" ? half : 0), top: y * v }}>
        <div className="relative" style={{ width: PAGE.w, height: PAGE.h, zoom: (w * v) / PAGE.w }}>
          <Crease side={side} w={CREASE} />
          <Body foot={content.foot} shot={page === undefined ? undefined : `${page}:${side}`}>
            {content.body}
          </Body>
        </div>
      </div>
    </div>
  );
}

export function MenuScene({ W, H, t, out, pointer, order }: { W: number; H: number; t: number; out: number; pointer: [number, number]; order(slug: string): void }) {
  const m = moment(W, H, t, out, pointer);
  const { ms, u, end, p, pushed, reach, taken, rise, open, leaving } = m;
  const { narrow, k, cx, cy, u: v } = end;
  const [px, py] = pointer;
  const reduced = useReducedMotion();

  // pages: a spread or a sheet each. A turn has the pictures of the leaf's two faces
  // the booklet's drinks, the most popular first; the page the hub names (`#drink/<slug>`) is the one it opens on
  const drinks = useMemo(() => sortProjects("popular"), []);
  const { card, turnTo, label } = useHub();
  const last = drinks.length;
  const named = (slug: string | null) => (slug ? drinks.findIndex((d) => d.slug === slug) + 1 : 0);
  const [nav, setNav] = useState<{ page: number; from: number; faces: [HTMLCanvasElement, HTMLCanvasElement] | null }>(() => ({ page: named(card), from: 0, faces: null }));
  const [wanted, setWanted] = useState<number | null>(null);
  const turning = nav.faces !== null;
  const page = nav.page;
  const busy = useRef(false);
  const go = (i: number) => {
    if (busy.current || i < 0 || i > last || i === page) return;
    busy.current = true;
    setWanted(i);
  };
  const ready = t >= 1 && out === 0;

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    // the menu is a dialog itself; only a bottle's label card goes over it
    if (!ready || label) return;
    if (e.key === "ArrowLeft") go(page - 1);
    if (e.key === "ArrowRight") go(page + 1);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  // the page that is open is the hub's `card`, so the address names it; a link to another drink turns to it
  useEffect(() => {
    turnTo(page === 0 ? null : (drinks[page - 1]?.slug ?? null));
  }, [page]);
  useEffect(() => {
    const want = named(card);
    if (ready && want !== page) go(want);
  }, [card]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  // one finger, and more across than down: not a pinch, not a diagonal
  const swipe = {
    onTouchStart: (e: TouchEvent) => (touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null),
    onTouchEnd: (e: TouchEvent) => {
      const from = touch.current;
      touch.current = null;
      if (!from) return;
      const dx = e.changedTouches[0].clientX - from.x;
      const dy = e.changedTouches[0].clientY - from.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.3 * Math.abs(dy)) go(page + (dx < 0 ? 1 : -1));
    },
  };

  const count = (n: number, of: number) => `${n} / ${of}`;
  const spread = (i: number): [Content, Content] => {
    const foot = (side: 0 | 1) => (
      <Foot
        prev={side === 0 ? () => go(i - 1) : undefined}
        next={side === 1 ? (i < last ? () => go(i + 1) : null) : undefined}
        className={side ? "justify-end" : "justify-start"}
      >
        {i * 2 + side + 1}
      </Foot>
    );
    const d = drinks[i - 1];
    if (i === 0) return [{ body: <TitlePage drinks={drinks} open={(n) => go(n + 1)} />, foot: <Foot>1</Foot> }, { body: <ListPage drinks={drinks} pick={(n) => go(n + 1)} />, foot: foot(1) }];
    return [
      { body: <RecipePage p={d} />, foot: foot(0) },
      { body: <InfoPage p={d} order={() => order(d.slug)} />, foot: foot(1) },
    ];
  };
  const sheet = (i: number): Content => ({
    body: i === 0 ? <ListPage drinks={drinks} title pick={(n) => go(n + 1)} /> : <DrinkCard p={drinks[i - 1]} order={() => order(drinks[i - 1].slug)} />,
    // the glove holds the bottom right corner: the foot keeps to the left of it
    foot: (
      <Foot prev={i > 0 ? () => go(i - 1) : null} next={i < last ? () => go(i + 1) : null} className="justify-start pr-14">
        {count(i + 1, last + 1)}
      </Foot>
    ),
  });
  // the booklet on the counter: the bar's own at first, the big one from the middle of the push on
  const s = pushed.s;
  const rest = lying(end.near[0], end.near[1] + 2 * k, 70 * k, 44 * k, 0.84);
  const offered = lying(end.far[0] + 4 * k, end.far[1] + 2 * k, 96 * k, 60 * k, 0.84);
  const slid = mix(rest, offered, quick(ms, 1440, 1660));
  const smallW = lerp(30 * s, 70 * k, p);
  const smallH = (smallW * bar.barBooklet.h) / bar.barBooklet.w;
  const smallX = lerp(pushed.x + 105 * s, end.near[0], p);
  const smallFoot = lerp(pushed.y + 271 * s, end.near[1] + 24 * k, p);
  const lies = mix(upright(smallX, smallFoot - smallH / 2, smallW, smallH), slid, p);
  const now = POSES.reduce((n, [from], i) => (ms >= from ? i : n), 0);

  // in your hands: the closed cover, the size of half the spread (or of the clipboard's sheet)
  const [sheetX, sheetY, sheetW, sheetH] = ART.board.sheet;
  const w = (narrow ? ART.board.w : ART.spread.w) * v;
  const h = (narrow ? ART.board.h : ART.spread.h) * v;
  const top = cy - h / 2;
  const half = w / 2;
  const held = narrow
    ? upright(cx - half + (sheetX + sheetW / 2) * v, top + (sheetY + sheetH / 2) * v, sheetW * v, sheetH * v)
    : upright(cx, cy, half, h);
  const arc = Math.sin(Math.PI * rise) * H * 0.05;
  const flying = mix(offered, held, rise).map(([x, y]) => [x, y - arc] as const) as unknown as Quad;
  const up = rise >= 1;
  const cover = steps(open);
  // the spine: the closed book is held in the middle, and the middle moves to the spine as it opens
  const spine = lerp(cx - half / 2, cx, open);

  // your hands follow the booklet up and then its two corners as it opens; leaving, they go down on their own
  const grip = u > 0 ? taken : rise;
  const g = v * lerp(0.55, 1, grip);
  const gripQuad = mix(offered, held, grip);
  const corner = (i: 2 | 3, openX: number): [number, number] =>
    grip < 1 ? [gripQuad[i][0], gripQuad[i][1] - Math.sin(Math.PI * grip) * H * 0.05] : [lerp(gripQuad[i][0], openX, open), top + h];
  const boardCorner = [cx + half, top + h] as const;
  // while the cover swings over, your left hand waits where the closed edge was, then goes out with the cover
  const leftEdge = Math.min(cx - half / 2, spine + Math.min(0, Math.cos(open * Math.PI)) * half);
  const gloves = narrow
    ? [{ src: gloveOne, size: ART.one, at: [lerp(gripQuad[2][0], boardCorner[0], grip), lerp(gripQuad[2][1], boardCorner[1], grip)] as const }]
    : [
        { src: gloveLeft, size: ART.left, at: grip < 1 ? corner(3, 0) : ([leftEdge, top + h] as const) },
        { src: gloveRight, size: ART.right, at: corner(2, cx + half) },
      ];
  const holding = grip >= 0.25 && leaving < 1;
  const aim = [(offered[0][0] + offered[2][0]) / 2, (offered[0][1] + offered[2][1]) / 2] as const;

  const drift = `${Math.round(px * 8) * grip}px ${Math.round(py * 5) * grip}px`;

  // the page's pictures, taken once per size
  const root = useRef<HTMLDivElement>(null);
  const shots = useRef(new Map<string, Promise<HTMLCanvasElement>>());
  useEffect(() => () => shots.current.clear(), [v]);
  const face = (i: number, side: "left" | "right" | "sheet") => {
    const k = Math.min(2, devicePixelRatio) * ((side === "sheet" ? sheetW / SHEET.w : ART.spread[side][2] / PAGE.w) * v);
    const key = `${i}:${side}:${k}`;
    let hit = shots.current.get(key);
    if (!hit) {
      const body = root.current?.querySelector<HTMLElement>(`[data-shot="${i}:${side}"]`) ?? null;
      hit = side === "sheet" ? shoot(body, SHEET, k, sheetArt) : shoot(body, PAGE, k, side === "right" ? pageRight : pageLeft, side, CREASE);
      shots.current.set(key, hit);
      // a picture that failed is taken again next time
      hit.catch(() => shots.current.delete(key));
    }
    return hit;
  };

  // the page asked for is on the page now: photograph the two faces, then let the leaf go
  useEffect(() => {
    if (wanted === null) return;
    const [lo, hi] = [Math.min(page, wanted), Math.max(page, wanted)];
    const land = (faces: [HTMLCanvasElement, HTMLCanvasElement] | null) => {
      setNav({ page: wanted, from: page, faces });
      setWanted(null);
      if (!faces) busy.current = false;
    };
    if (reduced) return land(null);
    // the back of a sheet is blank paper: page -1 is on no page
    Promise.all(narrow ? [face(lo, "sheet"), face(-1, "sheet")] : [face(lo, "right"), face(hi, "left")]).then(
      ([front, back]) => land([front, back]),
      () => land(null),
    );
  }, [wanted]);

  // pictures of the faces the next press may need, one at a time while nothing moves
  useEffect(() => {
    if (!ready || turning || wanted !== null || reduced) return;
    const can = (i: number) => i >= 0 && i <= last;
    const sides: [number, "left" | "right" | "sheet"][] = narrow
      ? [[page, "sheet"], [page - 1, "sheet"], [0, "sheet"]]
      : [[page, "right"], [page, "left"], [page + 1, "left"], [page - 1, "right"], [0, "right"]];
    const queue = sides.filter(([i]) => can(i));
    let timer = 0;
    const next = () => {
      const job = queue.shift();
      if (!job) return;
      face(...job).then(() => (timer = window.setTimeout(next, 60)), () => {});
    };
    timer = window.setTimeout(next, 250);
    return () => {
      queue.length = 0;
      clearTimeout(timer);
    };
  }, [ready, turning, wanted, page, v, narrow, reduced]);

  // the leaf in the air, and what lies under it
  const lo = turning ? Math.min(nav.from, page) : page;
  const hi = turning ? Math.max(nav.from, page) : page;
  const sheetAt = [sheetX * v, sheetY * v, sheetW * v, sheetH * v] as const;
  // the pages kept on hand, hidden: the list, the one open, its neighbours and the one being turned to
  const mounted = [...new Set([0, page - 1, page, page + 1, nav.from, ...(wanted === null ? [] : [wanted])])].filter((i) => i >= 0 && i <= last).sort((a, b) => a - b);
  let shape: LeafShape;
  if (narrow) shape = { axis: "y", hinge: sheetY * v, inner: () => 0, length: sheetH * v, across: [sheetX * v, sheetW * v], size: SHEET, book: { w, h } };
  else {
    const middle = ART.spread.w / 2;
    const [rx, ry, rw, rh] = ART.spread.right;
    const [lx, , lw] = ART.spread.left;
    shape = { axis: "x", hinge: half, inner: (turn) => lerp(rx - middle, middle - lx - lw, turn) * v, length: rw * v, across: [ry * v, rh * v], size: PAGE, book: { w, h } };
  }
  const leaf = nav.faces && (
    <Leaf
      shape={shape}
      forward={page > nav.from}
      front={nav.faces[0]}
      back={nav.faces[1]}
      ms={TURN_MS}
      steps={TURN_STEPS}
      done={() => {
        busy.current = false;
        setNav((n) => ({ ...n, faces: null }));
      }}
    />
  );
  const lid = flip(cover, ...sheetAt);

  // positioned, so it is drawn over a `SoftShadow` laid before it
  const coverImg = <img src={coverArt} alt="" draggable={false} className="pixelated relative h-full w-full" />;
  const opening = swing(half, cover, 0, h, [0, half], [0, half]);

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-clip">
      <h2 id="menu-title" className="sr-only">
        Menu: every project, as a drink
      </h2>
      <CloseRoom
        W={W}
        H={H}
        m={m}
        end={end}
        pose={POSES[now][1]}
        onBar={<BarThing rect={barBack.cardHolder} src={bar.barCardHolder.src} />}
        below={
          // under her hand, until it is in yours
          rise === 0 &&
          (p < 0.5 ? (
            <img src={bar.barBooklet.src} alt="" draggable={false} className="pixelated absolute max-w-none" style={{ visibility: m.moved ? "visible" : "hidden", left: smallX - smallW / 2, top: smallFoot - smallH, width: smallW, height: smallH }} />
          ) : (
            <OnQuad quad={lies} w={ART.cover.w} h={ART.cover.h}>
              <SoftShadow dy={5} blur={3} />
              {coverImg}
            </OnQuad>
          ))
        }
      />

      {/* what you hold drifts after the pointer, and sways a little once it is open */}
      <div className="absolute inset-0 transition-[translate] duration-300 ease-out" style={{ translate: drift }}>
        <div className={`absolute inset-0 ${ready ? "closeup-sway" : ""}`}>
          {rise > 0 && !up && (
            <OnQuad quad={flying} w={ART.cover.w} h={ART.cover.h}>
              <SoftShadow dy={14} blur={14} alpha={0.62} />
              {coverImg}
            </OnQuad>
          )}

          {up && !narrow && cover === 0 && (
            <div className="absolute" style={{ left: cx - half / 2, top, width: half, height: h }}>
              <SoftShadow dy={18} blur={22} />
              {coverImg}
            </div>
          )}
          {!narrow && (
            <div data-menu className={`absolute ${ready ? "pointer-events-auto" : ""}`} style={{ left: spine - half, top, width: w, height: h, visibility: up && cover > 0 ? undefined : "hidden" }} {...swipe}>
              <div className="absolute inset-0">
                {/* under the right page alone until the cover has swung over to the left */}
                <div className="absolute inset-y-0 right-0" style={{ left: cover < 1 ? half : 0 }}>
                  <SoftShadow dy={18} blur={22} />
                </div>
                {mounted.map((i) => (
                  <Half key={i} side="right" v={v} page={i} content={spread(i)[1]} hidden={i !== hi} style={{ left: half }} />
                ))}
                {mounted.map((i) => (
                  <Half key={i} side="left" v={v} page={i} content={spread(i)[0]} hidden={i !== lo || cover < 1} />
                ))}
              </div>
              {cover < 1 && (
                <OnQuad quad={opening.quad} w={ART.cover.w} h={ART.cover.h}>
                  {opening.front ? coverImg : <Half side="left" v={1} content={spread(page)[0]} />}
                  <Shade a={opening.shade} />
                </OnQuad>
              )}
              {leaf}
              {page > 0 && ready && (
                <button type="button" onClick={() => go(0)} className="pixel-bevel absolute -top-4 left-1/2 -translate-x-1/2 cursor-pointer bg-pink px-3 pt-2 pb-3 font-pixel text-[10px] text-bg hover:bg-hot">
                  ▾ list
                </button>
              )}
            </div>
          )}

          {narrow && (
            <div data-menu className={`absolute ${ready ? "pointer-events-auto" : ""}`} style={{ left: cx - half, top, width: w, height: h, visibility: up ? undefined : "hidden" }} {...swipe}>
              <SoftShadow dy={18} blur={22} />
              <img src={boardArt} alt="" draggable={false} className="pixelated absolute inset-0 h-full w-full" />
              {/* the sheet shown is the later of the two while one is turning */}
              {mounted.map((i) => (
                <div key={i} className="absolute" inert={i !== hi} style={{ left: sheetX * v, top: sheetY * v, visibility: i === hi ? undefined : "hidden" }}>
                  <div style={{ width: SHEET.w, height: SHEET.h, zoom: (sheetW * v) / SHEET.w }}>
                    <Body foot={sheet(i).foot} shot={`${i}:sheet`}>
                      {sheet(i).body}
                    </Body>
                  </div>
                </div>
              ))}
              {/* the closed menu's cover is the first thing on the clipboard, and flips up like any sheet */}
              {cover < 0.75 && (
                <OnQuad quad={lid.quad} w={ART.cover.w} h={ART.cover.h}>
                  {lid.front ? coverImg : <img src={sheetArt} alt="" draggable={false} className="pixelated h-full w-full" />}
                </OnQuad>
              )}
              {leaf}
              {page > 0 && ready && (
                <button type="button" onClick={() => go(0)} className="pixel-bevel absolute top-0 right-3 cursor-pointer bg-pink px-2 pt-2 pb-3 font-pixel text-[10px] text-bg">
                  ▾ list
                </button>
              )}
            </div>
          )}

          {reach > 0 && grip < 0.25 && leaving < 1 && (
            <img
              src={gloveReach}
              alt=""
              draggable={false}
              className="pixelated absolute max-w-none"
              style={{ left: aim[0] - meta.reach.tip[0] * v, top: aim[1] - meta.reach.tip[1] * v + (1 - reach + leaving) * H * 0.6, width: meta.reach.w * v, height: meta.reach.h * v }}
            />
          )}
          {holding &&
            gloves.map((glove) => (
              <img
                key={glove.src}
                src={glove.src}
                alt=""
                draggable={false}
                className="pixelated absolute max-w-none"
                style={{ left: glove.at[0] - glove.size.x * g, top: glove.at[1] - glove.size.y * g + leaving * H * 0.9, width: glove.size.w * g, height: glove.size.h * g }}
              />
            ))}
        </div>
      </div>

    </div>
  );
}

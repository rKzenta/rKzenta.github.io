import { memo, useEffect, useRef, useState, type CSSProperties } from "react";

/*
 * A scene built from layers: an empty room plate and prop sprites cut from one atlas (`tools/art/slice.py`), drawn
 * into a single canvas at the art's own pixel size. One canvas keeps a zoomed scene one GPU layer, and any prop can be
 * hidden, moved or swapped from data.
 */

/** A spot in the atlas. */
export type AtlasCell = { sx: number; sy: number };

/**
 * A prop: its place and size in scene pixels, its place in the atlas (or in its own `src`), and its z-order. A light
 * also has its `off` look and its `emit` layer (the lit pixels) in the atlas: the scene draws it off, `PropLight` turns
 * it on.
 */
export type SceneProp = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sx: number;
  sy: number;
  z: number;
  src?: string;
  light?: { off: AtlasCell; emit: AtlasCell };
};

export type SceneLayers = {
  grid: { w: number; h: number };
  plate: string;
  atlas: string;
  props: readonly SceneProp[];
  /** Prop ids left out. */
  hidden?: ReadonlySet<string>;
};

const images = new Map<string, Promise<HTMLImageElement>>();
function load(src: string) {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        images.delete(src);
        reject(new Error(`cannot load ${src}`));
      };
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}

/** Plate, then the visible props by z (lights off). `region` crops to a part of the scene (scene pixels). */
export async function composeLayers(
  scene: SceneLayers,
  region = { x: 0, y: 0, w: scene.grid.w, h: scene.grid.h },
  into?: HTMLCanvasElement,
) {
  const props = scene.props.filter((p) => !scene.hidden?.has(p.id)).sort((a, b) => a.z - b.z);
  const [plate, ...sprites] = await Promise.all([scene.plate, ...props.map((p) => p.src ?? scene.atlas)].map(load));
  const c = into ?? document.createElement("canvas");
  c.width = region.w;
  c.height = region.h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, region.w, region.h);
  ctx.drawImage(plate, -region.x, -region.y);
  props.forEach((p, i) => {
    const { sx, sy } = (!p.src && p.light?.off) || p;
    ctx.drawImage(sprites[i], sx, sy, p.w, p.h, p.x - region.x, p.y - region.y, p.w, p.h);
  });
  return c;
}

/** The layered scene as one pixelated canvas filling its box. */
export const SceneLayer = memo(function SceneLayer({
  scene,
  label,
  className = "",
  style,
}: {
  scene: SceneLayers;
  /** What the scene shows, for screen readers. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const off = document.createElement("canvas");
    composeLayers(scene, undefined, off)
      .then(() => {
        const c = ref.current;
        if (!live || !c) return;
        // copy in one go, so a re-compose never shows a half-drawn frame
        c.width = off.width;
        c.height = off.height;
        c.getContext("2d")?.drawImage(off, 0, 0);
      })
      .catch((e) => console.error(e));
    return () => {
      live = false;
    };
  }, [scene]);
  return (
    <canvas
      ref={ref}
      width={scene.grid.w}
      height={scene.grid.h}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`pixelated ${className}`}
      style={style}
    />
  );
});

/**
 * A light prop of a layered scene turned on: its emit layer in a canvas over the prop's box (percent of the scene),
 * to be put right over the `SceneLayer`. Turning on plays a warm-up strike, turning off a short stepped fade; `dim` is
 * the opacity while off (a hover look). Reduced motion: the strike ends lit, so it just switches.
 */
export const PropLight = memo(function PropLight({
  scene,
  id,
  on,
  dim = 0,
  className = "",
}: {
  scene: SceneLayers;
  id: string;
  on: boolean;
  dim?: number;
  className?: string;
}) {
  const prop = scene.props.find((p) => p.id === id);
  const ref = useRef<HTMLCanvasElement>(null);
  const [striking, setStriking] = useState(false);
  const was = useRef(on);
  useEffect(() => {
    if (!was.current && on) setStriking(true);
    was.current = on;
  }, [on]);
  useEffect(() => {
    const cell = prop?.light?.emit;
    if (!prop || !cell) return;
    let live = true;
    load(prop.src ?? scene.atlas)
      .then((img) => {
        const ctx = ref.current?.getContext("2d");
        if (!live || !ctx) return;
        ctx.clearRect(0, 0, prop.w, prop.h);
        ctx.drawImage(img, cell.sx, cell.sy, prop.w, prop.h, 0, 0, prop.w, prop.h);
      })
      .catch((e) => console.error(e));
    return () => {
      live = false;
    };
  }, [prop, scene.atlas]);
  if (!prop?.light || scene.hidden?.has(id)) return null;
  const G = scene.grid;
  const style: CSSProperties = {
    left: `${(prop.x / G.w) * 100}%`,
    top: `${(prop.y / G.h) * 100}%`,
    width: `${(prop.w / G.w) * 100}%`,
    height: `${(prop.h / G.h) * 100}%`,
    opacity: on ? 1 : dim,
    // off: a short stepped fade, like a valve cooling down
    transition: on ? undefined : "opacity 0.3s steps(3)",
  };
  return (
    <canvas
      ref={ref}
      width={prop.w}
      height={prop.h}
      className={`pixelated pointer-events-none absolute ${on && striking ? "light-strike" : ""} ${className}`}
      style={style}
      onAnimationEnd={() => setStriking(false)}
      aria-hidden
    />
  );
});

/**
 * A copy of one prop as it looks in the art (a light lit), filling its positioned parent: put it in a `Hotspot` whose
 * rect is the prop's box and give it a hover look through `className` (a lift by a scene pixel, a brighter picture),
 * hidden until then. The scene under it stays as it is, so the copy only has to show what changes.
 */
export const PropCopy = memo(function PropCopy({ scene, id, className = "" }: { scene: SceneLayers; id: string; className?: string }) {
  const prop = scene.props.find((p) => p.id === id);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!prop) return;
    let live = true;
    load(prop.src ?? scene.atlas)
      .then((img) => {
        const ctx = ref.current?.getContext("2d");
        if (!live || !ctx) return;
        ctx.clearRect(0, 0, prop.w, prop.h);
        ctx.drawImage(img, prop.sx, prop.sy, prop.w, prop.h, 0, 0, prop.w, prop.h);
      })
      .catch((e) => console.error(e));
    return () => {
      live = false;
    };
  }, [prop, scene.atlas]);
  if (!prop || scene.hidden?.has(id)) return null;
  return (
    <canvas ref={ref} width={prop.w} height={prop.h} className={`pixelated pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden />
  );
});

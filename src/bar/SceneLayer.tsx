import { memo, useEffect, useRef, type CSSProperties } from "react";

/*
 * A scene built from layers: an empty room plate and prop sprites cut from one atlas (`tools/art/slice.py`), drawn
 * into a single canvas at the art's own pixel size. One canvas keeps a zoomed scene one GPU layer, and any prop can be
 * hidden, moved or swapped from data.
 */

/** A prop: its place and size in scene pixels, its place in the atlas (or in its own `src`), and its z-order. */
export type SceneProp = { id: string; x: number; y: number; w: number; h: number; sx: number; sy: number; z: number; src?: string };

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

/** Plate, then the visible props by z. `region` crops to a part of the scene (scene pixels). */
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
  props.forEach((p, i) => ctx.drawImage(sprites[i], p.sx, p.sy, p.w, p.h, p.x - region.x, p.y - region.y, p.w, p.h));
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

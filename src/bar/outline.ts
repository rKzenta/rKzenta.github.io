import { useEffect, useState } from "react";

/*
 * A sprite's hover look: the same image with its edge pixels (opaque pixels next to the transparent outside or the
 * border; holes inside the sprite don't count) recolored, so a neon line runs around the silhouette inside its own
 * box. Made once per image and color, as a data URL; `useOutlined` gives null until it is ready.
 */
const cache = new Map<string, Promise<string>>();

export function outlineUrl(src: string, color: string): Promise<string> {
  const key = `${src}|${color}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const { width: w, height: h } = img;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, w, h);
        // outside: the transparent pixels reachable from the border; a hole inside the sprite isn't an edge
        const outside = new Uint8Array(w * h);
        const todo: number[] = [];
        const reach = (x: number, y: number) => {
          const i = y * w + x;
          if (!outside[i] && !data.data[i * 4 + 3]) {
            outside[i] = 1;
            todo.push(i);
          }
        };
        for (let x = 0; x < w; x++) (reach(x, 0), reach(x, h - 1));
        for (let y = 0; y < h; y++) (reach(0, y), reach(w - 1, y));
        while (todo.length) {
          const i = todo.pop()!;
          const x = i % w;
          const y = (i - x) / w;
          if (x > 0) reach(x - 1, y);
          if (x < w - 1) reach(x + 1, y);
          if (y > 0) reach(x, y - 1);
          if (y < h - 1) reach(x, y + 1);
        }
        // 1 = solid or an inner hole, 0 = outside
        const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : outside[y * w + x] ? 0 : 1);
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
        const out = ctx.createImageData(w, h);
        out.data.set(data.data);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            if (!a(x, y)) continue;
            if (a(x - 1, y) && a(x + 1, y) && a(x, y - 1) && a(x, y + 1)) continue;
            const i = (y * w + x) * 4;
            out.data[i] = r;
            out.data[i + 1] = g;
            out.data[i + 2] = b;
            out.data[i + 3] = 255;
          }
        ctx.putImageData(out, 0, 0);
        resolve(canvas.toDataURL());
      };
      img.onerror = reject;
      img.src = src;
    });
    cache.set(key, hit);
  }
  return hit;
}

export function useOutlined(src: string | undefined, color: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    outlineUrl(src, color).then((u) => live && setUrl(u), () => {});
    return () => {
      live = false;
    };
  }, [src, color]);
  return src ? url : null;
}

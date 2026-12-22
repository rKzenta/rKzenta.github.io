import { useEffect, useState, type CSSProperties } from "react";
import type { CocktailSpec } from "../bar/Cocktail";
import { drinkUrl, GLASS_H, GLASS_W } from "./drinkDraw";

export { GLASS_H, GLASS_W };

/* A project's drink as an image, drawn by `drinkDraw.ts` once per drink and fill level. */

const urls = new Map<string, string>();
/** The drink as a data URL, drawn once per drink and fill level; null until its art has loaded. */
export function useDrinkUrl(spec: CocktailSpec, level: number): string | null {
  // a draining glass asks for a new level every frame; it only has so many rows to lose
  const step = Math.round(level * 32) / 32;
  const key = `${spec.glass} ${spec.liquid.join()} ${spec.garnish ?? ""} ${spec.rim ?? ""} ${step}`;
  const [, setDone] = useState("");
  const url = urls.get(key);
  useEffect(() => {
    if (urls.has(key)) return;
    let live = true;
    drinkUrl(spec, step).then((u) => {
      urls.set(key, u);
      if (live) setDone(key);
    }, () => {}); // the art didn't come: the box stays empty, the next ask tries again
    return () => {
      live = false;
    };
  }, [key, spec, step]);
  // while a new level is drawn, keep showing the last one
  const [last, setLast] = useState(url);
  if (url && url !== last) setLast(url);
  return url ?? last ?? null;
}

/** The drink as an image: at `px` CSS px per sprite pixel, or filling its box when `px` is left out. */
export function Drink({ spec, px, level = 1, className = "", style }: {
  spec: CocktailSpec;
  px?: number;
  level?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const url = useDrinkUrl(spec, level);
  const size = px ? { width: GLASS_W * px, height: GLASS_H * px } : { width: "100%", height: "100%" };
  return url ? (
    <img src={url} alt="" draggable={false} decoding="sync" className={`pixelated block ${className}`} style={{ ...size, ...style }} />
  ) : (
    <span className={`block ${className}`} style={{ ...size, ...style }} />
  );
}

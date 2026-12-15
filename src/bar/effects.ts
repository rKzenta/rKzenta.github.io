import { useEffect, type RefObject } from "react";
import { useTipsy } from "./tipsy";
import { useReducedMotion } from "./useScrollProgress";

/*
 * Signature effects: a drink with one (`Project.effect`) plays it over the scene for a while after it is drunk. Each is
 * started on the scene's root element and returns its own stop; they touch the scene only, never the dialog or panels.
 */

export type SignatureEffect = {
  name: string;
  /** How long it lasts, in ms. */
  ms: number;
  /** What she says once it is drunk. */
  line: string;
  start(root: HTMLElement, reduced: boolean): () => void;
};

/**
 * The things standing on a shelf (hotspots marked `data-dock`) magnify as the pointer comes near, like icons on a dock:
 * from their foot, so they stay on the shelf, with the name plate kept at its size (`--dock`, bar.css). Everything else
 * keeps its usual highlight.
 */
function dockFlight(root: HTMLElement, reduced: boolean): () => void {
  root.dataset.effect = "dock-flight";
  // reduced motion: only the hovered one grows, at once (a CSS rule in bar.css)
  if (reduced) return () => delete root.dataset.effect;
  let x = 0;
  let y = 0;
  let frame = 0;
  const spots = () => root.querySelectorAll<HTMLElement>("[data-dock]");
  const apply = () => {
    frame = 0;
    const reach = Math.max(innerWidth, innerHeight) * 0.12;
    for (const el of spots()) {
      // it grows from the foot: the foot and the middle line are where they would be unscaled
      const b = el.getBoundingClientRect();
      const d = Math.hypot(b.left + b.width / 2 - x, b.bottom - el.offsetHeight / 2 - y);
      const near = Math.max(0, 1 - d / reach);
      if (near > 0) el.style.setProperty("--dock", (1 + 0.2 * near * near).toFixed(3));
      else el.style.removeProperty("--dock");
    }
  };
  const move = (e: PointerEvent) => {
    x = e.clientX;
    y = e.clientY;
    if (!frame) frame = requestAnimationFrame(apply);
  };
  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    spots().forEach((el) => el.style.removeProperty("--dock"));
  };
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerleave", reset);
  return () => {
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerleave", reset);
    reset();
    delete root.dataset.effect;
  };
}

export const EFFECTS = {
  "dock-flight": {
    name: "dock flight",
    ms: 30000,
    line: "Feel that? Wave your hand over the shelves: the bottles lean in to meet it.",
    start: dockFlight,
  },
} satisfies Record<string, SignatureEffect>;

export type EffectId = keyof typeof EFFECTS;

export const effectOf = (id: string | undefined | null): SignatureEffect | undefined =>
  id ? (EFFECTS as Record<string, SignatureEffect>)[id] : undefined;

/** Plays the active signature effect (`useTipsy().effect`) on `root` while it lasts. */
export function useSignatureEffect(root: RefObject<HTMLElement | null>) {
  const { effect } = useTipsy();
  const reduced = useReducedMotion();
  const id = effect?.id;
  useEffect(() => {
    const fx = effectOf(id);
    const el = root.current;
    if (!fx || !el) return;
    return fx.start(el, reduced);
  }, [id, reduced, root]);
}

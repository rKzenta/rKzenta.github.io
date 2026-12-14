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

/** Every hotspot magnifies as the pointer comes near, like icons on a dock. */
function dockFlight(root: HTMLElement, reduced: boolean): () => void {
  root.dataset.effect = "dock-flight";
  // reduced motion: only the hovered one grows, at once (a CSS rule in bar.css)
  if (reduced) return () => delete root.dataset.effect;
  let x = 0;
  let y = 0;
  let frame = 0;
  const spots = () => root.querySelectorAll<HTMLElement>("[data-hotspot]");
  const apply = () => {
    frame = 0;
    const reach = Math.max(innerWidth, innerHeight) * 0.18;
    for (const el of spots()) {
      // scale keeps the center, so the box's center is where it would be unscaled
      const b = el.getBoundingClientRect();
      const d = Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y);
      const near = Math.max(0, 1 - d / reach);
      // big things (the window, the TV) only lean in; small ones grow like dock icons
      const room = Math.min(1, Math.max(0.15, (innerWidth * 0.12) / Math.max(1, b.width / (parseFloat(el.style.scale) || 1))));
      el.style.scale = near > 0 ? (1 + 0.35 * room * near * near).toFixed(3) : "";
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
    spots().forEach((el) => (el.style.scale = ""));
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
    line: "Feel that? Everything magnifies under your hand for a bit. Wave it over the shelves.",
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

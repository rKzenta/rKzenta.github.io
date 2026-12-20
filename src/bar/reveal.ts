import { useSyncExternalStore } from "react";

/**
 * The hotspot reveal (an adventure-game convention, roadmap phase 11b): while it is on, every live hotspot on screen
 * shows its brackets and name tag at once, the tags placed so they don't cover each other or the HUD. Held Space or a
 * HUD toggle turns it on (`useRevealKeys`); `Hotspot` registers itself and `placeAll` (in `Hotspot.tsx`) lays the tags.
 */
let on = false;
const listeners = new Set<() => void>();

export function setReveal(next: boolean) {
  if (next === on) return;
  on = next;
  document.documentElement.toggleAttribute("data-reveal", on);
  listeners.forEach((fn) => fn());
}

export const revealOn = () => on;

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useReveal(): boolean {
  return useSyncExternalStore(subscribe, revealOn, () => false);
}

/** A mounted hotspot: its button, its tag, the side it prefers and how to move the tag. */
export type RevealEntry = {
  button: HTMLElement;
  tag: () => HTMLElement | null;
  prefer: () => "top" | "bottom" | "inside";
  setAt: (at: { left: number; top: number } | null) => void;
};

export const hotspots = new Set<RevealEntry>();

/** Space or `?` only from the page itself: never from a field, a button (Space clicks it) or an open panel. */
function keyFree(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const t = e.target;
  return !(t instanceof Element) || !t.closest("input, textarea, select, button, a, [contenteditable], dialog, [role='slider']");
}

/**
 * While `active` (the bar's HUD is up): Space held shows every hotspot, `?` toggles it; letting go, a blur or a hidden
 * tab put it away. Returns nothing; read the state with `useReveal`.
 */
export function bindRevealKeys(): () => void {
  let held = false;
  const down = (e: KeyboardEvent) => {
    if (!keyFree(e)) return;
    if (e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      held = true;
      setReveal(true);
    } else if (e.key === "?" && !e.repeat) {
      setReveal(!on);
    }
  };
  const up = (e: KeyboardEvent) => {
    if (e.key !== " " || !held) return;
    held = false;
    setReveal(false);
  };
  const off = () => {
    held = false;
    setReveal(false);
  };
  const hidden = () => document.hidden && off();
  addEventListener("keydown", down);
  addEventListener("keyup", up);
  addEventListener("blur", off);
  document.addEventListener("visibilitychange", hidden);
  return () => {
    removeEventListener("keydown", down);
    removeEventListener("keyup", up);
    removeEventListener("blur", off);
    document.removeEventListener("visibilitychange", hidden);
    off();
  };
}

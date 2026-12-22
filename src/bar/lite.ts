import { useSyncExternalStore } from "react";

/*
 * Lite mode: the costly effects off on a device that can't keep up (the drunk ghost, the passer-by, dense rain, blended
 * lights' flicker, soft shadows on moving things, the pointer parallax). The pictures stay as they are: pixel art is
 * already at its own small size. `auto` decides by how the first scene runs (`probeLite`) and keeps the answer, a
 * "slow" for a week (`RECHECK_MS`); the visitor can force it either way (`setLite`). The state is `data-lite` on `<html>` for CSS and `useLite()` for
 * components.
 */

export type LiteSetting = "auto" | "on" | "off";

const KEY = "bar.lite";
/** What the probe found, so `auto` doesn't measure (and maybe flip) on every visit: "0", or "1:<when>" for slow. */
const FOUND = "bar.lite.auto";
/** A "slow" is measured again after this: it may have been a battery saver capping the frames. */
const RECHECK_MS = 7 * 24 * 3600 * 1000;

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage blocked: the choice lasts this visit
  }
}

let setting: LiteSetting = ((s) => (s === "on" || s === "off" ? s : "auto"))(read(KEY));
let found: boolean | null = ((s) => (s === "0" ? false : s?.startsWith("1:") && Date.now() - Number(s.slice(2)) < RECHECK_MS ? true : null))(read(FOUND));
const listeners = new Set<() => void>();

/** Whether lite mode is on now. */
export const isLite = () => setting === "on" || (setting === "auto" && found === true);
export const liteSetting = () => setting;

function publish() {
  document.documentElement.toggleAttribute("data-lite", isLite());
  listeners.forEach((fn) => fn());
}
if (typeof document !== "undefined") document.documentElement.toggleAttribute("data-lite", isLite());

export function setLite(next: LiteSetting) {
  setting = next;
  write(KEY, next);
  publish();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useLite = () => useSyncExternalStore(subscribe, isLite, () => false);
export const useLiteSetting = () => useSyncExternalStore(subscribe, liteSetting, () => "auto" as LiteSetting);

/**
 * Measures the frames of whatever is on screen for `ms` and, in `auto` with nothing found yet, decides: slow when the
 * median frame takes longer than 22 ms or one in ten longer than 50 (a 60 Hz screen draws one every 16.7). A tab put in
 * the background meanwhile, or any frame held back for half a second, decides nothing (the next visit measures
 * again). Call it once the first scenes have loaded, so decoding doesn't count.
 */
export function probeLite(ms = 2000): Promise<void> {
  if (setting !== "auto" || found !== null || document.hidden) return Promise.resolve();
  return new Promise((done) => {
    const gaps: number[] = [];
    let last = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (document.hidden) return done();
      if (last) gaps.push(now - last);
      last = now;
      if (now - t0 < ms) return void requestAnimationFrame(tick);
      gaps.sort((a, b) => a - b);
      const at = (q: number) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * q))] ?? 0;
      // a frame held back for half a second is the window hidden or the browser throttling it, not the device:
      // nothing is decided from that run
      if (gaps.length >= 10 && at(1) < 500) {
        found = at(0.5) > 22 || at(0.9) > 50;
        write(FOUND, found ? `1:${Date.now()}` : "0");
        publish();
      }
      done();
    };
    requestAnimationFrame(tick);
  });
}

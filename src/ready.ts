/*
 * The bar tells the loading screen it is up: mounted, and the work its pictures queue on load (outlines, tinted rims,
 * cached sprites) done, so none of it is left for the street walk or the way in. `boot.ts` waits for it before the
 * sign lights.
 */

let done: () => void = () => {};
const ready = new Promise<void>((resolve) => (done = resolve));

/** Called once the bar is up; later calls do nothing. */
export function barReady() {
  // a step of the loading `tools/perf.ts` prints, like boot.ts's
  performance.mark("boot:ready");
  done();
}

/** Resolves once the bar is up. */
export function whenBarReady() {
  return ready;
}

let gone: () => void = () => {};
const screenGone = new Promise<void>((resolve) => (gone = resolve));

/**
 * The loading screen is gone (`boot.ts`). The scene's own loops (the train's lights, the fog) wait for it: under the
 * screen they would only take the idle moments the bar's setup is waiting for.
 */
export function loadingScreenGone() {
  gone();
}

export function whenScreenGone() {
  return screenGone;
}

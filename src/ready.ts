/*
 * The bar tells the loading screen it is up: mounted, and the work its pictures queue on load (outlines, tinted rims,
 * cached sprites) done, so none of it is left for the street walk or the way in. `boot.ts` waits for it before the
 * sign lights.
 */

let done: () => void = () => {};
const ready = new Promise<void>((resolve) => (done = resolve));

/** Called once the bar is up; later calls do nothing. */
export function barReady() {
  done();
}

/** Resolves once the bar is up. */
export function whenBarReady() {
  return ready;
}

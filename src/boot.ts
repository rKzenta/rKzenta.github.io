/*
 * The first thing that runs: puts up the loading screen, fetches the app and the pictures of the first scenes, mounts
 * the app under the screen, waits for the bar to be up and takes the screen away, and the train on the viaduct pulls
 * away. The arcade and the counter view follow in the background.
 */
import { loadingScreen } from "./loader/screen";
import { layoutViewport } from "./data/trainPlace";
import { departTrain, holdTrain } from "./sections/trainRuns";

/** Waiting longer than this, the visitor goes in with whatever has arrived. */
const PATIENCE_MS = 15000;
/** The share of the bar that stands for the app's own code. */
const CODE = 0.15;
/** The last share of the bar: putting the bar up under the screen. */
const SETUP = 0.1;
/** Putting the bar up keeps the visitor out no longer than this. */
const SETUP_MAX_MS = 3000;
const SCROLL = "bar.scroll";
/** A moment between the screen going and the train setting off. */
const DEPART_MS = 150;

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const params = new URLSearchParams(location.search);
/** Dev: `?loader` slows the loading screen down to be seen. */
const trial = import.meta.env.DEV && params.has("loader");

async function fadeOut(root: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { ditherStyle } = await import("./bar/DitherDissolve");
  for (let i = 7; i >= 1; i--) {
    Object.assign(root.style, ditherStyle(i / 8, 6));
    await sleep(50);
  }
}

/** Whether the page shows the street at the top once the screen is gone: no link into the bar, no restored scroll. */
function opensOnStreet() {
  if (location.hash.length > 1) return false;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  try {
    if (nav && nav.type !== "navigate" && Number(sessionStorage.getItem(SCROLL)) > 0) return false;
  } catch {
    // storage blocked: a reload starts on the street
  }
  return true;
}

/** A reload puts you back where you were: the browser gave up while the page was still empty. */
function restoreScroll() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  try {
    const y = Number(sessionStorage.getItem(SCROLL));
    if (nav && nav.type !== "navigate" && y > 0) scrollTo({ top: y, behavior: "instant" });
    addEventListener("pagehide", () => sessionStorage.setItem(SCROLL, String(scrollY)));
  } catch {
    // storage blocked: a reload starts on the street
  }
}

async function start() {
  if (import.meta.env.DEV && (params.has("sprites") || params.has("og"))) return (await import("./main")).mount();
  const screen = loadingScreen();
  let code = 0;
  let art = 0;
  let shown = 0;
  const t0 = performance.now();
  const show = () => {
    const real = (code * CODE + art * (1 - CODE)) * (1 - SETUP);
    shown = trial ? Math.min(real, (performance.now() - t0) / 4000) : real;
    screen.set(shown);
  };
  const timer = trial ? setInterval(show, 80) : 0;

  const app = import("./main").then((m) => {
    code = 1;
    show();
    return m;
  });
  const pictures = import("./data/preload");
  const first = pictures.then(({ preload, FIRST }) =>
    preload(FIRST, (share) => {
      art = share;
      show();
    }),
  );
  const { mount } = await app;
  // the loading's steps, printed by `tools/perf.ts`
  performance.mark("boot:app");
  await Promise.race([Promise.all([first, document.fonts.ready]), sleep(PATIENCE_MS)]);
  while (trial && shown < 1 - SETUP - 1e-6) await sleep(80);
  clearInterval(timer);
  performance.mark("boot:art");

  // The bar is put up under the screen, with its pictures processed, so the street walk and the way in have nothing
  // left to set up; the train's board and headlights come on once it is.
  const { whenBarReady, loadingScreenGone } = await import("./ready");
  // On the street, the screen's shot is the street's opening shot: the street waits under the screen in it, and once the
  // screen is gone the train and the camera set off (`trainPlace.ts`).
  const street = opensOnStreet();
  if (street) holdTrain();
  mount();
  await Promise.race([whenBarReady(), sleep(SETUP_MAX_MS)]);
  performance.mark("boot:bar");
  if (street) screen.follow();
  await screen.finish();
  performance.mark("boot:lit");
  restoreScroll();
  if (street) {
    // the street under the screen shows the same shot: take the screen away and set off
    screen.remove();
    loadingScreenGone();
    await sleep(DEPART_MS);
    departTrain(...layoutViewport());
  } else {
    await screen.leave();
    if (screen.seen()) await fadeOut(screen.root);
    screen.remove();
    loadingScreenGone();
  }

  const { preload, LATER } = await pictures;
  await preload(LATER);
  // with everything in, a look at how the scene runs decides whether lite mode is needed (once per device)
  const { probeLite } = await import("./bar/lite");
  await sleep(500);
  await probeLite();
}

start();

/*
 * The first thing that runs: puts up the loading screen, fetches the app and the pictures of the first scenes, mounts
 * the app under the screen, waits for the bar to be up and takes the screen away, and the train on the viaduct pulls
 * away. A quick load for someone who has seen that opening skips it: the screen dissolves off the street (its dark, or
 * its train if the bar took a moment) and a train is already crossing it, no camera move. The arcade and the counter view follow in the background.
 */
import { loadingScreen } from "./loader/screen";
import { layoutViewport } from "./data/trainPlace";
import { departTrain, holdTrain, openingSeen, skipOpening } from "./sections/trainRuns";

/** Waiting longer than this, the visitor goes in with whatever has arrived. */
const PATIENCE_MS = 15000;
/** The share of the bar that stands for the app's own code. */
const CODE = 0.15;
/** The last share of the bar: putting the bar up under the screen. */
const SETUP = 0.1;
/** Putting the bar up keeps the visitor out no longer than this. */
const SETUP_MAX_MS = 3000;
const SCROLL = "bar.scroll";
/** Set while the page reloads itself after a failed download, so it does that once. */
const RETRIED = "bar.retried";
/** A moment between the screen going and the train setting off. */
const DEPART_MS = 150;
/** A load done this soon after the navigation started (the app, the first pictures, the fonts) skips the opening for
 * someone who has seen it. */
const QUICK_MS = 600;

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const params = new URLSearchParams(location.search);
/** Dev: `?loader` slows the loading screen down to be seen. */
const trial = import.meta.env.DEV && params.has("loader");

async function fadeOut(root: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dither = await import("./bar/DitherDissolve").catch(() => null);
  if (!dither) return;
  const { ditherStyle } = dither;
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

/** The app didn't arrive (a flaky network, a page older than the last deploy): one reload, then say so. */
function giveUp(error: unknown) {
  console.error(error);
  // a mount that threw must not leave the page out of reach
  document.getElementById("root")?.removeAttribute("inert");
  try {
    if (!sessionStorage.getItem(RETRIED)) {
      sessionStorage.setItem(RETRIED, "1");
      return location.reload();
    }
  } catch {
    // storage blocked: no reload, it could go round for ever
  }
  const note = document.createElement("p");
  note.setAttribute("role", "alert");
  note.style.cssText =
    "position:fixed;left:16px;right:16px;top:16px;z-index:102;margin:0;padding:10px;font:14px/1.5 monospace;" +
    "text-align:center;color:#fde68a;background:#05030c;border:1px solid #3a2352";
  const link = document.createElement("a");
  link.href = "/cv/";
  link.textContent = "take the quick read";
  link.style.color = "inherit";
  note.append("The bar didn't load. Reload the page, or ", link, ".");
  document.body.append(note);
}

async function start() {
  if (import.meta.env.DEV && (params.has("sprites") || params.has("og"))) return (await import("./main")).mount();
  // A page that opens on the street, for someone who has seen the opening: a load done within `QUICK_MS` skips it, so
  // the screen's drawing waits that long before it shows (a slower load then gets the whole opening, with no flash).
  const street = opensOnStreet();
  const skippable = street && openingSeen() && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const screen = loadingScreen({ revealMs: skippable ? QUICK_MS : 200 });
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
  // the pictures are not worth keeping anyone out for: the scenes ask for theirs again
  const first = pictures
    .then(({ preload, FIRST }) =>
      preload(FIRST, (share) => {
        art = share;
        show();
      }),
    )
    .catch(() => {});
  const { mount } = await app;
  // the loading's steps, printed by `tools/perf.ts`
  performance.mark("boot:app");
  await Promise.race([Promise.all([first, document.fonts.ready]), sleep(PATIENCE_MS)]);
  while (trial && shown < 1 - SETUP - 1e-6) await sleep(80);
  clearInterval(timer);
  performance.mark("boot:art");

  // The bar is put up under the screen, with its pictures processed, so the street walk and the way in have nothing
  // left to set up; the train's board and headlights come on once it is.
  // the screen still shows its drawing at `QUICK_MS` if putting the bar up takes longer, and the street dissolves in over it
  const quick = skippable && !trial && performance.now() < QUICK_MS;
  if (quick) performance.mark("boot:quick");
  const { whenBarReady, loadingScreenGone } = await import("./ready");
  // On the street, the screen's shot is the street's opening shot: the street waits under the screen in it, and once the
  // screen is gone the train and the camera set off (`trainPlace.ts`).
  if (street && !quick) holdTrain();
  // under the screen the app is out of reach: no key or click lands on what can't be seen
  const root = document.getElementById("root")!;
  root.inert = true;
  const uncover = () => {
    screen.remove();
    root.inert = false;
    loadingScreenGone();
  };
  mount();
  try {
    await Promise.race([whenBarReady(), sleep(SETUP_MAX_MS)]);
    performance.mark("boot:bar");
    if (quick) {
      // the street in its own shot with a train already crossing it, the screen (its dark, or its train if it had to
      // show) dissolving off it, no camera move
      skipOpening(...layoutViewport());
      restoreScroll();
      await fadeOut(screen.root);
      uncover();
    } else {
      if (street) screen.follow();
      await screen.finish();
      performance.mark("boot:lit");
      restoreScroll();
      if (street) {
        // the street under the screen shows the same shot: take the screen away and set off
        uncover();
        await sleep(DEPART_MS);
        departTrain(...layoutViewport());
      } else {
        await screen.leave();
        if (screen.seen()) await fadeOut(screen.root);
        uncover();
      }
    }
  } catch (error) {
    // the app is up, only the way in went wrong: no reload, just the page without the screen
    console.error(error);
    uncover();
    if (street) skipOpening(...layoutViewport());
  }
  // only now, so whatever still fails above reloads the page once and not for ever
  try {
    sessionStorage.removeItem(RETRIED);
  } catch {
    // storage blocked: nothing was set
  }
  await later(pictures);
}

/** After the screen: the pictures for later, then the lite-mode probe. */
async function later(pictures: Promise<typeof import("./data/preload")>) {
  try {
    const { preload, LATER } = await pictures;
    // not ahead of time for someone who asked the browser to save data
    if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) await preload(LATER);
    // with everything in, a look at how the scene runs decides whether lite mode is needed (once per device)
    const { probeLite } = await import("./bar/lite");
    await sleep(500);
    await probeLite();
  } catch {
    // nothing on the page waits for this
  }
}

start().catch(giveUp);

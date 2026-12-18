import { ART_SIZES } from "virtual:art";
import { ARCADE_ATLAS, ARCADE_PLATE } from "./arcadeLayers";
import { BAR_ATLAS, BAR_PLATE } from "./barLayers";
import { counterArt } from "./counterArt";
import { crowdArt } from "./crowdArt";
import { GARNISH_ART, GLASS_ART } from "./glassArt";
import { poseArt } from "./poseArt";
import { BOTTLES_ART, SHOWPIECES_ART, TOOLS_ART } from "./spriteArt";

/*
 * The pictures by when they are needed: the street and the bar before the first scene shows, the arcade and the counter
 * view afterwards, in the background.
 */

const frames = (guest: keyof typeof crowdArt) => Object.values(crowdArt[guest].art).map((a) => a.src);

/**
 * The counter close-ups' pictures (card, menu, shots), all but the gloves with a glass: those only show once a shot is
 * picked, and load with the scene.
 */
const CLOSEUP: string[] = [
  "/art/closeup/her-lean.png",
  "/art/closeup/her-take.png",
  "/art/closeup/her-near.png",
  "/art/closeup/her-far.png",
  "/art/closeup/her-shots-lean.png",
  "/art/closeup/her-shots-chin.png",
  "/art/closeup/her-shots-arms.png",
  "/art/closeup/her-shots-cheek.png",
  "/art/closeup/counter-front.png",
  "/art/closeup/counter-table.png",
  "/art/closeup/glove-hold.png",
  "/art/closeup/glove-reach.png",
  "/art/closeup/card.png",
  "/art/closeup/card-holder.png",
  "/art/closeup/menu-cover.png",
  "/art/closeup/menu-clipboard.png",
  "/art/closeup/menu-glove-left.png",
  "/art/closeup/menu-glove-one.png",
  "/art/closeup/menu-glove-right.png",
  "/art/closeup/menu-page-left.png",
  "/art/closeup/menu-page-right.png",
  "/art/closeup/menu-sheet.png",
  "/art/closeup/menu-spread.png",
  "/art/closeup/tray.png",
  "/art/closeup/coaster.png",
  "/art/closeup/shot-0.png",
  "/art/closeup/shot-1.png",
  "/art/closeup/shot-2.png",
  "/art/closeup/shot-3.png",
  "/art/closeup/shot-4.png",
  "/art/closeup/shot-5.png",
  "/art/closeup/shot-empty.png",
];

export const FIRST: string[] = [
  // the street, also seen through the bar's window
  "/art/street-far.png",
  "/art/street-mid.png",
  "/art/street-near.png",
  // the train on the viaduct (the loading screen draws it too)
  "/art/train.png",
  "/art/train-dark.png",
  "/art/viaduct-tile.png",
  "/art/bartender-railing.png",
  "/art/bartender-street.png",
  // the bar
  BAR_PLATE,
  BAR_ATLAS,
  "/art/bar-counter.png",
  ...Object.values(poseArt).flatMap((p) => [p.src, ...("blink" in p ? [p.blink] : [])]),
  ...[...Object.values(BOTTLES_ART), ...Object.values(TOOLS_ART), ...Object.values(SHOWPIECES_ART)].map((s) => s.src),
  ...Object.values(GLASS_ART).flatMap((g) => [g.src, g.liquid]),
  ...Object.values(GARNISH_ART).map((g) => g.src),
  counterArt.barCardHolder.src,
  counterArt.barBooklet.src,
  ...frames("walker"),
];

export const LATER: string[] = [
  ARCADE_PLATE,
  ARCADE_ATLAS,
  ...frames("juno"),
  ...frames("stool"),
  "/art/arcade-cabinet.png",
  ...CLOSEUP,
];

// kept, so a decoded picture stays around until the page uses it
const kept: HTMLImageElement[] = [];

function load(src: string) {
  return new Promise<void>((done) => {
    const im = new Image();
    // a picture that fails must not keep the visitor out: the scene asks for it again
    im.onerror = () => done();
    // decoded now, so its first frame on screen doesn't pay for it
    im.onload = () => im.decode().then(done, done);
    im.src = src;
    kept.push(im);
  });
}

/** Loads `list` side by side; `onProgress` gets the share of its bytes that has arrived (0..1). */
export async function preload(list: string[], onProgress?: (share: number) => void) {
  const size = (src: string) => ART_SIZES[src] ?? 1;
  const total = list.reduce((n, src) => n + size(src), 0);
  let got = 0;
  await Promise.all(
    list.map(async (src) => {
      await load(src);
      got += size(src);
      onProgress?.(got / total);
    }),
  );
}

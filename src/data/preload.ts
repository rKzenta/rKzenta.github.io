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

export const FIRST: string[] = [
  // the street, also seen through the bar's window
  "/art/street-far.png",
  "/art/street-mid.png",
  "/art/street-near.png",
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
  counterArt.scene,
  counterArt.blink.src,
  counterArt.cardHolder.src,
  counterArt.pages.left,
  counterArt.pages.right,
  counterArt.card,
];

// kept, so a decoded picture stays around until the page uses it
const kept: HTMLImageElement[] = [];

function load(src: string) {
  return new Promise<void>((done) => {
    const im = new Image();
    // a picture that fails must not keep the visitor out: the scene asks for it again
    im.onload = im.onerror = () => done();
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

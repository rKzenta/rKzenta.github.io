import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PoseSprite, type PoseArt } from "./PoseSprite";
import { tintRim } from "./tint";
import { useReducedMotion } from "./useScrollProgress";

/** A guest's frames: sitting or standing with the glass low, and if drawn, the glass raised. */
export type GuestArt = { idle: PoseArt; raise?: PoseArt };

/** How long a sip lasts, and the wait between two (ms, random in between). */
const SIP_MS = 2200;
const WAIT_MS = [12000, 30000];

/**
 * A guest in a scene: a `PoseSprite` (its poses dither into each other; no breath, no blink) that now and then raises
 * its glass for a sip, calling `onRaise` as the glass comes up (a clink). `tint` (#rrggbb) moves its rim light to
 * another hue (`tintRim`), so one figure can be several guests. `still` (its room isn't on screen) stops the sips;
 * reduced motion too, and the guest keeps its first pose. `className`/`style` place it like a
 * `PoseSprite`.
 */
export function Guest({
  art,
  size,
  alt,
  tint,
  still = false,
  onRaise,
  className,
  style,
}: {
  art: GuestArt;
  size: readonly [number, number];
  alt: string;
  tint?: string;
  still?: boolean;
  onRaise?: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  const quiet = still || reduced;
  const [poses, setPoses] = useState<Record<string, PoseArt> | null>(tint ? null : art);
  const [pose, setPose] = useState<"idle" | "raise">("idle");
  // read when the sip comes, so a new callback doesn't restart the wait
  const raised = useRef(onRaise);
  raised.current = onRaise;

  useEffect(() => {
    if (!tint) return setPoses(art);
    let live = true;
    const frames = Object.entries(art) as [string, PoseArt][];
    Promise.all(frames.map(([, f]) => tintRim(f.src, tint))).then(
      (srcs) => live && setPoses(Object.fromEntries(frames.map(([k], i) => [k, { src: srcs[i] }]))),
      () => live && setPoses(art),
    );
    return () => {
      live = false;
    };
  }, [art, tint]);

  useEffect(() => {
    if (quiet || !art.raise) return setPose("idle");
    let timer = 0;
    const wait = () => (timer = window.setTimeout(sip, WAIT_MS[0] + Math.random() * (WAIT_MS[1] - WAIT_MS[0])));
    const sip = () => {
      if (document.hidden) return wait();
      setPose("raise");
      timer = window.setTimeout(() => {
        raised.current?.();
        timer = window.setTimeout(() => {
          setPose("idle");
          wait();
        }, SIP_MS - 300);
      }, 300);
    };
    wait();
    return () => clearTimeout(timer);
  }, [quiet, art.raise]);

  if (!poses) return <div className={className} style={{ aspectRatio: `${size[0]} / ${size[1]}`, ...style }} />;
  // guests don't breathe or blink (a crowd that bobs looks busy); only the sips move them
  return <PoseSprite poses={poses} pose={poses[pose] ? pose : "idle"} size={size} alt={alt} still className={className} style={style} />;
}

/*
 * A slow animation loop (rain, the TV). A `requestAnimationFrame` loop that skips frames still makes the browser run a
 * full frame 60 times a second, and every CSS animation on the page is recalculated in each; this asks for a frame only
 * when one is due, then draws in step with the screen.
 */
export function ticker(ms: number, fn: (now: number) => void) {
  let timer = 0;
  let frame = 0;
  let on = false;
  const wait = () => {
    // wake a little early and take the screen's next frame
    timer = window.setTimeout(() => (frame = requestAnimationFrame(tick)), Math.max(0, ms - 12));
  };
  const tick = (now: number) => {
    if (!on) return;
    wait();
    fn(now);
  };
  return {
    start() {
      if (on) return;
      on = true;
      wait();
    },
    stop() {
      on = false;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    },
  };
}

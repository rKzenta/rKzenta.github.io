import { useEffect, useState } from "react";
import { useReducedMotion } from "../bar/useScrollProgress";

/**
 * 0 → 1 over `ms` in 12 steps, restarted whenever `key` changes: for dither reveals (a view coming in, a page turning).
 * Always 1 under reduced motion.
 */
export function useReveal(key: unknown, ms: number) {
  const reduced = useReducedMotion();
  const [p, setP] = useState(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return setP(1);
    const start = performance.now();
    let timer = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / ms);
      setP(t);
      if (t < 1) timer = window.setTimeout(tick, ms / 12);
    };
    setP(0);
    timer = window.setTimeout(tick, ms / 12);
    return () => clearTimeout(timer);
  }, [key, ms, reduced]);
  return p;
}

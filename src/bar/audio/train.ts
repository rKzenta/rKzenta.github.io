import { filter, gain, loopSource, type Engine } from "./engine";

/** One train going by: what it sounds like over its run, sampled evenly. */
export interface PassBy {
  /** Its length in seconds. */
  seconds: number;
  /** -1..1 left to right, and 0..1 how near, sampled evenly over the run (at least two each). */
  pan: number[];
  level: number[];
  /** When a wheel set crosses a rail joint, in seconds from the start. */
  clacks: number[];
  /** A far horn, at this second. */
  horn?: number;
}

export interface TrainSound {
  passBy(p: PassBy): void;
}

/**
 * A train far off, into `out` (the street's sound, so it is muffled inside like the rain): a low rumble of pink noise
 * that swells and fades with its level, the clack of the rail joints, now and then a two-tone horn.
 */
export function createTrain(engine: Engine, out: AudioNode): TrainSound {
  const { ctx } = engine;
  const curve = (values: number[], scale = 1) => Float32Array.from(values, (v) => v * scale);

  function burst(at: number, vel: number, into: AudioNode) {
    // a joint: a short knock (band-passed noise) and a thud under it
    const src = ctx.createBufferSource();
    src.buffer = engine.white;
    const band = filter(ctx, "bandpass", 700 + Math.random() * 300, 1.4);
    const g = gain(ctx, 0);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.5 * vel, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    src.connect(band).connect(g).connect(into);
    src.start(at, Math.random() * 1.5, 0.09);
    const o = ctx.createOscillator();
    const og = gain(ctx, 0);
    o.frequency.setValueAtTime(90, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.08);
    og.gain.setValueAtTime(0.35 * vel, at);
    og.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
    o.connect(og).connect(into);
    o.start(at);
    o.stop(at + 0.12);
    src.onended = () => [src, band, g].forEach((n) => n.disconnect());
    o.onended = () => [o, og].forEach((n) => n.disconnect());
  }

  function horn(at: number, into: AudioNode) {
    const lp = filter(ctx, "lowpass", 1300, 0.8);
    const g = gain(ctx, 0);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.09, at + 0.08);
    g.gain.setValueAtTime(0.09, at + 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
    lp.connect(g).connect(into);
    const tones = [311, 370].map((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(lp);
      o.start(at);
      o.stop(at + 1.45);
      return o;
    });
    tones[0].onended = () => [...tones, lp, g].forEach((n) => n.disconnect());
  }

  return {
    passBy(p) {
      const t0 = ctx.currentTime + 0.05;
      const pan = ctx.createStereoPanner();
      const near = gain(ctx, 0);
      pan.pan.setValueCurveAtTime(curve(p.pan), t0, p.seconds);
      near.gain.setValueCurveAtTime(curve(p.level), t0, p.seconds);
      near.connect(pan).connect(out);
      // the rumble
      const noise = loopSource(ctx, engine.pink);
      const low = filter(ctx, "lowpass", 160, 0.9);
      const body = gain(ctx, 0.9);
      noise.connect(low).connect(body).connect(near);
      noise.stop(t0 + p.seconds + 0.2);
      for (const t of p.clacks) if (t < p.seconds) burst(t0 + t, 0.6 + Math.random() * 0.4, near);
      if (p.horn !== undefined) horn(t0 + p.horn, near);
      noise.onended = () => [noise, low, body, near, pan].forEach((n) => n.disconnect());
    },
  };
}

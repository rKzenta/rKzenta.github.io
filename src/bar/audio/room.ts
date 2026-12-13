import { filter, gain, loopSource, osc, type Engine } from "./engine";

export interface Room {
  start(): void;
  stop(): void;
  /** One glass set down now (a served drink). */
  clink(): void;
  /** Ice rattling in a shaker for about `seconds`. */
  rattle(seconds: number): void;
}

/**
 * The bar itself. `neon` bus: the mains hum of the tubes and a little buzz. `room` bus: a soft murmur of other
 * guests (two formant-ish noise bands whose levels wander like speech) and now and then the clink of a glass.
 */
export function createRoom(engine: Engine): Room {
  const { ctx, buses } = engine;

  // Neon hum: mains frequency and a little buzz.
  osc(ctx, 120).connect(gain(ctx, 0.012)).connect(buses.neon);
  osc(ctx, 240, "square").connect(gain(ctx, 0.0025)).connect(buses.neon);

  // Murmur: each band's level = base + slow drift + syllable-rate wobble.
  const murmur = filter(ctx, "lowpass", 1500, 0.5);
  murmur.connect(gain(ctx, 0.9)).connect(buses.room);
  const band = (freq: number, Q: number, base: number, drift: number, syllable: number) => {
    const bp = filter(ctx, "bandpass", freq, Q);
    const g = gain(ctx, base);
    osc(ctx, drift).connect(gain(ctx, base * 0.6)).connect(g.gain);
    osc(ctx, syllable).connect(gain(ctx, base * 0.35)).connect(g.gain);
    loopSource(ctx, engine.pink).connect(bp).connect(g).connect(murmur);
  };
  band(420, 1.3, 0.35, 0.13, 3.7);
  band(950, 2, 0.22, 0.21, 4.6);
  band(260, 1, 0.2, 0.09, 2.9);

  // Glass clink: a few inharmonic partials that ring briefly; sometimes two glasses touch twice.
  const clink = (t: number, vel: number) => {
    const f = 2300 + Math.random() * 1400;
    for (const [ratio, amp, decay] of [[1, 1, 0.6], [2.32, 0.5, 0.35], [4.25, 0.25, 0.2], [6.8, 0.12, 0.12]]) {
      const o = ctx.createOscillator();
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.018 * vel * amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(buses.room);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
      o.start(t);
      o.stop(t + decay + 0.05);
    }
  };

  // Shaker: ice cubes knocking, short band-passed noise bursts at the shaking rate (about 6 throws a second), each
  // throw a cluster of hits.
  const rattle = (t0: number, seconds: number) => {
    const bp = filter(ctx, "bandpass", 3200, 1.6);
    const out = gain(ctx, 1);
    bp.connect(out).connect(buses.room);
    const end = t0 + seconds;
    for (let t = t0; t < end; t += 0.16) {
      for (let k = 0; k < 3; k++) {
        const at = t + k * 0.018 + Math.random() * 0.012;
        const src = ctx.createBufferSource();
        src.buffer = engine.white;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.05 * (1 - k * 0.25), at + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
        src.connect(g).connect(bp);
        src.start(at, Math.random() * 1.5);
        src.stop(at + 0.06);
        src.onended = () => {
          src.disconnect();
          g.disconnect();
        };
      }
    }
    window.setTimeout(() => {
      bp.disconnect();
      out.disconnect();
    }, (seconds + 0.5) * 1000);
  };

  let timer = 0;
  let running = false;
  const schedule = () => {
    timer = window.setTimeout(() => {
      const t = ctx.currentTime + 0.02;
      const vel = 0.5 + Math.random() * 0.5;
      clink(t, vel);
      if (Math.random() < 0.35) clink(t + 0.09 + Math.random() * 0.08, vel * 0.7);
      schedule();
    }, 5000 + Math.random() * 14000);
  };

  return {
    start() {
      if (running) return;
      running = true;
      schedule();
    },
    stop() {
      running = false;
      clearTimeout(timer);
    },
    clink() {
      clink(ctx.currentTime + 0.02, 0.9);
    },
    rattle(seconds) {
      rattle(ctx.currentTime + 0.02, seconds);
    },
  };
}

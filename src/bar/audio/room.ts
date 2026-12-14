import { filter, gain, glide, loopSource, osc, type Engine } from "./engine";

/** Where the listener is: out on the street, at the bar, or in the arcade corner left of it. */
export type Place = "street" | "bar" | "arcade";

export interface Room {
  start(): void;
  stop(): void;
  /** One glass set down now (a served drink); `vel` 0..1, `pan` -1..1. */
  clink(vel?: number, pan?: number): void;
  /** Ice rattling in a shaker for about `seconds`. */
  rattle(seconds: number): void;
  /** Move the listener: the crowd and the arcade's bloops change level and side. */
  setPlace(place: Place): void;
  /** One of the room's sounds right now, to hear or measure it (dev: `window.__barAudio.room.sample("laugh")`). */
  sample(kind: "laugh" | "creak" | "bloop" | "clink"): void;
}

/**
 * Per place: the crowd's level and side, the arcade bloops' level, side and brightness (a lowpass: heard from the
 * bar, they are muffled by the archway). The arcade is left of the bar, so from the bar its bloops come from the left
 * and from the arcade the crowd comes from the right.
 */
const PLACES: Record<Place, { crowd: number; crowdPan: number; bloops: number; bloopPan: number; bloopTone: number }> = {
  street: { crowd: 0.3, crowdPan: 0, bloops: 0, bloopPan: 0, bloopTone: 900 },
  bar: { crowd: 1, crowdPan: 0, bloops: 0.3, bloopPan: -0.6, bloopTone: 1800 },
  arcade: { crowd: 0.5, crowdPan: 0.5, bloops: 1, bloopPan: 0, bloopTone: 9000 },
};

/** A major pentatonic over two octaves from C5, the arcade's blips. */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21].map((s) => 523.25 * 2 ** (s / 12));

/**
 * The bar itself. `neon` bus: the mains hum of the tubes and a little buzz. `room` bus: the crowd (a soft murmur of
 * other guests, two formant-ish noise bands whose levels wander like speech, a laugh now and then, a chair creaking),
 * the clink of a glass, and the arcade cabinets' bloops through the archway. `setPlace` moves the listener.
 */
export function createRoom(engine: Engine): Room {
  const { ctx, buses } = engine;
  const at = PLACES.bar;

  // The crowd: everything said and done by the other guests, at one level and side per place.
  const crowdPan = ctx.createStereoPanner();
  crowdPan.pan.value = at.crowdPan;
  const crowd = gain(ctx, at.crowd);
  crowd.connect(crowdPan).connect(buses.room);

  // The arcade: blips through a lowpass (the archway) and their own panner.
  const bloopTone = filter(ctx, "lowpass", at.bloopTone, 0.4);
  const bloopPan = ctx.createStereoPanner();
  bloopPan.pan.value = at.bloopPan;
  const bloops = gain(ctx, at.bloops);
  bloops.connect(bloopTone).connect(bloopPan).connect(buses.room);

  // Neon hum: mains frequency and a little buzz.
  osc(ctx, 120).connect(gain(ctx, 0.012)).connect(buses.neon);
  osc(ctx, 240, "square").connect(gain(ctx, 0.0025)).connect(buses.neon);

  // Murmur: each band's level = base + slow drift + syllable-rate wobble.
  const murmur = filter(ctx, "lowpass", 1500, 0.5);
  murmur.connect(gain(ctx, 0.9)).connect(crowd);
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

  /** A one-shot panner into the room bus, disconnected after `seconds`. */
  const panned = (pan: number, seconds: number, into: AudioNode = buses.room) => {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(into);
    window.setTimeout(() => p.disconnect(), (seconds + 0.3) * 1000);
    return p;
  };

  // Glass clink: a few inharmonic partials that ring briefly; sometimes two glasses touch twice.
  const clink = (t: number, vel: number, pan = 0) => {
    const f = 2300 + Math.random() * 1400;
    const out = pan ? panned(pan, t - ctx.currentTime + 0.7) : buses.room;
    for (const [ratio, amp, decay] of [[1, 1, 0.6], [2.32, 0.5, 0.35], [4.25, 0.25, 0.2], [6.8, 0.12, 0.12]]) {
      const o = ctx.createOscillator();
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.018 * vel * amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(out);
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

  // A laugh: a few "ha"s, a buzzy voice through two vowel formants, each syllable a little lower and softer.
  const laugh = (t0: number) => {
    const n = 3 + Math.floor(Math.random() * 4);
    const f0 = 150 + Math.random() * 130;
    const len = n * 0.19 + 0.3;
    const out = panned(Math.random() * 1.4 - 0.7, len, crowd);
    const voice = ctx.createOscillator();
    voice.type = "sawtooth";
    const env = ctx.createGain();
    env.gain.value = 0;
    const lo = filter(ctx, "bandpass", 750, 5);
    const hi = filter(ctx, "bandpass", 1250, 7);
    voice.connect(env);
    env.connect(lo).connect(out);
    env.connect(hi).connect(out);
    // loud enough to rise out of the murmur (measured: about its level while it sounds)
    const level = 0.7 + Math.random() * 0.5;
    for (let k = 0; k < n; k++) {
      const t = t0 + k * (0.17 + Math.random() * 0.04);
      const fall = 1 - k * 0.04;
      voice.frequency.setValueAtTime(f0 * fall * 1.08, t);
      voice.frequency.exponentialRampToValueAtTime(f0 * fall * 0.92, t + 0.12);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(level * (1 - k * 0.12), t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    }
    voice.start(t0);
    voice.stop(t0 + len);
    voice.onended = () => [voice, env, lo, hi].forEach((x) => x.disconnect());
  };

  // A chair creaking: wood slipping in quick pulses (a low saw whose rate climbs), rung through a narrow band.
  const creak = (t0: number) => {
    const len = 0.2 + Math.random() * 0.25;
    const out = panned(Math.random() * 1.6 - 0.8, len, crowd);
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(28 + Math.random() * 12, t0);
    o.frequency.linearRampToValueAtTime(55 + Math.random() * 30, t0 + len);
    const bp = filter(ctx, "bandpass", 700 + Math.random() * 700, 9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.7, t0 + 0.04);
    g.gain.setValueAtTime(0.7, t0 + len - 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(bp).connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + len + 0.02);
    o.onended = () => [o, bp, g].forEach((x) => x.disconnect());
  };

  // The cabinets: square blips in short runs, now and then a coin (two rising notes) or a little fall (a life lost).
  const blip = (t: number, f: number, len: number, type: OscillatorType = "square", amp = 0.08) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.setValueAtTime(amp, t + len * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(bloops);
    o.start(t);
    o.stop(t + len + 0.01);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  };
  const bloop = (t: number) => {
    const r = Math.random();
    if (r < 0.15) {
      blip(t, 987.77, 0.07);
      blip(t + 0.07, 1318.5, 0.3);
    } else if (r < 0.25) {
      for (let k = 0; k < 4; k++) blip(t + k * 0.11, PENTA[6 - k * 2] / 2, 0.1, "triangle", 0.2);
    } else {
      const n = 2 + Math.floor(Math.random() * 4);
      let i = Math.floor(Math.random() * 5);
      for (let k = 0; k < n; k++) {
        blip(t + k * 0.065, PENTA[i], 0.05);
        i = Math.max(0, Math.min(PENTA.length - 1, i + (Math.random() < 0.7 ? 1 : -1) * (1 + Math.floor(Math.random() * 2))));
      }
    }
  };

  let running = false;
  const timers = new Set<number>();
  /** Calls `play(time)` again and again, `min`..`max` ms apart, while the room runs. */
  const every = (min: number, max: number, play: (t: number) => void) => {
    const wait = () => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!running) return;
        play(ctx.currentTime + 0.02);
        wait();
      }, min + Math.random() * (max - min));
      timers.add(id);
    };
    wait();
  };
  let place: Place = "bar";

  return {
    start() {
      if (running) return;
      running = true;
      every(5000, 19000, (t) => {
        const vel = 0.5 + Math.random() * 0.5;
        clink(t, vel, Math.random() * 1.2 - 0.6);
        if (Math.random() < 0.35) clink(t + 0.09 + Math.random() * 0.08, vel * 0.7);
      });
      every(15000, 45000, laugh);
      every(20000, 60000, creak);
      every(2000, 6000, (t) => place !== "street" && bloop(t));
    },
    stop() {
      running = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
    },
    clink(vel = 0.9, pan = 0) {
      clink(ctx.currentTime + 0.02, vel, pan);
    },
    rattle(seconds) {
      rattle(ctx.currentTime + 0.02, seconds);
    },
    sample(kind) {
      const t = ctx.currentTime + 0.02;
      if (kind === "laugh") laugh(t);
      else if (kind === "creak") creak(t);
      else if (kind === "bloop") bloop(t);
      else clink(t, 0.9);
    },
    setPlace(next) {
      place = next;
      const p = PLACES[next];
      glide(crowd.gain, p.crowd, ctx, 0.25);
      glide(crowdPan.pan, p.crowdPan, ctx, 0.25);
      glide(bloops.gain, p.bloops, ctx, 0.25);
      glide(bloopPan.pan, p.bloopPan, ctx, 0.25);
      glide(bloopTone.frequency, p.bloopTone, ctx, 0.25);
    },
  };
}

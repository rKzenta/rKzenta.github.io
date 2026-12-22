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
  /** A revolver drum's click, a notch of the shot tray turning; `vel` 0..1. */
  ratchet(vel?: number): void;
  /** A gunshot: the spiked shot of the shot game. */
  bang(): void;
  /** A glass slammed upside down on the wood; `vel` 0..1. */
  slam(vel?: number): void;
  /** A tray pushed over the table for about `seconds`; `vel` 0..1. */
  slide(seconds: number, vel?: number): void;
  /** A shot swallowed: two gulps and a breath out. */
  gulp(): void;
  /** Ringing ears for `seconds`, after the gunshot; `vel` 0..1. */
  ring(seconds: number, vel?: number): void;
  /** Move the listener: the crowd and the arcade's bloops change level and side. */
  setPlace(place: Place): void;
  /** One of the room's sounds right now, to hear or measure it (dev: `window.__barAudio.room.sample("laugh")`). */
  sample(kind: "laugh" | "creak" | "bloop" | "clink" | "ratchet" | "bang" | "slam" | "slide" | "gulp" | "ring"): void;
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

  // The shot game's sounds are played louder than the room's, so a level scales the next voices drawn.
  let level = 1;
  /** Where the next voices go: the room bus, or a distortion in front of it. */
  let dest: AudioNode = buses.room;
  /** A burst of the shared white noise through one filter, with its own envelope. */
  const noise = (t: number, kind: BiquadFilterType, from: number, to: number, Q: number, peak: number, attack: number, decay: number) => {
    const src = ctx.createBufferSource();
    src.buffer = engine.white;
    const f = filter(ctx, kind, from, Q);
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak * level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 1.5);
    src.stop(t + decay + 0.05);
    src.onended = () => [src, f, g].forEach((x) => x.disconnect());
  };
  /** A pitched voice that glides from `from` to `to` Hz over `decay` seconds. */
  const tone = (t: number, type: OscillatorType, from: number, to: number, peak: number, decay: number) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak * level, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + decay + 0.02);
    o.onended = () => [o, g].forEach((x) => x.disconnect());
  };

  // A revolver's notch: a dry click of the pawl (a short band of noise), a hard metal tick over it, a small knock under.
  const ratchet = (t: number, vel: number) => {
    level = 10;
    noise(t, "bandpass", 3400, 2600, 3, 0.16 * vel, 0.002, 0.035);
    tone(t, "square", 2100 + Math.random() * 300, 1500, 0.02 * vel, 0.03);
    tone(t + 0.004, "triangle", 5200, 3900, 0.012 * vel, 0.05);
    tone(t, "sine", 170, 90, 0.07 * vel, 0.05);
    level = 1;
  };

  /** A tanh curve for a WaveShaper: the harder `amount`, the more a voice is clipped. */
  const curve = (amount: number) => {
    const c = new Float32Array(1024);
    for (let i = 0; i < c.length; i++) c[i] = Math.tanh(((i / (c.length - 1)) * 2 - 1) * amount);
    return c;
  };

  // A gunshot in a small room: an overdriven crack of noise falling from bright to dull, a long blast thump under it,
  // an echo off the walls and a tail of harsh digital crackle (clipped sawtooth jumping between random pitches).
  const bang = (t: number) => {
    const shaper = ctx.createWaveShaper();
    shaper.curve = curve(6);
    shaper.oversample = "2x";
    const out = gain(ctx, 1.5);
    shaper.connect(out).connect(buses.room);
    // the echo: a feedback delay through a lowpass
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.11;
    const back = gain(ctx, 0.35);
    const dull = filter(ctx, "lowpass", 1800, 0.5);
    out.connect(delay).connect(dull).connect(back).connect(delay);
    dull.connect(buses.room);
    dest = shaper;
    level = 5;
    noise(t, "lowpass", 9000, 260, 0.6, 0.14, 0.001, 0.6);
    noise(t, "highpass", 2500, 2500, 0.7, 0.05, 0.001, 0.14);
    tone(t, "sine", 130, 28, 0.26, 0.55);
    tone(t, "square", 70, 40, 0.06, 0.25);
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    for (let k = 0; k < 26; k++) o.frequency.setValueAtTime(90 + Math.random() * 1900, t + 0.05 + k * 0.03);
    o.connect(g).connect(shaper);
    o.start(t + 0.05);
    o.stop(t + 0.85);
    level = 1;
    dest = buses.room;
    window.setTimeout(() => {
      [shaper, out, delay, back, dull].forEach((x) => x.disconnect());
    }, 3500);
    o.onended = () => [o, g].forEach((x) => x.disconnect());
  };

  // A glass slammed upside down on the wood: a dull knock of the wood, the hard ring of glass over it.
  const slam = (t: number, vel: number) => {
    level = 6 * vel;
    tone(t, "sine", 110, 45, 0.18, 0.14);
    noise(t, "lowpass", 400, 200, 0.8, 0.14, 0.001, 0.09);
    noise(t, "bandpass", 5000, 4200, 4, 0.1, 0.001, 0.07);
    for (const f of [2900, 4300, 6600]) tone(t, "sine", f, f * 0.98, 0.025, 0.12);
    level = 1;
  };

  // A tray pushed over the wood: a band of rough noise that wavers, a soft fall, a knock where it stops.
  const slide = (t: number, seconds: number, vel: number) => {
    const src = ctx.createBufferSource();
    src.buffer = engine.pink;
    src.loop = true;
    const f = filter(ctx, "bandpass", 600, 1.2);
    f.frequency.setValueAtTime(600, t);
    f.frequency.exponentialRampToValueAtTime(350, t + seconds);
    const g = ctx.createGain();
    const peak = 1.4 * vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.06);
    for (let k = 1; k < 9; k++) g.gain.linearRampToValueAtTime(peak * (0.45 + Math.random() * 0.55) * (1 - (k / 9) * 0.6), t + 0.06 + (k / 9) * (seconds - 0.1));
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(f).connect(g).connect(buses.room);
    src.start(t, Math.random() * 3);
    src.stop(t + seconds + 0.05);
    src.onended = () => [src, f, g].forEach((x) => x.disconnect());
    level = 4 * vel;
    tone(t + seconds - 0.03, "sine", 120, 60, 0.1, 0.08);
    noise(t + seconds - 0.03, "lowpass", 700, 300, 0.8, 0.1, 0.002, 0.06);
    level = 1;
  };

  // A shot swallowed: two gulps, the second softer, then a short breath out.
  const gulp = (t: number) => {
    for (const [at, v] of [[0, 1], [0.18, 0.7]]) {
      level = 5 * v;
      tone(t + at, "sine", 320, 140, 0.12, 0.08);
      noise(t + at, "lowpass", 500, 250, 0.8, 0.08, 0.004, 0.08);
    }
    level = 1;
    const src = ctx.createBufferSource();
    src.buffer = engine.pink;
    const f = filter(ctx, "bandpass", 1200, 0.8);
    const g = ctx.createGain();
    const at = t + 0.38;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.35, at + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
    src.connect(f).connect(g).connect(buses.room);
    src.start(at, Math.random() * 3);
    src.stop(at + 0.4);
    src.onended = () => [src, f, g].forEach((x) => x.disconnect());
  };

  // Ringing ears after the blast: a high whine with a slow waver and a fainter one over it, rising, held, fading.
  const ring = (t: number, seconds: number, vel = 1) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 * vel, t + 0.4);
    g.gain.setValueAtTime(0.05 * vel, t + seconds * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    g.connect(buses.room);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.3;
    const depth = gain(ctx, 15);
    lfo.connect(depth);
    const voices = [[6300, 1], [6900, 0.4]].map(([f, v]) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      depth.connect(o.frequency);
      const vg = gain(ctx, v);
      o.connect(vg).connect(g);
      o.start(t);
      o.stop(t + seconds + 0.05);
      return [o, vg] as const;
    });
    lfo.start(t);
    lfo.stop(t + seconds + 0.05);
    lfo.onended = () => [lfo, depth, g, ...voices.flat()].forEach((x) => x.disconnect());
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
    ratchet(vel = 0.8) {
      ratchet(ctx.currentTime + 0.01, vel);
    },
    bang() {
      bang(ctx.currentTime + 0.01);
    },
    slam(vel = 1) {
      slam(ctx.currentTime + 0.01, vel);
    },
    slide(seconds, vel = 0.8) {
      slide(ctx.currentTime + 0.01, seconds, vel);
    },
    gulp() {
      gulp(ctx.currentTime + 0.01);
    },
    ring(seconds, vel) {
      ring(ctx.currentTime + 0.01, seconds, vel);
    },
    sample(kind) {
      const t = ctx.currentTime + 0.02;
      if (kind === "laugh") laugh(t);
      else if (kind === "creak") creak(t);
      else if (kind === "bloop") bloop(t);
      else if (kind === "ratchet") ratchet(t, 0.9);
      else if (kind === "bang") bang(t);
      else if (kind === "slam") slam(t, 1);
      else if (kind === "slide") slide(t, 0.6, 0.8);
      else if (kind === "gulp") gulp(t);
      else if (kind === "ring") ring(t, 2, 0.5);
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

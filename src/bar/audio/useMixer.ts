import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHANNELS, closeEngine, getEngine, glide, peekEngine, taper, type Channel, type Engine } from "./engine";
import { createLofi, type Lofi } from "./lofi";
import { createRain, type Rain } from "./rain";
import { createRoom, type Place, type Room } from "./room";
import { createTrain, type PassBy, type TrainSound } from "./train";

export type Fader = Channel | "master";
export type Volumes = Record<Fader, number>;

export interface Mixer {
  /** Sound is playing. Off by default; a remembered "on" starts at the visitor's first click. */
  on: boolean;
  toggle(): void;
  /** Moves a fader, 0..1 (`useVolumes` has where they stand). */
  setVolume(fader: Fader, value: number): void;
  /** Reseed the lofi: a new progression from the next bar. */
  next(): void;
  /** Counts `next()` calls, for a "tune #" display. */
  tune: number;
  /** 0..1: muffle the rain, as if heard from inside (up to 1.25: blinds down too). */
  setMuffle(amount: number): void;
  /** 0..1: the music goes dull (18 kHz down to 700 Hz) and up to 30% quieter, as the drinks have it. */
  setDaze(amount: number): void;
  /** The `SoundButton` popover, so something in a scene (a radio) can open it. */
  jukeboxOpen: boolean;
  setJukeboxOpen(open: boolean): void;
  /** A glass set down (on the bar, or raised by a guest: `vel` 0..1, `pan` -1..1), if the sound is on. */
  clink(opts?: { vel?: number; pan?: number }): void;
  /** Where the listener is (the street, the bar, the arcade): the crowd and the arcade's bloops follow. */
  setPlace(place: Place): void;
  /** Ice in a shaker for `seconds`, if the sound is on. */
  rattle(seconds: number): void;
  /** A revolver drum's click (the shot tray turning), `vel` 0..1, and a gunshot (the spiked shot), if the sound is on. */
  ratchet(vel?: number): void;
  bang(): void;
  slam(vel?: number): void;
  slide(seconds: number, vel?: number): void;
  gulp(): void;
  ring(seconds: number, vel?: number): void;
  /** A train going by outside (on the `rain` bus, muffled inside), if the sound is on. */
  passBy(p: PassBy): void;
  /**
   * The music's spectrum now (byte magnitudes, low to high, `into.length` of the 128 bins): false, and nothing
   * written, while the sound is off.
   */
  spectrum(into: Uint8Array<ArrayBuffer>): boolean;
}

const KEY = "bar.mix";
const OLD_KEY = "bar.sound";
export const FADERS: Fader[] = ["master", ...CHANNELS];
const DEFAULTS: Volumes = { master: 0.8, music: 0.6, rain: 0.5, neon: 0.4, room: 0.45 };

interface Saved {
  on: boolean;
  volumes: Volumes;
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Saved>;
      const volumes = { ...DEFAULTS };
      for (const f of FADERS) {
        const v = s.volumes?.[f];
        if (typeof v === "number" && v >= 0 && v <= 1) volumes[f] = v;
      }
      return { on: s.on === true, volumes };
    }
    // Carry over the old on/off switch of useAmbience.
    return { on: localStorage.getItem(OLD_KEY) === "1", volumes: { ...DEFAULTS } };
  } catch {
    return { on: false, volumes: { ...DEFAULTS } };
  }
}

function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    localStorage.removeItem(OLD_KEY);
  } catch {
    // private mode or full storage: settings just won't stick
  }
}

// --- The rig: one per page, outside React, so remounts and StrictMode never build a second one.

interface Rig {
  engine: Engine;
  lofi: Lofi;
  rain: Rain;
  room: Room;
  train: TrainSound;
}
let rig: Rig | null = null;
let suspendTimer = 0;

function getRig(volumes: Volumes, muffle: number, place: Place, daze: number): Rig {
  if (rig) return rig;
  const engine = getEngine();
  const rain = createRain(engine);
  rig = { engine, lofi: createLofi(engine), rain, room: createRoom(engine), train: createTrain(engine, rain.outside) };
  for (const f of FADERS) applyVolume(f, volumes[f]);
  rig.rain.setMuffle(muffle);
  rig.room.setPlace(place);
  applyDaze(daze);
  if (import.meta.env.DEV) {
    const { ctx, master, fade, buses, daze } = engine;
    window.__barAudio = { ctx, master, fade, buses, daze, lofi: rig.lofi.stats, rain: rig.rain, room: rig.room };
  }
  return rig;
}

function applyVolume(f: Fader, v: number) {
  const e = peekEngine();
  if (!e) return;
  glide(f === "master" ? e.master.gain : e.buses[f].gain, taper(v), e.ctx);
}

function applyDaze(d: number) {
  const e = peekEngine();
  if (!e) return;
  // in octaves, so it closes evenly by ear
  glide(e.daze.tone.frequency, 18000 * (700 / 18000) ** d, e.ctx, 0.4);
  glide(e.daze.level.gain, 1 - 0.3 * d, e.ctx, 0.4);
}

function play(r: Rig) {
  clearTimeout(suspendTimer);
  const { ctx, fade } = r.engine;
  void ctx.resume();
  r.lofi.start();
  r.rain.start();
  r.room.start();
  glide(fade.gain, 1, ctx, 0.5);
}

function pause(r: Rig) {
  const { ctx, fade } = r.engine;
  r.lofi.stop();
  r.rain.stop();
  r.room.stop();
  glide(fade.gain, 0, ctx, 0.12);
  // Once faded, stop the clock: no CPU while off. Notes already queued wait and finish on resume.
  suspendTimer = window.setTimeout(() => void ctx.suspend(), 700);
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (rig) pause(rig);
    clearTimeout(suspendTimer);
    closeEngine();
    rig = null;
  });
}

declare global {
  interface Window {
    /** Dev only: the live audio graph, for poking at from the console. */
    __barAudio?: {
      ctx: AudioContext;
      master: GainNode;
      fade: GainNode;
      buses: Record<Channel, GainNode>;
      daze: Engine["daze"];
      lofi: Lofi["stats"];
      rain: Rain;
      room: Room;
    };
  }
}

// --- React side.

const MixerContext = createContext<Mixer | null>(null);
/** Apart from the mixer: they change with every step of a slider, and only the faders show them. */
const VolumesContext = createContext<Volumes | null>(null);

export function MixerProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(load);
  const [on, setOn] = useState(false);
  const [volumes, setVolumes] = useState(saved.volumes);
  const [tune, setTune] = useState(1);
  const [jukeboxOpen, setJukeboxOpen] = useState(false);
  const onRef = useRef(false);
  const wantOn = useRef(saved.on);
  const volumesRef = useRef(volumes);
  const muffleRef = useRef(0);
  const placeRef = useRef<Place>("street");
  const dazeRef = useRef(0);

  const turn = useCallback((next: boolean) => {
    onRef.current = next;
    setOn(next);
    if (next) play(getRig(volumesRef.current, muffleRef.current, placeRef.current, dazeRef.current));
    else if (rig) pause(rig);
  }, []);

  const toggle = useCallback(() => {
    const next = !onRef.current;
    wantOn.current = next;
    save({ on: next, volumes: volumesRef.current });
    turn(next);
  }, [turn]);

  const setVolume = useCallback((f: Fader, value: number) => {
    const v = Math.max(0, Math.min(1, value));
    volumesRef.current = { ...volumesRef.current, [f]: v };
    setVolumes(volumesRef.current);
    save({ on: wantOn.current, volumes: volumesRef.current });
    applyVolume(f, v);
  }, []);

  const next = useCallback(() => {
    rig?.lofi.next();
    setTune((n) => n + 1);
  }, []);

  const setMuffle = useCallback((amount: number) => {
    muffleRef.current = amount;
    rig?.rain.setMuffle(amount);
  }, []);

  const setDaze = useCallback((amount: number) => {
    const d = Math.max(0, Math.min(1, amount));
    if (d === dazeRef.current) return;
    dazeRef.current = d;
    applyDaze(d);
  }, []);

  const clink = useCallback((opts?: { vel?: number; pan?: number }) => {
    if (onRef.current) rig?.room.clink(opts?.vel, opts?.pan);
  }, []);
  const setPlace = useCallback((place: Place) => {
    placeRef.current = place;
    rig?.room.setPlace(place);
  }, []);
  const rattle = useCallback((seconds: number) => {
    if (onRef.current) rig?.room.rattle(seconds);
  }, []);
  const ratchet = useCallback((vel?: number) => {
    if (onRef.current) rig?.room.ratchet(vel);
  }, []);
  const bang = useCallback(() => {
    if (onRef.current) rig?.room.bang();
  }, []);
  const slam = useCallback((vel?: number) => {
    if (onRef.current) rig?.room.slam(vel);
  }, []);
  const gulp = useCallback(() => {
    if (onRef.current) rig?.room.gulp();
  }, []);
  const ring = useCallback((seconds: number, vel?: number) => {
    if (onRef.current) rig?.room.ring(seconds, vel);
  }, []);
  const slide = useCallback((seconds: number, vel?: number) => {
    if (onRef.current) rig?.room.slide(seconds, vel);
  }, []);

  const passBy = useCallback((p: PassBy) => {
    if (onRef.current) rig?.train.passBy(p);
  }, []);

  const spectrum = useCallback((into: Uint8Array<ArrayBuffer>) => {
    if (!onRef.current || !rig) return false;
    rig.engine.analyser.getByteFrequencyData(into);
    return true;
  }, []);

  // A remembered "on" waits for the first click or key that isn't on a sound control (that one would toggle it off).
  useEffect(() => {
    if (!wantOn.current) return;
    const stop = () => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    };
    const first = (e: Event) => {
      // not every key is a gesture the browser lets sound start on (Esc, Shift, Ctrl are not): wait for one that is
      if (e instanceof KeyboardEvent && (e.key === "Tab" || e.key === "Escape" || navigator.userActivation?.isActive === false)) return;
      if ((e.target as Element | null)?.closest?.("[data-sound-toggle]")) return;
      stop();
      if (wantOn.current && !onRef.current) turn(true);
    };
    window.addEventListener("pointerdown", first);
    window.addEventListener("keydown", first);
    return stop;
  }, [turn]);

  const value = useMemo<Mixer>(
    () => ({ on, toggle, setVolume, next, tune, setMuffle, setDaze, jukeboxOpen, setJukeboxOpen, clink, setPlace, rattle, ratchet, bang, slam, slide, gulp, ring, passBy, spectrum }),
    [on, toggle, setVolume, next, tune, setMuffle, setDaze, jukeboxOpen, clink, setPlace, rattle, ratchet, bang, slam, slide, gulp, ring, passBy, spectrum],
  );
  return createElement(MixerContext.Provider, { value }, createElement(VolumesContext.Provider, { value: volumes }, children));
}

export function useMixer(): Mixer {
  const m = useContext(MixerContext);
  if (!m) throw new Error("useMixer needs a <MixerProvider> above it");
  return m;
}

export function useVolumes(): Volumes {
  const v = useContext(VolumesContext);
  if (!v) throw new Error("useVolumes needs a <MixerProvider> above it");
  return v;
}

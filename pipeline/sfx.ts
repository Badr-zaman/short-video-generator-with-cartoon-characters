import fs from "node:fs";
import path from "node:path";
import { CACHE_DIR, ensureDir } from "./paths.ts";
import { writeWav } from "./wav.ts";

// Comedy sound effects and a background music loop, synthesized locally.
// No downloads and no licences: every sound is generated from maths the first time it's needed.

const SR = 44100;
const SYNTH_VERSION = 1;

/** Deterministic random numbers, so every render sounds the same. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function buffer(seconds: number) {
  return new Float32Array(Math.ceil(seconds * SR));
}

function normalize(x: Float32Array, peak = 0.9) {
  let max = 0;
  for (const v of x) max = Math.max(max, Math.abs(v));
  if (max > 0) for (let i = 0; i < x.length; i++) x[i] = (x[i] / max) * peak;
  const f = Math.floor(SR * 0.004);
  for (let i = 0; i < f && i < x.length; i++) {
    x[i] *= i / f;
    x[x.length - 1 - i] *= i / f;
  }
  return x;
}

/** One-pole low-pass with a cutoff (Hz) that can change per sample. */
function lowpass(x: Float32Array, cutoff: (t: number) => number) {
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    const a = 1 - Math.exp((-2 * Math.PI * cutoff(i / SR)) / SR);
    y += a * (x[i] - y);
    x[i] = y;
  }
  return x;
}

/** "Vine boom": deep falling bass hit with grit. The punchline sound. */
function boom() {
  const x = buffer(1.1);
  const r = rng(7);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 42 + 95 * Math.exp(-t * 7);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t * 3.2) * Math.min(1, t / 0.004);
    const body = Math.sin(ph) + 0.35 * Math.sin(2 * ph);
    const click = (r() * 2 - 1) * Math.exp(-t * 60) * 0.6;
    x[i] = Math.tanh(2.6 * (body * env + click));
  }
  return normalize(lowpass(x, () => 900));
}

/** Record scratch: the music stops, something just went wrong. */
function scratch() {
  const x = buffer(0.55);
  const r = rng(11);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    // the "record" is dragged back and forth twice
    const speed = Math.sin(Math.PI * Math.min(1, t / 0.55) * 2.2);
    const f = 180 + 1300 * Math.abs(speed);
    ph += (2 * Math.PI * f) / SR;
    const saw = ((ph / (2 * Math.PI)) % 1) * 2 - 1;
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 2.2);
    x[i] = (0.55 * saw + 0.7 * (r() * 2 - 1)) * env * (0.35 + Math.abs(speed));
  }
  return normalize(lowpass(x, (t) => 2500 + 2500 * Math.abs(Math.sin(Math.PI * (t / 0.55) * 2.2))));
}

/** Cartoon boing. */
function boing() {
  const x = buffer(0.8);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 160 + 160 * t + 90 * Math.exp(-t * 4) * Math.sin(2 * Math.PI * 14 * t);
    ph += (2 * Math.PI * f) / SR;
    x[i] = Math.sin(ph) * Math.exp(-t * 3.5) * Math.min(1, t / 0.005);
  }
  return normalize(x);
}

/** Whoosh for a fast camera punch-in. */
function whoosh() {
  const x = buffer(0.5);
  const r = rng(3);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.5)) ** 2;
    x[i] = (r() * 2 - 1) * env;
  }
  return normalize(lowpass(x, (t) => 300 + 4200 * Math.sin(Math.PI * Math.min(1, t / 0.5))), 0.7);
}

/** Bright "ding": an idea, a realisation, a point scored. */
function ding() {
  const x = buffer(1.3);
  const partials: [number, number, number][] = [[1568, 1, 3], [3136, 0.45, 5], [4704, 0.2, 8], [6272, 0.12, 11]];
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    let v = 0;
    for (const [f, a, d] of partials) v += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * d);
    x[i] = v * Math.min(1, t / 0.002);
  }
  return normalize(x, 0.6);
}

/** Crickets: awkward silence. */
function crickets() {
  const x = buffer(2.2);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const chirp = t % 0.55 < 0.18 ? Math.abs(Math.sin(2 * Math.PI * 30 * t)) : 0;
    x[i] = Math.sin(2 * Math.PI * 4400 * t) * chirp * Math.min(1, t / 0.05) * Math.min(1, (2.2 - t) / 0.3);
  }
  return normalize(x, 0.45);
}

/** Sad trombone: wah wah wah waaah. */
function trombone() {
  const notes = [[311, 0.42], [294, 0.42], [277, 0.42], [262, 1.3]] as const;
  const x = buffer(notes.reduce((s, n) => s + n[1], 0));
  let i0 = 0;
  let ph = 0;
  for (const [f0, dur] of notes) {
    const n = Math.floor(dur * SR);
    for (let k = 0; k < n && i0 + k < x.length; k++) {
      const t = k / SR;
      const vib = dur > 1 ? 1 + 0.025 * Math.sin(2 * Math.PI * 6 * t) * Math.min(1, t / 0.3) : 1;
      ph += (2 * Math.PI * f0 * vib) / SR;
      let v = 0;
      for (let h = 1; h <= 6; h++) v += Math.sin(h * ph) / h;
      const env = Math.min(1, t / 0.04) * Math.min(1, (dur - t) / 0.08);
      x[i0 + k] = v * env;
    }
    i0 += n;
  }
  return normalize(lowpass(x, () => 1400), 0.75);
}

/** Plucked string (Karplus–Strong), ukulele-ish. */
function pluck(out: Float32Array, at: number, freq: number, dur: number, gain: number, r: () => number) {
  const period = Math.max(2, Math.round(SR / freq));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = r() * 2 - 1;
  const start = Math.floor(at * SR);
  const n = Math.floor(dur * SR);
  let idx = 0;
  for (let k = 0; k < n && start + k < out.length; k++) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    ring[idx] = 0.497 * (ring[idx] + ring[next]);
    idx = next;
    out[start + k] += v * gain * Math.min(1, (n - k) / (SR * 0.02));
  }
}

const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** "bouncy": a light, cheeky ukulele + bass + shaker loop (8 bars, loops seamlessly). */
function bouncy() {
  const bpm = 112;
  const beat = 60 / bpm;
  const bars = 8;
  const x = buffer(bars * 4 * beat);
  const r = rng(42);
  // C – Am – F – G, twice. Each chord: root (midi) + triad.
  const chords = [[48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]]] as const;
  const scale = [72, 74, 76, 79, 81, 84];
  for (let bar = 0; bar < bars; bar++) {
    const [root, triad] = chords[bar % 4];
    const t0 = bar * 4 * beat;
    // bass on 1 and 3, a pickup on the "and" of 4
    pluck(x, t0, midi(root), beat * 1.5, 0.9, r);
    pluck(x, t0 + 2 * beat, midi(root + 7), beat * 1.5, 0.8, r);
    pluck(x, t0 + 3.5 * beat, midi(root + 12), beat * 0.5, 0.5, r);
    // ukulele strums on the off-beats
    for (const b of [0.5, 1.5, 2.5, 3.5]) triad.forEach((m, j) => pluck(x, t0 + b * beat + j * 0.012, midi(m), beat * 0.45, 0.32, r));
    // a playful melody: short pentatonic hops, rests on even bars' second half
    const steps = bar % 2 === 0 ? [0, 0.75, 1.5, 2] : [0, 0.5, 1, 1.5, 2, 3];
    for (const s of steps) pluck(x, t0 + s * beat, midi(scale[Math.floor(r() * scale.length)]), beat * 0.7, 0.45, r);
    // shaker
    for (let b = 0; b < 8; b++) {
      const st = Math.floor((t0 + b * beat * 0.5) * SR);
      const n = Math.floor(0.05 * SR);
      for (let k = 0; k < n && st + k < x.length; k++) x[st + k] += (r() * 2 - 1) * 0.07 * (b % 2 ? 1 : 0.5) * Math.exp(-k / (SR * 0.012));
    }
  }
  return normalize(x, 0.8);
}

const SOUNDS: Record<string, () => Float32Array> = { boom, scratch, boing, whoosh, ding, crickets, trombone };
const TRACKS: Record<string, () => Float32Array> = { bouncy };

export const SFX_NAMES = Object.keys(SOUNDS) as [string, ...string[]];
export const BUILTIN_TRACKS = Object.keys(TRACKS);

function cached(kind: string, name: string, make: () => Float32Array) {
  const dir = path.join(CACHE_DIR, "sfx");
  ensureDir(dir);
  const file = path.join(dir, `${kind}-${name}-v${SYNTH_VERSION}.wav`);
  if (!fs.existsSync(file)) writeWav(file, make(), SR);
  return file;
}

/** Path to a WAV for a sound effect name (see SFX_NAMES). */
export function sfxFile(name: string) {
  const make = SOUNDS[name];
  if (!make) throw new Error(`Unknown sound effect "${name}". Use one of: ${SFX_NAMES.join(", ")}`);
  return cached("sfx", name, make);
}

/** Path to a WAV for a built-in music track, or null if `name` isn't one. */
export function builtinTrackFile(name: string) {
  const make = TRACKS[name];
  return make ? cached("music", name, make) : null;
}

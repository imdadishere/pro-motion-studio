/**
 * Motion kit (pro-motion-studio). Each film keeps its own copy in src/lib/, so a film never breaks when the kit changes.
 *
 * Every function is a pure function of the frame (a seek(t) renderer): any frame renders on its own,
 * fractional frames work (motion-blur samples), nothing depends on the previous frame.
 *
 *   springAt(f, start, SPRING.settle)        0 → 1 progress of one move
 *   springTo(f, start, a, b, SPRING.glide)   one move from a to b
 *   track(f, [[0, 0], [40, 300], [90, 120]]) a value that changes target several times, without restarts
 *   smooth(path, sigma)                       Gaussian low-pass for camera paths
 */
import {Easing, interpolate} from 'remotion';

// ───────────────────────── frame rate ─────────────────────────
export let FPS = 60;
/** Call once at the top of the project if the film is not 60 fps (e.g. 24 to match a reference clip). */
export const setFps = (fps: number) => {
  FPS = fps;
};
export const sec = (s: number) => s * FPS; // seconds → frames

// ───────────────────────── springs ─────────────────────────
/**
 * A spring described the way a designer thinks about it.
 *  duration: seconds until it looks settled (≈ 99 % of the way with no bounce)
 *  bounce:   0 = no overshoot (default). 0.1 ≈ 0.4 %, 0.2 ≈ 1.5 %, 0.3 ≈ 4.6 % overshoot.
 *            Negative = overdamped, a heavier, slower landing.
 */
export type Spring = {duration: number; bounce?: number};

/**
 * The house presets. His bar is calm and settled, so none of these overshoot except `lively`.
 * Durations are where the eye reads "arrived"; the tail keeps easing invisibly after that.
 */
export const SPRING = {
  /** clicks, toggles, chips locking into place */
  snap: {duration: 0.35},
  /** the default: UI arriving, cards landing, text rising */
  settle: {duration: 0.6},
  /** panels, big objects, morphs */
  glide: {duration: 1.0},
  /** display type and the logo: mass, no overshoot */
  heavy: {duration: 1.2},
  /** camera moves (also smooth() the path) */
  camera: {duration: 1.6},
  /** ambient drifts, slow reveals */
  drift: {duration: 2.8},
  /** playful brands only: a hair of overshoot (~1.5 %) */
  lively: {duration: 0.55, bounce: 0.2},
} satisfies Record<string, Spring>;

/**
 * Closed-form step response of a damped spring, 0 → 1, at t seconds after it starts.
 * Same mapping as SwiftUI's spring(duration:bounce:): w0 = 2π / duration, damping ratio ζ = 1 − bounce.
 */
export const springT = (t: number, s: Spring): number => {
  if (t <= 0) return 0;
  const b = s.bounce ?? 0;
  const w0 = (2 * Math.PI) / s.duration;
  const z = b >= 0 ? 1 - b : 1 / (1 + b); // damping ratio
  if (Math.abs(z - 1) < 1e-6) return 1 - Math.exp(-w0 * t) * (1 + w0 * t); // critical
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  const r = Math.sqrt(z * z - 1);
  const r1 = -w0 * (z - r);
  const r2 = -w0 * (z + r);
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
};

/** Spring progress 0 → 1 for a move that starts at frame `start`. */
export const springAt = (f: number, start: number, s: Spring = SPRING.settle) => springT((f - start) / FPS, s);

/** One move from a to b starting at frame `start`. */
export const springTo = (f: number, start: number, a: number, b: number, s: Spring = SPRING.settle) =>
  a + (b - a) * springAt(f, start, s);

/** Frames until a spring looks settled (use for scheduling the next beat). */
export const springFrames = (s: Spring) => Math.round(s.duration * FPS);

export type Key = readonly [frame: number, value: number, spring?: Spring];

/**
 * A value with many targets: one spring per change, summed — never restarted.
 * When a new target arrives mid-move, the old move keeps its momentum and the new one adds on top,
 * so velocity stays continuous (no kinks, no snaps). The first key's value holds before its frame.
 * keys: [[frame, value, spring?], ...] sorted by frame; a key's own spring overrides `s`.
 */
export const track = (f: number, keys: readonly Key[], s: Spring = SPRING.settle) => {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [frame, value, own] = keys[i];
    v += (value - keys[i - 1][1]) * springAt(f, frame, own ?? s);
  }
  return v;
};

export type KeyV = readonly [frame: number, value: readonly number[], spring?: Spring];
/** track() for vectors ([x, y], [x, y, z], [r, g, b] …). */
export const trackV = (f: number, keys: readonly KeyV[], s: Spring = SPRING.settle) => {
  const v = [...keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    const [frame, value, own] = keys[i];
    const p = springAt(f, frame, own ?? s);
    for (let j = 0; j < v.length; j++) v[j] += (value[j] - keys[i - 1][1][j]) * p;
  }
  return v;
};

// ───────────────────────── curves (for matching measured clips, and for fades) ─────────────────────────
export const ease = {
  /** Apple-like: gentle start, long soft settle */
  out: Easing.bezier(0.32, 0.72, 0, 1),
  /** stronger ease-out (pops, settles) */
  outStrong: Easing.bezier(0.22, 1, 0.36, 1),
  /** even, unhurried in and out */
  inOut: Easing.bezier(0.6, 0, 0.3, 1),
  /** exits: soft lean in — still eases to zero velocity at the start, never ends in one frame */
  in: Easing.bezier(0.5, 0, 0.75, 0.2),
  soft: Easing.bezier(0.45, 0, 0.55, 1),
  linear: Easing.linear,
};
export type EaseFn = (t: number) => number;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const logMix = (a: number, b: number, t: number) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t);

/** Tween value a → b over frames [from, to]. */
export const tw = (f: number, from: number, to: number, a: number, b: number, easing: EaseFn = ease.out) =>
  interpolate(f, [from, to], [a, b], {easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Piecewise keyframes with a curve per segment. */
export const kf = (f: number, frames: number[], values: number[], easings?: EaseFn[] | EaseFn) => {
  if (f <= frames[0]) return values[0];
  for (let i = 0; i < frames.length - 1; i++) {
    if (f <= frames[i + 1]) {
      const e = typeof easings === 'function' ? easings : easings?.[i] ?? ease.inOut;
      return interpolate(f, [frames[i], frames[i + 1]], [values[i], values[i + 1]], {easing: e});
    }
  }
  return values[values.length - 1];
};

/** Zoom keyed in log space, so a push-in or pull-back reads as constant camera speed. */
export const zoomKf = (f: number, frames: number[], zooms: number[], easings?: EaseFn[] | EaseFn) =>
  Math.exp(kf(f, frames, zooms.map(Math.log), easings));
/** Zoom with springs, in log space. keys: [[frame, zoom, spring?], ...] */
export const zoomTrack = (f: number, keys: readonly Key[], s: Spring = SPRING.camera) =>
  Math.exp(track(f, keys.map(([fr, z, sp]) => [fr, Math.log(z), sp] as const), s));

// ───────────────────────── camera ─────────────────────────
/** Gaussian low-pass of any keyed path (camera): no corners, no snaps. sigma in frames (8–20 is typical). */
export const smooth = (fn: (f: number) => number[], sigma: number) => {
  const R = Math.ceil(sigma * 3);
  const w = Array.from({length: R * 2 + 1}, (_, i) => Math.exp(-0.5 * ((i - R) / sigma) ** 2));
  const sum = w.reduce((a, b) => a + b, 0);
  return (f: number) => {
    const acc: number[] = [];
    w.forEach((wi, i) => {
      const v = fn(f + i - R);
      v.forEach((x, j) => (acc[j] = (acc[j] ?? 0) + x * wi));
    });
    return acc.map((x) => x / sum);
  };
};

/**
 * Shutter angle for CameraMotionBlur: full inside the ranges, ramped in and out over `ramp` frames, 0 elsewhere.
 * Never switch blur on or off in one frame: its trailing samples shift the picture by half a shutter, which shows
 * as a one-frame jump at the range edge (review.mjs lists them as one-frame jumps).
 *   const sa = shutter(f, BLUR);
 *   sa > 0 ? <CameraMotionBlur samples={6} shutterAngle={sa}><Acts/></CameraMotionBlur> : <Acts/>
 */
export const shutter = (f: number, ranges: readonly (readonly [number, number])[], angle = 180, ramp = 8) =>
  angle *
  Math.max(0, ...ranges.map(([a, b]) => Math.min(clamp01((f - a + ramp) / ramp), clamp01((b + ramp - f) / ramp))));

/**
 * Screen speed of a path at frame f, in px per frame. Motion blur only where this exceeds ~24 at 1080p
 * (CameraMotionBlur samples={6}, shutterAngle from shutter(), around those frame ranges only).
 */
export const pxPerFrame = (fn: (f: number) => number[], f: number) => {
  const a = fn(f - 0.5);
  const b = fn(f + 0.5);
  return Math.hypot(...a.map((x, i) => b[i] - x));
};

// ───────────────────────── beats, reading, clicks, noise ─────────────────────────
/** Beat grid for the chosen track. LEAD = frames before beat 0. Keep every event in the project's beats.ts. */
export const beatGrid = (bpm: number, lead = 0) => {
  const beat = (60 / bpm) * FPS;
  return {beat, at: (b: number) => lead + Math.round(b * beat)};
};

/** Minimum seconds a line must stay readable on screen (≈ 3 words/s plus time to find it). */
export const readTime = (text: string) => 0.6 + 0.3 * text.trim().split(/\s+/).length;

/** Press envelope for a click at frame `at`: 0 → 1 → 0, eased both ways. */
export const press = (f: number, at: number) =>
  f < at - 4 || f > at + 14 ? 0 : f < at ? tw(f, at - 4, at, 0, 1) : tw(f, at, at + 14, 1, 0, ease.soft);

/** Deterministic noise (mulberry32). Never Math.random — renders must repeat exactly. */
export const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

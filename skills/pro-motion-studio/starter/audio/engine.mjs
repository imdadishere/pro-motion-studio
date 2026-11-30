// pro-motion-studio sound engine: a small offline studio in plain Node + FFmpeg. No samples required.
//
//   Mix   – buses (drums, music, sfx, vo), a shared room reverb, sidechain ducking, stems, mastering
//   Song  – a generated score on the film's beat grid: kick, clap, hats, bass, pads, arps in any key
//   SFX   – synthesized ticks, pops, whooshes (length = the move), risers, impacts, shimmers, typing
//   sample() – your own sound files (a library folder or single files), aligned by their measured peak
//
// Every sound is placed by the TIME OF ITS VISUAL EVENT; hits align their peak to it. Everything is deterministic.
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const SR = 48000;
const TAU = Math.PI * 2;
export const db = (v) => Math.pow(10, v / 20);

// ───────────────────────── DSP basics ─────────────────────────
/** Deterministic noise in −1..1 (xorshift). */
export const noise = (seed = 1) => {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
};

/** RBJ biquad: 'lp' | 'hp' | 'bp'. Call set() to sweep the cutoff. */
export class Biquad {
  constructor(type, f, q = 0.707) {
    this.type = type;
    this.z1 = 0;
    this.z2 = 0;
    this.set(f, q);
  }
  set(f, q = this.q) {
    this.q = q;
    const w = (TAU * Math.min(Math.max(f, 10), SR * 0.45)) / SR;
    const c = Math.cos(w);
    const a = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (this.type === 'lp') [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
    else if (this.type === 'hp') [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    else [b0, b1, b2] = [a, 0, -a];
    const a0 = 1 + a;
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - a) / a0;
  }
  step(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

const buf = (sec) => new Float32Array(Math.max(1, Math.round(sec * SR)));
const normalize = (x) => {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] /= m;
  return x;
};
/** Additive sawtooth (band-limited): n harmonics, `tilt` > 1 = darker. */
const saw = (ph, n = 10, tilt = 1.2) => {
  let v = 0;
  for (let k = 1; k <= n; k++) v += Math.sin(ph * k) / Math.pow(k, tilt);
  return v;
};

// ───────────────────────── pitch ─────────────────────────
const PC = {C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11};
export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
export const SCALES = {minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11]};
/** MIDI note of scale degree `d` (0-based, may exceed 6) in a key, from octave `oct` (4 = middle). */
export const degree = (key, mode, d, oct = 4) => {
  const sc = SCALES[mode] ?? SCALES.minor;
  const o = Math.floor(d / 7);
  return 12 * (oct + 1) + PC[key] + sc[((d % 7) + 7) % 7] + 12 * o;
};

// ───────────────────────── instruments (mono, peak-normalised) ─────────────────────────
export const inst = {
  /** soft, round kick */
  kick({tune = 48, punch = 2.4, decay = 0.38, click = 0.25, seed = 11} = {}) {
    const x = buf(decay * 3.2);
    const r = noise(seed);
    const hp = new Biquad('hp', 2500);
    let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      ph += (TAU * (tune + tune * punch * Math.exp(-t / 0.032))) / SR;
      x[i] = Math.sin(ph) * Math.exp(-t / decay) + hp.step(r()) * Math.exp(-t / 0.0025) * click;
    }
    return normalize(x);
  },
  /** layered clap */
  clap({tone = 1300, tail = 0.13, seed = 21} = {}) {
    const x = buf(0.5);
    const r = noise(seed);
    const bp = new Biquad('bp', tone, 0.9);
    const hp = new Biquad('hp', 500);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      let e = Math.exp(-t / tail) * 0.55;
      for (const o of [0, 0.011, 0.023]) if (t >= o) e = Math.max(e, Math.exp(-(t - o) / 0.006));
      x[i] = hp.step(bp.step(r())) * e;
    }
    return normalize(x);
  },
  hat({open = false, seed = 31} = {}) {
    const x = buf(open ? 0.4 : 0.09);
    const r = noise(seed);
    const hp = new Biquad('hp', 7200);
    const bp = new Biquad('bp', 10500, 0.6);
    for (let i = 0; i < x.length; i++) x[i] = bp.step(hp.step(r())) * Math.exp(-(i / SR) / (open ? 0.16 : 0.03));
    return normalize(x);
  },
  /** sub + a little body, low-passed */
  bass(freq, len, {cut = 380, body = 0.35} = {}) {
    const x = buf(len + 0.08);
    const lp = new Biquad('lp', cut);
    let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      ph += (TAU * freq) / SR;
      const env = Math.min(1, t / 0.006) * (t < len ? 1 : Math.max(0, 1 - (t - len) / 0.08));
      x[i] = lp.step(Math.sin(ph) + body * saw(ph, 6, 1)) * env;
    }
    return normalize(x);
  },
  /** warm detuned pad chord: attack, sustain for len, release */
  pad(freqs, len, {attack = 0.5, release = 0.9, cut = 1600, voices = 3, detune = 7} = {}) {
    const x = buf(len + release);
    const lp = new Biquad('lp', cut, 0.6);
    const ph = freqs.map(() => Array(voices).fill(0).map((_, v) => v * 1.3));
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      let v = 0;
      freqs.forEach((f, n) => {
        for (let k = 0; k < voices; k++) {
          const cents = (k - (voices - 1) / 2) * detune;
          ph[n][k] += (TAU * f * Math.pow(2, cents / 1200)) / SR;
          v += saw(ph[n][k], 8, 1.35);
        }
      });
      const env = Math.min(1, Math.sin((Math.min(t, attack) / attack) * (Math.PI / 2))) * (t < len ? 1 : Math.max(0, 1 - (t - len) / release));
      x[i] = lp.step(v) * env * (1 + 0.04 * Math.sin(t * 2.1));
    }
    return normalize(x);
  },
  /** soft mallet / pluck */
  pluck(freq, {decay = 0.32} = {}) {
    const x = buf(decay * 4);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      const a = Math.min(1, t / 0.003);
      x[i] = a * (Math.sin(TAU * freq * t) * Math.exp(-t / decay) + 0.3 * Math.sin(TAU * freq * 2.003 * t) * Math.exp(-t / (decay * 0.4)) + 0.08 * Math.sin(TAU * freq * 3.01 * t) * Math.exp(-t / (decay * 0.18)));
    }
    return normalize(x);
  },
  /** UI tick: tiny, bright, short */
  tick({freq = 3200, decay = 0.006, seed = 41} = {}) {
    const x = buf(0.06);
    const r = noise(seed);
    const hp = new Biquad('hp', 4000);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      x[i] = Math.sin(TAU * freq * t) * Math.exp(-t / decay) + 0.4 * hp.step(r()) * Math.exp(-t / 0.0015);
    }
    return normalize(x);
  },
  /** pop: a quick downward bubble, for things appearing */
  pop({from = 900, to = 330, len = 0.07} = {}) {
    const x = buf(len * 2.5);
    let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      ph += (TAU * (to + (from - to) * Math.exp(-t / (len * 0.35)))) / SR;
      x[i] = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t / len);
    }
    return normalize(x);
  },
  /** whoosh that lasts exactly `len` seconds: band-passed air sweeping up, then away */
  whoosh(len, {low = 350, high = 4200, q = 1.1, seed = 51, peakAt = 0.62} = {}) {
    const x = buf(len + 0.25);
    const r = noise(seed);
    const bp = new Biquad('bp', low, q);
    const lp = new Biquad('lp', 9000);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      const u = Math.min(1, t / len);
      const shape = u < peakAt ? Math.pow(u / peakAt, 2) : Math.pow(Math.max(0, 1 - (u - peakAt) / (1 - peakAt)), 1.6);
      if (i % 32 === 0) bp.set(low * Math.pow(high / low, u < peakAt ? u / peakAt : 1 - 0.5 * (u - peakAt)), q);
      const tail = t > len ? Math.exp(-(t - len) / 0.06) : 1;
      x[i] = lp.step(bp.step(r())) * shape * tail;
    }
    return normalize(x);
  },
  /** riser of `len` s that ends on its loudest moment (place its END on the drop) */
  riser(len, {low = 300, high = 7000, seed = 61} = {}) {
    const x = buf(len);
    const r = noise(seed);
    const bp = new Biquad('bp', low, 1.4);
    let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const u = i / x.length;
      if (i % 32 === 0) bp.set(low * Math.pow(high / low, u * u), 1.4);
      ph += (TAU * (180 + 900 * u * u)) / SR;
      x[i] = (bp.step(r()) + 0.15 * Math.sin(ph)) * Math.pow(u, 2.2) * Math.min(1, (1 - u) * 400);
    }
    return normalize(x);
  },
  /** deep soft impact for a lock-in or a drop */
  impact({tune = 50, decay = 1.4, seed = 71} = {}) {
    const x = buf(decay * 3);
    const r = noise(seed);
    const lp = new Biquad('lp', 260);
    let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      ph += (TAU * (tune + tune * 0.8 * Math.exp(-t / 0.05))) / SR;
      x[i] = Math.sin(ph) * Math.exp(-t / decay) * Math.min(1, t / 0.002) + 0.6 * lp.step(r()) * Math.exp(-t / 0.07);
    }
    return normalize(x);
  },
  /** airy shimmer in the key (for reveals and end cards) */
  shimmer(freqs, {len = 2.2, attack = 0.25} = {}) {
    const x = buf(len);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      let v = 0;
      freqs.forEach((f, k) => (v += Math.sin(TAU * f * t * (1 + 0.002 * Math.sin(t * (5 + k)))) * Math.exp(-t / (0.7 + k * 0.2))));
      x[i] = v * Math.min(1, t / attack);
    }
    return normalize(x);
  },
};

// ───────────────────────── your own sounds ─────────────────────────
let index = null;
const findSound = (name) => {
  if (fs.existsSync(name)) return name;
  const dir = process.env.SOUND_DIR;
  if (!dir) throw new Error(`sound "${name}" not found. Pass a path, or set SOUND_DIR to your library folder.`);
  if (!index) {
    index = new Map();
    const walk = (d) => {
      for (const e of fs.readdirSync(d, {withFileTypes: true})) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(wav|mp3|ogg|flac|aif+)$/i.test(e.name)) index.set(e.name.replace(/\.[^.]+$/, '').toLowerCase(), p);
      }
    };
    walk(dir);
  }
  const key = name.toLowerCase();
  const hit = index.get(key) ?? [...index.entries()].find(([k]) => k.includes(key))?.[1];
  if (!hit) throw new Error(`sound "${name}" not found in SOUND_DIR`);
  return hit;
};
/** Decode any audio file to mono Float32 at SR (optionally sped up: rate > 1 = higher and shorter). */
export const decode = (file, {rate = 1, from = null, len = null} = {}) => {
  const a = ['-v', 'error'];
  if (from !== null) a.push('-ss', String(from));
  if (len !== null) a.push('-t', String(len));
  a.push('-i', file, '-ac', '1');
  if (rate !== 1) a.push('-af', `aresample=${SR},asetrate=${Math.round(SR * rate)},aresample=${SR}`);
  a.push('-ar', String(SR), '-f', 'f32le', '-');
  const b = execFileSync('ffmpeg', a, {maxBuffer: 1 << 30});
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};

// ───────────────────────── the mix ─────────────────────────
const BUSES = ['drums', 'music', 'sfx', 'vo'];

export class Mix {
  constructor(seconds) {
    this.n = Math.ceil(seconds * SR);
    for (const b of BUSES) this[b] = {L: new Float32Array(this.n), R: new Float32Array(this.n)};
    this.send = {L: new Float32Array(this.n), R: new Float32Array(this.n)};
    this.duck = new Float32Array(this.n); // dB of ducking on the music bus
    this.log = [];
  }

  /**
   * Place a mono buffer. t = the visual event (s); by default the buffer's loudest 10 ms lands on t.
   * level = dBFS of that peak. o: {bus='sfx', pan=-1..1, room=0..1, align='peak'|'start'|'end', max (s), fade (s), label}
   */
  add(x, t, level, o = {}) {
    let start = t;
    if ((o.align ?? 'peak') === 'peak') {
      let best = 0;
      let bi = 0;
      const win = 480;
      for (let i = 0; i < x.length; i += 96) {
        let s = 0;
        for (let k = i; k < Math.min(x.length, i + win); k++) s += x[k] * x[k];
        if (s > best) [best, bi] = [s, i];
      }
      start = t - (bi + win / 2) / SR;
    } else if (o.align === 'end') start = t - x.length / SR;
    const bus = this[o.bus ?? 'sfx'];
    const g = db(level);
    const pan = o.pan ?? 0;
    const gl = g * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const gr = g * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const room = o.room ?? 0.15;
    const len = Math.min(x.length, o.max ? Math.round(o.max * SR) : x.length);
    const fade = Math.max(1, Math.round((o.fade ?? Math.min(0.03, len / SR / 4)) * SR));
    const at = Math.round(start * SR);
    for (let i = 0; i < len; i++) {
      const j = at + i;
      if (j < 0 || j >= this.n) continue;
      const e = i > len - fade ? (len - i) / fade : 1;
      const v = x[i] * e;
      bus.L[j] += v * gl;
      bus.R[j] += v * gr;
      this.send.L[j] += v * gl * room;
      this.send.R[j] += v * gr * room;
    }
    this.log.push(`${t.toFixed(3).padStart(7)} s  ${(o.label ?? 'sound').padEnd(22)} ${level} dB${o.bus && o.bus !== 'sfx' ? ' · ' + o.bus : ''}`);
    return this;
  }

  // ── sound design helpers: name the visual cause, the sound follows ──
  tick(t, level = -20, o = {}) { return this.add(inst.tick(o), t, level, {label: 'tick', ...o}); }
  pop(t, level = -20, o = {}) { return this.add(inst.pop(o), t, level, {label: 'pop', ...o}); }
  /** a move from t0 to t1: the whoosh lasts exactly as long as the move */
  whoosh(t0, t1, level = -16, o = {}) { return this.add(inst.whoosh(t1 - t0, o), t0, level, {align: 'start', label: 'whoosh', room: 0.25, ...o}); }
  /** riser that ends exactly on t (the drop) */
  riser(t, len = 1.5, level = -18, o = {}) { return this.add(inst.riser(len, o), t, level, {align: 'end', label: 'riser', room: 0.2, ...o}); }
  impact(t, level = -12, o = {}) { return this.add(inst.impact(o), t, level, {label: 'impact', room: 0.35, ...o}); }
  shimmer(t, freqs, level = -24, o = {}) { return this.add(inst.shimmer(freqs, o), t, level, {align: 'start', label: 'shimmer', room: 0.5, ...o}); }
  /** typing: one soft click per character from t, `cps` characters per second */
  typing(t, chars, cps = 18, level = -26, o = {}) {
    const r = noise(o.seed ?? 5);
    for (let i = 0; i < chars; i++) this.add(inst.tick({freq: 1800 + r() * 500, decay: 0.004, seed: 100 + i}), t + i / cps + r() * 0.008, level + r() * 2, {label: 'key', room: 0.05, pan: r() * 0.2});
    return this;
  }
  /** your own file (path, or a name searched in SOUND_DIR). Peak-aligned unless o.align = 'start'. */
  sample(name, t, level = -16, o = {}) { return this.add(decode(findSound(name), o), t, level, {label: path.basename(name), ...o}); }

  /** duck the music bus by `depth` dB around t (voice, a big hit, or the kick's sidechain) */
  duckAt(t, depth, attack = 0.01, release = 0.25, hold = 0) {
    const a = Math.round((t - attack) * SR);
    const b = Math.round(t * SR);
    const c = b + Math.round(hold * SR);
    const d = c + Math.round(release * SR);
    for (let i = Math.max(0, a); i < Math.min(this.n, d); i++) {
      const v = i < b ? (i - a) / Math.max(1, b - a) : i < c ? 1 : 1 - (i - c) / Math.max(1, d - c);
      this.duck[i] = Math.max(this.duck[i], depth * v);
    }
  }

  /** a voice-over line at t (any audio file), ducks the music under it */
  voice(file, t, level = -16, duck = 6) {
    const x = decode(file);
    let s = 0;
    for (const v of x) s += v * v;
    const g = db(level) / Math.sqrt(s / x.length || 1);
    const at = Math.round(t * SR);
    for (let i = 0; i < x.length; i++) {
      const j = at + i;
      if (j >= 0 && j < this.n) {
        this.vo.L[j] += x[i] * g;
        this.vo.R[j] += x[i] * g;
      }
    }
    this.duckAt(t, duck, 0.18, 0.45, x.length / SR);
    this.log.push(`${t.toFixed(3).padStart(7)} s  voice ${path.basename(file)}`);
  }

  /** short dark room (Schroeder): glues synthesized sounds into one space. The voice never feeds it. */
  room() {
    const run = (x, off) => {
      const out = new Float32Array(this.n);
      for (const [ms, g] of [[29.7, 0.74], [37.1, 0.72], [41.1, 0.7], [43.7, 0.68]]) {
        const D = Math.round(((ms + off) / 1000) * SR);
        const b = new Float32Array(D);
        let p = 0;
        let lp = 0;
        for (let i = 0; i < this.n; i++) {
          const y = b[p];
          lp += 0.35 * (y - lp);
          b[p] = x[i] + lp * g;
          p = (p + 1) % D;
          out[i] += y * 0.25;
        }
      }
      for (const ms of [5, 1.7]) {
        const D = Math.round((ms / 1000) * SR);
        const b = new Float32Array(D);
        let p = 0;
        for (let i = 0; i < this.n; i++) {
          const y = b[p];
          const v = out[i] - y * 0.7;
          b[p] = out[i] + y * 0.7;
          out[i] = v * 0.7 + y * 0.5;
          p = (p + 1) % D;
        }
      }
      return out;
    };
    return {L: run(this.send.L, 0), R: run(this.send.R, 1.3)};
  }

  /**
   * Do the effects lead? For each effect, compares its loudness with the music's over the 150 ms after it lands
   * (integrated LUFS can't tell: effects are sparse). Returns the median lead in dB; aim for +3 to +8.
   */
  lead({drums = 0, music = 0, sfx = 0} = {}) {
    const times = this.log.filter((l) => !/ · (drums|music|vo)/.test(l) && !/voice/.test(l)).map((l) => parseFloat(l));
    const rms = (bus, a, n, g) => {
      let s = 0;
      for (let i = a; i < Math.min(this.n, a + n); i++) s += (bus.L[i] ** 2 + bus.R[i] ** 2) / 2;
      return Math.sqrt(s / n) * g;
    };
    const n = Math.round(0.15 * SR);
    const d = times
      .map((t) => {
        const a = Math.max(0, Math.round(t * SR) - Math.round(0.02 * SR));
        const fx = rms(this.sfx, a, n, db(sfx));
        const bed = Math.hypot(rms(this.drums, a, n, db(drums)), rms(this.music, a, n, db(music) * db(-this.duck[a])));
        return 20 * Math.log10((fx + 1e-9) / (bed + 1e-9));
      })
      .sort((x, y) => x - y);
    return d.length ? d[Math.floor(d.length / 2)] : null;
  }

  /** Write a raw float WAV with bus gains in dB (use -200 to mute a bus for stems). */
  write(file, {drums = 0, music = 0, sfx = 0, vo = 0, room = 0} = {}) {
    const rm = this.room();
    const out = new Float32Array(this.n * 2);
    const G = {drums: db(drums), music: db(music), sfx: db(sfx), vo: db(vo)};
    const gr = db(room) * (music > -100 || sfx > -100 ? 1 : 0);
    for (let i = 0; i < this.n; i++) {
      const d = db(-this.duck[i]) * G.music;
      for (const [ch, k] of [['L', 0], ['R', 1]]) {
        out[2 * i + k] = this.drums[ch][i] * G.drums + this.music[ch][i] * d + this.sfx[ch][i] * G.sfx + this.vo[ch][i] * G.vo + rm[ch][i] * gr;
      }
    }
    fs.mkdirSync(path.dirname(file), {recursive: true});
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', file], {input: Buffer.from(out.buffer), maxBuffer: 1 << 30});
    return file;
  }
}

// ───────────────────────── the score ─────────────────────────
/**
 * A generated score on the film's beat grid. Beats are counted from `start` (seconds of beat 0).
 *   const song = new Song(mix, {bpm: 120, key: 'A', mode: 'minor', start: 0.2});
 *   song.part(0, 8, {pad: true, hats: '8ths'});                 // intro
 *   song.part(8, 16, {kick: 'four', clap: true, hats: '8ths', bass: 'pulse', pad: true, arp: '16ths'}); // drop
 * Progressions are scale degrees per bar (0 = i/I). Default minor: i–VI–III–VII; major: I–V–vi–IV.
 */
export class Song {
  constructor(mix, {bpm, key = 'A', mode = 'minor', start = 0, beatsPerBar = 4, progression, levels = {}, seed = 1}) {
    Object.assign(this, {mix, bpm, key, mode, start, beatsPerBar, seed});
    this.prog = progression ?? (mode === 'major' || mode === 'lydian' ? [0, 4, 5, 3] : [0, 5, 2, 6]);
    this.L = {kick: -6, clap: -15, hat: -24, bass: -11, pad: -17, arp: -21, ...levels};
    this.cache = new Map();
  }
  time(beat) { return this.start + (beat * 60) / this.bpm; }
  get beat() { return 60 / this.bpm; }
  chordAt(beat) { return this.prog[Math.floor(beat / this.beatsPerBar) % this.prog.length]; }
  /** MIDI notes of the triad on degree d (add 7 for a seventh chord) */
  chord(d, oct = 4, seventh = false) {
    const tones = seventh ? [0, 2, 4, 6] : [0, 2, 4];
    return tones.map((k) => degree(this.key, this.mode, d + k, oct));
  }
  memo(key, make) {
    if (!this.cache.has(key)) this.cache.set(key, make());
    return this.cache.get(key);
  }

  /**
   * Play parts from beat a to beat b (exclusive).
   * kick: 'four' | 'half' | false · clap: bool · hats: '8ths' | '16ths' | false · bass: 'pulse' | 'roots' | false
   * pad: bool · arp: '8ths' | '16ths' | false · sidechain: dB the kick ducks the music (default 5)
   */
  part(a, b, o = {}) {
    const m = this.mix;
    const bpb = this.beatsPerBar;
    const sc = o.sidechain ?? 5;
    for (let beat = Math.ceil(a); beat < b; beat++) {
      const t = this.time(beat);
      const inBar = ((beat % bpb) + bpb) % bpb;
      const d = this.chordAt(beat);
      if (o.kick === 'four' || (o.kick === 'half' && inBar % 2 === 0)) {
        m.add(this.memo('kick', () => inst.kick()), t, this.L.kick, {bus: 'drums', align: 'start', room: 0.02, label: 'kick'});
        m.duckAt(t, sc, 0.004, this.beat * 0.55);
      }
      if (o.clap && inBar % 2 === 1) m.add(this.memo('clap', () => inst.clap()), t, this.L.clap, {bus: 'drums', align: 'start', room: 0.3, label: 'clap'});
      if (o.hats) {
        const steps = o.hats === '16ths' ? 4 : 2;
        for (let s = 0; s < steps; s++) {
          const off = steps === 2 ? s === 1 : s !== 0;
          if (!off) continue;
          const accent = steps === 2 || s === 2 ? 0 : -5;
          m.add(this.memo('hat', () => inst.hat()), this.time(beat + s / steps), this.L.hat + accent, {bus: 'drums', align: 'start', room: 0.05, pan: 0.15, label: 'hat'});
        }
      }
      if (o.bass) {
        const root = hz(degree(this.key, this.mode, d, 1));
        if (o.bass === 'pulse') m.add(this.memo(`bp${d}`, () => inst.bass(root, this.beat * 0.38)), this.time(beat + 0.5), this.L.bass, {bus: 'music', align: 'start', room: 0, label: 'bass'});
        else m.add(this.memo(`br${d}`, () => inst.bass(root, this.beat * 0.92)), t, this.L.bass, {bus: 'music', align: 'start', room: 0, label: 'bass'});
      }
      if (o.pad && (inBar === 0 || beat === Math.ceil(a))) {
        const len = Math.min(b - beat, bpb - inBar) * this.beat;
        const notes = this.chord(d, 3, true).map(hz);
        m.add(this.memo(`pad${d}_${len.toFixed(3)}`, () => inst.pad(notes, len + 0.15)), t, this.L.pad, {bus: 'music', align: 'start', room: 0.45, label: 'pad'});
      }
      if (o.arp) {
        const steps = o.arp === '16ths' ? 4 : 2;
        const tones = this.chord(d, 4, true);
        for (let s = 0; s < steps; s++) {
          const n = tones[(inBar * steps + s) % tones.length] + ((inBar * steps + s) % 8 >= 4 ? 12 : 0);
          m.add(this.memo(`arp${n}`, () => inst.pluck(hz(n))), this.time(beat + s / steps), this.L.arp - (s % 2 ? 3 : 0), {bus: 'music', align: 'start', room: 0.4, pan: s % 2 ? 0.25 : -0.25, label: 'arp'});
        }
      }
    }
    return this;
  }

  /** notes in the key for SFX (ticks that rise, end-card shimmers): degree → Hz */
  note(d, oct = 5) { return hz(degree(this.key, this.mode, d, oct)); }
}

// ───────────────────────── loudness ─────────────────────────
/** Integrated loudness (LUFS) and true peak (dBFS) of a file. */
export const loudness = (file) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const I = Number((r.match(/I:\s+(-?[\d.]+) LUFS/g) ?? ['I: -70 LUFS']).pop().match(/-?[\d.]+/)[0]);
  const TP = Number((r.match(/Peak:\s+(-?[\d.]+) dBFS/g) ?? ['Peak: -70 dBFS']).pop().match(/-?[\d.]+/)[0]);
  return {I, TP};
};

/**
 * Master a raw mix to `lufs` integrated with a true peak ≤ `tp`. The limiter runs at 192 kHz so inter-sample peaks
 * are caught; it loops until both targets hold. Deletes the raw file.
 */
export const master = (raw, out, {lufs = -14, tp = -1.5} = {}) => {
  let gain = lufs - loudness(raw).I;
  let limit = db(tp - 0.3);
  let m;
  for (let k = 0; k < 6; k++) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=${limit.toFixed(4)}:attack=3:release=90:level=false,aresample=48000`, '-c:a', 'pcm_s24le', out]);
    m = loudness(out);
    const okI = Math.abs(m.I - lufs) <= 0.4;
    const okP = m.TP <= tp;
    if (okI && okP) break;
    if (!okP) limit *= db(tp - m.TP - 0.15);
    if (!okI) gain += lufs - m.I;
  }
  fs.unlinkSync(raw);
  return m;
};

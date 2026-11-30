// Tempo / beat / energy analysis for music candidates (ffmpeg decode + Node DSP; no Python needed).
// Usage: node scripts/analyze-music.mjs <file> [<file> ...]   → prints one JSON line per file.
import {execFileSync} from 'node:child_process';

const SR = 11025, HOP = 128, WIN = 512;

function decode(file) {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 1 << 30});
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}

function analyze(file) {
  const x = decode(file);
  const dur = x.length / SR;
  // onset envelope: half-wave rectified log-energy flux in two bands (lows via smoothing, full)
  const n = Math.floor((x.length - WIN) / HOP);
  const env = new Float32Array(n), rms = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    let e = 0;
    const o = i * HOP;
    for (let k = 0; k < WIN; k++) { const v = x[o + k]; e += v * v; }
    e /= WIN; rms[i] = Math.sqrt(e);
    const le = Math.log(1e-9 + e);
    env[i] = Math.max(0, le - prev); prev = le;
  }
  // remove local mean
  const W = 16; const oe = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - W); j < Math.min(n, i + W); j++) { s += env[j]; c++; } oe[i] = Math.max(0, env[i] - s / c); }
  // autocorrelation over 70–180 BPM, analysed on the middle 60 s (or whole track)
  const fps = SR / HOP;
  const a0 = Math.floor(Math.min(n * 0.15, fps * 5)), a1 = Math.min(n, a0 + Math.floor(fps * 60));
  const lagFor = (bpm) => (60 / bpm) * fps;
  let best = {bpm: 0, score: -1}; const scores = [];
  for (let bpm = 70; bpm <= 180; bpm += 0.25) {
    const L = lagFor(bpm); let s = 0;
    for (let i = a0; i < a1 - 4 * L; i++) {
      const v = oe[i];
      if (!v) continue;
      s += v * (interp(oe, i + L) + 0.5 * interp(oe, i + 2 * L) + 0.25 * interp(oe, i + 4 * L));
    }
    scores.push(s);
    if (s > best.score) best = {bpm, score: s};
  }
  const mean = scores.reduce((p, c) => p + c, 0) / scores.length;
  const clarity = best.score / (mean || 1);
  // beat phase: comb over first 20 s
  const L = lagFor(best.bpm); let bestPh = 0, bestS = -1;
  for (let ph = 0; ph < L; ph += 0.5) {
    let s = 0; for (let t = ph; t < Math.min(n, fps * 20); t += L) s += interp(oe, t);
    if (s > bestS) { bestS = s; bestPh = ph; }
  }
  const firstBeat = bestPh / fps;
  // energy profile per second (normalised), first sound, loudness
  const perSec = [];
  for (let s = 0; s < Math.ceil(dur); s++) {
    let m = 0, c = 0; for (let i = Math.floor(s * fps); i < Math.min(n, Math.floor((s + 1) * fps)); i++) { m += rms[i]; c++; }
    perSec.push(c ? m / c : 0);
  }
  const peak = Math.max(...perSec);
  const prof = perSec.map((v) => Math.round((v / peak) * 9));
  const firstSound = perSec.findIndex((v) => v > peak * 0.15);
  // brightness proxy: zero-crossing rate
  let zc = 0; for (let i = 1; i < x.length; i++) if ((x[i] >= 0) !== (x[i - 1] >= 0)) zc++;
  const zcr = zc / dur;
  return {file: file.split(/[\\/]/).pop(), dur: +dur.toFixed(1), bpm: best.bpm, clarity: +clarity.toFixed(2), firstBeat: +firstBeat.toFixed(3), firstSound, zcr: Math.round(zcr), energy: prof.join('')};
}
function interp(a, t) { const i = Math.floor(t); const f = t - i; if (i + 1 >= a.length) return 0; return a[i] * (1 - f) + a[i + 1] * f; }

for (const f of process.argv.slice(2)) {
  try { console.log(JSON.stringify(analyze(f))); } catch (e) { console.log(JSON.stringify({file: f, error: String(e).slice(0, 120)})); }
}

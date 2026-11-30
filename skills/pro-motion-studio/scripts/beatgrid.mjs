// Fine beat-grid fit over a time window. Usage: node scripts/beatgrid.mjs <file> <startSec> <lenSec>
// Prints the best BPM (0.05 resolution, 80–160) and phase, plus the onset peaks it found.
import {execFileSync} from 'node:child_process';
const [file, startS = '0', lenS = '30'] = process.argv.slice(2);
const SR = 11025, HOP = 64, WIN = 384;
const buf = execFileSync('ffmpeg', ['-v', 'error', '-ss', startS, '-t', lenS, '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 1 << 30});
const x = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
const n = Math.floor((x.length - WIN) / HOP), fps = SR / HOP;
const env = new Float32Array(n); let prev = 0;
for (let i = 0; i < n; i++) { let e = 0; for (let k = 0; k < WIN; k++) { const v = x[i * HOP + k]; e += v * v; } const le = Math.log(1e-9 + e / WIN); env[i] = Math.max(0, le - prev); prev = le; }
const W = 24, oe = new Float32Array(n);
for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - W); j < Math.min(n, i + W); j++) { s += env[j]; c++; } oe[i] = Math.max(0, env[i] - s / c); }
const at = (t) => { const i = Math.floor(t), f = t - i; return i + 1 < n ? oe[i] * (1 - f) + oe[i + 1] * f : 0; };
const peakNear = (t) => { let m = 0; for (let d = -2; d <= 2; d++) m = Math.max(m, at(t + d)); return m; };
let best = {bpm: 0, ph: 0, s: -1}; const res = [];
for (let bpm = 80; bpm <= 160; bpm += 0.05) {
  const L = (60 / bpm) * fps; let bp = 0, bs = -1;
  for (let ph = 0; ph < L; ph += 0.5) { let s = 0; for (let t = ph; t < n; t += L) s += peakNear(t); if (s > bs) { bs = s; bp = ph; } }
  const norm = bs / (n / L);
  res.push([bpm, norm]);
  if (norm > best.s) best = {bpm, ph: bp, s: norm};
}
res.sort((a, b) => b[1] - a[1]);
const top = []; for (const [b, s] of res) { if (top.every(([tb]) => Math.abs(tb - b) > 1.5)) top.push([+b.toFixed(2), +s.toFixed(3)]); if (top.length === 5) break; }
const beat0 = +startS + best.ph / fps;
console.log(JSON.stringify({file: file.split(/[\\/]/).pop(), window: [+startS, +lenS], bpm: +best.bpm.toFixed(2), firstBeatAbs: +beat0.toFixed(3), period: +(60 / best.bpm).toFixed(4), top}));

// Measure the camera/content motion of a designer's clip, frame by frame, and fit a cubic-bezier to a range.
// Usage:
//   node measure-motion.mjs clip.mp4 [--row 470] [--from 19 --to 78] [--edge 1075]
//   --row  : the pixel row used for horizontal velocity (pick one that crosses detailed content)
//   --from/--to : frame range to fit an easing curve to (inclusive); omit to only print velocities
//   --edge : also track a coloured panel edge on this row (first pixel with blue > 200 & red < 90 & green < 130)
// Output: per-frame horizontal shift (px/frame, via cross-correlation of the row between frames) and, for the range,
// the best-fit cubic-bezier (x1, y1, x2, y2) of the cumulative displacement — i.e. the easing the designer used.
import {execFileSync} from 'node:child_process';

const args = process.argv.slice(2);
const file = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const row = opt('--row', 540), from = opt('--from', NaN), to = opt('--to', NaN), edgeRow = opt('--edge', NaN);
const [W, H] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
const grab = (y, fmt, ch) => {
  const yy = Math.min(H - 2, Math.max(0, y - (y % 2)));
  return execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `crop=${W}:2:0:${yy},scale=${W}:1${fmt === 'gray' ? ',format=gray' : ''}`, '-f', 'rawvideo', '-pix_fmt', fmt, '-'], {maxBuffer: 1 << 30});
};
const g = grab(row, 'gray', 1);
const N = g.length / W;
const vel = [0];
for (let f = 1; f < N; f++) {
  let best = 0, bs = Infinity;
  for (let s = -160; s <= 160; s++) {
    let sad = 0, c = 0;
    for (let x = Math.round(W * 0.1); x < Math.round(W * 0.7); x++) { const x2 = x + s; if (x2 < 0 || x2 >= W) continue; sad += Math.abs(g[f * W + x2] - g[(f - 1) * W + x]); c++; }
    sad /= c; if (sad < bs) { bs = sad; best = s; }
  }
  vel.push(best);
}
console.log(`frames ${N}  (${W}x${H}, row ${row})`);
console.log('velocity px/frame: ' + vel.map((v, i) => `${i}:${v}`).join(' '));
if (!Number.isNaN(edgeRow)) {
  const e = grab(edgeRow, 'rgb24', 3);
  const edges = [];
  for (let f = 0; f < N; f++) { let x0 = -1; for (let x = 0; x < W; x++) { const i = (f * W + x) * 3; if (e[i + 2] > 200 && e[i] < 90 && e[i + 1] < 130) { x0 = x; break; } } edges.push(x0); }
  console.log('panel edge x: ' + edges.map((v, i) => `${i}:${v}`).join(' '));
}
if (!Number.isNaN(from) && !Number.isNaN(to)) {
  const seg = vel.slice(from + 1, to + 1).map(Math.abs);
  const cum = [0]; for (const v of seg) cum.push(cum[cum.length - 1] + v);
  const total = cum[cum.length - 1], n = cum.length - 1;
  const pts = cum.map((c, i) => [i / n, c / total]);
  const bz = (a, b, t) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  const ease = (x1, y1, x2, y2, x) => { let lo = 0, hi = 1; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (bz(x1, x2, m) < x) lo = m; else hi = m; } return bz(y1, y2, (lo + hi) / 2); };
  let best = null;
  for (let x1 = 0; x1 <= 1.0001; x1 += 0.05) for (let y1 = 0; y1 <= 0.5001; y1 += 0.05) for (let x2 = 0; x2 <= 1.0001; x2 += 0.05) for (let y2 = 0.5; y2 <= 1.0001; y2 += 0.05) {
    let err = 0; for (const [x, y] of pts) { const d = ease(x1, y1, x2, y2, x) - y; err += d * d; }
    if (!best || err < best.err) best = {err, v: [x1, y1, x2, y2].map((q) => +q.toFixed(2))};
  }
  const fps = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', file]).toString().trim().split('/').reduce((a, b) => a / b));
  const peakAt = seg.indexOf(Math.max(...seg)) / Math.max(1, seg.length - 1);
  console.log(`fit frames ${from}-${to}: cubic-bezier(${best.v.join(', ')})  duration ${(n / fps).toFixed(2)} s  travel ${total}px  peak velocity at ${(peakAt * 100).toFixed(0)}%  (err ${best.err.toFixed(5)})`);
}

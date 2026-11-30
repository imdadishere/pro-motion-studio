// Shape of every sound in a folder: length, where the peak sits, how long the body lasts.
// node scripts/sfx-probe.mjs "<folder>" [filter]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [dir, filter = ''] = process.argv.slice(2);
const SR = 8000;
const rows = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, {withFileTypes: true})) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(wav|mp3|ogg)$/i.test(e.name) && e.name.toLowerCase().includes(filter)) rows.push(p);
  }
};
walk(dir);
for (const p of rows) {
  try {
    const b = execFileSync('ffmpeg', ['-v', 'error', '-i', p, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 1 << 28});
    const x = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    const win = 80;
    const e = [];
    for (let i = 0; i + win <= x.length; i += win) {
      let s = 0;
      for (let k = i; k < i + win; k++) s += x[k] * x[k];
      e.push(Math.sqrt(s / win) + 1e-9);
    }
    let pk = 0;
    e.forEach((v, i) => v > e[pk] && (pk = i));
    const thr = e[pk] * 0.1; // -20 dB
    let a = pk;
    while (a > 0 && e[a] > thr) a--;
    let z = pk;
    while (z < e.length - 1 && e[z] > thr) z++;
    const dt = win / SR;
    console.log(`${(x.length / SR).toFixed(2).padStart(6)}s  peak ${(pk * dt).toFixed(2).padStart(5)}  body ${(a * dt).toFixed(2)}-${(z * dt).toFixed(2)} (${((z - a) * dt).toFixed(2)})  ${path.relative(dir, p)}`);
  } catch {}
}

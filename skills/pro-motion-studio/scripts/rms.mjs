// RMS timeline (dB) per window. Usage: node scripts/rms.mjs file.mp3 [win=0.5] [from=0] [to=120]
import {execFileSync} from 'node:child_process';
const [f, win = 0.5, from = 0, to = 120] = process.argv.slice(2);
const buf = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(from), '-t', String(to - from), '-i', f, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], {maxBuffer: 1 << 28});
const s = new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2), n = Math.round(8000 * win), out = [];
for (let i = 0; i + n <= s.length; i += n) { let a = 0; for (let j = i; j < i + n; j++) a += s[j] * s[j]; out.push((20 * Math.log10(Math.sqrt(a / n) / 32768 + 1e-9)).toFixed(0)); }
console.log(out.map((v, i) => `${(Number(from) + i * win).toFixed(1)}:${v}`).join(' '));

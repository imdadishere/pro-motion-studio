// Loudness, pumping and brightness for music candidates, so a track can be picked blind.
// node scripts/music-character.mjs <bpm> <file> [<bpm> <file> ...]
// - lufs: integrated loudness (ffmpeg ebur128); rmsDb: mean RMS of the loud part
// - pump: depth of the beat-folded loudness envelope (sidechain "pumping"), 0..1
// - bright: share of energy above 2.5 kHz (hi-hats, sizzle) vs the whole
// - lowShare: share below 150 Hz (kick/bass weight)
import {execFileSync, spawnSync} from 'node:child_process';

const SR = 22050;
const decode = (file, af) => {
  const args = ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR)];
  if (af) args.push('-af', af);
  args.push('-f', 'f32le', '-');
  const b = execFileSync('ffmpeg', args, {maxBuffer: 1 << 30});
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
};
const energy = (x) => {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  return s;
};

const args = process.argv.slice(2);
for (let a = 0; a < args.length; a += 2) {
  const bpm = Number(args[a]);
  const file = args[a + 1];
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const lufs = +(r.match(/I:\s+(-?[\d.]+) LUFS/g) || ['I: -70 LUFS']).pop().match(/-?[\d.]+/)[0];
  const lra = +(r.match(/LRA:\s+(-?[\d.]+) LU/g) || ['LRA: 0 LU']).pop().match(/-?[\d.]+/)[0];
  const x = decode(file);
  const hop = Math.round(SR / 200); // 5 ms frames
  const n = Math.floor(x.length / hop);
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < hop; k++) s += x[i * hop + k] ** 2;
    env[i] = Math.sqrt(s / hop);
  }
  const sorted = [...env].sort((p, q) => p - q);
  const loud = sorted[Math.floor(n * 0.8)];
  const rmsDb = 20 * Math.log10(sorted.slice(Math.floor(n * 0.3)).reduce((p, c) => p + c, 0) / (n - Math.floor(n * 0.3)) + 1e-9);
  // fold the envelope over one beat across the loud section (frames above 40% of the 80th pct)
  const per = (60 / bpm) * 200; // frames per beat
  const bins = 24;
  const acc = new Float64Array(bins);
  const cnt = new Float64Array(bins);
  for (let i = 0; i < n; i++) {
    if (env[i] < loud * 0.4) continue;
    const ph = ((i % per) / per) * bins;
    acc[Math.floor(ph)] += env[i];
    cnt[Math.floor(ph)]++;
  }
  const fold = Array.from(acc, (v, i) => v / (cnt[i] || 1));
  const fm = fold.reduce((p, c) => p + c, 0) / bins;
  const pump = (Math.max(...fold) - Math.min(...fold)) / fm;
  const hi = energy(decode(file, 'highpass=f=2500,highpass=f=2500'));
  const lo = energy(decode(file, 'lowpass=f=150,lowpass=f=150'));
  const all = energy(x);
  console.log(
    JSON.stringify({
      file: file.split(/[\\/]/).pop().slice(0, 48),
      lufs,
      lra,
      rmsDb: +rmsDb.toFixed(1),
      pump: +pump.toFixed(2),
      bright: +(hi / all).toFixed(3),
      lowShare: +(lo / all).toFixed(3),
    }),
  );
}

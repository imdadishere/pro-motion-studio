#!/usr/bin/env node
// Review pack: everything the critique loop looks at before anyone else sees a preview.
//
//   node <skill>/scripts/review.mjs <video> [options]
//     --src <dir>        determinism lint of the project source (Math.random, Date, timers, CSS transitions)
//     --loop             loop-seam check (last frame → first frame)
//     --strips 7.5,f912  extra strips around these moments (seconds, or f<frame>)
//     --ref              reference mode (someone else's film): cut rhythm and one frame per shot
//     --out <dir>        output folder (default: <video folder>/review/<video name>/, replaced every run)
//
// Writes report.md plus:
//   sheet-N.png   2 fps overview with frame numbers (composition, pacing, empty beats)
//   phone-N.png   1 fps at 360 px wide, the size of a phone feed (is every line readable?)
//   strip-F.png   16 frames over 1 s around the fastest moves (smoothness, pops, hand-offs)
//   loop.png      last frame | first frame | difference ×6   (with --loop)
//   shots-N.png   one frame per shot                         (with --ref)
// Sheets are paged to ≤ 1568 px and ≤ 1.15 MP so they are read at full size, never downscaled.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const VALUED = ['--src', '--strips', '--out'];
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const flag = (n) => args.includes(n);
const video = args.find((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]));
if (!video || !fs.existsSync(video)) {
  console.error('usage: node review.mjs <video> [--src dir] [--loop] [--strips 7.5,f912] [--ref] [--out dir]');
  process.exit(1);
}
const name = path.basename(video, path.extname(video));
const OUT = path.resolve(opt('--out') ?? path.join(path.dirname(video), 'review', name));
fs.rmSync(OUT, {recursive: true, force: true});
fs.mkdirSync(OUT, {recursive: true});
const TMP = path.join(OUT, '_frames');

const run = (cmd, a) => {
  const r = spawnSync(cmd, a, {encoding: 'utf8', maxBuffer: 1 << 30});
  if (r.status !== 0) throw new Error(`${cmd} ${a.join(' ')}\n${(r.stderr ?? '').slice(-1200)}`);
  return r;
};

// ───────── probe ─────────
const probe = JSON.parse(
  run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate', '-show_entries', 'format=duration', '-of', 'json', video]).stdout,
);
const vs = probe.streams.find((s) => s.codec_type === 'video');
const hasAudio = probe.streams.some((s) => s.codec_type === 'audio');
const [fn, fd] = vs.r_frame_rate.split('/').map(Number);
const FPS = fn / fd;
const W = vs.width;
const H = vs.height;
const DUR = Number(probe.format.duration);
const N = Math.round(DUR * FPS);
const portrait = H > W;
const fmtT = (f) => `f${f} (${(f / FPS).toFixed(2)} s)`;

// ───────── frame labels (drawtext needs a font file on Windows) ─────────
const FONT = ['C:/Windows/Fonts/arial.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find((f) => fs.existsSync(f));
const label = (size) =>
  FONT
    ? `,drawtext=fontfile='${FONT.replace(/:/g, '\\:')}':text='f%{eif\\:round(t*${FPS})\\:d}':x=4:y=4:fontsize=${size}:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=3`
    : '';

/** Extract frames at `rate` fps, `width` px wide, optionally from `from` s for `len` s. Returns file list. */
const extract = (dir, {rate, width, from, len, size = 13}) => {
  fs.rmSync(dir, {recursive: true, force: true});
  fs.mkdirSync(dir, {recursive: true});
  const a = ['-v', 'error', '-y'];
  if (from !== undefined) a.push('-ss', String(Math.max(0, from)), '-copyts');
  if (len !== undefined) a.push('-t', String(len));
  a.push('-i', video, '-an', '-vf', `fps=${rate},scale=${width}:-2:flags=lanczos${label(size)}`, path.join(dir, '%04d.png'));
  run('ffmpeg', a);
  return fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort().map((f) => path.join(dir, f));
};

/** Tile a folder of same-size frames into pages that stay ≤ 1568 px wide and ≤ 1.15 MP. */
const tilePages = (dir, count, tileW, base, {maxCols = 99} = {}) => {
  const tileH = Math.round((tileW * H) / W / 2) * 2;
  const pad = 4;
  const cols = Math.max(1, Math.min(maxCols, count, Math.floor((1568 - pad) / (tileW + pad))));
  const pageW = cols * (tileW + pad) + pad;
  const rows = Math.max(1, Math.min(Math.floor((1568 - pad) / (tileH + pad)), Math.floor(1.15e6 / pageW / (tileH + pad))));
  const per = cols * rows;
  const pages = [];
  for (let p = 0; p * per < count; p++) {
    const n = Math.min(per, count - p * per);
    const out = path.join(OUT, `${base}-${p + 1}.png`);
    run('ffmpeg', ['-v', 'error', '-y', '-start_number', String(p * per + 1), '-i', path.join(dir, '%04d.png'), '-frames:v', '1', '-update', '1',
      '-vf', `tile=${Math.min(cols, n)}x${Math.ceil(n / cols)}:padding=${pad}:margin=${pad}:color=0x1b1b1b`, out]);
    pages.push(path.basename(out));
  }
  return pages;
};

// ───────── motion scan: mean luma change between consecutive frames (0–255) ─────────
const scan = run('ffmpeg', ['-hide_banner', '-i', video, '-an', '-vf', 'scale=320:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-']).stderr;
const d = new Array(N).fill(0);
{
  let cur = null;
  for (const line of scan.split(/\r?\n/)) {
    const t = line.match(/pts_time:([\d.]+)/);
    if (t) cur = Math.round(Number(t[1]) * FPS);
    const y = line.match(/YAVG=([-+\d.eE]+)/); // values can be like 5.2e-05
    if (y && cur !== null && cur < N) d[cur] = Number(y[1]);
  }
}
const at = (i) => d[Math.min(N - 1, Math.max(0, i))];
const sorted = [...d].sort((a, b) => a - b);
const pct = (p) => sorted[Math.floor((sorted.length - 1) * p)];

// one-frame jumps: a cut, or something popping in/out / jumping at a hand-off
const jumps = [];
for (let i = 1; i < N; i++) {
  const single = d[i] >= 2 && d[i] >= 3 * Math.max(at(i - 2), at(i - 1), at(i + 1), at(i + 2));
  const flash = i < N - 1 && Math.min(d[i], d[i + 1]) >= 2 && Math.min(d[i], d[i + 1]) >= 3 * Math.max(at(i - 2), at(i - 1), at(i + 2), at(i + 3));
  if (single) jumps.push({f: i, v: d[i], kind: d[i] >= 12 ? 'cut' : 'jump/pop'});
  else if (flash) {
    jumps.push({f: i, v: d[i], kind: 'one-frame flash'});
    i++;
  }
}
const jumpSet = new Set(jumps.flatMap((j) => [j.f, j.f + 1]));

// flicker suspects: isolated blips while the picture is otherwise still
const flicker = [];
for (let i = 3; i < N - 3; i++) {
  if (jumpSet.has(i)) continue;
  const around = [at(i - 3), at(i - 2), at(i - 1), at(i + 1), at(i + 2), at(i + 3)];
  if (d[i] >= 0.35 && Math.max(...around) < d[i] / 4) flicker.push({f: i, v: d[i]});
}

// fastest moves (cuts excluded), at least 1 s apart
const clean = d.map((v, i) => (jumpSet.has(i) ? 0 : v));
const sm = clean.map((_, i) => {
  let s = 0;
  for (let k = -2; k <= 2; k++) s += clean[Math.min(N - 1, Math.max(0, i + k))];
  return s / 5;
});
const fast = [];
for (const i of [...sm.keys()].sort((a, b) => sm[b] - sm[a])) {
  if (fast.length >= 6 || sm[i] < Math.max(0.8, pct(0.8))) break;
  if (fast.every((g) => Math.abs(g.f - i) >= FPS)) fast.push({f: i, v: sm[i]});
}
const extra = (opt('--strips') ?? '').split(',').filter(Boolean).map((s) => (s.startsWith('f') ? Number(s.slice(1)) : Math.round(Number(s) * FPS)));
const stripsAt = [...fast.map((g) => ({...g, why: 'fast'})), ...extra.map((f) => ({f, v: sm[f] ?? 0, why: 'asked'}))].sort((a, b) => a.f - b.f);

// holds: the picture fully still for ≥ 1.5 s
const holds = [];
for (let i = 1, s = -1; i <= N; i++) {
  const still = i < N && d[i] < 0.12;
  if (still && s < 0) s = i;
  if (!still && s >= 0) {
    if (i - s >= 1.5 * FPS) holds.push({a: s, b: i - 1});
    s = -1;
  }
}

// activity line: one bar per 0.5 s
const BARS = '▁▂▃▄▅▆▇█';
const step = Math.round(FPS / 2);
const act = [];
for (let i = 0; i < N; i += step) {
  const seg = clean.slice(i, i + step);
  act.push(seg.reduce((a, b) => a + b, 0) / seg.length);
}
const amax = Math.max(...act, 1e-6);
const activity = act.map((v) => BARS[Math.min(7, Math.floor((v / amax) * 7.999))]).join('');

// ───────── sheets ─────────
const tileW = portrait ? 192 : 256;
const sheetFiles = extract(path.join(TMP, 'sheet'), {rate: 2, width: tileW, size: 12});
const sheets = tilePages(path.join(TMP, 'sheet'), sheetFiles.length, tileW, 'sheet');

const phoneFiles = extract(path.join(TMP, 'phone'), {rate: 1, width: 360, size: 12});
const phones = tilePages(path.join(TMP, 'phone'), phoneFiles.length, 360, 'phone');

const strips = [];
for (const s of stripsAt) {
  const from = Math.max(0, s.f / FPS - 0.5);
  const dir = path.join(TMP, `strip-${s.f}`);
  const files = extract(dir, {rate: 16, width: portrait ? 192 : 240, from, len: 1, size: 11});
  const [page] = tilePages(dir, files.length, portrait ? 192 : 240, `strip-${String(s.f).padStart(4, '0')}`, {maxCols: 8});
  const file = page.replace(/-1.png$/, '.png');
  fs.renameSync(path.join(OUT, page), path.join(OUT, file));
  strips.push({...s, file});
}

// before | after | difference ×12 for every flagged frame, so each flag is judged by eye in seconds
const GAIN = "format=gray,lut=c0='min(val*12\\,255)',format=gbrp";
const flagged = [...jumps.map((j) => j.f), ...flicker.map((x) => x.f)].sort((a, b) => a - b).slice(0, 16);
const flagFiles = {};
for (const f of flagged) {
  const out = `flag-${String(f).padStart(4, '0')}.png`;
  run('ffmpeg', ['-v', 'error', '-y', '-i', video, '-filter_complex',
    `[0]select='eq(n\\,${f - 1})+eq(n\\,${f})',scale=${portrait ? 240 : 320}:-2,format=gbrp,split[s1][s2];` +
    `[s1]trim=end_frame=1,setpts=PTS-STARTPTS,split[a1][a2];[s2]trim=start_frame=1:end_frame=2,setpts=PTS-STARTPTS,split[b1][b2];` +
    `[a1][b1]blend=all_mode=difference,${GAIN}[x];[a2][b2][x]hstack=3`,
    '-frames:v', '1', '-update', '1', path.join(OUT, out)]);
  flagFiles[f] = out;
}

// ───────── loop seam ─────────
let loopNote = '';
if (flag('--loop')) {
  const a = path.join(TMP, 'last.png');
  const b = path.join(TMP, 'first.png');
  run('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `select='eq(n\\,${N - 1})'`, '-frames:v', '1', '-update', '1', a]);
  run('ffmpeg', ['-v', 'error', '-y', '-i', video, '-frames:v', '1', '-update', '1', b]);
  const seam = run('ffmpeg', ['-hide_banner', '-i', a, '-i', b, '-filter_complex', '[0][1]blend=all_mode=difference,scale=320:-2,format=gray,signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-']).stderr;
  const sv = Number((seam.match(/YAVG=([-+\d.eE]+)/) ?? [0, 0])[1]);
  const typical = (at(N - 1) + at(N - 2) + at(1) + at(2)) / 4;
  const ok = sv <= typical * 1.6 + 0.25;
  const lw = portrait ? 300 : 420;
  run('ffmpeg', ['-v', 'error', '-y', '-i', a, '-i', b, '-filter_complex',
    `[0]scale=${lw}:-2,format=gbrp[l];[1]scale=${lw}:-2,format=gbrp[f];[0]format=gbrp[p];[1]format=gbrp[q];[p][q]blend=all_mode=difference,scale=${lw}:-2,${GAIN}[x];[l][f][x]hstack=3`, '-frames:v', '1', '-update', '1', path.join(OUT, 'loop.png')]);
  loopNote = `Seam change ${sv.toFixed(2)} vs ${typical.toFixed(2)} for the frames either side → ${ok ? 'seamless' : '**visible jump at the loop point**'}. See loop.png (last | first | difference ×6).`;
}

// ───────── reference mode: shots ─────────
let refNote = '';
if (flag('--ref')) {
  const cuts = jumps.filter((j) => j.v >= 6).map((j) => j.f);
  const bounds = [0, ...cuts, N];
  const shots = bounds.slice(0, -1).map((a, i) => ({a, b: bounds[i + 1]}));
  const lens = shots.map((s) => (s.b - s.a) / FPS);
  const asl = lens.reduce((x, y) => x + y, 0) / lens.length;
  const med = [...lens].sort((x, y) => x - y)[Math.floor(lens.length / 2)];
  const dir = path.join(TMP, 'shots');
  fs.mkdirSync(dir, {recursive: true});
  shots.forEach((s, i) => {
    const t = Math.min(s.b - 1, s.a + Math.round(0.4 * (s.b - s.a))) / FPS;
    run('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-copyts', '-i', video, '-frames:v', '1', '-update', '1', '-vf', `scale=${tileW}:-2${label(12)}`, path.join(dir, `${String(i + 1).padStart(4, '0')}.png`)]);
  });
  const pages = tilePages(dir, shots.length, tileW, 'shots');
  refNote = [
    `${shots.length} shots, average ${asl.toFixed(2)} s, median ${med.toFixed(2)} s (cuts = one-frame jumps ≥ 6).`,
    `Cut times: ${cuts.map((f) => (f / FPS).toFixed(2)).join(', ') || 'none (one continuous shot)'}`,
    `One frame per shot: ${pages.join(', ')}`,
    `Measure a move's curve: node <skill>/scripts/measure-motion.mjs ${video} --row <y> --from <f0> --to <f1>`,
  ].join('\n');
}

// ───────── loudness ─────────
let loud = '';
if (hasAudio) {
  const r = run('ffmpeg', ['-hide_banner', '-i', video, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  const I = Number((r.match(/I:\s+(-?[\d.]+) LUFS/g) ?? []).pop()?.match(/-?[\d.]+/)?.[0]);
  const P = Number((r.match(/Peak:\s+(-?[\d.]+) dBFS/g) ?? []).pop()?.match(/-?[\d.]+/)?.[0]);
  loud = `Integrated ${I} LUFS (target −14 ±1) ${Math.abs(I + 14) <= 1 ? 'OK' : '**off**'} · true peak ${P} dBFS (≤ −1.3) ${P <= -1.3 ? 'OK' : '**too hot**'}`;
}

// ───────── determinism lint ─────────
const lint = [];
const src = opt('--src');
if (src) {
  const RULES = [
    [/Math\.random\s*\(/, 'Math.random: use rng(seed) from the kit'],
    [/Date\.now\s*\(|new Date\s*\(|performance\.now\s*\(/, 'wall-clock time: time must come from the frame'],
    [/\bset(Timeout|Interval)\s*\(|requestAnimationFrame\s*\(/, 'timer: renders do not wait for it'],
    [/\btransition\s*:\s*['"`]/, 'CSS transition: animate from the frame instead'],
    [/\banimation\s*:\s*['"`]/, 'CSS animation: animate from the frame instead'],
  ];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!['node_modules', 'out', 'build', '.git'].includes(e.name)) walk(p);
      } else if (/\.(tsx?|jsx?|mjs)$/.test(e.name)) {
        fs.readFileSync(p, 'utf8').split(/\r?\n/).forEach((line, n) => {
          const code = line.replace(/\/\/.*$/, '').trim();
          if (!code || code.startsWith('*')) return;
          for (const [re, why] of RULES) if (re.test(code)) lint.push(`${path.relative(process.cwd(), p)}:${n + 1}  ${why}`);
        });
      }
    }
  };
  walk(path.resolve(src));
}

// ───────── report ─────────
fs.rmSync(TMP, {recursive: true, force: true});
const L = [];
L.push(`# Review pack: ${name}`, '');
L.push(`${W}×${H}, ${FPS} fps, ${DUR.toFixed(2)} s (${N} frames)${hasAudio ? ', with audio' : ', silent'}.`, '');
L.push('## Activity, one bar per 0.5 s', '```', activity, '```', 'Flat runs are holds or dead beats; check them on the sheet.', '');
L.push(`## Sheets`, `- Overview, 2 fps: ${sheets.join(', ')}`, `- Phone size, 360 px wide, 1 fps (every line must read here): ${phones.join(', ')}`, '');
L.push('## Fastest moves → strips (16 frames over 1 s)');
L.push(...(strips.length ? strips.map((s) => `- ${fmtT(s.f)}, change ${s.v.toFixed(2)}${s.why === 'asked' ? ' (asked)' : ''} → ${s.file}`) : ['- none (no fast moves)']), '');
L.push('## One-frame jumps (each must be an intended cut; anything else is a pop or a hand-off jump)');
L.push(...(jumps.length ? jumps.map((j) => `- ${fmtT(j.f)} ${j.kind}, change ${j.v.toFixed(1)}${flagFiles[j.f] ? ` → ${flagFiles[j.f]}` : ''}`) : ['- none']));
if (jumps.length) L.push('Frames on the edge of a motion-blur range show up here when blur is switched on or off in one frame. Ramp shutterAngle instead.');
L.push('');
L.push('## Flicker suspects (isolated blips during stills)');
L.push(...(flicker.length ? flicker.slice(0, 30).map((x) => `- ${fmtT(x.f)} blip ${x.v.toFixed(2)}${flagFiles[x.f] ? ` → ${flagFiles[x.f]}` : ''}`) : ['- none']));
if (flicker.length) L.push('On an encoded preview these can be I-frame pops from the encoder. Confirm on a lossless render of that range (--crf=1, or --sequence PNGs) before changing the picture.');
L.push('');
L.push('## Holds ≥ 1.5 s (fully still)');
L.push(...(holds.length ? holds.map((h) => `- ${fmtT(h.a)} → ${fmtT(h.b)}: ${((h.b - h.a + 1) / FPS).toFixed(1)} s`) : ['- none']), '');
if (loopNote) L.push('## Loop seam', loopNote, '');
if (refNote) L.push('## Reference: cut rhythm', refNote, '');
if (hasAudio) L.push('## Loudness', loud, '');
if (src) L.push('## Determinism lint', ...(lint.length ? lint.map((x) => `- ${x}`) : ['- clean']), '');
if (!flag('--ref')) L.push('## Next', 'Score in the project\'s review_log.md (templates/review-log.md in the skill): eight criteria, plus sound when there is sound. Fix the three lowest, then re-render.');
fs.writeFileSync(path.join(OUT, 'report.md'), L.join('\n'));

console.log(`review → ${OUT}`);
console.log(`  ${sheets.length} sheet page(s), ${phones.length} phone page(s), ${strips.length} strip(s)${flag('--loop') ? ', loop.png' : ''}`);
console.log(`  jumps ${jumps.length} · flicker suspects ${flicker.length} · holds ${holds.length}${src ? ` · lint ${lint.length}` : ''}${hasAudio ? ` · ${loud.replace(/\*\*/g, '')}` : ''}`);
console.log(`  activity ${activity}`);

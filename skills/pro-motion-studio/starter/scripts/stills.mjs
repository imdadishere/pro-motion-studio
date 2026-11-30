// Render chosen frames as PNGs (one bundle, one browser) and tile them into a sheet: the storyboard of real frames.
//   node scripts/stills.mjs <name> <scale> <frame> [<frame> ...]      frames may be ranges like 0-480/60
//   COMP=FilmPortrait node scripts/stills.mjs portrait 0.5 60 200 400
import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';

const [name = 'board', scaleS = '0.5', ...spec] = process.argv.slice(2);
if (!spec.length) {
  console.error('usage: node scripts/stills.mjs <name> <scale> <frame> [<frame> ...]');
  process.exit(1);
}
const scale = Number(scaleS);
const frames = spec.flatMap((s) => {
  const m = s.match(/^(\d+)-(\d+)\/(\d+)$/);
  if (!m) return [Number(s)];
  const out = [];
  for (let f = +m[1]; f <= +m[2]; f += +m[3]) out.push(f);
  return out;
});
const outDir = path.resolve('out/stills', name);
fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(outDir, {recursive: true});

const gl = process.env.REMOTION_GL ?? 'angle';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome', {chromiumOptions: {gl}});
const composition = await selectComposition({serveUrl, id: process.env.COMP ?? 'Film', puppeteerInstance: browser});
const files = [];
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, '0')}.png`);
  await renderStill({composition, serveUrl, output, frame, scale, puppeteerInstance: browser, chromiumOptions: {gl}});
  files.push(output);
  process.stdout.write(`${frame} `);
}
await browser.close({silent: true});
console.log(`\nrendered ${files.length} → ${outDir}`);

if (files.length > 1) {
  const cols = Number(process.env.COLS ?? Math.min(files.length, 3));
  const sheet = path.join('out/stills', `${name}-sheet.png`);
  const seq = path.join(outDir, '_seq');
  fs.mkdirSync(seq, {recursive: true});
  files.forEach((f, i) => fs.copyFileSync(f, path.join(seq, `${String(i + 1).padStart(4, '0')}.png`)));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(seq, '%04d.png'), '-frames:v', '1', '-update', '1',
    '-vf', `tile=${cols}x${Math.ceil(files.length / cols)}:padding=6:margin=6:color=0x1b1b1b`, sheet]);
  fs.rmSync(seq, {recursive: true, force: true});
  console.log('sheet', sheet);
}

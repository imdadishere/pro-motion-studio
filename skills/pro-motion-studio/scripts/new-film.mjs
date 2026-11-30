#!/usr/bin/env node
// Scaffold a new film from the starter: copy, install, check the tools, render one test still.
//   node <skill>/scripts/new-film.mjs <folder> [--no-install]
import {execSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const starter = path.resolve(here, '../starter');
const [dest, ...flags] = process.argv.slice(2);
if (!dest) {
  console.error('usage: node new-film.mjs <folder> [--no-install]');
  process.exit(1);
}
const target = path.resolve(dest);
if (fs.existsSync(target) && fs.readdirSync(target).length) {
  console.error(`${target} is not empty; pick a new folder.`);
  process.exit(1);
}

// tools
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) console.warn(`! Node ${process.versions.node}: use 22.18+ (24 LTS recommended) so audio/score.mjs can import beats.ts.`);
if (spawnSync('ffmpeg', ['-version']).status !== 0) {
  console.error('! FFmpeg not found on PATH. Install it first (see references/setup.md), then re-run.');
  process.exit(1);
}

fs.cpSync(starter, target, {recursive: true, filter: (p) => !/node_modules|[\\/]out[\\/]?|audio[\\/]out/.test(path.relative(starter, p))});
const pkg = JSON.parse(fs.readFileSync(path.join(target, 'package.json'), 'utf8'));
pkg.name = path.basename(target).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
pkg.scripts.review = `node "${path.join(here, 'review.mjs').replace(/\\/g, '/')}" out/preview.mp4 --src src`;
fs.writeFileSync(path.join(target, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
console.log(`✓ starter copied → ${target}`);

if (!flags.includes('--no-install')) {
  execSync('npm install', {cwd: target, stdio: 'inherit'});
  console.log('✓ dependencies installed');
  execSync('node scripts/stills.mjs check 0.25 300', {cwd: target, stdio: 'inherit'});
  console.log(`✓ test still: ${path.join(target, 'out/stills/check/f0300.png')}`);
}
console.log(`
Next:
  cd "${target}"
  npm run studio            live preview in the browser (scrub the timeline)
  npm run preview           half-res MP4 → out/preview.mp4
  npm run score             generated music + sound effects → audio/out/film.wav
  npm run mux               score under the preview → out/preview-sound.mp4
  npm run review            review pack → out/review/`);

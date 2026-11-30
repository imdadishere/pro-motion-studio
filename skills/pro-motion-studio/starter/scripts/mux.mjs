// Put the score under the picture without re-rendering it, and check the result's loudness.
//   node scripts/mux.mjs [video=out/preview.mp4] [audio=audio/out/film.wav] [out=out/preview-sound.mp4]
import {execFileSync, spawnSync} from 'node:child_process';

const [video = 'out/preview.mp4', audio = 'audio/out/film.wav', out = video.replace(/\.mp4$/, '-sound.mp4')] = process.argv.slice(2);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', out]);
const r = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
const I = (r.match(/I:\s+(-?[\d.]+) LUFS/g) ?? []).pop();
const P = (r.match(/Peak:\s+(-?[\d.]+) dBFS/g) ?? []).pop();
console.log(`${out}\n  ${I?.replace(/\s+/g, ' ')} · true ${P?.replace(/\s+/g, ' ')} (targets: −14 LUFS ±1, ≤ −1.3 dBFS)`);

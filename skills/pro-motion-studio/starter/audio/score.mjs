// The demo film's sound, built from the same beats.ts as the picture. Run: node audio/score.mjs
// Writes audio/out/film.wav (−14 LUFS, true peak ≤ −1.5 dBFS) + stems + cues.txt (every cue with its time).
//
// Two ways to get music — pick one per film:
//   A) Generated (below): Song plays drums, bass, pads and arps in a key on the film's BPM. No files needed.
//   B) Your own track: measure it first (scripts/analyze-music.mjs, beatgrid.mjs), set BPM in beats.ts to it, then
//      mix.add(decode('path/to/track.mp3', {from: <offset s>}), 0, -14, {bus: 'music', align: 'start'}) and drop Song.
// Sound effects: synthesized here (tick, pop, whoosh, riser, impact, shimmer), or your files via mix.sample().
import fs from 'node:fs';
import {B, BPM, FPS, at} from '../src/beats.ts';
import {Mix, Song, master, loudness} from './engine.mjs';

const s = (frame) => frame / FPS; // frames → seconds
const mix = new Mix(s(B.total) + 1);
const song = new Song(mix, {bpm: BPM, key: 'A', mode: 'minor', start: s(at(0))});

// ── music: a quiet intro under the hook, hats when the system assembles, the drop on beat 8, a pad tail
song.part(0, 8, {pad: true});
song.part(4, 8, {hats: '8ths', kick: 'half', sidechain: 2});
song.part(8, 16, {kick: 'four', clap: true, hats: '16ths', bass: 'pulse', pad: true, arp: '16ths'});
song.part(16, 18, {pad: true});

// ── sound effects: every one has a visible cause on screen
[B.w0, B.w1, B.w2, B.w3].forEach((f, i) => mix.tick(s(f) + 0.05, -19, {freq: song.note(i * 2, 6)})); // a word lands
mix.whoosh(s(B.fly), s(B.lock), -15, {pan: -0.2}); // cards fly in, for exactly as long as they fly
mix.impact(s(B.lock), -15, {decay: 0.9}); // the grid locks
mix.pop(s(B.pick), -19, {from: song.note(4, 5), to: song.note(0, 5)}); // one card takes the accent colour
mix.riser(s(B.drop), s(B.drop) - s(B.push), -17); // the push-through…
mix.impact(s(B.drop), -11); // …lands on the drop
['Brief.', 'Beat grid.', 'Springs.', 'Critique.'].forEach((_, i) => mix.tick(s(B.line1 + i * 15) + 0.06, -20, {freq: song.note(4 + i, 6)}));
mix.shimmer(s(B.endIn + 8), [0, 2, 4, 7].map((d) => song.note(d, 6)), -22); // the end card arrives

// ── write: full mix + stems, then master
const MUSIC = -11; // music sits under the effects: effects lead (check the line printed below)
const SFX = 0;
mix.write('audio/out/film-raw.wav', {drums: MUSIC, music: MUSIC, sfx: SFX});
const m = master('audio/out/film-raw.wav', 'audio/out/film.wav');
mix.write('audio/out/music-only.wav', {drums: MUSIC, music: MUSIC, sfx: -200});
mix.write('audio/out/sfx-only.wav', {drums: -200, music: -200, sfx: SFX});
fs.writeFileSync('audio/out/cues.txt', mix.log.filter((l) => !/ (kick|hat|clap|bass|pad|arp) /.test(l)).join('\n'));
console.log(`film.wav  ${m.I} LUFS, true peak ${m.TP} dBFS (targets −14 ±1, ≤ −1.5)`);
console.log(`effects lead the music by ${mix.lead({drums: MUSIC, music: MUSIC, sfx: SFX}).toFixed(1)} dB at their moments (aim +3…+8)`);
console.log(`stems: audio/out/music-only.wav (${loudness('audio/out/music-only.wav').I} LUFS), audio/out/sfx-only.wav · cues: audio/out/cues.txt`);

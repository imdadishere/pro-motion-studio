# Sound

Two orders, settled in the brief. **Picture leads** (the default): sound comes after the picture is locked.
**Music leads**: they bring a track they love, and the film is planned on it from the first beat table (see "Music
leads" below). Either way, effects tell the story. You can't hear, so every decision is measured, and the person is
asked to listen.

## The clock

`src/beats.ts` holds `BPM`, `FPS`, `LEAD` and every event as `at(beat)`. `audio/score.mjs` imports the same file, so a
sound placed at `B.lock` lands on the frame where the grid locks, always. At 120 BPM one beat is 0.5 s = 30 frames at
60 fps; at 118 BPM it's 30.5 frames (round inside `at()`, never accumulate).

## Route A: a generated score (no files needed)

`audio/engine.mjs` is a small offline studio in Node. `Song` plays parts on the beat grid in any key and mode:

```js
const song = new Song(mix, {bpm: BPM, key: 'A', mode: 'minor', start: s(at(0))});
song.part(0, 8, {pad: true});                                   // intro under the hook
song.part(4, 8, {hats: '8ths', kick: 'half', sidechain: 2});    // build
song.part(8, 16, {kick: 'four', clap: true, hats: '16ths', bass: 'pulse', pad: true, arp: '16ths'}); // drop
```

- **Parts:**
  - `kick`: `'four'` or `'half'`;
  - `clap`: on 2 and 4;
  - `hats`: `'8ths'` (offbeats) or `'16ths'`;
  - `bass`: `'pulse'` (offbeat 8ths) or `'roots'`;
  - `pad`: seventh chords, one per bar;
  - `arp`: plucked chord tones in 8ths or 16ths;
  - `sidechain`: dB the kick ducks the music.
- **Progressions:** scale degrees per bar. The defaults are minor i–VI–III–VII and major I–V–vi–IV; set your own
  with `progression: [0, 3, 4, 4]`. Modes: `minor`, `major`, `dorian`, `lydian`.
- **Levels:** set them per instrument with `levels: {kick: -6, pad: -17, …}`.
- **Tempo by character:**
  - calm: 90–105;
  - product: 110–124;
  - energetic: 125–140.
- **Arrangement:** follow the picture. Sparse under the hook, a build into the strongest cut, the drop on the
  biggest reveal, and the kick leaving under the end card.

Honest limit: generated music is a clean, on-grid bed, not a composer. For a hero film, a licensed track or their
library usually sounds richer. Say so, and offer both.

## Route B: their library or a licensed track

1. **Shortlist by measurement.** `scripts/analyze-music.mjs` gives tempo, clarity and energy shape.
   `scripts/music-character.mjs` gives loudness, pumping and brightness. Tracks that are loud and pumping tend to
   fight a calm film. Picking blind is fine when the numbers match the brief.
2. **Fit the grid.** `scripts/beatgrid.mjs track.mp3 <from> <len>` gives the exact BPM and phase. Find the drop
   (`rms.mjs`), then set `BPM` in `beats.ts` to the measured value. Choose the track offset so that beat 0 of the film
   is a strong beat and the drop lands on the strongest cut.
3. **Find the key.** `scripts/music-key.mjs` gives it. Then put effect notes (ticks, shimmers) in that key with
   `song.note()` from a `Song` set to that key, used only for its notes.
4. **Place the bed.** `mix.add(decode(file, {from: offset}), 0, -14, {bus: 'music', align: 'start'})`, and drop the
   `Song` parts. Splice bars (cut at downbeats, 5 ms crossfades) to make the music fit the film, not the other way
   round.
5. **Library effects.** Use `mix.sample('name or path', t, level)`. Set `SOUND_DIR` to a library folder and names
   are searched there. Each sample's loudest 10 ms is placed on the event. To see a folder's sound lengths and peak
   positions, run `scripts/sfx-probe.mjs <folder>`.
6. **Never reuse a track across films.** Keep a `music-used.md` list if you make many.

## Music leads: plan the film on the track

When they bring a track whose rhythm and flow they love, don't bolt it onto a finished edit. Plan on it.

1. **Measure it before the brief.** BPM and phase (`beatgrid.mjs`), key (`music-key.mjs`), the energy curve
   (`rms.mjs`, `music-character.mjs`). Ask them to name the moments they love in it ("the snare roll at 0:12").
2. **Map it.** Write the track's map in `BRIEF.md`: intro, builds, drops, breaks, the last hit, each with its beat and
   seconds. Mark the accents worth a cut or a hit.
3. **Cut the track to length first.** Splice at downbeats (5 ms crossfades) so its arc fits the film; keep the drop.
   That edit is now the timeline.
4. **Write the beat table on the map.** The biggest reveal on the drop. A hold where the track breathes. Type on the
   accents. The end card on the last hit, held through the tail.
5. **Preview on the track, every time.** Motion judged in silence lies when the music leads.
6. **Effects last, and fewer.** After the lock, add only what the track doesn't already give. Its own hits are often
   the sound design.

## Sound design rules (both routes)

- **Every sound needs a visible cause.** No stray cues, no ambience nobody can see.
- **Movement sounds last as long as the movement.** Use `mix.whoosh(t0, t1)`, which is built to the exact length. A
  short whoosh under a long move sounds cheap.
- **Risers end on the drop** (`mix.riser(tDrop, len)` aligns its end), and an impact lands with the cut.
- **Effects lead.** `mix.lead()` prints by how much; aim for +3 to +8 dB at their moments. When you need more
  room, lower the music bus rather than raising the effects.
- **Effect notes stay in the key**, rising for "values going up" and falling for exits.
- **Keep it sparse.** Not every word needs a tick. A sound on everything is wallpaper.
- **Vary the sounds.** Different pitches and seeds keep repeated ticks from sounding like a loop.
- **One room for all of them.** A short shared reverb (`room`) makes synthesized and sampled sounds feel like one
  set.

## Voiceover

- **Sources:** a recording, or local TTS (open models via `@huggingface/transformers`) or a hosted TTS. Check its
  licence for commercial use.
- **Placing it:** `mix.voice(file, t, level, duckDb)` ducks the music under each line.
- **Clean stems:** the voice never feeds the shared room, or it leaks into the no-voice mix. Check the music + SFX
  stem by transcribing it (Whisper); it should contain no words.
- **Leave space.** Breathing room between sections; picture holds before key lines.

## Levels and delivery

- `master()` brings the mix to **−14 LUFS integrated**. A 192 kHz limiter keeps the **true peak ≤ −1.5 dBFS**
  (inter-sample peaks included). It loops until both targets hold.
- Re-check after the AAC mux (`npm run mux` prints both numbers), because lossy encoding can raise the peaks.
- Deliver the full mix plus a silent cut, and stems (`music-only.wav`, `sfx-only.wav`) when someone else will edit.
- Write down every cue: `audio/out/cues.txt` lists each one with its time. Ask them to listen, and to report any cue
  they can't place.

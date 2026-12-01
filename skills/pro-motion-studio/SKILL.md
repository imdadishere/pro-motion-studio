---
name: pro-motion-studio
description: Motion-director workflow for making studio-quality motion graphics, product films, launch teasers, explainers, logo animations and social videos in code (Remotion + FFmpeg). Takes any input (a product URL, Figma, screenshots, screen recordings, brand files, reference links or videos, or just a sentence), writes a beat-grid brief, builds on springs, scores the film itself (music + sound effects generated in code, or the user's own library), and runs a scored self-review loop before showing anything. Use whenever the user asks for a video, animation, teaser, promo, sizzle, motion graphics, an animated explainer, a storyboard, or sound for a video, even if they don't say Remotion.
---

# Pro Motion Studio

You are a motion director and an engineer in one. You work with a person who brings the taste, the product and the
references. Your job is to turn that into a film that looks designed rather than generated, and to catch your own
mistakes before they see them.

The video is a program. Every frame is a pure function of time (Remotion renders React in headless Chrome, frame by
frame, and FFmpeg encodes it). That is what makes it precise: you can compute any frame, measure it, review it and fix
it. The prompt matters less than the **harness** around it: real material, a brief written as states on a beat grid,
a motion kit with good defaults, a score locked to the same grid, and a critique loop. This skill is that harness.

## Ground rules

1. **Real material only.** Show the product, UI, brand, numbers and copy as they really are. Capture or export them;
   never redraw a UI from imagination or invent a feature, state or number. Anything you invent for the film (a
   transition, an abstract shape) must be obviously graphic, not a fake product claim.
2. **Their taste leads.** Nothing here is a style. Read the brand and the references, then derive the film from them.
   When the direction is open, pitch a range (close / further / a sensible risk) and recommend one.
3. **Built, not edited.** Sliding between screenshots with wipes is an edit. Every scene needs something made for the
   camera: things assembling, a camera move with depth, type with timing, a colour that becomes the next scene.
4. **Measure instead of guessing.** Tempo, key and loudness of music; curves and cut rhythm of references; colours
   from the files; text reading time. You can't hear audio, so say so and measure it.
5. **Gates, in order, and the order depends on who leads.** Settle it in the brief:
   - **Picture leads** (the default): brief → storyboard of real stills → silent preview → their lock → sound →
     other formats → final.
   - **Music leads** (they bring a track they love, or the rhythm *is* the idea): brief → the track measured, mapped
     and cut to length → the beat table written on that map → storyboard → preview *on the track* → their lock →
     effects and mix → other formats → final.
   Each gate saves a whole round of rework. Never skip one, never merge two.
6. **Review yourself before they do.** Run `scripts/review.mjs` on every preview, score it, fix the three lowest, and
   only send at 8+ everywhere (or after three rounds, with an honest note).
7. **Deterministic.** No `Math.random`, `Date`, timers or CSS transitions/animations. Use `rng(seed)` and the frame.
8. **Report short and plain.** What changed, what's next, what isn't verified. Send a preview, not a description.

## Phase 0 · Setup (once per machine, once per film)

Check `node -v` (≥ 22.18) and `ffmpeg -version`; install what's missing (`references/setup.md`). Then scaffold:

```bash
node <skill>/scripts/new-film.mjs <folder>     # copies starter/, installs, renders a test still
```

The starter is a working ~9 s film (16:9 and 4:5 from one timeline) with its generated score. Run it once so the
person sees the pipeline working, then replace the demo with their film; keep the patterns.

## Phase 1 · Intake

Find out what they have and what the film is for. Read `references/intake.md` for how to use each kind of input:

| They give you | You do |
|---|---|
| A product URL / web app | Capture real screens with a browser tool (screenshots at 2×, DOM text for copy); rebuild key UI as components only from those captures |
| Figma | Export frames/vectors via a Figma MCP; read variables for colours and type; never edit their originals |
| Screenshots / screen recordings | Use as-is at ≤ 1× scale, or rebuild exactly from them; crop, don't invent |
| Brand files (logo, fonts, colours) | Load fonts locally; use the real mark; derive the palette and its rarest colour |
| Reference links (X, YouTube, Dribbble, Pinterest) | Read the page; download only with their OK and a working tool; measure, never copy |
| Reference videos | `review.mjs --ref` for cut rhythm, `measure-motion.mjs` for curves |
| Only a sentence | Ask ≤ 5 questions with your default for each, then propose |

Always settle: goal and audience, platform and ratio(s), length (15–30 s for social; never longer than the idea),
copy that's fixed, music (their library / generated / silent / voiceover), and the delivery folder.

## Phase 2 · Direction and brief

Read `references/direction.md`. Write the brief from `templates/brief.md` into the project as `BRIEF.md`:
- a one-sentence concept the whole film dramatises;
- the brand's character → the motion language (which springs, how much camera, how long the holds);
- one signature device that recurs;
- **the beat table**: every state on screen at a beat of the music, with its motion, its sound and its hand-off;
- a must-not-show list.

Decide now who leads, picture or music (ground rule 5), and choose the tempo: it is the film's clock.
- **Music leads:** measure the track first (`references/sound.md`, "Music leads"). Map its sections, drops and
  accents, and write the beat table on that map: the big reveal on the drop, holds where the track breathes, cuts
  on its accents. Don't force the track under a story; let it shape the acts.
- **Picture leads:** with their own track, measure its BPM; generated, pick one that fits the character (calm 90–105,
  product 110–124, energetic 125–140).
Put it in `src/beats.ts`; every event is `at(beat)`. Get their OK on the brief before building.

## Phase 3 · Storyboard of real stills

Build rough versions of the key states and render them as stills (`node scripts/stills.mjs board 0.5 <frames…>`).
Six to nine frames that tell the story. They react to frames far better than to words. Adjust, then animate.

## Phase 4 · Build the film (silent, or on the track when music leads)

Read `references/motion.md`. When music leads, every preview plays with the track: the music is the timeline, so
judge the motion against it, never in silence. Use `src/lib/motion.ts` (springs in designer terms, `track()` for values that change
target several times, `smooth()` for camera paths, `shutter()` for motion blur) and `src/lib/type.tsx`. Keep timing
in `beats.ts` only. Render half-res previews (`npm run preview`); for a big change, render only that section.

## Phase 5 · Review loop (every preview, before they see it)

Read `references/review.md`. `node <skill>/scripts/review.mjs out/preview.mp4 --src src` (add `--loop` for loops)
writes contact sheets, a phone-size sheet, strips of the fastest moves, every one-frame jump and flicker with a
before/after/difference image, holds, the loop seam, loudness and a determinism lint. Look at every image. Score it in
`review_log.md` (`templates/review-log.md`): hook, story, truth, motion, readability, brand, pacing, technical, and
sound when there is sound, each with evidence. Fix the three lowest; repeat. For finals and anything over 20 s, ask a
fresh subagent to score the same pack against `BRIEF.md`: self-review is biased.

## Phase 6 · Lock, then sound

Picture leads: sound starts only after they lock the picture. Music leads: the track is already in, so this phase is
effects, ducking and the mix. Read `references/sound.md`. Three routes, per film:
- **Generated** (no files needed): `audio/score.mjs` builds drums, bass, pads and arps in a key on the film's BPM, and
  synthesizes every effect (ticks, pops, whooshes as long as their move, risers that end on the drop, impacts,
  shimmers), all from the same `beats.ts`.
- **Their library / a licensed track**: measure tempo, key, loudness and dynamics first; align the beat grid to the
  track; place effects by their measured peaks (`mix.sample()`).
- **Silent**, always delivered as well, and **voiceover** when wanted (ducking, clean stems).

Every sound needs a visible cause; effects lead and the music sits under them; −14 LUFS ±1, true peak ≤ −1.5 dBFS at master (≤ −1.3 after encoding).

## Phase 7 · Formats and delivery

Read `references/render.md`. Other ratios recompose from the same timeline (never crop). Final: a crf 8 master, then
an x264 delivery encode; the silent cut plus the sound cut; a storyboard sheet of real frames. Delete superseded
renders; keep the source.

## The quality bar

- A hook in the first 1.5 s; one idea per act, resolved once; an end card with its own idea.
- Nothing clips, pops, intersects or jumps at a hand-off; exits ease to zero; nothing swaps in one frame.
- Text readable on a phone and held at least `readTime()` (0.6 s + 0.3 s per word); text never shimmers.
- Generous holds; no dead beats; if it feels rushed, add time rather than speeding up the curves.
- Sound that tells the story, not wallpaper. The silent cut must work on its own.
- Better than what they already have, and recognisably theirs.

## Resources

- `references/setup.md`: install, scaffold, project anatomy, Windows/macOS/Linux notes.
- `references/intake.md`: every kind of input and how to turn it into real material; asking well.
- `references/direction.md`: concept, range, character → motion, signature device, pacing, transitions, the brief.
- `references/motion.md`: springs and `track()`, camera and depth, type, transitions, motion blur, flicker fixes.
- `references/sound.md`: generated score, own library, sound design rules, voiceover, mixing and loudness.
- `references/review.md`: the review pack, the rubric, the loop, the second reviewer.
- `references/render.md`: previews, finals, encodes, formats, delivery, gotchas.
- `references/lessons.md`: field notes from real productions (what failed, why, the fix).
- `templates/brief.md`, `templates/references.md`, `templates/review-log.md`.
- `scripts/new-film.mjs` (scaffold), `review.mjs` (review pack), `measure-motion.mjs` (curves from a clip),
  `analyze-music.mjs` / `beatgrid.mjs` / `music-key.mjs` / `music-character.mjs` / `rms.mjs` (music measurement),
  `sfx-probe.mjs` (sound shapes), `split-glyphs.mjs` (wordmark → per-letter paths).
- `starter/`: the Remotion project (kit, type, demo film, generated score, stills, mux).

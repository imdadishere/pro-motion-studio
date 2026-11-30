# Setup

## Tools (once per machine)

| Tool | Why | Install |
|---|---|---|
| Node.js ≥ 22.18 (24 LTS recommended) | Remotion, the scripts, the sound engine (it imports `beats.ts` directly) | nodejs.org, or `winget install OpenJS.NodeJS.LTS` · `brew install node` · your distro's package / nvm |
| FFmpeg ≥ 6 | encoding, measuring, mixing | `winget install Gyan.FFmpeg` · `brew install ffmpeg` · `apt install ffmpeg` |
| Chrome headless shell | rendering | Remotion downloads it on first render (needs internet once) |

Check: `node -v`, `ffmpeg -version`. If `winget` fails on the msstore source, add `--source winget`. Open a new
terminal after installing so PATH updates.

No Python is needed: every analysis (tempo, beat grid, key, loudness, motion curves) is Node + FFmpeg.

## A new film

```bash
node <skill>/scripts/new-film.mjs my-film     # copy starter/, npm install, render a test still
cd my-film
npm run studio        # live preview: scrub the timeline in the browser
```

Several films on one machine can share one install: create the first normally, then link `node_modules` in the
others (Windows: `mklink /J node_modules ..\first\node_modules`; macOS/Linux: `ln -s ../first/node_modules`).

## Project anatomy

```
src/beats.ts        the clock: FPS, BPM, LEAD, at(beat), and every event by name. Timing lives only here.
src/Root.tsx        compositions (one per format), all from the same Film
src/Film.tsx        the film: acts read the frame themselves; camera; motion-blur ranges
src/lib/motion.ts   springs, track(), smooth(), shutter(), beatGrid(), readTime(), rng()
src/lib/type.tsx    Reveal / Words (spring reveals that never shimmer or re-centre)
audio/engine.mjs    the sound engine (mixer, instruments, Song, mastering)
audio/score.mjs     this film's score: music parts + one sound per visual event, from beats.ts
scripts/stills.mjs  real frames → storyboard sheet
scripts/mux.mjs     score under the picture + loudness check
public/             assets: exports, captures, fonts, your sounds (staticFile('...'))
BRIEF.md            the brief (from templates/brief.md)
review_log.md       scores per round (from templates/review-log.md)
```

`npm run …`: `studio`, `typecheck`, `stills`, `preview` (half-res), `render` (full master), `score`, `mux`,
`review`.

## Fonts

Prefer the brand's real font files: copy them to `public/fonts/` and load them with `FontFace` + `delayRender`
(see how `@remotion/google-fonts` is used in `Film.tsx` for the Google route). On Windows, user-installed fonts live
in `%LOCALAPPDATA%\Microsoft\Windows\Fonts`; on macOS in `~/Library/Fonts`. Check the licence allows embedding in
video. A font that a design tool can't load is often still installed locally.

## Platform notes

- **GPU:** `remotion.config.ts` uses the `angle` GL backend (several times faster on Windows/macOS). On a Linux server
  without a GPU set `REMOTION_GL=swangle`.
- **Windows:** FFmpeg's `drawtext` needs an explicit `fontfile=` (the review script handles it). Long paths can break
  the headless browser; keep projects near the drive root. PowerShell 5.1 `Get-Content`/`Set-Content` mangle UTF-8,
  so edit files with the editor or Node, not those cmdlets. Very long heredocs in Git Bash can fail; write files with
  the file tool instead.
- **Memory:** CSS `blur()` on big layers and many 3D layers are the slow parts; see `render.md` for speed.

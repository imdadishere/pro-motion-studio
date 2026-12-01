# Pro Motion Studio

**A motion-director skill for Claude Code (and other coding agents) that makes studio-quality motion graphics in
code.** Product films, launch teasers, explainers, logo animations, social loops: from a URL, a Figma file,
screenshots, references or one sentence, to a reviewed MP4 with its own soundtrack.

![Demo: the starter film, rendered by the skill](docs/demo.gif)

*The starter film, made entirely in code: picture, music and sound effects on one beat grid.
[Watch with sound](docs/demo.mp4) · [storyboard](docs/storyboard.png)*

---

## Why this exists

An AI agent can already write a Remotion video. The output usually looks like a template: linear fades, everything
sliding in, music that ignores the cuts, text that shimmers, and nobody checking.

What separates a studio film from a generated one isn't the prompt. It's the **harness** around it. This skill is
that harness, built from a working designer's production process:

| | What it does |
|---|---|
| **Real material** | Works from your actual product: captured screens, Figma exports, your brand files. Never fake UI. |
| **A brief of states, not vibes** | A one-page brief with a beat table: what is on screen at every beat, with its motion, its sound and its hand-off. |
| **One clock** | `beats.ts` drives picture *and* sound. Change the tempo and both follow. |
| **Springs, not easing presets** | Springs in designer terms (duration + bounce), `track()` for chained moves, smoothed camera paths, ramped motion blur. |
| **Sound in code** | A generated score (drums, bass, pads, arps in any key at the film's BPM) and synthesized effects (whooshes as long as their moves, risers that end on the drop). Or your own library, measured. |
| **A critique loop** | `review.mjs` makes contact sheets, a phone-size test, strips of the fastest moves, and finds one-frame jumps and flicker. The agent scores 9 criteria and fixes the 3 worst before you see anything. |
| **Gates** | Brief → storyboard → preview → your lock → sound → formats → final. Or music first: bring a track you love and the film is planned on its drops and accents. |

## Install

Pick one. All of them give your agent the same skill.

**Claude Code: plugin (recommended)**

```
/plugin marketplace add imdadishere/pro-motion-studio
/plugin install pro-motion-studio@pro-motion-studio
```

**Any agent that supports skills: one command**

```bash
npx skills add imdadishere/pro-motion-studio
```

**Paste the link to your agent** (Claude Code, Codex, Cursor…)

> Install https://github.com/imdadishere/pro-motion-studio

The agent reads [AGENTS.md](AGENTS.md), which has the exact steps:
1. It clones the repo and runs `node skills/pro-motion-studio/scripts/install.mjs`.
2. The installer copies the skill into your skills folder and checks Node and FFmpeg.
3. The agent tells you what's missing, then suggests a first prompt.

**Manual**

```bash
git clone --depth 1 https://github.com/imdadishere/pro-motion-studio
node pro-motion-studio/skills/pro-motion-studio/scripts/install.mjs   # → ~/.claude/skills (add --project for one project)
```

On Windows the skills folder is `%USERPROFILE%\.claude\skills\`. For Claude apps that accept uploaded skills, zip the
`skills/pro-motion-studio` folder and upload it.

**You also need** Node.js 22.18+ and FFmpeg. The skill checks for them and tells your agent how to install them. No
Python, no paid APIs, no sound library required.

## Use it

Talk to your agent like a director would talk to a studio:

```
Make a 20-second 16:9 launch teaser for https://yourapp.com. Calm and premium.
The hook is "Ship in minutes, not weeks." Generated music, plus a silent cut.
```

```
Here are 5 screenshots of our dashboard and a reference video I like (ref.mp4).
Make a 15 s 4:5 loop for Instagram. Measure the reference's pacing; don't copy it.
```

```
Animate our logo from this Figma frame: <link>. Systemic, precise brand.
Give me three directions first.
```

The agent will ask up to five questions, write `BRIEF.md`, show you real stills, then a preview it has already
reviewed. By default the picture leads and sound comes once you've locked the motion. Bring a track you love and it
flips: the agent maps the track's sections and drops first and plans every beat on them.

## How it works

```
 your input ─► intake ─► BRIEF.md (beat table) ─► storyboard stills ─► silent preview ─► review loop ─► your lock
 (URL, Figma,           concept · character →       real frames           springs, camera,   sheets, phone test,
  screenshots,          motion · signature device                         type, motion blur   jumps, flicker, scores
  references)                                                                                      │
                                                         final ◄── formats ◄── sound (generated or library) ◄┘
```

Under the hood:
- **Remotion** renders React frame by frame in headless Chrome. Every frame is a pure function of time.
- **FFmpeg** encodes the frames, measures the result and mixes the sound.
- **Node scripts** do every analysis: tempo, beat grid, key, loudness, motion curves.

## What's inside

```
skills/pro-motion-studio/
  SKILL.md               the workflow your agent follows
  references/            setup · intake · direction · motion · sound · review · render · lessons
  templates/             brief · references · review log
  scripts/               new-film · review · measure-motion · beat grid / tempo / key / loudness · sfx probe · glyph split
  starter/               a working Remotion project
    src/lib/motion.ts      springs, track(), smooth(), shutter(), beatGrid(), readTime(), rng()
    src/lib/type.tsx       word reveals that never shimmer or re-centre
    src/Film.tsx           the demo film (16:9 + 4:5 from one timeline)
    audio/engine.mjs       sound engine: instruments, Song, mixer, mastering (−14 LUFS, true-peak safe)
    audio/score.mjs        the demo's score, built from the same beats.ts
```

## Make it yours

Nothing in the skill is a house style. It reads your brand and your references, pitches a range of directions (close,
further, a sensible risk), and adapts the motion language to your brand's character. Bring:
- **your references:** links, videos or screenshots. They're measured, never copied;
- **your library:** set `SOUND_DIR` and use `mix.sample('name', t)`;
- **your clips:** their measured curves become the film's grammar;
- **your taste:** it leads, and the skill keeps the craft honest.

## Credits

- The pipeline ideas (a deterministic renderer, a beat grid, springs, synthesized sound, a critique loop) were
  sharpened by [Movez's "How to build motion design studio with Opus" course](https://x.com/0xMovez/status/2104216919033192746).
  Thank you.
- The workflow, the review tooling, the sound engine and the field lessons come from my own production work:
  launch films, product sizzles and brand case studies, made with Claude Code.
- Built on [Remotion](https://www.remotion.dev) and [FFmpeg](https://ffmpeg.org). Remotion has its own licence for
  companies; check [remotion.dev/license](https://www.remotion.dev/license).

Made by [Imdad](https://github.com/imdadishere). MIT licensed: use it, fork it, make gems.

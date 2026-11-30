# References: <film name>

Use this when they shares references (X, YouTube, Pinterest, their own clips). Measure them, don't copy them: take
rhythm, curves and devices, never compositions. Save it as `REFERENCES.md` in the project and get their OK before the
brief locks.

**Getting the video:**
- Put reference files in `refs/`. Downloading from X or YouTube needs a tool like yt-dlp and the owner's terms allow it only for study; otherwise work from the page and its frames.
- For a single post, read the page in the browser.
- For a still reference (Pinterest), read it as an image; there's no motion to measure.

**Reading it:**
- `node <skill>/scripts/review.mjs refs/<clip>.mp4 --ref` gives the cut rhythm, one frame
  per shot, contact sheets and strips of the fastest moves.
- `node <skill>/scripts/measure-motion.mjs refs/<clip>.mp4 --row <y> --from <f0> --to <f1>`
  gives a move's velocity and fitted bezier.

## <Reference 1: link or file>
- **What they like in it** (their words): <...>
- **Cut rhythm**: <shots, average and median shot length; cuts on the beat or not>
- **Motion**: <measured curves, which moves settle and which overshoot, how long the holds are>
- **Devices**: <transitions, camera behaviour, how type enters>
- **Palette and type**: <only if relevant to the brief>
- **Take**: <the 1–3 things this film borrows>
- **Leave**: <what would make it a copy, or doesn't fit the brand>

## Style guide for this film (synthesised from all references)
- **Tempo**: <e.g. "cuts every 2 beats at 118 BPM, holds 0.4–0.6 s">
- **Springs**: <which presets, and any tuned durations>
- **Transitions**: <the one or two devices this film uses>
- **Type**: <entry style and minimum hold>
- **Never**: <what's banned for this film>

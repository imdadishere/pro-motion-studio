# Render, formats, delivery

## Previews (while iterating)

```bash
npm run preview                                  # half-res H.264 → out/preview.mp4
npx remotion render src/index.ts Film out/part.mp4 --scale=0.5 --frames=240-420   # one section (inclusive)
node scripts/stills.mjs board 0.5 30 120 240 400  # chosen frames + a sheet
```

Rules:
- **Low-res H.264 only.** No ProRes or `.mov` masters per version.
- **No version piles.** Overwrite the preview, and delete superseded renders after delivery.
- **For a big change,** render only the changed section and get a yes before a full render.
- **Remotion Studio** (`npm run studio`) is the fastest way to scrub timing.

## Finals

```bash
npm run render                                   # full-res crf 8 master → out/master.mp4
ffmpeg -i out/master.mp4 -c:v libx264 -preset slow -crf 16 -tune grain -x264-params aq-mode=3:scenecut=0:keyint=600 \
  -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an out/film-silent.mp4
node scripts/mux.mjs out/film-silent.mp4 audio/out/film.wav out/film-sound.mp4
```

What the delivery encode settings do:
- **`-tune grain` and `aq-mode=3`** keep gradients from banding.
- **`scenecut=0` and a long `keyint`** stop still frames from popping.
- **The bt709 tags** keep colours from shifting in players.

Use crf 15–18. Raise `maxrate` if a platform recompresses hard.

## Formats from one timeline

- **One `Film` component, one `Composition` per ratio.** The film reads its size from `useVideoConfig()` and
  recomposes each scene for it. Never crop.
- **Off-frame start positions** must clear the tallest frame. An entry from 1000 px below a 1080-high frame is
  visible in a 1350-high one.
- **A tile that becomes (or comes from) a full-frame image** should have the frame's aspect, so the hand-off is exact.
- **Common sizes:**
  - 1920×1080 (16:9);
  - 1080×1350 (4:5);
  - 1080×1920 (9:16);
  - 1080×1080 (1:1).

## Delivery

In the folder the person names:
- `<name>-<ratio>-silent.mp4`, always;
- `<name>-<ratio>-sound.mp4`, when there is sound;
- `storyboard.png`, nine real frames (from `stills.mjs`);
- stems on request.

Never deliver anything you haven't reviewed.

## Speed

- **Use the `angle` GL backend** (already in `remotion.config.ts`).
- **CSS `blur()` on large layers is the slowest thing in Chrome.** Pre-blur big static layers into images, keep blur
  at `undefined` (not 0) once settled, and limit depth-of-field to the layers that need it.
- **Motion blur multiplies render time by its sample count.** Use it on fast ranges only.
- **Render in the background** and keep working. A 30 s 1080p60 film takes minutes, not seconds.

## Gotchas

- **`--frames=a-b`** is inclusive, and the last frame is the duration minus 1.
- **FFmpeg 7+** removed `-vsync`; use `-fps_mode vfr` when selecting frames.
- **Remotion ≥ 4.0.3xx** video trimming uses `trimBefore` and `trimAfter` (not `startFrom`/`endAt`).
- **A 1-px dark seam** can appear at the frame edge when a video starts. Back the clip with its own colour.
- **`will-change`** rasterises at 1×; avoid it on anything that scales.
- **Image amplification:** use a gain (`lut=c0='min(val*12\,255)'`), not `eq=contrast`. Contrast pivots around
  mid-grey and hides small differences.

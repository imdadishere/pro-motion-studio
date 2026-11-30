# Motion: the kit, the toolbox, the fixes

Everything here is in `starter/src/lib/motion.ts` and `type.tsx`. Every function is a pure function of the frame:
any frame renders alone, fractional frames work (motion-blur samples), nothing depends on the previous frame.

## Springs instead of fixed curves

A fixed bezier ("ease-in-out over 0.6 s") is the default look of every template; it starts and stops the same way
whatever moves. A spring describes the *thing*: how heavy it is and how much it settles. The kit describes springs the
way designers think: **duration** (seconds until it looks settled; it's 98.6 % there) and **bounce** (0 = none;
0.2 ≈ 1.5 % overshoot; negative = heavier). Closed form, same mapping as SwiftUI's `spring(duration:bounce:)`.

| Preset | Duration | Use |
|---|---|---|
| `snap` | 0.35 s | clicks, toggles, chips locking |
| `settle` | 0.6 s | the default: UI arriving, cards landing, text rising |
| `glide` | 1.0 s | panels, big objects, morphs |
| `heavy` | 1.2 s | display type, logos: mass, no overshoot |
| `camera` | 1.6 s | camera moves (also `smooth()` the path) |
| `drift` | 2.8 s | ambient movement, slow reveals |
| `lively` | 0.55 s, bounce 0.2 | playful brands only |

```ts
springAt(f, start, SPRING.settle)            // 0 → 1
springTo(f, start, from, to, SPRING.glide)   // one move
track(f, [[0, 0], [B.a, 300], [B.b, 120]])   // a value that changes target: one spring per change, summed
trackV(f, [[0, [x, y]], [B.a, [x2, y2]]])    // vectors (positions, colours)
zoomTrack(f, [[0, 1], [B.push, 9]])          // zoom in log space: constant perceived speed
```

`track()` never restarts a spring: when the target changes mid-move, the old move keeps its momentum and the new one
adds on top, so velocity stays continuous. Use it for anything that moves more than once.

When you have their own animation, measure it and use its curves (`kf()` with `Easing.bezier(...)` from
`measure-motion.mjs`): their rhythm beats any preset.

## Camera and depth

- **Fixed-point zoom (push-through).** Zoom about one point P so the target arrives centred at scale K:
  `P = (K·c − S) / (K − 1)`, with c the target's centre and S the screen centre. Then use
  `transformOrigin: P; scale(k)` with `k = zoomTrack(...)`. The target glides to the centre with no drift or jag. Hand
  off to a flat background once the target covers the frame (compute its rect; see `Film.tsx`).
- **Camera paths:** key the path with `track()`, then low-pass it with `smooth(path, 8–20)`: no corners, no snaps.
- **Perspective projection** (for drawing between 3D objects): `x' = W/2 + x·f/z`, depth-sorted; rack focus = blur by
  distance from the focus depth. Use depth only when it serves the brand; a flat graphic brand may want none.
- **CSS 3D:** `perspective` on the parent, `preserve-3d`, parts on `translateZ`, faces with `backface-visibility`.
  Grounds must fill the frame (huge plane, radial mask fading with distance).
- **Raster at ≤ 1×:** pull back from screenshots, never push into them past their native size.

## Type

- Reveal word by word with `Words`/`Reveal`: opacity, a small rise and blur to sharp on a spring. One word per beat
  for a hook; a half-beat stagger for a line.
- Hidden words keep their space, so a line never re-centres while it builds.
- Letters arrive whole, never clipped mid-move. Scale text with transforms, never with `font-size` (re-layout).
- Hold every line ≥ `readTime(text)`. Check every line on the phone-size sheet.

## Motion blur

`@remotion/motion-blur`'s `CameraMotionBlur` (6 samples) on fast moves only (`pxPerFrame()` > ~24 at 1080p),
listed by frame range. **Ramp it** with `shutter(f, ranges)`: switching blur on/off in one frame shifts the picture by
half a shutter, which shows up as a one-frame jump at each range edge. Every act must read the frame itself
(`useCurrentFrame()` inside), or the blur samples won't reach it. Blur costs render time: samples × frames.

## Flicker, shimmer and pops (proven fixes)

| Symptom | Cause | Fix |
|---|---|---|
| Slow or still text shakes/shimmers | Chrome snaps glyphs to whole pixels | put the 3D on the moving element itself: `perspective(2000px) translate3d(…) rotateX(0.02deg)` (built into `Reveal`) |
| Text "steps" as a spring settles | sub-pixel tail steps re-rasterise glyphs | snap the last 0.5 % of the spring (built into `Reveal`) |
| One-frame jump at a blur range edge | blur switched on/off | `shutter()` ramp |
| Element pops in/out | appears at full opacity or unmounts early | every entrance and exit eases to zero; keep it mounted until invisible |
| UI states flash | state swapped in one frame | crossfade states in a fixed-height container |
| Stack of translucent 3D layers flickers | near-coplanar layers fighting | never fade them as a stack; fade one flattened layer |
| Banding in gradients | 8-bit + JPEG frames | PNG frames (config), dither large glows (noise overlay at 2–3 %), final encode with `aq-mode=3` |
| Still frames "pop" on playback | encoder keyframes | final encode with `scenecut=0` and a long `keyint` |

Confirm flicker on a lossless render before changing the picture: low-res H.264 previews invent some.

## Assembly and systems (toolbox)

Objects snapping from scattered positions into an ordered layout (seeded positions, staggered springs); strokes drawn
with `strokeDasharray`; pulses along paths; exploded views; stacks, carousels, conveyors (depth dimming, contact
shadows); card flips into the next frame. Lines must connect real things. Reflections and shadows must match their
object every frame.

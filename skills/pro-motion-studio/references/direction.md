# Direction: deciding what the film is before building it

## 1. Read the brand (or product) first

Before any idea, write five lines on how it works visually: typography (family, scale, case, contrast), colour (how
much, where, what's rare), composition (dense or airy, grid or free), imagery, graphic devices, tone of voice. If
there are animations of theirs, add how they move. Everything below is derived from this reading, not from a
template and not from the last film you made.

## 2. One concept, one sentence

The film dramatises one idea. Sources, strongest first: the product's promise or positioning ("ten tools that never
talk → one system"), the logo's idea, the brand's form (a typeface, a shape, a material, an angle). A list of
features is not a concept; the concept is what connects them.

## 3. A range, then a recommendation

When the direction is open, pitch three, each in two or three lines with its signature device and motion language:
- **close**: what their existing material already suggests, done exceptionally well;
- **further**: a new point of view on the same idea;
- **risk**: a sensible bet they wouldn't have reached themselves.
Say which you'd pick and why. People with taste want to be surprised, not mirrored.

## 4. Character → motion language (starting points, not rules)

| Character | Tempo & springs | What tends to suit it |
|---|---|---|
| Systemic / technical / precise | `snap` locks, long `camera` trucks, dead-still holds | parts assembling, systems locking, exploded views, data flowing, clean 3D |
| Calm / premium / quiet | `glide` and `drift`, no overshoot, long holds | very few elements, light and material, slow camera on details, negative space |
| Playful / bright | `lively` (slight overshoot), quick but held | shapes with weight, colour floods, rhythmic cuts, characterful props |
| Editorial / typographic | `settle` reveals, cuts on the beat | type as the hero: scale, crops, line by line, letterform macro |
| Bold / loud / sporty | fast `snap`, speed ramps, motion blur | big type slams, whip pans, hard colour, strong sound |
| Organic / warm / crafted | `drift`, gentle camera | textures, hand-made marks, paper, morphs within natural forms |

Mix and break these when the brand asks. If they have their own clips, measure those and use their rhythm instead.

## 5. A signature device

One thing that recurs and makes the film feel authored: a shape from the logo used as a wipe, a hairline that draws
connections, a colour that floods, a crop, an angle, a sound. It appears in several acts and resolves at the end.

## 6. Pacing

- Social films: 15–30 s; never longer than the idea. A dense product story (several tools or features) needs 30–35 s so each part can be understood. 60 fps for UI and camera work; match a reference's fps when
  cutting with it.
- A hook by 1.5 s. Punches 0.5–0.75 s, bigger moves 1–2.5 s, holds 0.3–0.6 s within an act, ~1.5 s on the end card.
  No act under ~2 s. No empty beats.
- Text holds at least `readTime(line)` = 0.6 s + 0.3 s per word.
- If it feels rushed, add time; don't make the curves faster.

## 7. Transitions

Tend to work:
- push-throughs into a large shape whose colour becomes the next background;
- match cuts on shape, colour or position;
- objects that form the next scene;
- explode/collapse;
- tilts that turn a frame into an object;
- lift-aways revealing the next scene underneath;
- flips.

Tend to fail:
- wipes between screenshots as the main device;
- morphs between unrelated shapes;
- hard cuts onto empty frames;
- muddy colour midpoints;
- anything that clips, pops, intersects or jumps.

A push into a tiny target looks like a trick; push into something big.

**Keep the motion going across every change.** Plan each hand-off as one element becoming the next scene: a shared
element, matched speed and direction, or a colour that arrives just before the scene it introduces. A scene that
stops dead and then starts again reads as an edit.

## 7b. Captions

Captions get their own clear band, never on top of a UI window or busy imagery. Use the same position, size and
entrance for every caption in the film. Hold each one for at least its `readTime()`.

## 8. The brief (states, not vibes)

Fill `templates/brief.md` as `BRIEF.md`. The heart of it is the beat table. Each row has a beat, a frame, what is on
screen, the motion, the sound and the hand-off. Example rows at 120 BPM (one beat = 30 frames at 60 fps):

| Beat | Frame | On screen | Motion | Sound | Hand-off |
|---|---|---|---|---|---|
| 0–3 | 12–102 | "Every frame, on the beat." one word per beat | `settle` rise + blur-to-sharp | tick per word, rising in key | line lifts away |
| 4–6 | 132–192 | 12 cards fly in, lock into a grid | `glide`, staggered 2 frames, motion blur | whoosh as long as the flight, impact on lock | one card takes the accent |
| 7–8 | 222–252 | push-through into the accent card | camera `zoomTrack` ×9 | riser ending on the drop | its colour becomes the background |

Get their OK on the brief. Then storyboard real stills of 6–9 key states before animating.

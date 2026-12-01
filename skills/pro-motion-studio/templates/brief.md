# Brief: <film name>

Copy this into the project as `BRIEF.md` and fill it in before building. Keep it to one page and send it to them for
an OK. Write states, not vibes: what is on screen, and when.

## 1. Inputs
- **Goal**: <what this film must do, e.g. "announce the new editor; viewers should want to try it">
- **Where it runs**: <X / LinkedIn / email / site>, **ratio** <16:9 · 4:5 · 9:16>, **length** <s>, **fps** <60>
- **Real sources**: <Figma nodes (file key + IDs), product URLs, screen captures, their clips>
- **Assets**: <marks, fonts (local files), components, photos>
- **Copy they gave** (verbatim): <lines>
- **Sound**: <generated score / their library or a licensed track / voiceover / silent>; never a track used in another film
- **Who leads**: <picture (sound after the lock) / music (the film is planned on the track)>
- **Delivery folder**: <where the files go>

## 2. Direction
- **Concept, one sentence**: <the idea the whole film dramatises>
- **Brand character → motion**: <e.g. "systemic, precise → measured snaps, long glides, dead-still holds">
- **Signature device**: <one thing that recurs and makes it feel authored>
- **Springs**: <which presets (`snap`, `settle`, `glide`, `heavy`, `camera`, `drift`), and where>
- **References**: <link → what to take from it (rhythm, a transition, a curve), never its composition>
- **Range** (when the direction is open): close / further / risk, one line each, plus the one I recommend

## 3. Structure (the beat grid; also the shot list)
Music: <generated, or track name>, <BPM>, beat 0 = <s into the track>. Every row becomes a name in `beats.ts`.
When music leads, write the track's map first (intro, builds, drop, break, last hit: beat and seconds), then put the
states on it.

| Beat | Frame | On screen (state) | Motion | Sound cue (visible cause) | Hand-off to next |
|---|---|---|---|---|---|
| 0 | 12 | | | | |

Text holds: at least `readTime(line)` (0.6 s + 0.3 s per word).

## 4. Must not show
- <features, states or numbers that don't exist>
- <their statics as literal compositions; reused end frames; another brand's logos>

## 5. Gotchas known up front
- <fonts that don't load, heavy blur layers, flicker risks, ratio-specific framing>

## 6. Gates
- [ ] Brief OK
- [ ] Storyboard of real stills OK
- [ ] Music leads only: track measured, mapped and cut to length
- [ ] Half-res preview (silent, or on the track when music leads), self-review scores all 8+ (`review_log.md`)
- [ ] Motion locked by them
- [ ] Sound and voiceover, or effects and mix when music leads (−14 LUFS, stems clean)
- [ ] Other ratios
- [ ] Final delivered, superseded renders cleared

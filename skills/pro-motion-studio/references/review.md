# Review: catch it before they do

Self-critique is what separates a director from a generator. Every preview goes through this loop before anyone else
sees it.

## 1. Make the pack

```bash
npm run preview                                            # half-res H.264 → out/preview.mp4
node <skill>/scripts/review.mjs out/preview.mp4 --src src  # + --loop for loops, --strips 7.5,f912 for extra moments
```

It writes to `out/review/<name>/` in 10–45 s:
- **`sheet-N.png`:** 2 fps overview with frame numbers. Use it for story, composition, pacing and empty beats.
- **`phone-N.png`:** 1 fps at 360 px wide, the size of a phone feed. Every line must read here.
- **`strip-F.png`:** 16 frames over 1 s around each of the fastest moves. Check smoothness, blur, clipping and
  hand-offs.
- **`flag-F.png`:** before | after | difference ×12 for every one-frame jump and flicker blip.
- **`loop.png`:** last frame | first frame | difference, with `--loop`.
- **`report.md`:**
  - an activity line, one bar per 0.5 s; flat runs are holds or dead beats;
  - the jumps, with every one-frame change that isn't an intended cut;
  - the flicker suspects;
  - the holds;
  - the loop seam;
  - the loudness;
  - the determinism lint (`Math.random`, `Date`, timers, CSS transitions).

Sheets are paged to ≤ 1568 px and ≤ 1.15 MP, so an image reader sees them at full size. **Look at every image.**
The numbers point; the eyes judge.

## 2. Score it (`review_log.md`, from `templates/review-log.md`)

| # | Criterion | 8+ means |
|---|---|---|
| 1 | Hook | a reason to keep watching by 1.5 s; one clear idea |
| 2 | Story | one idea per act, each resolved once; the end card has its own idea and earns it |
| 3 | Truth | everything shown exists; nothing on the must-not-show list |
| 4 | Motion | springs land, chained moves are continuous, no unintended jumps, nothing clips or intersects |
| 5 | Readability | every line reads on the phone sheet and holds ≥ `readTime()` |
| 6 | Brand & composition | palette, type, spacing and margins are theirs; better than their statics, not a copy |
| 7 | Pacing | no dead beats, no act under ~2 s, air before key lines |
| 8 | Technical | no flicker, banding, shimmer or frame edges; clean loop seam; lint clean |
| 9 | Sound (if any) | every cue has a visible cause; effects lead; −14 LUFS ±1; true peak ≤ −1.5 dBFS at master, ≤ −1.3 after the AAC encode |

Back every score with one line of evidence: a frame number, a sheet, a measured value.

## 3. Loop

1. Fix the **three lowest** scores.
2. Re-render only what changed when you can, then re-run the pack and re-score.
3. Send when every score is 8 or more, or after three rounds with an honest note on what's still below 8 and why.

## 4. A second reviewer

You are biased toward your own work. For finals, and for any film over 20 s, start a fresh subagent with no
history. Give it `BRIEF.md`, the review pack and the rubric, and ask for scores with evidence plus the three changes
it would make first. Where its scores differ from yours by 2 or more, look again.

## 5. Hand-off checks worth doing by hand

- **Cuts and hand-offs:** render the two frames either side of a cut as stills and diff them. Edges must vanish where
  the hand-off is meant to be invisible.
- **Loops:** the last frame must lead into the first as naturally as any two frames inside the film (`--loop`
  measures it).
- **Determinism:** render the same frame twice. The two must be identical.

## 6. When sending

Send the preview and the storyboard sheet, plus two lines: what changed, and what you're unsure of. Don't paste the
scores unless they ask; do act on them.

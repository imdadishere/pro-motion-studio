# Review log: <film name>

Save this as `review_log.md` in the project and add one round per preview, newest at the top. Score from the review
pack, never from memory.

**Rules:**
- Make the pack with `node <skill>/scripts/review.mjs out/<preview>.mp4 --src src`, plus
  `--loop` for loops.
- Back every score with one line of evidence: a frame number, a sheet or a measured value.
- Fix the three lowest, re-render, re-score.
- Send when all are 8+, or after three rounds with an honest note.
- For finals and films over 20 s, a fresh subagent scores the same pack against `BRIEF.md` before sending.

## Rubric
1. **Hook.** By 1.5 s there's a reason to keep watching, and one clear idea.
2. **Story.** One idea per act, each resolved once; nothing repeats; the end card has its own idea and earns it.
3. **Truth.** Everything shown exists: UI, states, numbers, copy. Nothing contradicts `BRIEF.md`'s must-not-show
   list.
4. **Motion.** Calm and settled: springs land without overshoot (unless the brand is playful), chained moves are
   continuous, and every one-frame jump in the report is an intended cut. Nothing clips, pops or intersects.
5. **Readability.** Every line reads on the phone sheet (360 px wide) and holds for at least `readTime()`.
6. **Brand and composition.** It feels like this brand: palette, type, spacing, safe margins. It's better than their
   statics, not a copy of them.
7. **Pacing.** No dead beats (check the flat runs on the activity line), no act under ~2 s, breathing room before
   key lines.
8. **Technical.** No flicker (check the suspects), banding, text shimmer, frame edges or hand-off jumps. Loops have
   a clean seam. The lint is clean.
9. **Sound** (only when there's sound). Every cue has a visible cause, SFX last as long as their moves, music sits
   under them, −14 LUFS ±1, true peak ≤ −1.5 dBFS at master (≤ −1.3 after encoding). You can’t hear: score from measurements and ask them to listen.

## Round <n>: <date>, <preview file>
| # | Criterion | Score | Evidence |
|---|---|---|---|
| 1 | Hook | | |
| 2 | Story | | |
| 3 | Truth | | |
| 4 | Motion | | |
| 5 | Readability | | |
| 6 | Brand & composition | | |
| 7 | Pacing | | |
| 8 | Technical | | |
| 9 | Sound | | |

**Fixing now** (three lowest): <...>
**Not sure about** (tell them): <...>

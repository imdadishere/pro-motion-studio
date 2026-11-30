// The film's clock. Every event is a named frame on the beat grid of the music, and audio/score.mjs imports this
// same file, so picture and sound can never drift apart. Change the tempo here and both follow.
//
// Keep it plain TypeScript (no imports, no enums): Node runs it directly when the score is built.

export const FPS = 60;
export const BPM = 120; // 120 BPM → one beat = 0.5 s = 30 frames at 60 fps
export const BEAT = (60 / BPM) * FPS;
export const LEAD = 12; // frames of air before beat 0
export const at = (beat: number) => LEAD + Math.round(beat * BEAT);

export const B = {
  // ── hook: one word per beat
  w0: at(0),
  w1: at(1),
  w2: at(2),
  w3: at(3),
  // ── the system assembles (whoosh), locks on beat 6
  lift: at(4),
  fly: at(4.25),
  lock: at(6),
  pick: at(7),
  // ── push through the accent card; the drop lands on beat 8
  push: at(7.5),
  drop: at(8),
  line1: at(8.5),
  line2: at(10),
  // ── end card
  endIn: at(12),
  endSub: at(13),
  hold: at(16),
  total: at(17) + 30,
};

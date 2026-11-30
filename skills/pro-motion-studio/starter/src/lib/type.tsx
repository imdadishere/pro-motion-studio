// Type helpers. Text is where cheap motion shows first, so these encode the fixes that matter:
// springs (not linear fades), whole words (never clipped mid-move), and a still baseline (no shimmer).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SPRING, springAt, type Spring} from './motion';

/**
 * Chrome snaps glyphs to whole pixels while a layer moves, so slow text "shakes". A tiny 3D tilt moves the text to
 * the GPU, where it is positioned sub-pixel. Wrap any text that moves slowly or holds still in it.
 */
export const steady: React.CSSProperties = {transform: 'perspective(2000px) rotateX(0.02deg)', transformStyle: 'preserve-3d'};

type RevealProps = {
  /** frame the reveal starts */
  at: number;
  /** frame the exit starts (optional) */
  out?: number;
  spring?: Spring;
  /** rise distance in em */
  rise?: number;
  /** blur at the start, px */
  blur?: number;
  /** opacity before the reveal (e.g. 0.1: the whole line is visible as a soft ghost and words sharpen in turn) */
  ghost?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
};

/** Opacity + small rise + blur-to-sharp, on a spring. Exits ease to zero, never cut in one frame. */
export const Reveal: React.FC<RevealProps> = ({at, out, spring = SPRING.settle, rise = 0.32, blur = 10, ghost = 0, style, children}) => {
  const f = useCurrentFrame();
  // Snap the last 0.5 % of each spring: the tail is invisible as motion, but sub-pixel steps on text re-rasterise the
  // glyph edges every frame and read as flicker (found by review.mjs on the demo's end card).
  const snap = (v: number) => (v > 0.995 ? 1 : v < 0.005 ? 0 : v);
  const p = snap(springAt(f, at, spring));
  const o = out === undefined ? 0 : snap(springAt(f, out, SPRING.snap));
  const g = ghost * springAt(f, 0, SPRING.settle); // the ghost fades in with the film
  const v = (g + (1 - g) * p) * (1 - o);
  const bRaw = (1 - p) * blur + o * blur * 0.6;
  const b = bRaw < 0.15 ? 0 : bRaw;
  // Hidden words still take their space, so a line never re-centres (jumps) while it builds.
  return (
    <div
      style={{
        display: 'inline-block',
        opacity: v,
        visibility: v <= 0.001 ? 'hidden' : undefined,
        // the 3D part keeps the moving word on the GPU, positioned sub-pixel (no stepping as the spring slows)
        transform: `perspective(2000px) translate3d(0, ${((1 - p) * rise - o * rise * 0.5).toFixed(4)}em, 0) rotateX(0.02deg)`,
        filter: b > 0.05 ? `blur(${b.toFixed(2)}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** A line revealed word by word: one word per `step` frames (put each word on a beat for a hook). */
export const Words: React.FC<{
  text: string;
  at: number;
  step: number;
  out?: number;
  spring?: Spring;
  ghost?: number;
  style?: React.CSSProperties;
  wordStyle?: (i: number) => React.CSSProperties;
}> = ({text, at, step, out, spring, ghost, style, wordStyle}) => (
  <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: '0.26em', ...steady, ...style}}>
    {text.split(' ').map((w, i) => (
      <Reveal key={i} at={at + i * step} out={out === undefined ? undefined : out + i * 2} spring={spring} ghost={ghost} style={wordStyle?.(i)}>
        {w}
      </Reveal>
    ))}
  </div>
);

// Demo film: a ~9 s piece that exercises the whole kit on the beat grid. Replace it with your own film; keep the
// patterns. Every value is a pure function of the frame, so any frame renders on its own (and motion blur works).
//
//  beats 0–3   hook: one word per beat (springs, ticks)
//  beats 4–6   a system assembles: cards fly in from scattered positions and lock into a grid (whoosh, impact)
//  beat 6.5    one card takes the accent colour (tick)
//  beats 7–8   fixed-point push-through into that card; its colour becomes the next background (riser → drop)
//  beats 8.5+  the method, word by word; end card
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {loadFont} from '@remotion/google-fonts/Inter';
import {B} from './beats';
import {SPRING, mix, rng, shutter, springAt, track, zoomTrack} from './lib/motion';
import {Reveal, Words, steady} from './lib/type';

const {fontFamily} = loadFont('normal', {weights: ['400', '500', '600'], subsets: ['latin']});

// One accent, used rarely. Swap the palette for the brand you're working with.
export const C = {paper: '#f3f2ee', ink: '#141414', card: '#ffffff', line: '#e8e6e0', dot: '#d9d6ce', accent: '#2b45ff', onAccent: '#ffffff'};

/** Only the fast moves get a shutter, ramped in and out by shutter(). */
const BLUR: [number, number][] = [
  [B.fly + 2, B.fly + 34],
  [B.push + 8, B.drop + 4],
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => {
  const A = hex(a);
  const Z = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (Z[i] - v) * t)).join(',')})`;
};

const useLayout = () => {
  const {width: W, height: H} = useVideoConfig();
  const wide = W >= H;
  const cols = wide ? 4 : 3;
  const rows = wide ? 3 : 4;
  const cw = wide ? 300 : 290;
  const ch = Math.round(cw * 0.64);
  const gap = wide ? 36 : 30;
  const x0 = (W - (cols * cw + (cols - 1) * gap)) / 2;
  const y0 = (H - (rows * ch + (rows - 1) * gap)) / 2 + (wide ? 70 : 100);
  const cards = Array.from({length: cols * rows}, (_, i) => ({
    x: x0 + (i % cols) * (cw + gap) + cw / 2,
    y: y0 + Math.floor(i / cols) * (ch + gap) + ch / 2,
  }));
  // scattered start positions and landing order, seeded so every render is identical
  const r = rng(7);
  const from = cards.map(() => {
    const a = r() * Math.PI * 2;
    const d = Math.hypot(W, H) * (0.62 + r() * 0.2);
    return {x: W / 2 + Math.cos(a) * d, y: H / 2 + Math.sin(a) * d, rot: (r() - 0.5) * 50};
  });
  const order = cards.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const accent = wide ? 6 : 7;
  return {W, H, wide, cw, ch, cards, from, order, accent};
};

const K = 9; // push-through zoom: the accent card ends 9× its size, well past the frame

const Card: React.FC<{w: number; h: number; fill: string; content: number}> = ({w, h, fill, content}) => (
  <div
    style={{
      width: w,
      height: h,
      borderRadius: 18,
      background: fill,
      boxShadow: '0 1px 2px rgba(20,20,20,0.05), 0 14px 34px rgba(20,20,20,0.07)',
      padding: 26,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      opacity: 1,
    }}
  >
    <div style={{opacity: content, display: 'flex', flexDirection: 'column', gap: 14}}>
      <div style={{width: 34, height: 34, borderRadius: 17, background: C.dot}} />
      <div style={{width: '72%', height: 12, borderRadius: 6, background: C.line}} />
      <div style={{width: '46%', height: 12, borderRadius: 6, background: C.line}} />
    </div>
  </div>
);

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const L = useLayout();
  const {W, H, wide} = L;

  // camera: fixed-point zoom. The origin P is chosen so the accent card's centre lands at the frame centre at K.
  const c = L.cards[L.accent];
  const P = {x: (K * c.x - W / 2) / (K - 1), y: (K * c.y - H / 2) / (K - 1)};
  const k = zoomTrack(f, [[0, 1.05], [B.fly, 1, SPRING.camera], [B.push, K, {duration: 1.0}]]);
  // does the accent card already cover the whole frame? then hand off to a flat accent background (invisible cut)
  const left = P.x + k * (c.x - L.cw / 2 - P.x);
  const top = P.y + k * (c.y - L.ch / 2 - P.y);
  const covered = f >= B.push && left <= -2 && top <= -2 && left + L.cw * k >= W + 2 && top + L.ch * k >= H + 2;

  const pick = springAt(f, B.pick, SPRING.settle);

  // hook line: centred, then lifts and shrinks out of the way when the cards arrive (track: chained targets)
  const hookY = track(f, [[0, H / 2], [B.lift, wide ? H * 0.16 : H * 0.13]], SPRING.glide);
  const hookS = track(f, [[0, 1], [B.lift, 0.46]], SPRING.glide);

  if (covered) {
    return (
      <AbsoluteFill style={{background: C.accent, color: C.onAccent, fontFamily}}>
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', ...steady}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: wide ? 104 : 92, fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.08}}>
            {[['Brief.', 'Beat grid.'], ['Springs.', 'Critique.']].map((row, r) => (
              <div key={r} style={{display: 'flex', columnGap: '0.28em'}}>
                {row.map((w, i) => (
                  <Reveal key={w} at={B.line1 + (r * 2 + i) * 15} out={B.endIn + (r * 2 + i) * 2}>
                    {w}
                  </Reveal>
                ))}
              </div>
            ))}
          </div>
          <div style={{position: 'absolute', top: H / 2 + (wide ? 170 : 230), fontSize: wide ? 34 : 32, fontWeight: 400, opacity: 0.78}}>
            <Reveal at={B.line2} out={B.endIn}>
              A motion design workflow for coding agents
            </Reveal>
          </div>
          <div style={{position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26}}>
            <div style={{fontSize: wide ? 120 : 104, fontWeight: 600, letterSpacing: '-0.04em'}}>
              <Reveal at={B.endIn + 8} spring={SPRING.heavy}>
                Pro Motion Studio
              </Reveal>
            </div>
            <div style={{fontSize: wide ? 32 : 30, opacity: 0.78}}>
              <Reveal at={B.endSub}>Open-source skill for Claude Code</Reveal>
            </div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{background: C.paper, fontFamily, overflow: 'hidden'}}>
      <AbsoluteFill style={{transformOrigin: `${P.x}px ${P.y}px`, transform: `scale(${k})`}}>
        {L.cards.map((t, i) => {
          const s = L.from[i];
          const p = springAt(f, B.fly + L.order.indexOf(i) * 2, {duration: 0.85});
          if (p <= 0) return null;
          const isAccent = i === L.accent;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: mix(s.x, t.x, p) - L.cw / 2,
                top: mix(s.y, t.y, p) - L.ch / 2,
                transform: `rotate(${mix(s.rot, 0, p)}deg) scale(${mix(0.82, 1, p)})`,
              }}
            >
              <Card w={L.cw} h={L.ch} fill={isAccent ? mixHex(C.card, C.accent, pick) : C.card} content={isAccent ? 1 - pick : 1} />
            </div>
          );
        })}
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: hookY, transform: `translateY(-50%) scale(${hookS})`, color: C.ink}}>
        <Words
          text="Every frame, on the beat."
          at={B.w0}
          step={B.w1 - B.w0}
          ghost={0.1}
          out={B.push - 6}
          style={{fontSize: wide ? 118 : 96, fontWeight: 600, letterSpacing: '-0.04em', lineHeight: 1.05, maxWidth: wide ? undefined : 760, margin: '0 auto'}}
        />
      </div>
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const sa = shutter(f, BLUR);
  return (
    <AbsoluteFill style={{background: C.paper}}>
      {sa > 0 ? (
        <CameraMotionBlur samples={6} shutterAngle={sa}>
          <Scene />
        </CameraMotionBlur>
      ) : (
        <Scene />
      )}
    </AbsoluteFill>
  );
};

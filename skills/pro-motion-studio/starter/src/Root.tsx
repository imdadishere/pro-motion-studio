import React from 'react';
import {Composition} from 'remotion';
import {B, FPS} from './beats';
import {Film} from './Film';

// One timeline, several formats: the same Film recomposes itself from the frame size (never crop).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={B.total} fps={FPS} width={1920} height={1080} />
    <Composition id="FilmPortrait" component={Film} durationInFrames={B.total} fps={FPS} width={1080} height={1350} />
  </>
);

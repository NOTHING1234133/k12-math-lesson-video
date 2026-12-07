import React from 'react';
import {Composition} from 'remotion';
import {MathLesson} from './MathLesson';
import {TL} from './data';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MathLesson"
    component={MathLesson}
    durationInFrames={TL.totalFrames}
    fps={TL.fps}
    width={TL.width}
    height={TL.height}
  />
);

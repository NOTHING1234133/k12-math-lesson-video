import React from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp01, C, frameOf, segFrames, TL, type Seg} from './data';
import {Footer, ProblemCard, SkyBg, StagePanel, Subtitle, TopBar} from './parts';
import {BUBBLES, MOODS, S_Fallback, SCENES, TITLES} from './scenes';
import {CUES, SFX_VOL} from './sfx';

const findSeg = (frame: number): Seg | null => {
  let out: Seg | null = null;
  for (const s of TL.segments) {
    if (frame >= frameOf(s.start) - 2) out = s;
  }
  return out;
};

const SceneShell: React.FC<{seg: Seg; audioLen: number}> = ({seg, audioLen}) => {
  const t = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = clamp01(t / audioLen);
  const Scene = SCENES[seg.visual] ?? S_Fallback;
  const ein = spring({frame: t, fps, config: {damping: 16, mass: 0.5, stiffness: 170}});
  return (
    <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, t / 4), transform: `translateY(${(1 - ein) * 16}px)`}}>
      <StagePanel
        title={C.titles?.[seg.visual] ?? TITLES[seg.visual]}
        mood={MOODS[seg.visual] ?? 'idle'}
        bubble={C.bubbles?.[seg.visual] ?? BUBBLES[seg.visual]}
        bubbleOp={clamp01((p - 0.16) / 0.18)}
      >
        <Scene p={p} t={t} dur={audioLen} />
      </StagePanel>
    </div>
  );
};

export const MathLesson: React.FC = () => {
  const frame = useCurrentFrame();
  const segs = TL.segments;
  return (
    <AbsoluteFill style={{backgroundColor: '#FFEFD9'}}>
      <Audio src={staticFile(TL.audio)} />
      <SkyBg />
      <TopBar />
      <ProblemCard />

      {segs.map((seg, i) => {
        const from = frameOf(seg.start);
        const next = segs[i + 1];
        const to = next ? frameOf(next.start) : TL.totalFrames;
        const len = Math.max(1, to - from);
        return (
          <Sequence key={seg.id} from={from} durationInFrames={len} name={seg.id}>
            <SceneShell seg={seg} audioLen={segFrames(seg)} />
          </Sequence>
        );
      })}

      {/* 音效：按画面事件对齐（SFX=0 可整片静音音效） */}
      {process.env.SFX === '0'
        ? null
        : segs.map((seg) =>
            (CUES[seg.visual] ?? []).map((cue, i) => {
              const from = frameOf(seg.start + cue.at * seg.dur);
              if (from >= TL.totalFrames - 2) return null;
              return (
                <Sequence key={`${seg.id}-sfx-${i}`} from={from} durationInFrames={36} name={`${seg.id}-${cue.sfx}`}>
                  <Audio src={staticFile(`audio/sfx/${cue.sfx}.wav`)} volume={cue.vol ?? SFX_VOL[cue.sfx]} />
                </Sequence>
              );
            }),
          )}

      <Subtitle seg={findSeg(frame)} frame={frame} />
      <Footer frame={frame} />

      {/* 首尾淡入淡出（用暖白，不用黑，避免闪） */}
      <AbsoluteFill
        style={{
          backgroundColor: '#FFF6E4',
          opacity: Math.max(0, 1 - frame / 7) + Math.max(0, (frame - (TL.totalFrames - 12)) / 12),
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

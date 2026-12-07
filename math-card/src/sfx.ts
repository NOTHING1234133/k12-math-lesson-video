/** 音效 cue：at 是该分镜内的进度（0..1），和 scenes.tsx 里元素出现的 band 对应 */

export type SfxName = 'pop' | 'ding' | 'tick' | 'buzz' | 'sprout' | 'whoosh' | 'chime' | 'swipe' | 'pencil' | 'sparkle';

/** 默认音量：人声仍是主体，但音效要能听见（峰值大约 -7 dBFS） */
export const SFX_VOL: Record<SfxName, number> = {
  pop: 0.5,
  ding: 0.45,
  tick: 0.28,
  buzz: 0.4,
  sprout: 0.45,
  whoosh: 0.3,
  chime: 0.45,
  swipe: 0.3,
  pencil: 0.22,
  sparkle: 0.4,
};

export type Cue = {at: number; sfx: SfxName; vol?: number};

const trees = [0.02, 0.07, 0.12, 0.17, 0.22, 0.27].map((at) => ({at, sfx: 'sprout' as SfxName}));
const counts = [0.36, 0.45, 0.54, 0.63, 0.72, 0.81].map((at) => ({at, sfx: 'tick' as SfxName}));

export const CUES: Record<string, Cue[]> = {
  problem: [
    {at: 0.12, sfx: 'pop'},
    {at: 0.28, sfx: 'pop'},
    {at: 0.44, sfx: 'pop'},
  ],
  conditions: [
    {at: 0.05, sfx: 'pop'},
    {at: 0.25, sfx: 'pop'},
    {at: 0.45, sfx: 'ding'},
  ],
  wrong: [
    {at: 0.02, sfx: 'pencil'},
    {at: 0.34, sfx: 'buzz'},
    {at: 0.62, sfx: 'pop'},
  ],
  wrong2: [
    {at: 0.05, sfx: 'whoosh'},
    {at: 0.5, sfx: 'tick'},
  ],
  draw: [
    {at: 0.04, sfx: 'pencil'},
    {at: 0.52, sfx: 'ding'},
  ],
  count: [...trees, ...counts, {at: 0.62, sfx: 'sparkle'}],
  relation: [
    {at: 0.03, sfx: 'pop'},
    {at: 0.22, sfx: 'ding'},
    {at: 0.48, sfx: 'chime'},
  ],
  formula: [
    {at: 0.03, sfx: 'pencil'},
    {at: 0.28, sfx: 'pop'},
    {at: 0.58, sfx: 'chime'},
  ],
  why: [
    {at: 0.03, sfx: 'pop'},
    {at: 0.28, sfx: 'buzz'},
  ],
  variant_ask: [
    {at: 0.02, sfx: 'swipe'},
    {at: 0.28, sfx: 'whoosh'},
  ],
  variant1: [
    {at: 0.05, sfx: 'whoosh'},
    {at: 0.38, sfx: 'chime'},
  ],
  variant2: [
    {at: 0.03, sfx: 'pencil'},
    {at: 0.28, sfx: 'ding'},
    {at: 0.52, sfx: 'chime'},
  ],
  insight: [
    {at: 0.04, sfx: 'pop'},
    {at: 0.2, sfx: 'pop'},
    {at: 0.42, sfx: 'chime'},
  ],
  outro: [
    {at: 0.02, sfx: 'ding'},
    {at: 0.5, sfx: 'chime'},
  ],
};

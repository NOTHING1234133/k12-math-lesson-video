import raw from './data/timeline.json';

export type Seg = {
  id: string;
  index: number;
  visual: string;
  text: string;
  start: number;
  dur: number;
  end: number;
};

export type Condition = {k: string; v: string};

export type Marker = 'tree' | 'person' | 'wood' | 'floor';

export type Card = {v: string; u: string; k: string};

/** 题的「点—段」模型：决定画面上的数字、刻度、标记画什么 */
export type Model = {
  segs?: number;       // 段数（间隔数）
  points?: number;     // 点数（对象个数）
  step?: number;       // 每段数值，用于刻度标签
  labelStart?: number; // 刻度从几开始，默认 0（排队题要 1）
  unit?: string;       // 单位，默认「米」
  marker?: Marker;     // 点上画什么：树 / 人 / 木头 / 楼层
  segWord?: string;    // 「段路」「级台阶」
  pointWord?: string;  // 「棵」「人」
  segLabel?: string;   // 小结框左边标签
  pointLabel?: string; // 小结框右边标签
  op?: string;         // 小结中间算子，默认 +1
  cards?: Card[];      // 读题页那三张数字卡
};

export type Content = {
  gradeTag?: string;
  dayTag?: string;
  problem?: string;
  conditions?: Condition[];
  wrong?: string;
  wrongNote?: string;
  formula?: string;
  calc?: string;
  whyNote?: string;
  variantAsk?: string;
  variant1?: string;
  variant2?: string;
  insight?: string[];
  insightSub?: string;
  outro?: string[];
  brand?: string;
  /** 题模型：不填则沿用植树问题那套默认值 */
  model?: Model;
  /** 下面几个是可选的整句覆盖，不填由 model 自动拼 */
  wrongAnswer?: string;
  drawNote?: string;
  countNote?: string;
  whyCaption?: string;
  /** 板书小标题 / 气泡台词，按 visual 键覆盖 */
  titles?: Record<string, string>;
  bubbles?: Record<string, string>;
};

type Timeline = {
  slug: string;
  title: string;
  meta: Record<string, string>;
  content: Content;
  fps: number;
  width: number;
  height: number;
  audio: string;
  totalSeconds: number;
  totalFrames: number;
  segments: Seg[];
};

export const TL = raw as unknown as Timeline;
export const C: Content = TL.content ?? {};

/** 默认值 = 植树问题那条样片，保证旧题不动一个字 */
const MODEL_DEFAULT = {
  segs: 5,
  points: 6,
  step: 4,
  labelStart: 0,
  unit: '米',
  marker: 'tree' as Marker,
  segWord: '段路',
  pointWord: '棵',
  segLabel: '段数',
  pointLabel: '棵数',
  op: '+1',
  cards: [
    {v: '20', u: '米', k: '全长'},
    {v: '4', u: '米', k: '每隔'},
    {v: '?', u: '棵', k: '要求'},
  ] as Card[],
};

/** 当前这题生效的模型（script.json 的 content.model 覆盖默认值） */
export const M = {...MODEL_DEFAULT, ...(C.model ?? {})};

export const frameOf = (seconds: number) => Math.round(seconds * TL.fps);
export const segFrames = (s: Seg) => Math.max(1, Math.round(s.dur * TL.fps));

/** 0..1，超界夹紧 */
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 把 0..1 进度映射到 [from,to] 区间的局部进度 */
export const band = (p: number, from: number, to: number) =>
  clamp01((p - from) / Math.max(1e-6, to - from));

export const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);

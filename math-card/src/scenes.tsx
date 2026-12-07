import React from 'react';
import {C, M, band, clamp01, easeOut} from './data';
import {Panel} from './parts';
import {Burst} from './mascot';
import {CircleLine, NumberLine} from './numberline';
import {COL, FONT_CUTE, FONT_DISPLAY, FONT_POP} from './theme';
import type {Mood} from './mascot';

export type SceneProps = {p: number; t: number; dur: number};

const Caption: React.FC<{children: React.ReactNode; op?: number; style?: React.CSSProperties}> = ({children, op = 1, style}) => (
  <div
    style={{
      fontFamily: FONT_CUTE,
      fontSize: 31,
      fontWeight: 700,
      lineHeight: 1.45,
      color: COL.ink,
      opacity: op,
      textAlign: 'center',
      ...style,
    }}
  >
    {children}
  </div>
);

const pop = (a: number) => ({opacity: a, transform: `translateY(${(1 - a) * 22}px) scale(${0.82 + 0.18 * a})`});

/* ---------- s01 读题 ---------- */
const CARD_BG = [COL.blueSoft, COL.yellowSoft, COL.greenSoft];

export const S_Problem: React.FC<SceneProps> = ({p}) => {
  const items = (M.cards ?? [])
    .slice(0, 3)
    .map((c, i) => ({v: c.v, u: c.u, k: c.k, bg: CARD_BG[i % CARD_BG.length]}));
  return (
    <div style={{display: 'flex', gap: 22, alignItems: 'flex-end'}}>
      {items.map((it, i) => {
        const a = easeOut(band(p, 0.12 + i * 0.16, 0.3 + i * 0.16));
        return (
          <div key={i} style={{...pop(a), width: 268, textAlign: 'center'}}>
            <div
              style={{
                background: it.bg,
                border: `4px solid ${COL.ink}`,
                borderRadius: 26,
                boxShadow: '6px 6px 0 rgba(58,51,80,0.14)',
                padding: '20px 8px 16px',
              }}
            >
              <div style={{fontFamily: FONT_POP, fontSize: 92, lineHeight: 1, fontWeight: 700, color: COL.ink}}>{it.v}</div>
              <div style={{fontFamily: FONT_CUTE, fontSize: 34, fontWeight: 700, color: COL.ink, marginTop: 6}}>{it.u}</div>
            </div>
            <div
              style={{
                display: 'inline-block',
                marginTop: 14,
                background: '#FFFFFF',
                border: `3px solid ${COL.ink}`,
                borderRadius: 999,
                padding: '4px 18px',
                fontFamily: FONT_CUTE,
                fontSize: 25,
                fontWeight: 700,
                color: COL.ink,
              }}
            >
              {it.k}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- s02 拆条件 ---------- */
export const S_Conditions: React.FC<SceneProps> = ({p}) => {
  const list = C.conditions ?? [];
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 22, width: 830}}>
      {list.map((c, i) => {
        const a = easeOut(band(p, 0.05 + i * 0.2, 0.22 + i * 0.2));
        const last = i === list.length - 1;
        return (
          <div key={i} style={{...pop(a), display: 'flex', alignItems: 'center', gap: 18}}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                background: last ? COL.orange : COL.blue,
                border: `3.5px solid ${COL.ink}`,
                color: '#FFFFFF',
                fontFamily: FONT_POP,
                fontSize: 30,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '3px 3px 0 rgba(58,51,80,0.14)',
              }}
            >
              {i + 1}
            </div>
            <Panel tone={last ? 'warn' : 'paper'} style={{flex: 1, padding: '16px 26px'}}>
              <div style={{fontFamily: FONT_POP, fontSize: 42, fontWeight: 700, color: COL.ink}}>{c.k}</div>
              <div style={{fontFamily: FONT_CUTE, fontSize: 24, fontWeight: 700, color: last ? COL.red : COL.inkSoft, marginTop: 4}}>
                {c.v}
              </div>
            </Panel>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- s03 先算一遍 ---------- */
export const S_Wrong: React.FC<SceneProps> = ({p}) => {
  const a1 = easeOut(band(p, 0.02, 0.22));
  const a2 = easeOut(band(p, 0.34, 0.56));
  const a3 = easeOut(band(p, 0.62, 0.86));
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26}}>
      <div style={pop(a1)}>
        <div style={{fontFamily: FONT_POP, fontSize: 116, lineHeight: 1.15, fontWeight: 700, color: COL.ink}}>{C.wrong ?? ''}</div>
      </div>
      <div style={{...pop(a2), position: 'relative'}}>
        <div
          style={{
            background: COL.yellow,
            border: `4px solid ${COL.ink}`,
            borderRadius: 22,
            padding: '10px 34px',
            fontFamily: FONT_POP,
            fontSize: 62,
            fontWeight: 700,
            color: COL.ink,
            transform: 'rotate(-3deg)',
            boxShadow: '6px 6px 0 rgba(58,51,80,0.16)',
          }}
        >
          {C.wrongAnswer ?? `${M.segs} ${M.pointWord}？`}
        </div>
      </div>
      <div style={pop(a3)}>
        <Panel tone="warn" style={{padding: '14px 30px'}}>
          <div style={{fontFamily: FONT_CUTE, fontSize: 29, fontWeight: 700, color: COL.red}}>{C.wrongNote ?? ''}</div>
        </Panel>
      </div>
    </div>
  );
};

/* ---------- s04 只有 5 段 ---------- */
export const S_Wrong2: React.FC<SceneProps> = ({p}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
    <NumberLine lineP={1} meterP={1} crop="road" showSegments segP={clamp01(band(p, 0.05, 0.6))} />
    <Caption op={easeOut(band(p, 0.5, 0.8))} style={{fontSize: 38}}>
      这样数出来，只有 <span style={{fontFamily: FONT_POP, color: COL.orangeDeep, fontSize: 44, fontWeight: 700}}>{M.segs}</span> {M.segWord}
    </Caption>
  </div>
);

/* ---------- s05 画线段 ---------- */
export const S_Draw: React.FC<SceneProps> = ({p}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
    <NumberLine
      lineP={clamp01(band(p, 0.04, 0.7))}
      meterP={band(p, 0.52, 0.95)}
      pointP={M.marker === 'tree' ? 0 : clamp01(band(p, 0.3, 0.85))}
    />
    <Caption op={easeOut(band(p, 0.5, 0.8))} style={{fontSize: 33}}>
      {C.drawNote ?? `这条路画出来，每 ${M.step}${M.unit}标一个点`}
    </Caption>
  </div>
);

/* ---------- s06 数点 ---------- */
export const S_Count: React.FC<SceneProps> = ({p}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, position: 'relative'}}>
    <Burst p={band(p, 0.62, 0.95)} cx={456} cy={130} n={7} r={170} />
    <NumberLine lineP={1} meterP={1} points={M.points} pointP={clamp01(band(p, 0.02, 0.34))} showNumbers numP={clamp01(band(p, 0.36, 0.9))} />
    <Caption op={easeOut(band(p, 0.6, 0.9))} style={{fontSize: 36}}>
      {C.countNote ?? (
        <>
          一共{' '}
          <span style={{fontFamily: FONT_POP, color: COL.orangeDeep, fontSize: 46, fontWeight: 700}}>{M.points}</span>{' '}
          个点，就是 {M.points} {M.pointWord}
        </>
      )}
    </Caption>
  </div>
);

/* ---------- s07 段数 vs 棵数 ---------- */
export const S_Relation: React.FC<SceneProps> = ({p}) => {
  const a1 = easeOut(band(p, 0.03, 0.24));
  const a2 = easeOut(band(p, 0.22, 0.44));
  const a3 = easeOut(band(p, 0.48, 0.76));
  const box = (label: string, big: string, tone: 'blue' | 'good', a: number) => (
    <div style={{...pop(a), flex: 1}}>
      <Panel tone={tone} style={{padding: '18px 10px', textAlign: 'center'}}>
        <div style={{fontFamily: FONT_CUTE, fontSize: 26, fontWeight: 700, color: COL.inkSoft}}>{label}</div>
        <div style={{fontFamily: FONT_POP, fontSize: 104, lineHeight: 1.1, fontWeight: 700, color: COL.ink}}>{big}</div>
      </Panel>
    </div>
  );
  return (
    <div style={{width: 840, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, width: '100%'}}>
        {box(M.segLabel, String(M.segs), 'blue', a1)}
        <div
          style={{
            ...pop(a2),
            fontFamily: FONT_POP,
            fontSize: 46,
            fontWeight: 700,
            color: '#FFFFFF',
            background: COL.orange,
            border: `4px solid ${COL.ink}`,
            borderRadius: 999,
            padding: '2px 18px',
            marginTop: 24,
          }}
        >
          {M.op}
        </div>
        {box(M.pointLabel, String(M.points), 'good', a2)}
      </div>
      <div style={pop(a3)}>
        <div
          style={{
            display: 'inline-block',
            background: COL.yellow,
            border: `4px solid ${COL.ink}`,
            borderRadius: 20,
            padding: '8px 28px',
            fontFamily: FONT_POP,
            fontSize: 52,
            fontWeight: 700,
            color: COL.ink,
            boxShadow: '6px 6px 0 rgba(58,51,80,0.14)',
          }}
        >
          {M.segLabel} {M.op} = {M.pointLabel}
        </div>
      </div>
    </div>
  );
};

/* ---------- s08 公式 ---------- */
export const S_Formula: React.FC<SceneProps> = ({p}) => {
  const a1 = easeOut(band(p, 0.03, 0.22));
  const a2 = easeOut(band(p, 0.28, 0.5));
  const a3 = easeOut(band(p, 0.58, 0.86));
  return (
    <div style={{width: 860, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, position: 'relative'}}>
      <div style={pop(a1)}>
        <Panel tone="good" style={{padding: '20px 40px'}}>
          <div style={{fontFamily: FONT_POP, fontSize: 74, fontWeight: 700, color: COL.ink, whiteSpace: 'nowrap'}}>{C.formula ?? ''}</div>
        </Panel>
      </div>
      <div style={{...pop(a2), fontFamily: FONT_CUTE, fontSize: 28, fontWeight: 700, color: COL.inkSoft}}>套进这道题</div>
      <div style={pop(a3)}>
        <div style={{fontFamily: FONT_POP, fontSize: 72, fontWeight: 700, color: COL.orangeDeep, whiteSpace: 'nowrap'}}>{C.calc ?? ''}</div>
      </div>
    </div>
  );
};

/* ---------- s09 为什么错 ---------- */
export const S_Why: React.FC<SceneProps> = ({p}) => {
  const a1 = easeOut(band(p, 0.03, 0.24));
  const a2 = easeOut(band(p, 0.28, 0.6));
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
      <div style={pop(a1)}>
        <Panel tone="warn" style={{padding: '16px 30px'}}>
          <div style={{fontFamily: FONT_CUTE, fontSize: 32, fontWeight: 700, color: COL.red, textAlign: 'center'}}>{C.whyNote ?? ''}</div>
        </Panel>
      </div>
      <div style={{opacity: a2, transform: 'scale(0.8)', transformOrigin: '50% 20%', height: 300}}>
        <NumberLine lineP={1} meterP={1} points={M.points} pointP={1} startP={a2} />
      </div>
      <Caption op={a2} style={{fontSize: 31, marginTop: -16}}>
        {C.whyCaption ?? '起点这一棵，也是种了树的'}
      </Caption>
    </div>
  );
};

/* ---------- s10 变式提问 ---------- */
export const S_VariantAsk: React.FC<SceneProps> = ({p}) => {
  const a1 = easeOut(band(p, 0.02, 0.22));
  const a2 = easeOut(band(p, 0.28, 0.64));
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16}}>
      <div style={pop(a1)}>
        <div
          style={{
            background: COL.pink,
            border: `4px solid ${COL.ink}`,
            borderRadius: 24,
            padding: '10px 34px',
            fontFamily: FONT_DISPLAY,
            fontSize: 56,
            color: '#FFFFFF',
            textShadow: '2px 2px 0 rgba(58,51,80,0.35)',
            transform: 'rotate(-1.5deg)',
            boxShadow: '6px 6px 0 rgba(58,51,80,0.16)',
          }}
        >
          {C.variantAsk ?? ''}
        </div>
      </div>
      <div style={{opacity: a2, transform: 'scale(0.8)', transformOrigin: '50% 20%', height: 200}}>
        <NumberLine lineP={1} meterP={1} crop="road" showSegments segP={1} dim />
      </div>
      <Caption op={a2} style={{fontSize: 30, marginTop: -12}}>
        条件只改一个字，做法就不一样
      </Caption>
    </div>
  );
};

/* ---------- s11 两端都不种 ---------- */
export const S_Variant1: React.FC<SceneProps> = ({p}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
    <NumberLine lineP={1} meterP={1} crop="road" removeP={easeOut(band(p, 0.05, 0.4))} />
    <div style={{opacity: easeOut(band(p, 0.38, 0.68)), marginTop: 4}}>
      <div style={{fontFamily: FONT_POP, fontSize: 88, fontWeight: 700, color: COL.orangeDeep}}>{C.variant1 ?? ''}</div>
    </div>
    <Caption op={easeOut(band(p, 0.64, 0.94))} style={{fontSize: 30}}>
      起点、终点都不种，段数要减 1
    </Caption>
  </div>
);

/* ---------- s12 围成圆形 ---------- */
export const S_Variant2: React.FC<SceneProps> = ({p}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, marginTop: -20}}>
    <CircleLine stepP={clamp01(band(p, 0.03, 0.42))} dotP={clamp01(band(p, 0.28, 0.7))} />
    <div style={{opacity: easeOut(band(p, 0.52, 0.82)), marginTop: -34}}>
      <div style={{fontFamily: FONT_POP, fontSize: 72, fontWeight: 700, color: COL.orangeDeep}}>{C.variant2 ?? ''}</div>
    </div>
    <Caption op={easeOut(band(p, 0.68, 0.96))} style={{fontSize: 29, marginTop: 4}}>
      没有多出来的起点，{M.segLabel}就是{M.pointLabel}
    </Caption>
  </div>
);

/* ---------- s13 小结 ---------- */
export const S_Insight: React.FC<SceneProps> = ({p}) => {
  const lines = C.insight ?? [];
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20}}>
      {lines.map((line, i) => {
        const a = easeOut(band(p, 0.04 + i * 0.16, 0.26 + i * 0.16));
        return (
          <div key={i} style={pop(a)}>
            <div style={{fontFamily: FONT_DISPLAY, fontSize: 80, lineHeight: 1.25, color: i === 1 ? COL.orangeDeep : COL.ink}}>{line}</div>
          </div>
        );
      })}
      <div style={{opacity: easeOut(band(p, 0.42, 0.72)), marginTop: 8}}>
        <Panel tone="blue" style={{padding: '16px 30px', maxWidth: 800}}>
          <div style={{fontFamily: FONT_CUTE, fontSize: 29, fontWeight: 700, lineHeight: 1.5, color: COL.ink, textAlign: 'center'}}>
            {C.insightSub ?? ''}
          </div>
        </Panel>
      </div>
    </div>
  );
};

/* ---------- s14 收尾 ---------- */
export const S_Outro: React.FC<SceneProps> = ({p}) => {
  const lines = C.outro ?? [];
  const a3 = easeOut(band(p, 0.5, 0.8));
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
      {lines.map((line, i) => {
        const a = easeOut(band(p, 0.02 + i * 0.16, 0.24 + i * 0.16));
        return (
          <div key={i} style={pop(a)}>
            <div style={{fontFamily: FONT_CUTE, fontSize: 46, fontWeight: 700, color: COL.ink, textAlign: 'center'}}>{line}</div>
          </div>
        );
      })}
      <div style={{...pop(a3), marginTop: 14}}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 30px',
            borderRadius: 999,
            background: COL.green,
            border: `4px solid ${COL.ink}`,
            boxShadow: '6px 6px 0 rgba(58,51,80,0.14)',
            fontFamily: FONT_DISPLAY,
            fontSize: 34,
            color: '#FFFFFF',
            textShadow: '2px 2px 0 rgba(58,51,80,0.3)',
          }}
        >
          明天见！
        </div>
      </div>
    </div>
  );
};

export const MOODS: Record<string, Mood> = {
  problem: 'think',
  conditions: 'idle',
  wrong: 'surprise',
  wrong2: 'think',
  draw: 'idle',
  count: 'cheer',
  relation: 'happy',
  formula: 'cheer',
  why: 'surprise',
  variant_ask: 'think',
  variant1: 'idle',
  variant2: 'happy',
  insight: 'happy',
  outro: 'cheer',
};

export const BUBBLES: Record<string, string> = {
  wrong: '真的吗？',
  count: '6 棵！',
  why: '漏了起点！',
  variant_ask: '只改一个字',
  formula: '记住它',
};

/** 每个分镜的板书小标题 */
export const TITLES: Record<string, string> = {
  problem: '读题',
  conditions: '拆条件',
  wrong: '先算一遍',
  wrong2: '画一画',
  draw: '画出这条路',
  count: '数一数',
  relation: '段数和棵数',
  formula: '记住这个式子',
  why: '为什么容易错',
  variant_ask: '改一个字',
  variant1: '变式一 · 两端都不种',
  variant2: '变式二 · 围成圆形',
  insight: '小结',
  outro: '今天就到这里',
};

export const SCENES: Record<string, React.FC<SceneProps>> = {
  problem: S_Problem,
  conditions: S_Conditions,
  wrong: S_Wrong,
  wrong2: S_Wrong2,
  draw: S_Draw,
  count: S_Count,
  relation: S_Relation,
  formula: S_Formula,
  why: S_Why,
  variant_ask: S_VariantAsk,
  variant1: S_Variant1,
  variant2: S_Variant2,
  insight: S_Insight,
  outro: S_Outro,
};

/** 兜底 */
export const S_Fallback: React.FC<SceneProps> = () => null;

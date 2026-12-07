import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, clamp01, frameOf, TL, type Seg} from './data';
import {COL, FONT_CUTE, FONT_DISPLAY, FONT_POP, PANEL, PAD, W, cardBorder, shadow} from './theme';
import {Bubble, Mascot, type Mood} from './mascot';

/** 天空背景：渐变 + 云 + 飘着的数学符号 + 太阳 */
export const SkyBg: React.FC = () => (
  <AbsoluteFill>
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#B9E6FF 0%,#DFF3FF 32%,#FFF6E4 72%,#FFEAD2 100%)'}} />
    {/* 太阳 */}
    <AbsoluteFill style={{background: 'radial-gradient(320px 320px at 88% 8%, rgba(255,229,140,0.95) 0%, rgba(255,229,140,0.35) 45%, rgba(255,229,140,0) 70%)'}} />
    {/* 云 */}
    {[
      {x: 40, y: 210, s: 1.0, o: 0.9},
      {x: 620, y: 150, s: 0.75, o: 0.75},
      {x: 760, y: 640, s: 0.6, o: 0.5},
      {x: 20, y: 900, s: 0.55, o: 0.45},
      {x: 700, y: 1180, s: 0.7, o: 0.38},
    ].map((c, i) => (
      <div key={i} style={{position: 'absolute', left: c.x, top: c.y, opacity: c.o, transform: `scale(${c.s})`}}>
        <div style={{position: 'absolute', width: 120, height: 120, borderRadius: 60, background: '#FFFFFF'}} />
        <div style={{position: 'absolute', left: 76, top: -26, width: 150, height: 150, borderRadius: 75, background: '#FFFFFF'}} />
        <div style={{position: 'absolute', left: 176, top: 12, width: 106, height: 106, borderRadius: 53, background: '#FFFFFF'}} />
      </div>
    ))}
    {/* 飘着的数学符号 */}
    {[
      {t: '+', x: 120, y: 430, s: 74, r: -12, o: 0.1},
      {t: '÷', x: 880, y: 380, s: 66, r: 10, o: 0.09},
      {t: '×', x: 60, y: 1240, s: 70, r: 8, o: 0.08},
      {t: '=', x: 900, y: 1300, s: 68, r: -6, o: 0.09},
      {t: '?', x: 820, y: 830, s: 62, r: 12, o: 0.07},
    ].map((s, i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: s.x,
          top: s.y,
          fontFamily: FONT_POP,
          fontSize: s.s,
          color: COL.ink,
          opacity: s.o,
          transform: `rotate(${s.r}deg)`,
        }}
      >
        {s.t}
      </div>
    ))}
  </AbsoluteFill>
);

/** 用 · 分隔的标签：拆成小圆点，避免圆体把「·」渲染成大黑点 */
export const DotSep: React.FC<{text: string; dot?: string; gap?: number}> = ({text, dot = COL.orange, gap = 11}) => {
  const parts = text.split('·');
  return (
    <>
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 ? (
            <span
              style={{
                display: 'inline-block',
                width: 7,
                height: 7,
                borderRadius: 4,
                background: dot,
                margin: `0 ${gap}px`,
                verticalAlign: 'middle',
              }}
            />
          ) : null}
          <span>{p.trim()}</span>
        </React.Fragment>
      ))}
    </>
  );
};

export const TopBar: React.FC = () => (
  <div style={{position: 'absolute', left: PAD, top: 58, width: W - PAD * 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 22px',
        borderRadius: 999,
        background: '#FFFFFF',
        border: `3.5px solid ${COL.ink}`,
        boxShadow: '4px 4px 0 rgba(58,51,80,0.16)',
        fontFamily: FONT_CUTE,
        fontSize: 27,
        fontWeight: 700,
        color: COL.ink,
      }}
    >
      <div style={{width: 12, height: 12, borderRadius: 6, background: COL.green, border: `2.5px solid ${COL.ink}`}} />
      <DotSep text={C.gradeTag ?? '数学'} />
    </div>
    <div
      style={{
        fontFamily: FONT_CUTE,
        fontSize: 25,
        fontWeight: 700,
        color: COL.ink,
        opacity: 0.75,
        background: 'rgba(255,255,255,0.75)',
        border: `3px solid ${COL.ink}`,
        borderRadius: 999,
        padding: '7px 20px',
        boxShadow: '3px 3px 0 rgba(58,51,80,0.12)',
      }}
    >
        <DotSep text={C.dayTag ?? ''} dot={COL.blue} gap={9} />
    </div>
  </div>
);

/** 题面卡：白纸 + 胶带 + 粗描边 */
export const ProblemCard: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const start = frameOf(TL.segments[0]?.start ?? 0);
  const s = spring({frame: frame - start, fps, config: {damping: 13, mass: 0.6, stiffness: 120}});
  if (frame < start - 2) return null;
  const raw = C.problem ?? '';
  const parts = raw.match(/[^，。？！]+[，。？！]?/g) ?? [raw];
  let lines = parts.map((x) => x.trim()).filter(Boolean);
  while (lines.length > 3) {
    let idx = 0;
    for (let i = 0; i < lines.length - 1; i++) {
      if (lines[i].length + lines[i + 1].length < lines[idx].length + lines[idx + 1].length) idx = i;
    }
    lines = [...lines.slice(0, idx), lines[idx] + lines[idx + 1], ...lines.slice(idx + 2)];
  }
  return (
    <div
      style={{
        position: 'absolute',
        left: PAD,
        top: 152,
        width: W - PAD * 2,
        padding: '28px 38px 30px 38px',
        borderRadius: 28,
        background: COL.paper,
        border: cardBorder,
        boxShadow: shadow(10, 0.16),
        opacity: Math.min(1, s * 1.2),
        transform: `translateY(${(1 - s) * -30}px) scale(${0.96 + 0.04 * s})`,
      }}
    >
      {/* 胶带 */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: -18,
          width: 190,
          height: 38,
          marginLeft: -95,
          background: 'rgba(255,209,102,0.8)',
          border: '2.5px dashed rgba(58,51,80,0.25)',
          borderRadius: 6,
          transform: 'rotate(-2.5deg)',
        }}
      />
      <div
        style={{
          display: 'inline-block',
          background: COL.orange,
          color: '#FFFFFF',
          border: `3px solid ${COL.ink}`,
          borderRadius: 12,
          padding: '3px 16px',
          fontFamily: FONT_DISPLAY,
          fontSize: 24,
          letterSpacing: 3,
          marginBottom: 14,
        }}
      >
        题目
      </div>
      {lines.map((line, i) => (
        <div key={i} style={{fontFamily: FONT_CUTE, fontSize: 44, lineHeight: 1.6, fontWeight: 700, color: COL.ink}}>
          {line}
        </div>
      ))}
    </div>
  );
};

const NUM_RE = /(\d+(?:\.\d+)?|÷|×|=|\+|-|＋|－)/g;
const IS_NUM = /^(\d+(?:\.\d+)?|÷|×|=|\+|-|＋|－)$/;

/** 字幕：白药丸 + 深色字，数字用橙色琥珀体 */
export const Subtitle: React.FC<{seg: Seg | null; frame: number}> = ({seg, frame}) => {
  if (!seg) return null;
  const {fps} = useVideoConfig();
  const f0 = frameOf(seg.start);
  const f1 = f0 + Math.round(seg.dur * fps);
  const cin = clamp01((frame - f0 + 2) / 8);
  const cout = clamp01((f1 + 8 - frame) / 8);
  const op = Math.min(cin, cout);
  if (op <= 0.01) return null;
  return (
    <div style={{position: 'absolute', left: PAD, top: 1438, width: W - PAD * 2, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          background: 'rgba(255,255,255,0.94)',
          border: `3.5px solid ${COL.ink}`,
          borderRadius: 26,
          padding: '16px 30px',
          boxShadow: '5px 5px 0 rgba(58,51,80,0.14)',
          opacity: op,
          transform: `translateY(${(1 - Math.min(cin, cout)) * 10}px)`,
          maxWidth: 940,
        }}
      >
        <div
          style={{
            fontFamily: FONT_CUTE,
            fontSize: 34,
            lineHeight: 1.5,
            fontWeight: 700,
            color: COL.ink,
            textAlign: 'center',
            textWrap: 'balance',
          }}
        >
          {seg.text.split(NUM_RE).filter((x) => x.length > 0).map((tok, i) =>
            IS_NUM.test(tok) ? (
              <span key={i} style={{fontFamily: FONT_POP, color: COL.orangeDeep, fontSize: 36}}>
                {tok}
              </span>
            ) : (
              <span key={i}>{tok}</span>
            ),
          )}
        </div>
      </div>
    </div>
  );
};

export const Footer: React.FC<{frame: number}> = ({frame}) => {
  const p = clamp01(frame / Math.max(1, TL.totalFrames));
  const trackW = W - PAD * 2 - 60;
  return (
    <>
      <div style={{position: 'absolute', left: PAD, top: 1690, fontFamily: FONT_CUTE, fontSize: 22, fontWeight: 700, letterSpacing: 2, color: 'rgba(58,51,80,0.45)'}}>
        <DotSep text={C.brand ?? ''} dot="rgba(58,51,80,0.35)" gap={8} />
      </div>
      <div style={{position: 'absolute', left: PAD, top: 1738, width: trackW, height: 12, background: 'rgba(255,255,255,0.85)', border: `3px solid ${COL.ink}`, borderRadius: 8}}>
        <div style={{width: `${Math.max(2, p * 100)}%`, height: '100%', background: COL.yellow, borderRadius: 4}} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: PAD + trackW * p - 13,
          top: 1729,
          width: 26,
          height: 26,
          background: COL.orange,
          border: `3px solid ${COL.ink}`,
          borderRadius: 13,
        }}
      />
    </>
  );
};

/** 卡通面板 */
export const Panel: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  op?: number;
  tone?: 'paper' | 'good' | 'warn' | 'pop' | 'blue';
}> = ({children, style, op = 1, tone = 'paper'}) => {
  const bg =
    tone === 'good' ? COL.greenSoft : tone === 'warn' ? COL.redSoft : tone === 'pop' ? COL.yellowSoft : tone === 'blue' ? COL.blueSoft : '#FFFFFF';
  return (
    <div
      style={{
        background: bg,
        border: `4px solid ${COL.ink}`,
        borderRadius: 24,
        boxShadow: '6px 6px 0 rgba(58,51,80,0.14)',
        opacity: op,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** 讲台面板：标题签 + 小讲解员 + 内容区 */
export const StagePanel: React.FC<{
  children: React.ReactNode;
  title?: string;
  mood?: Mood;
  bubble?: string;
  bubbleOp?: number;
}> = ({children, title, mood = 'idle', bubble, bubbleOp = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: PANEL.left,
      top: PANEL.top,
      width: PANEL.width,
      height: PANEL.height,
      background: COL.panel,
      backgroundImage:
        'linear-gradient(rgba(58,51,80,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(58,51,80,0.045) 1px, transparent 1px)',
      backgroundSize: '56px 56px',
      backgroundPosition: '24px 46px',
      border: cardBorder,
      borderRadius: 34,
      boxShadow: shadow(10, 0.15),
    }}
  >
    {/* 标题签 */}
    {title ? (
      <div
        style={{
          position: 'absolute',
          left: 26,
          top: -22,
          background: COL.yellow,
          border: `3.5px solid ${COL.ink}`,
          borderRadius: 16,
          padding: '7px 22px',
          fontFamily: FONT_CUTE,
          fontSize: 27,
          fontWeight: 700,
          color: COL.ink,
          boxShadow: '4px 4px 0 rgba(58,51,80,0.14)',
          transform: 'rotate(-1.2deg)',
        }}
      >
        {title}
      </div>
    ) : null}

    {/* 小讲解员 + 气泡 */}
    <div style={{position: 'absolute', right: 18, top: -34, display: 'flex', alignItems: 'flex-end', gap: 8}}>
      {bubble ? (
        <Bubble op={bubbleOp} style={{marginBottom: 52}}>
          {bubble}
        </Bubble>
      ) : null}
      <Mascot mood={mood} size={92} />
    </div>

    <div
      style={{
        position: 'absolute',
        left: 24,
        right: 24,
        top: 46,
        bottom: 20,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </div>
  </div>
);

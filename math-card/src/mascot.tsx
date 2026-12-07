import React from 'react';
import {COL, FONT_CUTE} from './theme';

export type Mood = 'idle' | 'think' | 'surprise' | 'happy' | 'cheer';

/** 小讲解员（纯 SVG 画的圆脸小人，靠表情变化撑气氛） */
export const Mascot: React.FC<{mood?: Mood; size?: number; style?: React.CSSProperties}> = ({mood = 'idle', size = 96, style}) => {
  const big = mood === 'surprise';
  const closed = mood === 'happy' || mood === 'cheer';
  const eyeR = big ? 7.4 : 5.6;
  const ink = COL.ink;
  const sw = 4;

  return (
    <svg width={size} height={size * 1.14} viewBox="0 0 120 140" style={style}>
      {/* 身体 */}
      <rect x={26} y={88} width={68} height={46} rx={20} fill={COL.blue} stroke={ink} strokeWidth={sw} />
      <path d="M60 88 l-9 12 9 8 9-8z" fill="#FFFFFF" stroke={ink} strokeWidth={3} strokeLinejoin="round" />
      {/* 手臂 */}
      {mood === 'cheer' ? (
        <>
          <rect x={6} y={78} width={20} height={12} rx={6} fill={COL.skin} stroke={ink} strokeWidth={3.6} transform="rotate(-38 16 84)" />
          <rect x={94} y={78} width={20} height={12} rx={6} fill={COL.skin} stroke={ink} strokeWidth={3.6} transform="rotate(38 104 84)" />
        </>
      ) : (
        <>
          <rect x={10} y={98} width={18} height={11} rx={5.5} fill={COL.skin} stroke={ink} strokeWidth={3.4} />
          <rect x={92} y={98} width={18} height={11} rx={5.5} fill={COL.skin} stroke={ink} strokeWidth={3.4} />
        </>
      )}
      {/* 头 */}
      <circle cx={60} cy={56} r={42} fill={COL.skin} stroke={ink} strokeWidth={sw} />
      {/* 头发（锅盖头） */}
      <path d="M19 52 A41 41 0 0 1 101 52 Q60 28 19 52 Z" fill={COL.hair} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={38} cy={30} r={6} fill={COL.hair} stroke={ink} strokeWidth={2.4} />
      {/* 眼睛 */}
      {closed ? (
        <>
          <path d="M38 58 q7 -8 14 0" fill="none" stroke={ink} strokeWidth={4.4} strokeLinecap="round" />
          <path d="M68 58 q7 -8 14 0" fill="none" stroke={ink} strokeWidth={4.4} strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={45} cy={58} r={eyeR} fill={ink} />
          <circle cx={75} cy={58} r={eyeR} fill={ink} />
          <circle cx={47} cy={55.5} r={big ? 2.6 : 2} fill="#FFFFFF" />
          <circle cx={77} cy={55.5} r={big ? 2.6 : 2} fill="#FFFFFF" />
        </>
      )}
      {/* 腮红 */}
      <ellipse cx={30} cy={72} rx={8} ry={5.5} fill={COL.pink} opacity={mood === 'happy' || mood === 'cheer' ? 0.65 : 0.4} />
      <ellipse cx={90} cy={72} rx={8} ry={5.5} fill={COL.pink} opacity={mood === 'happy' || mood === 'cheer' ? 0.65 : 0.4} />
      {/* 嘴 */}
      {mood === 'surprise' ? (
        <ellipse cx={60} cy={76} rx={7} ry={8.5} fill="#C0392B" stroke={ink} strokeWidth={3} />
      ) : mood === 'think' ? (
        <path d="M52 78 q8 3 16 0" fill="none" stroke={ink} strokeWidth={3.6} strokeLinecap="round" />
      ) : mood === 'cheer' ? (
        <path d="M48 74 q12 12 24 0" fill="none" stroke={ink} strokeWidth={3.8} strokeLinecap="round" />
      ) : (
        <path d="M51 74 q9 9 18 0" fill="none" stroke={ink} strokeWidth={3.6} strokeLinecap="round" />
      )}
    </svg>
  );
};

/** 对话气泡 */
export const Bubble: React.FC<{children: React.ReactNode; op?: number; style?: React.CSSProperties; tail?: 'left' | 'right'}> = ({
  children,
  op = 1,
  style,
  tail = 'right',
}) => (
  <div style={{position: 'relative', opacity: op, ...style}}>
    <div
      style={{
        background: '#FFFFFF',
        border: `3.5px solid ${COL.ink}`,
        borderRadius: 20,
        padding: '10px 20px',
        fontFamily: FONT_CUTE,
        fontSize: 27,
        fontWeight: 700,
        color: COL.ink,
        whiteSpace: 'nowrap',
        boxShadow: '4px 4px 0 rgba(58,51,80,0.14)',
      }}
    >
      {children}
    </div>
    <div
      style={{
        position: 'absolute',
        bottom: -13,
        [tail]: 26,
        width: 0,
        height: 0,
        borderLeft: '10px solid transparent',
        borderRight: '10px solid transparent',
        borderTop: `14px solid ${COL.ink}`,
      } as React.CSSProperties}
    />
  </div>
);

/** 四角星火花 */
export const Star: React.FC<{size?: number; color?: string; op?: number; rot?: number; style?: React.CSSProperties}> = ({
  size = 22,
  color = COL.yellow,
  op = 1,
  rot = 0,
  style,
}) => {
  const s = size;
  return (
    <svg width={s * 2} height={s * 2} viewBox={`${-s} ${-s} ${s * 2} ${s * 2}`} style={{opacity: op, transform: `rotate(${rot}deg)`, ...style}}>
      <path
        d={`M 0 ${-s} Q ${s * 0.18} ${-s * 0.18} ${s} 0 Q ${s * 0.18} ${s * 0.18} 0 ${s} Q ${-s * 0.18} ${s * 0.18} ${-s} 0 Q ${-s * 0.18} ${-s * 0.18} 0 ${-s} Z`}
        fill={color}
        stroke={COL.ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** 一圈爆开的火花（用于答案揭晓） */
export const Burst: React.FC<{p: number; cx?: number; cy?: number; n?: number; r?: number; color?: string}> = ({
  p,
  cx = 0,
  cy = 0,
  n = 8,
  r = 150,
  color = COL.yellow,
}) => {
  if (p <= 0.02) return null;
  const e = 1 - Math.pow(1 - Math.min(1, p), 3);
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const a = (360 / n) * i + 12;
        const rad = (a * Math.PI) / 180;
        const dist = r * (0.55 + 0.45 * e);
        const local = Math.max(0, Math.min(1, p * 1.6 - i * 0.06));
        return (
          <div key={i} style={{position: 'absolute', left: cx + Math.cos(rad) * dist, top: cy + Math.sin(rad) * dist}}>
            <Star size={16 + 10 * local} color={color} op={local} rot={a} />
          </div>
        );
      })}
    </>
  );
};

import React from 'react';
import {M, clamp01, type Marker} from './data';
import {COL, FONT_CUTE, FONT_NUM} from './theme';

const X0 = 40;
const X1 = 860;
const YR = 210; // 基线

export type NLProps = {
  /** 段数（不填取题模型） */
  count?: number;
  /** 每段数值，用于刻度标签 */
  step?: number;
  labelStart?: number;
  unit?: string;
  /** 点上画什么 */
  marker?: Marker;
  lineP?: number;
  meterP?: number;
  /** 画几个点 */
  points?: number;
  pointP?: number;
  segP?: number;
  showSegments?: boolean;
  numP?: number;
  showNumbers?: boolean;
  removeP?: number;
  startP?: number;
  dim?: boolean;
  width?: number;
  /** trees：带上方标记；road：只要路面 */
  crop?: 'trees' | 'road';
};

/* ---------- 标记图形（基部都在原点、向上生长） ---------- */

const TreeShape: React.FC = () => (
  <>
    <rect x={-7} y={-46} width={14} height={48} rx={6} fill={COL.trunk} stroke={COL.ink} strokeWidth={3} />
    <circle cx={0} cy={-84} r={30} fill={COL.green} stroke={COL.greenDeep} strokeWidth={3.5} />
    <circle cx={-25} cy={-68} r={22} fill={COL.green} stroke={COL.greenDeep} strokeWidth={3.5} />
    <circle cx={25} cy={-68} r={22} fill={COL.green} stroke={COL.greenDeep} strokeWidth={3.5} />
    <circle cx={-9} cy={-94} r={8} fill="#FFFFFF" opacity={0.55} />
    <circle cx={16} cy={-76} r={5.5} fill={COL.red} opacity={0.85} />
  </>
);

/** 排队的小朋友：圆头 + 身体 */
const PersonShape: React.FC = () => (
  <>
    <circle cx={0} cy={-58} r={24} fill={COL.skin} stroke={COL.ink} strokeWidth={3} />
    <circle cx={-8} cy={-62} r={3} fill={COL.ink} />
    <circle cx={8} cy={-62} r={3} fill={COL.ink} />
    <path d="M -20 -34 Q 0 -46 20 -34 L 24 0 L -24 0 Z" fill={COL.blue} stroke={COL.ink} strokeWidth={3} strokeLinejoin="round" />
  </>
);

/** 一层楼：楼板 + 层号 */
const FloorShape: React.FC<{i: number}> = ({i}) => (
  <>
    <rect x={-26} y={-12} width={52} height={12} rx={5} fill={COL.paper} stroke={COL.ink} strokeWidth={3} />
    <text x={0} y={-22} textAnchor="middle" fontFamily={FONT_NUM} fontSize={22} fontWeight={700} fill={COL.ink}>
      {i + 1}
    </text>
  </>
);

const Glyph: React.FC<{marker: Marker; i: number; x: number; a: number; wobble?: number}> = ({marker, i, x, a, wobble = 0}) => {
  if (a <= 0.01) return null;
  const sc = 0.6 + 0.4 * a;
  return (
    <g opacity={a} transform={`translate(${x} ${YR}) scale(${sc}) rotate(${wobble})`}>
      {marker === 'person' ? <PersonShape /> : marker === 'floor' ? <FloorShape i={i} /> : <TreeShape />}
    </g>
  );
};

export const NumberLine: React.FC<NLProps> = ({
  count = M.segs,
  step = M.step,
  labelStart = M.labelStart,
  unit = M.unit,
  marker = M.marker,
  lineP = 1,
  meterP = 0,
  points = M.points,
  pointP = 0,
  segP = 0,
  showSegments = false,
  numP = 0,
  showNumbers = false,
  removeP = 0,
  startP = 0,
  dim = false,
  width = 912,
  crop = 'trees',
}) => {
  const n = Math.max(1, count);
  const stepX = (X1 - X0) / n;
  const pts = Array.from({length: n + 1}, (_, i) => X0 + i * stepX);
  const shown = Math.min(n + 1, Math.max(0, points));
  const span = Math.max(1, shown);
  const baseOp = dim ? 0.45 : 1;
  const roadEnd = X0 + (X1 - X0) * clamp01(lineP);
  const vb = crop === 'road' ? '0 186 900 176' : '0 28 900 336';
  const vbH = crop === 'road' ? 176 : 336;
  const outH = Math.round((width * vbH) / 900);
  const isWood = marker === 'wood';
  const roadFill = isWood ? COL.trunk : marker === 'floor' ? '#F6EFE2' : COL.road;

  return (
    <svg width={width} height={outH} viewBox={vb} style={{overflow: 'visible'}}>
      {/* 路面 / 木条 / 楼层基线 */}
      <rect
        x={X0 - 14}
        y={YR}
        width={Math.max(24, roadEnd - X0 + 28)}
        height={isWood ? 26 : 36}
        rx={isWood ? 8 : 18}
        fill={roadFill}
        stroke={COL.ink}
        strokeWidth={3.5}
        opacity={baseOp}
      />
      <line x1={X0 - 6} y1={YR + 18} x2={Math.max(X0 + 6, roadEnd)} y2={YR + 18} stroke={isWood ? 'rgba(0,0,0,.18)' : COL.roadLine} strokeWidth={3.5} strokeDasharray="10 12" opacity={baseOp} />

      {/* 计量桩 */}
      {pts.map((x, i) => {
        const on = lineP >= i / n - 0.02 ? 1 : 0;
        return <rect key={`p${i}`} x={x - 3.5} y={YR + 12} width={7} height={12} rx={3} fill={COL.ink} opacity={on * baseOp} />;
      })}

      {/* 刻度标签 */}
      {pts.map((x, i) => {
        const a = clamp01(meterP * pts.length - i) * baseOp;
        if (a <= 0.01) return null;
        return (
          <g key={`m${i}`} opacity={a}>
            <rect x={x - 34} y={312} width={68} height={34} rx={17} fill="#FFFFFF" stroke={COL.ink} strokeWidth={2.5} />
            <text x={x} y={336} textAnchor="middle" fontFamily={FONT_CUTE} fontSize={19} fontWeight={700} fill={COL.ink}>
              {labelStart + i * step}
              {unit}
            </text>
          </g>
        );
      })}

      {/* 分段括号 */}
      {showSegments &&
        pts.slice(0, n).map((x, i) => {
          const a = clamp01(segP * n - i);
          if (a <= 0.01) return null;
          const x2 = pts[i + 1];
          return (
            <g key={`s${i}`} opacity={a * baseOp}>
              <path d={`M ${x} ${264} L ${x} ${282} L ${x2} ${282} L ${x2} ${264}`} fill="none" stroke={COL.orange} strokeWidth={4.5} strokeLinecap="round" />
            </g>
          );
        })}

      {/* 点上的标记 */}
      {marker !== 'wood'
        ? Array.from({length: shown}, (_, i) => (
            <Glyph
              key={`t${i}`}
              marker={marker}
              i={i}
              x={pts[i]}
              a={clamp01(pointP * span - i)}
              wobble={marker === 'tree' ? -4 + (i % 3) * 4 : 0}
            />
          ))
        : /* 木头：在内部那些点上画锯缝 */
          Array.from({length: Math.max(0, shown - 2)}, (_, k) => {
            const i = k + 1;
            const a = clamp01(pointP * span - k);
            if (a <= 0.01) return null;
            return (
              <line
                key={`cut${i}`}
                x1={pts[i]}
                y1={YR - 8}
                x2={pts[i]}
                y2={YR + 34}
                stroke={COL.red}
                strokeWidth={5}
                strokeLinecap="round"
                opacity={a * baseOp}
                strokeDasharray="7 5"
              />
            );
          })}

      {/* 计数徽标 */}
      {showNumbers &&
        pts.map((x, i) => {
          const a = clamp01(numP * span - i);
          if (a <= 0.01) return null;
          return (
            <g key={`n${i}`} opacity={Math.min(1, a * 1.6)} transform={`translate(${x} 56) scale(${0.62 + 0.38 * a})`}>
              <circle cx={0} cy={0} r={21} fill={COL.yellow} stroke={COL.ink} strokeWidth={4} />
              <text x={0} y={9} textAnchor="middle" fontFamily={FONT_NUM} fontSize={25} fontWeight={700} fill={COL.ink}>
                {i + 1}
              </text>
            </g>
          );
        })}

      {/* 起点高亮 */}
      {startP > 0.01 && (
        <g opacity={startP}>
          <circle cx={pts[0]} cy={YR + 18} r={32 + 7 * Math.sin(startP * Math.PI)} fill="none" stroke={COL.orange} strokeWidth={5} />
        </g>
      )}

      {/* 两端划掉 */}
      {removeP > 0.01 && (
        <g opacity={removeP} stroke={COL.red} strokeWidth={7} strokeLinecap="round">
          <line x1={pts[0] - 16} y1={YR + 2} x2={pts[0] + 16} y2={YR + 34} />
          <line x1={pts[0] + 16} y1={YR + 2} x2={pts[0] - 16} y2={YR + 34} />
          <line x1={pts[n] - 16} y1={YR + 2} x2={pts[n] + 16} y2={YR + 34} />
          <line x1={pts[n] + 16} y1={YR + 2} x2={pts[n] - 16} y2={YR + 34} />
        </g>
      )}
    </svg>
  );
};

/** 圆形（围成圈种树 / 围圈排队） */
export const CircleLine: React.FC<{dotP?: number; stepP?: number; width?: number; n?: number}> = ({
  dotP = 0,
  stepP = 0,
  width = 880,
  n = M.segs,
}) => {
  const cx = 450;
  const cy = 300;
  const r = 168;
  const total = Math.max(3, n);
  const ptsArr = Array.from({length: total}, (_, i) => {
    const a = (-90 + (360 / total) * i) * (Math.PI / 180);
    return {x: cx + r * Math.cos(a), y: cy + r * Math.sin(a)};
  });
  const outH = Math.round((width * 520) / 900);
  return (
    <svg width={width} height={outH} viewBox="0 40 900 520" style={{overflow: 'visible'}}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={COL.ink} strokeWidth={30} strokeDasharray={2 * Math.PI * r} strokeDashoffset={2 * Math.PI * r * (1 - clamp01(stepP))} transform={`rotate(-90 ${cx} ${cy})`} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={COL.road} strokeWidth={22} strokeDasharray={2 * Math.PI * r} strokeDashoffset={2 * Math.PI * r * (1 - clamp01(stepP))} transform={`rotate(-90 ${cx} ${cy})`} />
      {ptsArr.map((p, i) => {
        const a = clamp01(dotP * total - i);
        if (a <= 0.01) return null;
        return (
          <g key={i} opacity={a} transform={`translate(${p.x} ${p.y}) scale(${0.34 + 0.16 * a})`}>
            <TreeShape />
          </g>
        );
      })}
    </svg>
  );
};

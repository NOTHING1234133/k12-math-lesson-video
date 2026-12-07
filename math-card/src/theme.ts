export const W = 1080;
export const H = 1920;
export const PAD = 72;

export const COL = {
  /** 线稿色（深紫灰，比纯黑柔和） */
  ink: '#3A3350',
  inkSoft: 'rgba(58,51,80,0.62)',
  inkFaint: 'rgba(58,51,80,0.32)',
  /** 纸面 */
  paper: '#FFFFFF',
  panel: '#FFFCF3',
  /** 主色 */
  orange: '#FF8A4C',
  orangeDeep: '#E96A2B',
  yellow: '#FFD24A',
  yellowSoft: '#FFF0BE',
  green: '#4ECB71',
  greenDeep: '#2F9E5A',
  greenSoft: '#E4FBEC',
  blue: '#47B5FF',
  blueSoft: '#E6F5FF',
  pink: '#FF9FC4',
  red: '#FF5F6D',
  redSoft: '#FFEDEF',
  skin: '#FFE2C4',
  hair: '#4A3B57',
  trunk: '#B4763F',
  road: '#F2E7D3',
  roadLine: '#E3D4B8',
};

/** 圆体：正文、标签 */
export const FONT_CUTE = "'YouYuan','幼圆','Microsoft YaHei',sans-serif";
/** 数字 / 算式 / 大字：等线粗体（琥珀体的数字像竖线，算式上不能用） */
export const FONT_NUM = "'DengXian','等线','Microsoft YaHei',sans-serif";
export const FONT_POP = FONT_NUM;
/** 装饰体：只给纯中文的大字标题用 */
export const FONT_DISPLAY = "'STHupo','华文琥珀','YouYuan','Microsoft YaHei',sans-serif";

/** 硬投影（卡通贴纸感） */
export const shadow = (d = 8, a = 0.14) => `${d}px ${d}px 0 rgba(58,51,80,${a})`;

export const cardBorder = `4px solid ${COL.ink}`;

/** 舞台面板几何 */
export const PANEL = {left: 44, top: 512, width: W - 88, height: 900};

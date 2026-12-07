---
name: k12-math-lesson-video
description: 把一道小学数学题做成一条竖屏讲题视频（1080×1920、约 100 秒、14 段板书动画、克隆音色配音、音效自动挂）。输入一道题（或一个专题题包），产出可发群/发抖音视频号的 mp4。当用户说「做一条讲题视频」「这道题做成视频」「每日一题打卡」「数学讲题动画」「把这道题讲一遍录成视频」「K12 讲题视频」，或给出小学题目要求出片时使用。Use when the user wants a primary-school math problem turned into a short vertical explanation video (narrated, code-drawn blackboard animation, per-problem mp4).
---

# K12 讲题视频生产

一道题 → 一条竖屏片。**讲法决定质量，渲染只是最后一公里。**

工程目录：`math-card`（本文所有相对路径都相对它）。

---

## 何时用

- 用户给一道小学题，要一条讲解视频（打卡群、视频号、抖音、小红书）。
- 用户给一个专题（5–8 题），要批量出片。
- 不适用：真人出镜课、多人互动课、需要现场即兴板书的长课。

---

## 一条命令

```powershell
cd math-card
pwsh -File run.ps1 -Lesson <slug>              # 配音 + 渲染，出 out/<slug>.mp4
pwsh -File run.ps1 -Lesson <slug> -ForceVoice  # 改了稿必须加，否则念旧稿
pwsh -File run.ps1 -Lesson <slug> -SkipVoice -Still 1140   # 只出一张静帧调版式
```

没有 `pwsh` 时用 `powershell -File run.ps1 ...`。

---

## 新建一课（四步）

```powershell
# 1. 从模板建一课
python scripts/new_lesson.py --slug queue_16p --title "二年级 · 排队问题"

# 2. 编辑 lessons/queue_16p/script.json（口播稿 + 屏幕字 + 画面键）
# 3. 配音 + 时间轴（改稿加 --force）
python scripts/tts.py --lesson queue_16p --force

# 4. 出片
pwsh -File run.ps1 -Lesson queue_16p
```

`python scripts/new_lesson.py --list` 看现有课时。

---

## script.json 结构

```jsonc
{
  "slug": "queue_16p",              // 决定输出文件名与音频目录
  "title": "二年级 · 排队问题",
  "meta": { "grade": "...", "day": "第 1 天", "brand": "每日一题 · 打卡讲解" },
  "voice": { "speed": 1.0, "vol": 1.0, "emotion": "neutral" },
  "gap": 0.32, "lead_in": 0.5, "tail": 0.9,   // 句间停 / 开场 / 片尾（秒）

  "content": {
    "problem": "题面全文",                    // 顶部题面卡
    "conditions": [{ "k": "12 人", "v": "总数" }],   // 三个条件条
    "wrong": "10 − 4 = 6", "wrongNote": "先别急着写答案", "wrongAnswer": "6 人？",
    "formula": "之间 = 后 − 前 − 1", "calc": "10 − 4 − 1 = 5（人）",
    "whyNote": "为什么错的一句话", "whyCaption": "起点那一个也要算",
    "drawNote": "画图页的提示句", "countNote": "数数页的结论句",
    "variantAsk": "如果最右边走掉 2 个人？",
    "insight": ["第几，包含自己", "之间，两头都不算"], "insightSub": "一句总结",
    "outro": ["让孩子自己画一遍", "画完再对答案"],
    "titles": { "draw": "把这排人画出来" },   // 可选：改板书小标题
    "bubbles": { "count": "12 个位置" },      // 可选：改小讲解员台词
    "model": { "...": "见下" }
  },

  "segments": [
    { "id": "s01", "visual": "problem", "text": "口播第一句……" }
  ]
}
```

### 三条铁律

1. **`text` 是念的，`content` 是看的**。两份别重复，否则观众同时读到又听到同一句。
2. **一句一段，每句 5–8 秒**。实测约 **6.9 字/秒**，14 段 ≈ 100 秒。10 段 ≈ 70 秒。
3. **`visual` 只能填下表 14 个键**。拼错**不报错**，那一段直接白屏。

---

## 14 个画面键

| 键 | 画面 | 吃哪些 content | 适合题型 |
|---|---|---|---|
| `problem` | 三张数字卡 | `model.cards` | 通用 |
| `conditions` | 条件条逐条弹出 | `conditions` | 通用 |
| `wrong` | 错误算式 + 贴纸 | `wrong`、`wrongNote`、`wrongAnswer` | 通用 |
| `wrong2` | 画出图说"只有 N 段" | `model.segs/segWord` | 间隔类 |
| `draw` | 线段/路面逐段长出 | `drawNote`、`model` | 通用 |
| `count` | 点逐个出现 + 编号 | `countNote`、`model.points` | 通用 |
| `relation` | A ─ op ─ B 小结框 | `model.segLabel/pointLabel/op` | 植树、和差类 |
| `formula` | 公式 + 套题 | `formula`、`calc` | 通用 |
| `why` | 起点高亮脉冲 | `whyNote`、`whyCaption` | 间隔类 |
| `variant_ask` | 变式问句条 | `variantAsk` | 通用 |
| `variant1` | 两端划掉 | `variant1` | 植树 |
| `variant2` | 圆形花坛 | `variant2`、`model.segs` | 周期类 |
| `insight` | 两行大字 + 总结 | `insight`、`insightSub` | 通用 |
| `outro` | 收尾两行 + 打卡引导 | `outro` | 通用 |

**注意**：`wrong2 / relation / why / variant1 / variant2` 是间隔类专用；排队题别硬塞，用 `draw → count → formula` 走。

---

## `model`：决定画面上的数

| 字段 | 含义 | 默认（植树） | 排队题示例 |
|---|---|---|---|
| `segs` | 段数（间隔数） | 5 | 11 |
| `points` | 点数（对象个数） | 6 | 12 |
| `step` | 刻度每格数值 | 4 | 1 |
| `labelStart` | 刻度起点 | 0 | 1 |
| `unit` | 单位 | 米 | 空串 |
| `marker` | 点上画什么 | `tree` | `person` |
| `segWord` / `pointWord` | 「段路」/「棵」 | 段路 / 棵 | 段 / 人 |
| `segLabel` / `pointLabel` | relation 两侧标签 | 段数 / 棵数 | — |
| `op` | relation 中间算子 | `+1` | — |
| `cards` | 读题页三张卡 | 20米/4米/?棵 | 12人/4/3 |

`marker` 可选 **`tree`（树）/ `person`（人）/ `wood`（木头，自动画锯缝）/ `floor`（楼层）**。

---

## 验收（四项，缺一项就会翻车）

| 检查 | 怎么做 | 不过说明什么 |
|---|---|---|
| 版式 | `-Still <帧号>` 抽帧看 | 字被裁、元素重叠 |
| 对位 | 打开 `src/data/timeline.json` 看 `start/dur` | 改了稿没重配音 |
| 听感 | 整片听一遍 | 音效错位、断句别扭 |
| 手机 | 真机竖屏看 | 字号太小 |

---

## 踩过的坑

1. **改稿不加 `--force`** → 念的还是旧稿（音频有缓存）。最高频。
2. **改了 `content` 不重跑 `tts.py`** → 画面还是旧的：渲染读的是 `timeline.json`，不是 lesson 的 json。
3. **`visual` 拼错 / `content` 缺字段** → 白屏或空白，**都不报错**，只能看片发现。
4. **`-Concurrency` 默认 1**，不写就慢近一倍。
5. **数字字体**：一律 `FONT_NUM`（等线粗体）。琥珀体的数字像竖线。
6. **渲染前关掉 Remotion Studio**，否则抢端口/浏览器。
7. **`MM_KEY` 必须在进程环境里**：`run.ps1` 会从 `HKCU:\Environment` 自动补；直接调 `python scripts/tts.py` 则要自己先设。
8. **AI 声线听久会露馅**：每周挂一条真人出镜做锚点。

---

## 目录

```
math_card/
├─ run.ps1                    一键出片（-Lesson / -ForceVoice / -Still）
├─ lessons/<slug>/script.json ★ 每题一份，唯一要改的东西
├─ lessons/_template.json     模板（植树问题，可跑通）
├─ scripts/
│  ├─ new_lesson.py           新建一课
│  ├─ tts.py                  配音 + 时间轴（--lesson / --force）
│  ├─ sfx.py                  10 个音效的代码合成
│  └─ check_sfx.py            音效落点校验
├─ src/
│  ├─ data/timeline.json      自动生成：每句起止（唯一时间真相）
│  ├─ data.ts                 类型 + 题模型 M（默认植树）
│  ├─ numberline.tsx          点线画布（tree/person/wood/floor）
│  ├─ scenes.tsx              14 个分镜
│  └─ MathLesson.tsx          合成 + 音频 + 字幕
├─ public/audio/<slug>/       每题独立音频目录
└─ out/                       成片 + 静帧
```

---

## 边界

- 现成文档：`制作流程.md`（SOP）、`交付说明.md`（样板交付说明）。
- **圆形场景（`variant2`）只画树**，换别的 marker 要改 `CircleLine`。
- **不能属地化**：一题一版；要各校区换题得再灌一层校区变量。
- Remotion 商用需授权（公司规模超阈值），上线前确认。

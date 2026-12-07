<p align="center">
  <img src="assets/preview.gif" width="380" alt="讲题视频预览" />
</p>

<h1 align="center">k12-math-lesson-video</h1>

<p align="center">
  把<b>一道小学数学题</b>，变成一条 <b>1080×1920 竖屏讲题视频</b>。<br/>
  代码绘制板书 · 克隆音色配音 · 音效自动挂 · 一题一份 json
</p>

---

## 它是什么

一个 **DeepSeek Harness（DSH）skill**，加一套**可以直接跑的 Remotion 产线**。

输入一道题（写进一份 json），输出一条能发群、发视频号、发抖音的 mp4：

```
一道题（json） → 配音 + 时间轴 → 逐帧渲染 → mp4
```

**它不做的事**：不做真人出镜、不做多机位、不做长课。它专治「一天一条、一天一题、要能坚持 21 天」这种活。

---

## 成品展示

上面那条循环 GIF 是成片里的 5 个关键镜头，完整成片在这里：

**▶ [`assets/queue_12p.mp4`](assets/queue_12p.mp4) —— 73 秒 / 1080×1920 / 9.2MB**

| 参数 | 值 |
|---|---|
| 分辨率 / 帧率 | 1080×1920 / 30fps |
| 时长 | 73.56 秒（10 段） |
| 编码 | h264 / crf 17 |
| 文件大小 | 9.21 MB |
| 渲染耗时 | 154 秒（concurrency=2） |
| 配音 | MiniMax 克隆声线，10 句 |
| 音效 | 10 个代码合成音效，按画面事件落点 |

### 逐镜头拆解

<table>
<tr>
<td align="center"><img src="assets/frames/01-problem.jpg" width="200"><br/><sub>① 读题 · 三张数字卡</sub></td>
<td align="center"><img src="assets/frames/02-wrong.jpg" width="200"><br/><sub>② 先算一遍 · 故意给错</sub></td>
<td align="center"><img src="assets/frames/03-count.jpg" width="200"><br/><sub>③ 画出来 · 逐个编号</sub></td>
<td align="center"><img src="assets/frames/04-formula.jpg" width="200"><br/><sub>④ 公式 · 套进这道题</sub></td>
<td align="center"><img src="assets/frames/05-insight.jpg" width="200"><br/><sub>⑤ 小结 · 两句话收口</sub></td>
</tr>
</table>

> **设计意图**：第 ② 段**故意给出错误答案**（`10 − 4 = 6`），第 ③④ 段再推翻它。
> 这是"让孩子先觉得会、再发现错"的钩子，比直接讲对更抓人；删掉它，完播率会掉。

---

## 它是怎么工作的

六个环节，**只有第 3 步贵**：

| # | 环节 | 谁做 | 产物 | 耗时 |
|---|---|---|---|---|
| ① | 确定题目 | 人 + AI | 题面 + 三个条件 | 5 分钟 |
| ② | 出解法 | 人（口述）/ AI（先解，人校对） | 分步解法 + 易错点 | 10–15 分钟 |
| ③ | **脚本 + 分镜** | 人 + AI | 口播稿 + 画面键 + 屏幕字 | **25–30 分钟** |
| ④ | 配音 | AI 克隆 / 真人自录 | 分句音频 + 整条音轨 + 时间轴 | 约 2 分钟 |
| ⑤ | 渲染 | 脚本 | mp4 | 5–6 分钟 |
| ⑥ | 验收 | 人 | 通过 / 回退到 ②③④ | 10 分钟 |

**钱花在哪**：一题约 1 小时，渲染只占 5 分钟。所以排产按「题包」算，不按「视频条数」算。

### 为什么用代码画，而不是剪映

| | 剪映 / PPT | 这套产线 |
|---|---|---|
| 改一个数字 | 手动挪所有相关元素 | 改 json，全画面跟着变 |
| 做 21 条片子 | 做 21 遍 | 改 21 份数据 |
| 板书清晰度 | 看拍摄/录屏质量 | 每帧都是矢量计算，字永远不糊 |
| 素材版权 | 要授权 | 零素材（音效都是代码合成的） |
| 学习成本 | 低 | 要会写代码 —— **但你已经不用写了** |

---

## 快速开始

### 依赖

| 依赖 | 用途 | 必需 |
|---|---|---|
| Node 18+ / npm | 跑 Remotion | ✓ |
| Microsoft Edge 或 Chromium | 逐帧截图 | ✓ |
| Python 3.9+ | 配音 / 时间轴 / 音效脚本 | ✓ |
| ffmpeg（系统 PATH） | 配音拼接、裁编码延迟 | ✓ |
| `MM_KEY`（MiniMax API Key） | 克隆音色 TTS | ✓ |
| `MINIMAX_VOICE`（克隆返回的 voice_id） | 同上 | ✓ |

> 渲染用的 ffmpeg 是 Remotion 自带的（`@remotion/compositor-*`），**但 `scripts/tts.py` 用的是系统 ffmpeg**，两个别混。

### 跑通第一条

```powershell
cd math-card
npm install

# 环境变量（当前会话，或写进 Windows 用户环境变量）
$env:MM_KEY = "<你的 MiniMax Key>"
$env:MINIMAX_VOICE = "<克隆返回的 voice_id>"

# 仓库里已经内置一道例题（排队问题）
python scripts/tts.py --lesson queue_12p
powershell -File run.ps1 -Lesson queue_12p -SkipVoice
# → out/queue_12p.mp4
```

### 做一道新题

```powershell
# 1. 造一课（从模板复制，不覆盖已有）
python scripts/new_lesson.py --slug wood_8 --title "二年级 · 锯木头"

# 2. 改 math-card/lessons/wood_8/script.json（口播稿 + 屏幕字 + 画面键）

# 3. 配音 + 时间轴（改过稿就加 --force，否则念的是旧稿）
python scripts/tts.py --lesson wood_8 --force

# 4. 出片
powershell -File run.ps1 -Lesson wood_8 -SkipVoice
```

一条命令连配音带渲染：

```powershell
powershell -File run.ps1 -Lesson wood_8 -ForceVoice
```

调试版式时只出一张静帧（30 秒出图，不用等整片）：

```powershell
powershell -File run.ps1 -Lesson wood_8 -SkipVoice -Still 1140
```

---

## 一道题怎么写

全部信息都在 `lessons/<slug>/script.json` 里。骨架：

```jsonc
{
  "slug": "queue_16p",              // 决定输出文件名与音频目录
  "title": "二年级 · 排队问题",
  "meta": { "grade": "二年级", "day": "第 1 天", "brand": "每日一题 · 打卡讲解" },
  "voice": { "speed": 1.0, "vol": 1.0, "emotion": "neutral" },
  "gap": 0.32, "lead_in": 0.5, "tail": 0.9,

  "content": {
    "problem": "题面全文",                                  // 顶部题面卡
    "conditions": [{ "k": "12 人", "v": "这排人的总数" }],   // 三个条件条
    "wrong": "10 − 4 = 6", "wrongNote": "先别急着写答案",
    "wrongAnswer": "6 人？",                                // 错误答案那张贴纸
    "formula": "之间 = 后 − 前 − 1", "calc": "10 − 4 − 1 = 5（人）",
    "whyCaption": "两头的人都不算", "drawNote": "...", "countNote": "...",
    "variantAsk": "如果最右边走掉 2 个人？",
    "insight": ["第几，包含自己", "之间，两头都不算"], "insightSub": "一句总结",
    "outro": ["让孩子自己画一遍", "画完再对答案"],
    "titles":  { "draw": "把这排人画出来" },   // 可选：改板书小标题
    "bubbles": { "count": "12 个位置" },       // 可选：改小讲解员台词
    "model": { "segs": 11, "points": 12, "step": 1, "unit": "", "marker": "person" }
  },

  "segments": [
    { "id": "s01", "visual": "problem", "text": "口播第一句……" }
  ]
}
```

### 三条铁律

1. **`text` 是念的，`content` 是看的**。两份别重复，否则观众同时读到又听到同一句。
2. **一句一段，每句 5–8 秒**。实测约 **6.9 字/秒**，14 段 ≈ 100 秒，10 段 ≈ 73 秒。
3. **`visual` 只能填下面 14 个键**。拼错**不报错**，那一段直接白屏。

### 14 个画面键

| 键 | 画面 | 吃哪些 content | 适用 |
|---|---|---|---|
| `problem` | 三张数字卡 | `model.cards` | 通用 |
| `conditions` | 条件条逐条弹出 | `conditions` | 通用 |
| `wrong` | 错误算式 + 黄色贴纸 | `wrong`、`wrongNote`、`wrongAnswer` | 通用 |
| `wrong2` | 画出图说「只有 N 段」 | `model.segs/segWord` | 间隔类 |
| `draw` | 线段 / 路面逐段长出 | `drawNote`、`model` | 通用 |
| `count` | 点逐个出现 + 编号 | `countNote`、`model.points` | 通用 |
| `relation` | A ─ op ─ B 小结框 | `model.segLabel/pointLabel/op` | 植树、和差 |
| `formula` | 公式 + 套题 | `formula`、`calc` | 通用 |
| `why` | 起点高亮脉冲 | `whyNote`、`whyCaption` | 间隔类 |
| `variant_ask` | 变式问句条 | `variantAsk` | 通用 |
| `variant1` | 两端划掉 | `variant1` | 植树 |
| `variant2` | 圆形花坛 | `variant2`、`model.segs` | 周期类 |
| `insight` | 两行大字 + 总结 | `insight`、`insightSub` | 通用 |
| `outro` | 收尾两行 + 打卡引导 | `outro` | 通用 |

> `wrong2 / relation / why / variant1 / variant2` 是**间隔类专用**。排队题别硬塞，用 `draw → count → formula` 走更顺。

### `model`：决定画面上的数

| 字段 | 含义 | 植树（默认） | 排队 |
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
| `cards` | 读题页三张卡 | 20米 / 4米 / ?棵 | 12人 / 4 / 3 |

`marker` 四选一：

- `tree` 树 · 植树、间隔
- `person` 人 · 排队
- `wood` 木头 · 锯木头（自动在内部点上画红色锯缝）
- `floor` 楼层 · 爬楼梯

---

## 产线细节

**渲染原理**：React 组件即画面函数。Remotion 把「第 N 帧」喂给组件，无头浏览器截图，再由自带 ffmpeg 编码成 h264。所以 `-Still 1140` 只渲染一帧，30 秒就能看到版式对不对。

**时间轴是唯一的真相**：`src/data/timeline.json` 由 `tts.py` 按真实音频长度算出每句的 `start / dur`，字幕、分镜、音效全部对齐它。改稿只需重跑 `tts.py`，不用手调。

**音效是算出来的**：10 个音效（pop / ding / tick / buzz / sprout / whoosh / chime / swipe / pencil / sparkle）全部由 `scripts/sfx.py` 用正弦波和噪声合成，48kHz 单声道，无版权素材。每个 cue 挂在分镜内的进度值上，画面动一下、声音响一下。`scripts/check_sfx.py` 会用"有音效 / 无音效"两版相减来校验落点。

**字幕自动生成**：从口播稿取字，不需要额外打轴，也不需要语音识别。

---

## 目录

```
k12-math-lesson-video/
├─ SKILL.md                      agent 用的说明书（14 键表 / 坑清单）
├─ README.md
├─ assets/                       预览 GIF / 关键帧 / 成片
└─ math-card/                    产线本体
   ├─ run.ps1                    一键出片（-Lesson / -ForceVoice / -Still / -SkipVoice）
   ├─ lessons/
   │  ├─ _template.json          模板（植树问题，可跑通）
   │  └─ queue_12p/script.json   排队例题
   ├─ scripts/
   │  ├─ new_lesson.py           新建一课
   │  ├─ tts.py                  配音 + 时间轴（--lesson / --force）
   │  ├─ sfx.py                  10 个音效的代码合成
   │  └─ check_sfx.py            音效落点校验
   ├─ src/
   │  ├─ data/timeline.json      自动生成：每句起止（唯一时间真相）
   │  ├─ data.ts                 类型 + 题模型 M
   │  ├─ numberline.tsx          点线画布（tree / person / wood / floor）
   │  ├─ scenes.tsx              14 个分镜
   │  ├─ parts.tsx               天空背景 / 题面卡 / 讲台面板 / 字幕
   │  ├─ mascot.tsx              小讲解员 + 气泡 + 星星
   │  └─ MathLesson.tsx          合成 + 音频挂载 + 表情映射
   ├─ public/audio/<slug>/       每题独立音频目录（不入库）
   └─ out/                       成片 + 静帧
```

---

## 踩过的坑

| 坑 | 现象 | 解法 |
|---|---|---|
| 改稿没加 `--force` | 念的还是旧稿 | 音频有缓存，改稿必须 `--force` |
| 改了 content 没重跑 tts | 画面还是旧的 | 渲染读 `timeline.json`，不是 lesson 的 json |
| `visual` 拼错 | 那一段白屏，**不报错** | 对着 14 键表查 |
| `content` 缺字段 | 空白，**不报错** | 只能看片发现 |
| `-Concurrency` 默认 1 | 渲染慢近一倍 | 加 `-Concurrency 2` |
| 数字字体 | 数字变成竖线 | 一律用 `FONT_NUM`（等线粗体） |
| 渲染时开着 Studio | 抢端口/浏览器 | 先关 Studio |
| 改完 `MM_KEY` 还是失败 | 环境变量没进进程 | `run.ps1` 会从 `HKCU:\Environment` 自动补；直接调 python 要自己先设 |

---

## 已知边界

- **圆形场景只画树**：`variant2`（围成圈）固定用树，换别的 marker 要改 `CircleLine`。
- **爬楼梯是「一条线 + 楼层标记」**，不是真正的阶梯剖面。教学够用，视觉没到最优。
- **一题一版，不能属地化**：要让各校区换题，得在 json 上再灌一层校区变量。
- **AI 声线听久了会露馅**：建议每周挂一条真人出镜做锚点。
- **不是 one-shot**：题目 → 解法 → 分镜 → 渲染，每一步都要人给指引和验收。纯 AI 端到端出来的东西，讲法经常不成立。

---

## 许可

- 本仓库（skill + 产线脚本）：随你的项目使用，不附带担保。
- **Remotion 4.0.x 不是 MIT**：个人与小团队免费，公司规模超过阈值需购买商业授权，商用前请核对官网条款。
- 音效为代码合成，无第三方素材版权问题；示例用的题目为自行编写。

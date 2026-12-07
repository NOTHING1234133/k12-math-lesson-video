# k12-math-lesson-video

把**一道小学数学题**做成一条**竖屏讲题视频**——1080×1920、约 100 秒、14 段代码绘制的板书动画、克隆音色配音、音效自动挂。

这是给 DeepSeek Harness（DSH）用的 skill + 一套可直接跑的 Remotion 产线。

```
一道题（json）→ 配音 + 时间轴 → 渲染 → mp4
```

## 产物

- 1080×1920 / 30fps / h264 / 约 100 秒
- 画面全部代码绘制（点、线段、编号、括号、标尺），无素材、无拍摄
- 小讲解员 + 对话气泡 + 10 个代码合成音效
- 字幕从口播稿自动生成

## 依赖

| 依赖 | 用途 | 必需 |
|---|---|---|
| Node 18+ / pnpm 或 npm | 跑 Remotion | ✓ |
| Microsoft Edge 或 Chromium | 逐帧截图 | ✓ |
| Python 3.9+ | 配音 / 时间轴 / 音效脚本 | ✓ |
| ffmpeg（系统 PATH） | 配音拼接、裁编码延迟 | ✓ |
| MiniMax API Key（`MM_KEY`） | 克隆音色 TTS | ✓ |
| 克隆声线 `voice_id`（`MINIMAX_VOICE`） | 同上 | ✓ |

渲染用的 ffmpeg 由 Remotion 自带（`@remotion/compositor-*`），**但 `scripts/tts.py` 用的是系统 ffmpeg**，两个别混。

## 快速开始

```powershell
cd math-card
npm install

# 环境变量（Windows 用户环境变量或当前会话）
$env:MM_KEY = "<你的 MiniMax Key>"
$env:MINIMAX_VOICE = "<克隆返回的 voice_id>"

# 出一条例题（队列排队，已内置）
python scripts/tts.py --lesson queue_12p
powershell -File run.ps1 -Lesson queue_12p -SkipVoice
# → out/queue_12p.mp4
```

新建一课：

```powershell
python scripts/new_lesson.py --slug wood_8 --title "二年级 · 锯木头"
# 改 math-card/lessons/wood_8/script.json
python scripts/tts.py --lesson wood_8 --force
powershell -File run.ps1 -Lesson wood_8 -SkipVoice
```

一条命令连配音带渲染：

```powershell
powershell -File run.ps1 -Lesson wood_8 -ForceVoice
```

## 目录

```
SKILL.md                     skill 说明书（给 agent 读）
math-card/
├─ run.ps1                   一键出片（-Lesson / -ForceVoice / -Still）
├─ lessons/<slug>/script.json ★ 一题一份，唯一必改的文件
├─ lessons/_template.json     模板（植树问题，可跑通）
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
│  └─ MathLesson.tsx          合成 + 音频 + 字幕
└─ out/                       成片 + 静帧（git 忽略）
```

## 一道题怎么描述

`content.model` 决定画面上的数：

| 字段 | 含义 | 植树 | 排队 |
|---|---|---|---|
| `segs` | 段数 | 5 | 11 |
| `points` | 点数 | 6 | 12 |
| `step` / `labelStart` / `unit` | 刻度 | 4 / 0 / 米 | 1 / 1 / 空 |
| `marker` | 点上画什么 | `tree` | `person` |

`marker` 支持 `tree`（树）/ `person`（人）/ `wood`（木头，自动画锯缝）/ `floor`（楼层）。

## 已知边界

- 圆形场景（围成圈）只画树，换别的 marker 要改 `CircleLine`。
- 爬楼梯是「一条线 + 楼层标记」，不是真正的阶梯剖面。
- 一题一版，不能按校区替换题目变体。
- 音色：AI 克隆声线适合量产，建议每周挂一条真人出镜做锚点。

## 许可

- 本仓库（skill + 产线脚本）：随你的项目使用，不附带担保。
- **Remotion 4.0.x 不是 MIT**：个人与小团队免费，公司规模超过阈值需购买商业授权，商用前请核对官网条款。
- 音效为代码合成，无第三方素材版权问题。

## 参考

- `math-card/制作流程.md` —— 六步 SOP、14 段骨架、参数与坑
- `math-card/交付说明.md` —— 一条样片的完整交付说明

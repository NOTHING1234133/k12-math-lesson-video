# 一条命令出片：配音 → 时间轴 → 渲染
# 用法：
#   pwsh -File run.ps1                        # 用 scripts/script.json 出片
#   pwsh -File run.ps1 -Lesson queue_12p      # 用 lessons/queue_12p/script.json 出片
#   pwsh -File run.ps1 -Out out/demo.mp4      # 指定输出
#   pwsh -File run.ps1 -ForceVoice            # 强制重新合成配音
#   pwsh -File run.ps1 -Still 1186            # 只出一张静帧（调版式用）
#   $env:SFX='0'; pwsh -File run.ps1          # 关掉音效出对照版
param(
  [string]$Out = '',
  [string]$Lesson = '',
  [switch]$ForceVoice,
  [switch]$SkipVoice,
  [int]$Concurrency = 1,
  [int]$Still = -1,
  [string]$Browser = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

# --- MiniMax key：进程里没有就从用户环境变量补上（不回显） ---
if (-not $env:MM_KEY) {
  $env:MM_KEY = (Get-ItemProperty -Path 'HKCU:\Environment' -ErrorAction SilentlyContinue).MM_KEY
}
if (-not $env:MINIMAX_VOICE) { $env:MINIMAX_VOICE = 'myLeadVoice01' }
if (-not $env:TTS_ENGINE) { $env:TTS_ENGINE = 'minimax' }
if (-not $env:MM_KEY) { throw 'MM_KEY 缺失：请在用户环境变量里配置 MiniMax API Key' }
$env:PYTHONIOENCODING = 'utf-8'

if (-not $SkipVoice) {
  $ttsArgs = @('scripts/tts.py')
  if ($Lesson) { $ttsArgs += @('--lesson', $Lesson) }
  if ($ForceVoice) { $ttsArgs += '--force' }
  & python @ttsArgs
  if ($LASTEXITCODE -ne 0) { throw '配音/时间轴失败' }
}

if ($Browser -and (Test-Path $Browser)) { $env:REMOTION_BROWSER_EXECUTABLE = $Browser }

if ($Still -ge 0) {
  & npx remotion still src/index.ts MathLesson "out/still_$Still.png" --frame=$Still --log=error
  exit $LASTEXITCODE
}

if (-not $Out) {
  $slug = (Get-Content 'src/data/timeline.json' -Raw | ConvertFrom-Json).slug
  $Out = "out/$slug.mp4"
}
New-Item -ItemType Directory -Force -Path (Split-Path $Out -Parent) | Out-Null

& npx remotion render src/index.ts MathLesson $Out --codec=h264 --crf=17 --concurrency=$Concurrency --log=error
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $Out)) { throw '渲染失败' }

$mb = [math]::Round((Get-Item $Out).Length / 1MB, 1)
"`n成片：$Out ($mb MB)"

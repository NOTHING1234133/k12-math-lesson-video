#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""讲题视频配音 + 时间轴构建（MiniMax 克隆声线）。

用法：
    python scripts/tts.py                          # 用 scripts/script.json
    python scripts/tts.py --lesson queue_12p       # 用 lessons/queue_12p/script.json
    python scripts/tts.py --force                  # 强制重合成（改稿必加）
    python scripts/tts.py --lesson queue_12p --force

产物：
    public/audio/<slug>/s01.mp3 ...   单句原始音频（缓存，按题隔离）
    public/audio/<slug>/master.wav    拼好的整条音轨（48k / 单声道 / s16）
    src/data/timeline.json            每句的起止时间（秒 + 帧）+ 题模型
"""
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL_PATH = os.path.join(ROOT, 'src', 'data', 'timeline.json')
CACHE_DIR = os.path.join(ROOT, '.cache')

MM_HOST = os.environ.get('MM_HOST', 'https://api.minimax.chat')
MM_KEY = os.environ.get('MM_KEY', '') or os.environ.get('MINIMAX_API_KEY', '')
MM_VOICE = os.environ.get('MINIMAX_VOICE', '')
MM_MODEL = os.environ.get('MINIMAX_MODEL', 'speech-2.8-hd')
MM_GAP = float(os.environ.get('MINIMAX_GAP', '6'))

SR = 48000
FPS = 30

_last = 0.0


def arg_value(flag, default=None):
    if flag in sys.argv:
        i = sys.argv.index(flag)
        if i + 1 < len(sys.argv) and not sys.argv[i + 1].startswith('--'):
            return sys.argv[i + 1]
    return default


def sh(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if p.returncode != 0:
        raise SystemExit('命令失败: %s\n%s' % (' '.join(cmd), p.stderr[-2000:]))
    return p.stdout


def ffprobe_dur(path):
    out = sh(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
              '-of', 'default=noprint_wrappers=1:nokey=1', path])
    return float(out.strip())


def synth(text, speed, vol, emotion, out_mp3):
    """MiniMax t2a_v2。返回耗时；失败带退避重试。"""
    global _last
    if not MM_KEY:
        raise SystemExit('缺 MM_KEY（MiniMax API Key）')
    if not MM_VOICE:
        raise SystemExit('缺 MINIMAX_VOICE（克隆返回的 voice_id）')
    payload = {
        'model': MM_MODEL,
        'text': text,
        'stream': False,
        'voice_setting': {'voice_id': MM_VOICE, 'speed': speed, 'vol': vol,
                          'pitch': 0, 'emotion': emotion},
        'audio_setting': {'sample_rate': 32000, 'bitrate': 128000,
                          'format': 'mp3', 'channel': 1},
    }
    last = ''
    for attempt in range(6):
        wait = MM_GAP - (time.time() - _last)
        if wait > 0:
            time.sleep(wait)
        _last = time.time()
        try:
            rq = urllib.request.Request(
                MM_HOST + '/v1/t2a_v2',
                data=json.dumps(payload).encode('utf-8'),
                headers={'Authorization': 'Bearer ' + MM_KEY,
                         'Content-Type': 'application/json'},
                method='POST')
            with urllib.request.urlopen(rq, timeout=120) as r:
                j = json.loads(r.read().decode('utf-8'))
            base = j.get('base_resp', {})
            if base.get('status_code') != 0:
                last = str(base)
                print('  retry %d: %s' % (attempt + 1, last), flush=True)
                time.sleep(6 if base.get('status_code') == 1002 else 3)
                continue
            hexaudio = j.get('data', {}).get('audio')
            if not hexaudio:
                last = 'no audio in response'
                time.sleep(3)
                continue
            with open(out_mp3, 'wb') as fh:
                fh.write(bytes.fromhex(hexaudio))
            return
        except Exception as e:  # noqa: BLE001
            last = repr(e)
            print('  retry %d: %s' % (attempt + 1, last[:160]), flush=True)
            time.sleep(3)
    raise SystemExit('MiniMax 合成失败（%s）：%s' % (MM_VOICE, last))


def silence(path, seconds):
    sh(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi',
        '-i', 'anullsrc=r=%d:cl=mono' % SR, '-t', '%.3f' % seconds,
        '-c:a', 'pcm_s16le', path])


def main():
    force = '--force' in sys.argv
    lesson = arg_value('--lesson')

    if lesson:
        script_path = os.path.join(ROOT, 'lessons', lesson, 'script.json')
    else:
        script_path = os.path.join(ROOT, 'scripts', 'script.json')
    if not os.path.exists(script_path):
        raise SystemExit('找不到脚本：%s' % script_path)

    with open(script_path, encoding='utf-8') as fh:
        cfg = json.load(fh)

    slug = cfg.get('slug') or lesson or 'math_card'
    audio_dir = os.path.join(ROOT, 'public', 'audio', slug)

    os.makedirs(audio_dir, exist_ok=True)
    os.makedirs(CACHE_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(TL_PATH), exist_ok=True)

    voice = cfg.get('voice', {})
    speed = float(voice.get('speed', 1.0))
    vol = float(voice.get('vol', 1.0))
    emotion = voice.get('emotion', 'neutral')
    gap = float(cfg.get('gap', 0.32))
    lead_in = float(cfg.get('lead_in', 0.5))
    tail = float(cfg.get('tail', 0.9))

    print('脚本: %s' % script_path, flush=True)
    print('声线: %s / %s  语速 %.2f' % (MM_VOICE, MM_MODEL, speed), flush=True)

    segs = cfg['segments']
    pieces = []
    timeline = []
    cursor = lead_in

    sil_lead = os.path.join(CACHE_DIR, 'sil_lead.wav')
    silence(sil_lead, lead_in)
    pieces.append(sil_lead)

    for i, seg in enumerate(segs):
        sid = seg['id']
        text = seg['text']
        mp3 = os.path.join(audio_dir, sid + '.mp3')
        wav = os.path.join(audio_dir, sid + '.wav')
        if force or not os.path.exists(mp3):
            print('[%02d/%02d] %s 合成中…' % (i + 1, len(segs), sid), flush=True)
            synth(text, speed, vol, emotion, mp3)
        dur = ffprobe_dur(mp3)
        # 统一转 48k 单声道 wav（mp3 解码会带 ~26ms 编码延迟，统一裁掉开头对齐）
        sh(['ffmpeg', '-v', 'error', '-y', '-i', mp3,
            '-af', 'aresample=%d,atrim=start=0.026,asetpts=PTS-STARTPTS' % SR,
            '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', wav])
        real = ffprobe_dur(wav)
        timeline.append({
            'id': sid,
            'index': i,
            'visual': seg.get('visual', sid),
            'text': text,
            'start': round(cursor, 3),
            'dur': round(real, 3),
            'end': round(cursor + real, 3),
        })
        print('  %s  %.2fs  %.2f→%.2f' % (sid, real, cursor, cursor + real), flush=True)
        pieces.append(wav)
        cursor += real
        if i < len(segs) - 1:
            sil_gap = os.path.join(CACHE_DIR, 'sil_gap.wav')
            if not os.path.exists(sil_gap):
                silence(sil_gap, gap)
            pieces.append(sil_gap)
            cursor += gap

    sil_tail = os.path.join(CACHE_DIR, 'sil_tail.wav')
    silence(sil_tail, tail)
    pieces.append(sil_tail)
    total = cursor + tail

    listfile = os.path.join(CACHE_DIR, 'concat_%s.txt' % slug)
    with open(listfile, 'w', encoding='utf-8') as fh:
        for p in pieces:
            fh.write("file '%s'\n" % p.replace('\\', '/').replace("'", "'\\''"))

    master = os.path.join(audio_dir, 'master.wav')
    sh(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0',
        '-i', listfile, '-c:a', 'pcm_s16le', '-ar', str(SR), '-ac', '1', master])
    mdur = ffprobe_dur(master)

    data = {
        'slug': slug,
        'title': cfg.get('title', ''),
        'meta': cfg.get('meta', {}),
        'content': cfg.get('content', {}),
        'fps': FPS,
        'width': 1080,
        'height': 1920,
        'audio': 'audio/%s/master.wav' % slug,
        'totalSeconds': round(mdur, 3),
        'totalFrames': int(round(mdur * FPS)) + 6,
        'segments': timeline,
    }
    with open(TL_PATH, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
    print('\n完成：%s  %.2fs / %d 帧' % (slug, mdur, data['totalFrames']), flush=True)
    print('时间轴：%s' % TL_PATH, flush=True)


if __name__ == '__main__':
    main()

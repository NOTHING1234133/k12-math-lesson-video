#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""用「外部声音」（数字人视频/录音）驱动讲题画面：转写 + 对齐到剧本，生成 timeline.json。

用法：
    python scripts/align.py --media avatar.mp4 --script scripts/script.json
    python scripts/align.py --media voice.wav --script scripts/script.json --device cpu
    # 自检：拿已知真值比对误差
    python scripts/align.py --media public/audio/master.wav --script scripts/script.json \
        --out out/_test_timeline.json --audio-out out/_test_master.wav --verify src/data/timeline.json

流程：
    1. ffmpeg 抽 16k 单声道
    2. faster-whisper 转写，取词级时间戳（CUDA 挂了自动回退 CPU）
    3. 中文数字归一化（「二十」=「20」），剧本与转写做字符级比对
    4. 用能量 VAD 找语音起止点，把每句起点/终点吸附到最近的边界（去掉 Whisper 的系统性偏移）
    5. 输出与 tts.py 同结构的 timeline.json（画面代码不用改）
"""
import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30
SR = 48000
ASR_SR = 16000

KEEP = re.compile(r'[\u4e00-\u9fff0-9a-zA-Z]')
DIGITS = {'零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4,
          '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}
UNITS = {'十': 10, '百': 100, '千': 1000}


def _run_to_num(run):
    total, section, num = 0, 0, 0
    for ch in run:
        if ch in DIGITS:
            num = DIGITS[ch]
        else:
            u = UNITS[ch]
            if num == 0:
                num = 1
            section += num * u
            num = 0
    return section + num


def cn2num(s):
    """把中文数字转成阿拉伯数字：二十 -> 20，一百零五 -> 105"""
    out, run = [], []
    for ch in s or '':
        if ch in DIGITS or ch in UNITS:
            run.append(ch)
        else:
            if run:
                out.append(str(_run_to_num(''.join(run))))
                run = []
            out.append(ch)
    if run:
        out.append(str(_run_to_num(''.join(run))))
    return ''.join(out)


def norm(s):
    """只留字：汉字/字母/数字，中文数字先归一化"""
    return ''.join(c for c in cn2num(s) if KEEP.match(c))


def extract_wav(media, dst, sr=ASR_SR):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', media, '-vn',
                    '-ac', '1', '-ar', str(sr), '-c:a', 'pcm_s16le', dst], check=True)
    with wave.open(dst, 'rb') as w:
        return w.getnframes() / float(w.getframerate())


def load_wav(path, sr=ASR_SR):
    """自己读 wav 成 numpy（绕开 faster-whisper 内置的 PyAV 解码，
    当前 av 版本不支持 metadata_errors，会 TypeError）"""
    with wave.open(path, 'rb') as w:
        assert w.getnchannels() == 1
        assert w.getframerate() == sr, w.getframerate()
        raw = w.readframes(w.getnframes())
    return np.frombuffer(raw, dtype='<i2').astype('float32') / 32768.0


def transcribe(audio, model_name, device, vad=False):
    from faster_whisper import WhisperModel
    order = [('cpu', 'int8')] if device == 'cpu' else [('cuda', 'float16'), ('cpu', 'int8')]
    last = None
    for dev, ct in order:
        try:
            model = WhisperModel(model_name, device=dev, compute_type=ct)
            print('  模型：%s / %s / %s' % (model_name, dev, ct), flush=True)
            segments, info = model.transcribe(
                audio, language='zh', beam_size=5, vad_filter=vad,
                word_timestamps=True, condition_on_previous_text=False)
            words = []
            for seg in segments:
                for w in (seg.words or []):
                    t = (w.word or '').strip()
                    if t:
                        words.append((t, float(w.start), float(w.end)))
            if not words:
                last = '识别结果为空'
                continue
            return words, getattr(info, 'language', 'zh'), getattr(info, 'language_probability', 0.0)
        except Exception as e:  # noqa: BLE001
            last = e
            print('  %s 推理失败（%s），回退' % (dev, str(e)[:70]), flush=True)
    raise SystemExit('转写失败：%s' % last)


def char_track(words):
    """词时间戳 -> 每字符时刻（取该字在词内的起始占比，偏早一点更贴近发音起点）"""
    chars, times = [], []
    for text, s, e in words:
        cs = norm(text)
        if not cs:
            continue
        n = len(cs)
        span = max(0.04, e - s)
        for i, ch in enumerate(cs):
            chars.append(ch)
            times.append(s + span * (i + 0.15) / n)
    return chars, times


def speech_edges(audio, sr=ASR_SR, win=0.02, rel_db=10.0, min_gap=0.10):
    """能量 VAD：返回语音起点 / 终点列表（秒）"""
    n = int(win * sr)
    if n < 8 or len(audio) < n:
        return [], []
    m = len(audio) // n
    frames = audio[:m * n].reshape(m, n)
    rms = np.sqrt((frames ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(rms + 1e-9)
    floor = float(np.percentile(db, 20))
    thr = max(floor + rel_db, -52.0)
    above = db > thr

    onsets, offsets = [], []
    min_gap_f = max(1, int(min_gap / win))
    i = 0
    while i < m:
        if above[i]:
            j = i
            while j < m and above[j]:
                j += 1
            if (j - i) >= 3:  # 至少 60ms 才算一段语音
                if not onsets or (i * win - offsets[-1]) > min_gap_f * win * 0.5:
                    onsets.append(i * win)
                    offsets.append(j * win)
                else:
                    offsets[-1] = j * win
            i = j
        else:
            i += 1
    return onsets, offsets


def snap(t, edges, max_move, fallback):
    """把时刻吸附到最近的边界点"""
    if not edges:
        return t
    best = min(edges, key=lambda e: abs(e - t))
    return best if abs(best - t) <= max_move else fallback


def align_sentences(sentences, chars, times):
    exp_chars, bounds = [], []
    for s in sentences:
        n = norm(s)
        lo = len(exp_chars)
        exp_chars.extend(list(n))
        bounds.append((lo, len(exp_chars)))

    sm = difflib.SequenceMatcher(a=''.join(exp_chars), b=''.join(chars), autojunk=False)
    exp2asr = {}
    for a, b, size in sm.get_matching_blocks():
        for k in range(size):
            exp2asr[a + k] = b + k
    matched = len(exp2asr)

    out = []
    for lo, hi in bounds:
        idx = [exp2asr[i] for i in range(lo, hi) if i in exp2asr]
        if idx:
            out.append([times[idx[0]], times[idx[-1]], True])
        else:
            out.append([None, None, False])

    # 未匹配的句子：用前后已匹配句子插值；开头/结尾的未被匹配句单独处理
    known = [i for i, v in enumerate(out) if v[0] is not None]
    if known:
        first_k, last_k = known[0], known[-1]
        # 开头未匹配（比如问候语被 VAD 吃掉）
        for i in range(0, first_k):
            t0 = out[first_k][0]
            span = t0 / max(1, first_k)
            s = span * i
            out[i] = [s, s + span * 0.92, False]
        # 中间未匹配
        for i in range(first_k, last_k + 1):
            if out[i][0] is not None:
                continue
            before = max([k for k in known if k < i], default=first_k)
            after = min([k for k in known if k > i], default=last_k)
            tb = out[before][1] if out[before][1] is not None else 0.0
            ta = out[after][0] if out[after][0] is not None else tb + 1.0
            frac = (i - before) / max(1, after - before)
            out[i] = [tb + (ta - tb) * frac, tb + (ta - tb) * frac + 0.8, False]
        # 结尾未匹配
        for i in range(last_k + 1, len(out)):
            t0 = out[last_k][1]
            span = max(0.5, (times[-1] - t0) / max(1, len(out) - last_k)) if times else 1.0
            s = t0 + span * (i - last_k)
            out[i] = [s, s + span * 0.92, False]
    return out, matched, max(1, len(exp_chars))


def build_timeline(cfg, media, total, aligned, audio_rel):
    segs = cfg['segments']
    timeline = []
    prev_end = 0.0
    for i, seg in enumerate(segs):
        st = max(prev_end, max(0.0, aligned[i][0]))
        en = min(total, max(st + 0.2, aligned[i][1]))
        prev_end = en
        timeline.append({
            'id': seg['id'], 'index': i,
            'visual': seg.get('visual', seg['id']), 'text': seg['text'],
            'start': round(st, 3), 'dur': round(en - st, 3), 'end': round(en, 3),
        })
    canvas = cfg.get('canvas') or {}
    fps = int(canvas.get('fps', FPS))
    return {
        'slug': cfg.get('slug', 'aligned'), 'title': cfg.get('title', ''),
        'meta': cfg.get('meta', {}), 'content': cfg.get('content', {}),
        'fps': fps,
        'width': int(canvas.get('width', 1080)), 'height': int(canvas.get('height', 1920)),
        'audio': audio_rel,
        'source_media': os.path.basename(media),
        'totalSeconds': round(total, 3), 'totalFrames': int(round(total * fps)) + 6,
        'segments': timeline,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--media', required=True)
    ap.add_argument('--script', default=os.path.join(ROOT, 'scripts', 'script.json'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'src', 'data', 'timeline.json'))
    ap.add_argument('--model', default='medium')
    ap.add_argument('--device', default='auto', choices=['auto', 'cuda', 'cpu'])
    ap.add_argument('--verify', default='')
    ap.add_argument('--audio-out', default=os.path.join(ROOT, 'public', 'audio', 'master.wav'))
    ap.add_argument('--no-snap', action='store_true', help='不做 VAD 吸附')
    ap.add_argument('--vad', action='store_true', help='转写时启用静音过滤（连续口播不要开，会吃掉开头）')
    args = ap.parse_args()

    if not os.path.exists(args.media):
        raise SystemExit('找不到媒体：%s' % args.media)
    os.makedirs(os.path.dirname(args.audio_out), exist_ok=True)
    tmp = os.path.join(ROOT, 'out', '_align16k.wav')
    os.makedirs(os.path.dirname(tmp), exist_ok=True)

    print('[1/5] 抽音频…', flush=True)
    total = extract_wav(args.media, tmp)

    print('[2/5] 转写（词级时间戳）…', flush=True)
    audio = load_wav(tmp)
    words, lang, prob = transcribe(audio, args.model, args.device, args.vad)
    print('  %d 个词，语言 %s (%.2f)' % (len(words), lang, prob), flush=True)

    print('[3/5] 字符对齐…', flush=True)
    chars, times = char_track(words)
    with open(args.script, encoding='utf-8') as fh:
        cfg = json.load(fh)
    sentences = [s['text'] for s in cfg['segments']]
    aligned, matched, expected = align_sentences(sentences, chars, times)
    print('  字符匹配 %d/%d（%.1f%%）' % (matched, expected, matched * 100.0 / expected), flush=True)

    if not args.no_snap:
        print('[4/5] VAD 吸附边界…', flush=True)
        onsets, offsets = speech_edges(audio)
        print('  检出 %d 段语音' % len(onsets), flush=True)
        for i, v in enumerate(aligned):
            if v[0] is None:
                continue
            v[0] = snap(v[0], onsets, 0.55, v[0])
            v[1] = snap(v[1], offsets, 0.55, v[1])
            if v[1] <= v[0]:
                v[1] = v[0] + 0.3
    else:
        print('[4/5] 跳过吸附', flush=True)

    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', args.media, '-vn',
                    '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', args.audio_out], check=True)

    print('[5/5] 写 timeline…', flush=True)
    data = build_timeline(cfg, args.media, total, aligned, 'audio/' + os.path.basename(args.audio_out))
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
    for seg in data['segments']:
        print('  %-4s %6.2f → %6.2f (%.2fs) %s' % (seg['id'], seg['start'], seg['end'], seg['dur'], seg['text'][:22]))

    if args.verify and os.path.exists(args.verify):
        with open(args.verify, encoding='utf-8') as fh:
            truth = json.load(fh)
        tmap = {s['id']: s for s in truth['segments']}
        es, ee = [], []
        print('\n[自检] 与真值对比（毫秒）：')
        for seg in data['segments']:
            t = tmap.get(seg['id'])
            if not t:
                continue
            ds = (seg['start'] - t['start']) * 1000
            de = (seg['end'] - t['end']) * 1000
            es.append(abs(ds)); ee.append(abs(de))
            print('  %-4s 起点 %+6.0f   终点 %+6.0f' % (seg['id'], ds, de))
        if es:
            print('  起点平均 |误差| %.0f ms / 最大 %.0f ms' % (sum(es) / len(es), max(es)))
            print('  终点平均 |误差| %.0f ms / 最大 %.0f ms' % (sum(ee) / len(ee), max(ee)))

    os.remove(tmp)
    print('\n完成：%s' % args.out)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""校验音效是否真的落到画面事件上：把「有音效」和「无音效」两版音轨相减，
得到纯音效残差，再和 timeline 推算出的预期落点比对。"""
import json
import os
import struct
import subprocess
import sys
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = os.path.join(ROOT, 'src', 'data', 'timeline.json')

# 与 src/sfx.ts 的 CUES 保持一致
CUES = {
    'problem': [(0.12, 'pop'), (0.28, 'pop'), (0.44, 'pop')],
    'conditions': [(0.05, 'pop'), (0.25, 'pop'), (0.45, 'ding')],
    'wrong': [(0.02, 'pencil'), (0.34, 'buzz'), (0.62, 'pop')],
    'wrong2': [(0.05, 'whoosh'), (0.50, 'tick')],
    'draw': [(0.04, 'pencil'), (0.52, 'ding')],
    'count': [(a, 'sprout') for a in (0.02, 0.07, 0.12, 0.17, 0.22, 0.27)]
    + [(a, 'tick') for a in (0.36, 0.45, 0.54, 0.63, 0.72, 0.81)]
    + [(0.62, 'sparkle')],
    'relation': [(0.03, 'pop'), (0.22, 'ding'), (0.48, 'chime')],
    'formula': [(0.03, 'pencil'), (0.28, 'pop'), (0.58, 'chime')],
    'why': [(0.03, 'pop'), (0.28, 'buzz')],
    'variant_ask': [(0.02, 'swipe'), (0.28, 'whoosh')],
    'variant1': [(0.05, 'whoosh'), (0.38, 'chime')],
    'variant2': [(0.03, 'pencil'), (0.28, 'ding'), (0.52, 'chime')],
    'insight': [(0.04, 'pop'), (0.20, 'pop'), (0.42, 'chime')],
    'outro': [(0.02, 'ding'), (0.50, 'chime')],
}


def load(path):
    with wave.open(path, 'rb') as w:
        assert w.getnchannels() == 1, path
        n = w.getnframes()
        data = struct.unpack('<%dh' % n, w.readframes(n))
    return data


def to_wav(src, dst):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '48000',
                    '-c:a', 'pcm_s16le', dst], check=True)


def main():
    a = os.path.join(ROOT, 'out', '_a.wav')
    b = os.path.join(ROOT, 'out', '_b.wav')
    to_wav(os.path.join(ROOT, 'out', 'anime_v2.mp4'), a)
    to_wav(os.path.join(ROOT, 'out', 'anime_sfx2.mp4'), b)
    x = load(a)
    y = load(b)
    n = min(len(x), len(y))
    # 20ms 窗的残差峰值
    win = 960
    peaks = []
    for i in range(0, n - win, win):
        s = 0
        for k in range(0, win, 3):  # 抽样加速
            d = y[i + k] - x[i + k]
            s += d * d
        rms = (s / (win / 3)) ** 0.5
        peaks.append((i / 48000.0, rms))

    with open(TL, encoding='utf-8') as fh:
        tl = json.load(fh)
    segs = tl['segments']

    expected = []
    for seg in segs:
        for at, name in CUES.get(seg['visual'], []):
            expected.append((seg['start'] + at * seg['dur'], name, seg['visual']))

    print('预期 %d 个音效落点；实际残差 > 300（约 -20dBFS）的窗口 %d 个\n' % (
        len(expected), sum(1 for _, r in peaks if r > 300)))

    # 每个预期点找 ±250ms 内最大残差
    bad = []
    for t, name, visual in expected:
        lo = int((t - 0.25) * 50)
        hi = int((t + 0.35) * 50)
        cand = [(pt, r) for pt, r in peaks[lo:hi]] if lo >= 0 else []
        if not cand:
            bad.append((t, name, visual, None, None))
            continue
        pt, r = max(cand, key=lambda z: z[1])
        db = 20 * (r / 32768.0) ** 0.5 if r > 0 else -99
        # r 是 squared 均值，转 dBFS：sqrt(mean(d^2)) / 32768
        db = 20 * __import__('math').log10(max(1e-9, (r / (win / 3) ** 0.5) / 32768.0))
        status = 'ok' if r > 200 else 'MISS'
        if r <= 200:
            bad.append((t, name, visual, pt, db))
        print('%-11s %-8s 预期 %6.2fs  实测峰值 %6.2fs (%+5.0fms)  %5.1f dB  %s' % (
            visual, name, t, pt, (pt - t) * 1000, db, status))

    print('\n缺失/过弱：%d 个' % len(bad))
    for t, name, visual, pt, db in bad:
        print('  %s %s @ %.2fs -> %s' % (visual, name, t, '未检出' if pt is None else '%.2fs(%.1fdB)' % (pt, db)))
    os.remove(a)
    os.remove(b)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""合成一套讲题视频用的音效（纯本地生成，无外部素材、无版权问题）。

产物：public/audio/sfx/*.wav  (48kHz / 单声道 / 16bit)
    pop     卡片/贴纸弹出
    ding    数字点亮
    tick    轻微提示
    buzz    错误答案
    sprout  小树长出来
    whoosh  换场/滑入
    chime   正确答案（上行和弦）
    swipe   切换/擦除
    pencil  画线
    sparkle 星星爆开
"""
import math
import os
import random
import struct
import wave

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'audio', 'sfx')


def env_exp(n, attack=0.004, decay=8.0):
    """快起慢落包络"""
    a = int(SR * attack)
    out = []
    for i in range(n):
        if i < a:
            e = i / max(1, a)
        else:
            e = math.exp(-decay * (i - a) / SR)
        out.append(e)
    return out


def env_ar(n, rise=0.02, fall=0.9):
    """慢起慢落（whoosh 用）"""
    r = int(SR * rise)
    out = []
    for i in range(n):
        if i < r:
            e = math.sin(math.pi * 0.5 * i / max(1, r))
        else:
            t = (i - r) / max(1, n - r)
            e = math.cos(math.pi * 0.5 * t) ** 2
        out.append(e)
    return out


def sine(freq, dur, amp=0.5, decay=8.0, harm=0.0):
    n = int(SR * dur)
    e = env_exp(n, decay=decay)
    out = []
    for i in range(n):
        t = i / SR
        v = math.sin(2 * math.pi * freq * t)
        if harm:
            v += harm * math.sin(2 * math.pi * freq * 2 * t)
        out.append(v * e[i] * amp)
    return out


def sweep(f0, f1, dur, amp=0.5, decay=10.0):
    n = int(SR * dur)
    e = env_exp(n, decay=decay)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / n
        f = f0 + (f1 - f0) * t
        phase += 2 * math.pi * f / SR
        out.append(math.sin(phase) * e[i] * amp)
    return out


def square_sweep(f0, f1, dur, amp=0.35, decay=6.0):
    n = int(SR * dur)
    e = env_exp(n, decay=decay)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / n
        f = f0 + (f1 - f0) * t
        phase += 2 * math.pi * f / SR
        v = 1.0 if math.sin(phase) >= 0 else -1.0
        # 30Hz 抖颤，做出「错误提示」的粗糙感
        trem = 0.75 + 0.25 * math.sin(2 * math.pi * 30 * i / SR)
        out.append(v * e[i] * amp * trem)
    return out


def noise(dur, amp=0.3, decay=8.0, seed=1):
    rnd = random.Random(seed)
    n = int(SR * dur)
    e = env_exp(n, decay=decay)
    return [(rnd.uniform(-1, 1)) * e[i] * amp for i in range(n)]


class Biquad:
    """RBJ 带通/低通，用来把噪声雕成空气感"""

    def __init__(self, kind, freq, q=1.0, gain=1.0):
        w0 = 2 * math.pi * freq / SR
        alpha = math.sin(w0) / (2 * q)
        cw = math.cos(w0)
        if kind == 'bp':
            b0, b1, b2 = alpha, 0.0, -alpha
            a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
        elif kind == 'lp':
            b0 = (1 - cw) / 2
            b1 = 1 - cw
            b2 = (1 - cw) / 2
            a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
        else:  # hp
            b0 = (1 + cw) / 2
            b1 = -(1 + cw)
            b2 = (1 + cw) / 2
            a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
        self.b0, self.b1, self.b2 = b0 / a0 * gain, b1 / a0 * gain, b2 / a0 * gain
        self.a1, self.a2 = a1 / a0, a2 / a0
        self.z1 = 0.0
        self.z2 = 0.0

    def run(self, x):
        y = self.b0 * x + self.z1
        self.z1 = self.b1 * x - self.a1 * y + self.z2
        self.z2 = self.b2 * x - self.a2 * y
        return y


def whoosh(dur=0.42, amp=0.34):
    """噪声 + 扫频带通：卡片滑入 / 换场"""
    n = int(SR * dur)
    rnd = random.Random(7)
    e = env_ar(n, rise=dur * 0.45, fall=dur * 0.5)
    bp = Biquad('bp', 900, q=1.6)
    out = []
    for i in range(n):
        t = i / n
        x = rnd.uniform(-1, 1)
        y = bp.run(x) * (0.6 + 0.4 * math.sin(math.pi * t))
        out.append(y * e[i] * amp * 3.2)
    return out


def pencil(dur=0.34, amp=0.22):
    """写字/画线的沙沙声"""
    n = int(SR * dur)
    rnd = random.Random(3)
    e = env_ar(n, rise=0.03, fall=0.2)
    bp = Biquad('bp', 2600, q=1.1)
    out = []
    for i in range(n):
        # 断续感：8Hz 起落
        gate = 0.55 + 0.45 * abs(math.sin(2 * math.pi * 8 * i / SR))
        y = bp.run(rnd.uniform(-1, 1))
        out.append(y * e[i] * gate * amp * 2.6)
    return out


def chime(dur=0.95, amp=0.3):
    """上行三音和弦：答对/揭晓"""
    notes = [1046.5, 1318.5, 1568.0]
    n = int(SR * dur)
    out = [0.0] * n
    for k, f in enumerate(notes):
        delay = int(SR * 0.09 * k)
        part = sine(f, dur - 0.09 * k, amp=amp, decay=6.0, harm=0.28)
        for i, v in enumerate(part):
            if delay + i < n:
                out[delay + i] += v
    return out


def sparkle(dur=0.7, amp=0.26, seed=11):
    """高处碎铃：星星爆开"""
    rnd = random.Random(seed)
    n = int(SR * dur)
    out = [0.0] * n
    for k in range(5):
        f = rnd.choice([2093, 2349, 2637, 3136, 3520])
        delay = int(SR * 0.06 * k)
        part = sine(f, 0.28, amp=amp * 0.7, decay=12.0)
        for i, v in enumerate(part):
            if delay + i < n:
                out[delay + i] += v
    return out


def write(name, samples, peak=0.9):
    os.makedirs(OUT, exist_ok=True)
    m = max(1e-9, max(abs(x) for x in samples))
    scale = peak / m
    path = os.path.join(OUT, name + '.wav')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = bytearray()
        for x in samples:
            v = int(max(-1.0, min(1.0, x * scale)) * 32767)
            frames += struct.pack('<h', v)
        w.writeframes(bytes(frames))
    print('%-9s %5.0f ms  %6.1f KB' % (name, len(samples) / SR * 1000, os.path.getsize(path) / 1024))


def mix(*parts):
    n = max(len(p) for p in parts)
    out = [0.0] * n
    for p in parts:
        for i, v in enumerate(p):
            out[i] += v
    return out


def main():
    write('pop', mix(sweep(760, 1500, 0.13, amp=0.5, decay=22.0), noise(0.05, amp=0.18, decay=40.0, seed=5)))
    write('ding', mix(sine(1318.5, 0.5, amp=0.42, decay=7.0, harm=0.3), sweep(1318, 1380, 0.5, amp=0.06, decay=7.0)))
    write('tick', mix(noise(0.035, amp=0.5, decay=70.0, seed=9), sine(2200, 0.035, amp=0.28, decay=60.0)))
    write('buzz', square_sweep(150, 118, 0.38, amp=0.3, decay=5.0))
    write('sprout', mix(sweep(420, 780, 0.2, amp=0.42, decay=16.0), noise(0.09, amp=0.14, decay=34.0, seed=2)))
    write('whoosh', whoosh())
    write('chime', chime())
    write('swipe', mix(noise(0.24, amp=0.34, decay=16.0, seed=4), sweep(900, 260, 0.24, amp=0.2, decay=14.0)))
    write('pencil', pencil())
    write('sparkle', sparkle())
    print('\n输出目录：%s' % OUT)


if __name__ == '__main__':
    main()

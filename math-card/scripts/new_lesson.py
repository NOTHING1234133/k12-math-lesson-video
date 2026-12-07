#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新建一堂课（lesson）——从模板复制一份可编辑的 script.json。

用法：
    python scripts/new_lesson.py --list
    python scripts/new_lesson.py --slug queue_16p
    python scripts/new_lesson.py --slug queue_16p --title "二年级 · 排队问题" --from _template

产物：
    lessons/<slug>/script.json
之后：
    python scripts/tts.py --lesson <slug>          # 配音 + 时间轴
    pwsh -File run.ps1 -Lesson <slug>              # 出片
"""
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS = os.path.join(ROOT, 'lessons')


def arg(flag, default=None):
    if flag in sys.argv:
        i = sys.argv.index(flag)
        if i + 1 < len(sys.argv) and not sys.argv[i + 1].startswith('--'):
            return sys.argv[i + 1]
    return default


def main():
    if '--list' in sys.argv or not os.path.isdir(LESSONS):
        base = LESSONS if os.path.isdir(LESSONS) else ''
        print('现有课时：')
        for d in sorted(os.listdir(base)):
            p = os.path.join(base, d, 'script.json')
            if os.path.exists(p):
                with open(p, encoding='utf-8') as fh:
                    cfg = json.load(fh)
                print('  %-20s %s（%d 段）' % (d, cfg.get('title', ''), len(cfg.get('segments', []))))
        if '--list' in sys.argv:
            return

    slug = arg('--slug')
    if not slug:
        raise SystemExit('缺 --slug。例：python scripts/new_lesson.py --slug queue_16p')

    src_name = arg('--from', '_template')
    src = os.path.join(LESSONS, src_name, 'script.json')
    if not os.path.exists(src):
        src = os.path.join(LESSONS, src_name if src_name.endswith('.json') else src_name + '.json')
    if not os.path.exists(src):
        raise SystemExit('找不到模板：%s' % src)

    dst_dir = os.path.join(LESSONS, slug)
    dst = os.path.join(dst_dir, 'script.json')
    if os.path.exists(dst):
        raise SystemExit('已存在，拒绝覆盖：%s' % dst)

    os.makedirs(dst_dir, exist_ok=True)
    shutil.copyfile(src, dst)

    with open(dst, encoding='utf-8') as fh:
        cfg = json.load(fh)
    cfg['slug'] = slug
    title = arg('--title')
    if title:
        cfg['title'] = title
    with open(dst, 'w', encoding='utf-8') as fh:
        json.dump(cfg, fh, ensure_ascii=False, indent=2)

    print('已建：%s' % dst)
    print('下一步：')
    print('  1. 改 content / segments（口播稿 + 屏幕字 + 画面键）')
    print('  2. python scripts/tts.py --lesson %s' % slug)
    print('  3. pwsh -File run.ps1 -Lesson %s -ForceVoice' % slug)


if __name__ == '__main__':
    main()

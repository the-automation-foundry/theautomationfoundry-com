#!/usr/bin/env python3
"""Cut the painted sheets into web layers: trim, place, give each its paper shadow, export two widths.

    python3 scripts/scene/cut.py [folder of sources, default scripts/scene/art]

Sources are WebPs with alpha (l1..l6, gapt and bridge2, each with a -night twin, and foundry). Prompts: scripts/scene/README.md.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = sys.argv[1] if len(sys.argv) > 1 else f'{HERE}/art'; OUT = f'{HERE}/../../public/scene'; W, H = 1920, 1088
INK = (27, 42, 49)

def load(n):
    im = Image.open(f'{SRC}/{n}.webp').convert('RGBA'); a = np.array(im)
    a[..., 3] = np.where(a[..., 3] < 14, 0, a[..., 3])           # clear faint residue
    return Image.fromarray(a)

def bleed(im, px=9):
    """Push the painted cream edge off the left, right and bottom of the canvas."""
    w, h = im.size
    return im.crop((px, 0, w - px, h - px)).resize((w, h), Image.LANCZOS)

def shadow(im, blur=11, dx=-3, dy=-5, k=.42):
    a = im.getchannel('A').filter(ImageFilter.GaussianBlur(blur)); s = Image.new('RGBA', im.size, INK + (0,))
    s.putalpha(a.point(lambda v: int(v * k))); c = Image.new('RGBA', im.size, INK + (0,)); c.paste(s, (dx, dy)); c.alpha_composite(im)
    return c

def quiet(im, k=.55):
    """Mute the washes; leave the molten iron alone."""
    a = np.array(im).astype(float); c = a[..., :3]; g = (c @ [.299, .587, .114])[..., None]
    sat = (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1); keep = np.clip((sat - .5) / .15, 0, 1)[..., None]
    a[..., :3] = c * keep + (g + (c - g) * k) * (1 - keep); return Image.fromarray(a.astype('uint8'))

def line(im, rgb=(47, 96, 121)):
    """The same drawing before any color: only its dark lines, in slate blue."""
    a = np.array(im).astype(float); g = a[..., :3] @ [.299, .587, .114]
    soft = np.array(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(9))).astype(float)
    al = np.clip((soft - g - 5) / 60, 0, 1) * a[..., 3]; al[al < 40] = 0; o = np.zeros(a.shape, 'uint8'); o[..., :3] = rgb; o[..., 3] = al; return Image.fromarray(o)

def save(im, name, widths, q=58):
    for w in widths:
        o = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        p = f'{OUT}/{name}-{w}.avif'; o.save(p, quality=q, speed=4); print(os.path.basename(p), os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    # far sheets sit flat on the sky, near sheets stand off it
    tune = {1: (5, .16), 2: (7, .3), 3: (7, .3), 4: (9, .36), 5: (8, .26), 6: (13, .42)}
    for t, mute in (('', .85), ('-night', 1)):                   # day, and the same place by moonlight
        for i in range(1, 7):
            im = quiet(load(f'l{i}{t}'), mute)
            if i == 5:                                           # the bluff was painted larger than its place
                k = .78; r = im.resize((round(W * k), round(H * k)), Image.LANCZOS); im = Image.new('RGBA', (W, H)); im.alpha_composite(r, (W - r.width, 95))
            blur, k = tune[i]; save(shadow(bleed(im), blur, -2, -3, k), f'l{i}{t}', (1920, 1200))
        save(bleed(quiet(load(f'gapt{t}'), mute)), f'gap{t}', (1920, 1200))
        box = Image.fromarray((np.array(load('bridge2'))[..., 3] > 40).astype('uint8') * 255).getbbox(); b = load(f'bridge2{t}').crop(box)
        bw = 1066; b = b.resize((bw, round(b.height * bw / b.width)), Image.LANCZOS); iron = Image.new('RGBA', (W, H)); iron.alpha_composite(b, ((W - bw) // 2 + 8, 468))
        save(shadow(iron, 6, 2, 5, .3), f'bridge{t}', (1920, 1200))
        if not t: save(line(iron), 'bridge-plan', (1920, 1200), 40)
    f = quiet(load('foundry')); save(f.resize((2400, 1360), Image.LANCZOS), 'foundry', (2400, 1400)); save(line(f), 'foundry-plan', (1920, 1400), 34)

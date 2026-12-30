#!/usr/bin/env python3
"""Survey map behind the five options: the Current River near Eminence, Missouri, as SVG.

    python3 scripts/scene/topo.py        (needs Pillow, numpy, scipy, contourpy)

Contours every 10 m with a heavier line every 40 m, and the river traced down its valley floor.
art/current-river-dem.png is the elevation grid (16-bit, value / 20 = metres), from the public
Terrain Tiles on AWS, zoom 13, which carry USGS 3DEP elevation data (public domain).
"""
import os, re
import numpy as np
import contourpy
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('SCENE_OUT') or f'{HERE}/../../public/scene'
E = np.array(Image.open(f'{HERE}/art/current-river-dem.png')) / 20          # grid origin is (500, 360)
W, H, X, Y = 860, 800, 140, 60                                              # the part that is drawn

def simplify(p, t):
    keep = np.zeros(len(p), bool); keep[[0, -1]] = 1; todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        d = p[b] - p[a]; q = p[a + 1:b] - p[a]; n = np.hypot(*d)
        far = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n > 1e-6 else np.hypot(*q.T)
        k = far.argmax()
        if far[k] > t: keep[a + 1 + k] = 1; todo += [(a, a + 1 + k), (a + 1 + k, b)]
    return p[keep]

num = lambda v: re.sub(r'^(-?)0\.', r'\1.', ('%.1f' % v).rstrip('0').rstrip('.')) if round(v, 1) else '0'
def path(p, closed):
    """A smooth curve through the midpoints of the simplified line, in relative coordinates."""
    m = (p[:-1] + p[1:]) / 2; cur = np.round(m[0] if closed else p[0], 1); out = [f'M{num(cur[0])} {num(cur[1])}']
    for c, e in [(p[i], m[i]) for i in range(1, len(m))] + [(p[-1], m[0] if closed else p[-1])]:
        c = np.round(c - cur, 1); e = np.round(e - cur, 1); cur = cur + e
        out.append('q' + ' '.join(map(num, (*c, *e))))
    return ''.join(out).replace(' -', '-')

# contours
Z = nd.gaussian_filter(E, 3.4)[Y:Y + H, X:X + W]; gen = contourpy.contour_generator(z=Z)
def contours(levels):
    d = []
    for level in levels:
        for p in gen.lines(level):
            closed = np.allclose(p[0], p[-1])
            if np.hypot(*np.diff(p, axis=0).T).sum() < (26 if closed else 10): continue
            q = simplify(p, .55)
            if len(q) > 3: d.append(path(q, closed))
    return ''.join(d)
index = contours(range(200, 400, 40)); fine = contours([l for l in range(160, 400, 10) if l % 40])

# the river: cheapest walk along the valley floor between points on its course
L = nd.gaussian_filter(E, 1.5); X0, Y0 = 60, 100; sub = L[Y0::2, X0::2]; h2, w2 = sub.shape
cost = .12 + np.clip(sub - nd.minimum_filter(sub, 31), 0, 40) ** 1.3 + np.hypot(*np.gradient(sub)) * .6
I = np.arange(h2 * w2).reshape(h2, w2); R, C, V = [], [], []
for dy, dx, q in ((0, 1, 1), (1, 0, 1), (1, 1, 1.414), (1, -1, 1.414)):
    A = I[:h2 - dy, max(0, -dx):w2 - max(0, dx)]; B = I[dy:, max(0, dx):w2 + min(0, dx)]
    v = (cost.ravel()[A] + cost.ravel()[B]) * q / 2; R += [A.ravel(), B.ravel()]; C += [B.ravel(), A.ravel()]; V += [v.ravel()] * 2
G = coo_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), shape=(h2 * w2,) * 2).tocsr()
way = [(70, 202), (245, 300), (530, 205), (630, 340), (585, 570), (645, 655), (770, 545), (850, 600), (860, 720), (930, 795), (1010, 750), (1100, 690)]
P = []
for (ax, ay), (bx, by) in zip(way, way[1:]):
    s, t = I[(ay - Y0) // 2, (ax - X0) // 2], I[(by - Y0) // 2, (bx - X0) // 2]
    _, prev = dijkstra(G, indices=s, return_predecessors=True); q = [t]
    while q[-1] != s: q.append(prev[q[-1]])
    P += q[::-1]
P = np.array(P); r = np.c_[nd.gaussian_filter1d(P % w2 * 2. + X0, 7) - X, nd.gaussian_filter1d(P // w2 * 2. + Y0, 7) - Y]
river = path(simplify(r[(r[:, 0] > -60) & (r[:, 0] < W + 60)], .35), False)

def out(name, thin, thick, bank, water):
    g = lambda d, w, c, o=1: f'<path d="{d}" stroke="{c}" stroke-width="{w}"' + (f' stroke-opacity="{o}"' if o < 1 else '') + '/>'
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W * 2}" height="{H * 2}" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linejoin="round" stroke-linecap="round">'
           + g(fine, .42, *thin) + g(index, .72, *thick) + g(river, 7.6, bank) + g(river, 6.3, water) + '</svg>\n')
    open(f'{OUT}/{name}.svg', 'w').write(svg); print(name, len(svg) // 1024, 'KB')
out('current-river', ('#46697a', .42), ('#2f5568', .8), '#2f6079', '#a9c4cf')
out('current-river-night', ('#96b8c7', .26), ('#96b8c7', .5), '#7ea3b3', '#35586a')

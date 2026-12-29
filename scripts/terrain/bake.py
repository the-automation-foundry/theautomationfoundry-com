#!/usr/bin/env python3
"""Bake the homepage's landform from public elevation and river data.

    python3 scripts/terrain/bake.py                      # Maramec Iron Works
    python3 scripts/terrain/bake.py --lat 37.57 --lon -90.73 --label "Taum Sauk"

Writes:
    public/terrain/block.bin   heights + distance-to-river grid for the hero block
    src/data/terrain.json         grid size, height range, marker position, label
    src/data/figures.json         SVG paths: the elevation profile and the line figure
    public/terrain/paper.webp     tiling paper grain

Sources: AWS Terrain Tiles (USGS 3DEP in the US, public domain) and OpenStreetMap
waterways (ODbL, credited in the footer). Needs numpy, scipy and Pillow.
"""
import argparse, gzip, io, json, math, os, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
Z, W, H, STEP = 13, 960, 640, 2     # zoom, crop in tile pixels, downsample
QUANT = 0.1                          # meters per stored step

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lat', type=float, default=37 + 57.329 / 60)
    ap.add_argument('--lon', type=float, default=-(91 + 32.009 / 60))
    ap.add_argument('--label', default='Maramec Iron Works')
    ap.add_argument('--year', default='1826')
    ap.add_argument('--osm', help='saved Overpass response, to skip the request')
    a = ap.parse_args()
    n = 2 ** Z * 256
    X = lambda lon: (lon + 180) / 360 * n
    Y = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    x0, y0 = int(X(a.lon) - W * .484), int(Y(a.lat) - H * .479)

    # Elevation. Decode, then smooth just enough to hide sensor noise.
    tx0, ty0, tx1, ty1 = x0 // 256, y0 // 256, (x0 + W) // 256, (y0 + H) // 256
    def tile(t):
        u = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png'
        im = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=30).read())).convert('RGB')).astype(float)
        return t, im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
    big = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    with ThreadPoolExecutor(8) as ex:
        for (i, j), t in ex.map(tile, [(i, j) for i in range(tx0, tx1 + 1) for j in range(ty0, ty1 + 1)]):
            big[(j - ty0) * 256:(j - ty0 + 1) * 256, (i - tx0) * 256:(i - tx0 + 1) * 256] = t
    ox, oy = x0 - tx0 * 256, y0 - ty0 * 256
    land = gaussian_filter(big, 1.6)[oy:oy + H, ox:ox + W]
    grid = land[::STEP, ::STEP]

    # Rivers, drawn large and reduced to a distance field so the line stays crisp.
    unx = lambda px: px / n * 360 - 180
    uny = lambda py: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py / n))))
    if a.osm:
        els = json.load(open(a.osm))['elements']
    else:
        box = f'{uny(y0 + H)},{unx(x0)},{uny(y0)},{unx(x0 + W)}'
        q = f'[out:json][timeout:30];(way["waterway"~"river|stream"]["name"]({box}););out geom;'
        req = urllib.request.Request('https://overpass-api.de/api/interpreter',
                                     urllib.parse.urlencode({'data': q}).encode(), {'User-Agent': 'terrain-bake/1.0'})
        els = json.load(urllib.request.urlopen(req, timeout=45))['elements']
    S = 2
    im = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(im)
    for e in els:
        pts = [((X(p['lon']) - x0) * S, (Y(p['lat']) - y0) * S) for p in e['geometry']]
        d.line(pts, fill=255, width=9 if e['tags']['waterway'] == 'river' else 2, joint='curve')
    m = np.asarray(im) > 0
    sd = (distance_transform_edt(~m) - distance_transform_edt(m)) / S      # tile px, signed
    river = np.clip(np.round(sd[::S * STEP, ::S * STEP] * 10 + 128), 0, 255).astype(np.uint8)

    gh, gw = grid.shape
    lo, hi = float(grid.min()), float(grid.max())
    q = np.round((grid - lo) / QUANT).astype(np.int32)
    r = q.copy(); r[:, 1:] -= q[:, :-1]; r2 = r.copy(); r2[1:] -= r[:-1]
    planes = np.frombuffer(r2.astype('<i2').tobytes(), np.uint8).reshape(-1, 2).T.tobytes()
    blob = gzip.compress(planes + river.tobytes(), 9, mtime=0)
    os.makedirs(f'{ROOT}/public/terrain', exist_ok=True); os.makedirs(f'{ROOT}/src/data', exist_ok=True)
    open(f'{ROOT}/public/terrain/block.bin', 'wb').write(blob)
    json.dump({'w': gw, 'h': gh, 'quant': QUANT, 'min': round(lo, 2), 'max': round(hi, 2),
               'cell': round(40075016.7 * math.cos(math.radians(a.lat)) / n * STEP, 3),
               'marker': [round((X(a.lon) - x0) / W, 4), round((Y(a.lat) - y0) / H, 4)],
               'label': a.label, 'year': a.year}, open(f'{ROOT}/src/data/terrain.json', 'w'), indent=2)

    # Elevation profile: the steadiest climb out of the valley from the marker.
    mx, my = X(a.lon) - x0, Y(a.lat) - y0
    best = None
    for deg in range(0, 360, 4):
        t = np.linspace(0, 270, 200)
        px, py = mx + t * math.cos(math.radians(deg)), my + t * math.sin(math.radians(deg))
        if px.min() < 0 or py.min() < 0 or px.max() >= W or py.max() >= H: continue
        p = map_coordinates(land, [py, px], order=1)
        drop = np.maximum(0, np.maximum.accumulate(p) - p).max()
        score = (p[-1] - p[0]) - 1.5 * drop
        if best is None or score > best[0]: best = (score, p, deg)
    p = gaussian_filter(best[1], 1.2); p = (p - p.min()) / (p.max() - p.min())
    prof = [[round(i / 199, 4), round(float(v), 4)] for i, v in enumerate(p)]

    # Line figure: strands that start tangled and settle into parallel contours.
    rng = np.random.default_rng(1826); strands = []; N = 13
    for i in range(N):
        t = np.linspace(0, 1, 260); calm = np.clip((t - .12) / .5, 0, 1); calm = calm * calm * (3 - 2 * calm)
        k = (1 - calm) ** 1.3; ph = rng.uniform(0, 6.28, 6); f = rng.uniform(5, 13, 3)
        x = 1200 * t + k * (95 * np.sin(f[0] * 3 * t + ph[0]) + 60 * np.sin(f[1] * 3.4 * t + ph[1]))
        lane = 24 + i * 16 + 13 * np.sin(5.2 * t + .4) * calm + 5 * np.sin(11 * t + i * .13)
        y = lane * calm + (120 + 78 * np.sin(f[2] * 3 * t + ph[2]) + 34 * np.sin(f[0] * 4 * t + ph[3])) * (1 - calm)
        strands.append('M' + 'L'.join(f'{u:.1f} {v:.1f}' for u, v in zip(x, y)))
    json.dump({'profile': prof, 'profileBearing': best[2], 'strands': strands}, open(f'{ROOT}/src/data/figures.json', 'w'))

    # Paper grain: soft mottling, a few short fibers, tiles without a seam.
    s = 256; g = gaussian_filter(rng.normal(size=(s, s)), .7, mode='wrap') * 1.1
    g += gaussian_filter(rng.normal(size=(s, s)), 2.2, mode='wrap') * 2.2
    fib = Image.new('L', (s * 3, s * 3), 0); d = ImageDraw.Draw(fib)
    for _ in range(40):
        fx, fy = rng.uniform(s, 2 * s, 2); an = rng.uniform(0, 6.28); L = rng.uniform(6, 20); pts = [(fx, fy)]
        for _ in range(8): an += rng.normal(0, .25); fx += L / 8 * math.cos(an); fy += L / 8 * math.sin(an); pts.append((fx, fy))
        for dx in (-s, 0, s):
            for dy in (-s, 0, s): d.line([(u + dx, v + dy) for u, v in pts], fill=int(rng.uniform(50, 130)))
    g -= np.asarray(fib)[s:2 * s, s:2 * s] / 60
    g = np.clip(g / 6, -1, 1)
    # Opaque and nearly flat, so it compresses well; multiplied over the page color in CSS.
    grey = np.clip(252.5 + g * 9, 0, 255).astype(np.uint8)
    Image.fromarray(np.stack([grey, grey, (grey * .995).astype(np.uint8)], -1)).save(f'{ROOT}/public/terrain/paper.webp', quality=88, method=6)
    print(f'grid {gw}x{gh}, {lo:.0f}-{hi:.0f} m, block {len(blob) / 1024:.0f} KB, rivers {len(els)}, bearing {best[2]}')

if __name__ == '__main__':
    main()

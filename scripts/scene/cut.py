#!/usr/bin/env python3
"""Turn the art originals into the web layers in public/scene/.

    python3 scripts/scene/cut.py [land] [gap] [span] [foot]     (default: all; needs Pillow, numpy, scipy)

land  l1..l6, the six planes of the hero valley. gap, the river gap behind the bridge.
span  the bridge, cut into parts that go up as you scroll (reads the gap, so run gap first).
foot  the footer drawing, with its ink lifted off the paper so it sits on any background.
Prompts and the drawing style: scripts/scene/README.md.
"""
import concurrent.futures as cf, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ART = f'{HERE}/art'; OUT = os.environ.get('SCENE_OUT') or f'{HERE}/../../public/scene'
W, H = 1920, 1088
A = lambda im: np.array(im).astype(float)
art = lambda n: Image.open(f'{ART}/{n}.webp')
def alpha(n): return np.clip((A(art(n).convert('RGBA'))[..., 3] - 24) / 200, 0, 1)

# ── land and gap ──────────────────────────────────────────────
def fill(a, al, to):
    """Carry the far ridges on downward, so scrolling never opens a gap under them."""
    for x in range(a.shape[1]):
        ys = np.where(al[:, x] > .98)[0]
        if len(ys) < 3: continue
        b = max(ys.max() - 5, ys.min() + 1); n = max(1, min(60, b - ys.min())); r = np.arange(b, to); t = (r - b) % (2 * n)
        a[b:to, x] = a[b - np.where(t < n, t, 2 * n - t), x]; al[b:to, x] = 1
    return a, al

def plane(job):
    n, t = job; al = alpha(n)                                    # the day outline cuts the night twin too
    a = A(art(n + t).convert('RGB'))
    if n + t == 'l1-night': a = (a @ [.299, .587, .114])[..., None] * np.array([.80, 1.03, 1.13])
    if n in ('l1', 'l2'): a, al = fill(a, al, 1330)
    size = (1920, 1088) if n == 'gap' else (1920, 1280)
    im = Image.fromarray(np.dstack([a, al * 255]).clip(0, 255).astype('uint8')).resize(size, Image.LANCZOS)
    for w in (1920, 1200):
        (im if w == 1920 else im.resize((1200, round(size[1] * 1200 / 1920)), Image.LANCZOS)).save(f'{OUT}/{n}{t}-{w}.avif', quality=52, speed=5)
    return n + t

# ── bridge ────────────────────────────────────────────────────
# Scene space is 1920x1088. Bridge space is 2048x768, with the bridge in BOX.
BOX = (1, 142, 2046, 667)
S = 1066 / 2048; X0 = (W - 1066) // 2 + 8; Y0 = 469 - 144 * S; rng = np.random.default_rng(7)
def bridge(t):
    al = alpha('bridge'); y, x = np.where(al > .2); im = np.dstack([np.array(art('bridge' + t).convert('RGB')), (al * 255).astype('uint8')])
    im = Image.fromarray(im).crop((x.min(), y.min(), x.max() + 1, y.max() + 1)).resize((BOX[2] - BOX[0], BOX[3] - BOX[1]), Image.LANCZOS)
    o = Image.new('RGBA', (2048, 768)); o.paste(im, BOX[:2]); a = np.array(o); a[..., 3] = np.where(a[..., 3] < 14, 0, a[..., 3]); return a

def span():
    global day, FOOT, EXT, HH, yy, xx, mx, al, low, half, xs, c, arch, edge, pier, below, d, rail, key, rib, deck, ro, rr, fl, Y, X, front, DAYGAP, _g, _d, _e, _v, _l, _n, _s
    day=bridge(''); FOOT=653; EXT=365; HH=768+EXT
    yy,xx=np.mgrid[0:HH,0:2048]; mx=np.minimum(xx,2047-xx)
    # lower edge of the arch, per column, from the day art
    al=day[...,3]>120; low=np.array([np.where(al[:600,x])[0].max() if al[:600,x].any() else 0 for x in range(2048)]).astype(float)
    half=np.minimum(low[:1024],low[1024:][::-1]); xs=np.arange(215,985); c=np.polyfit(xs-1024,(low[xs]+low[2047-xs])/2,6); 
    arch=np.polyval(c,np.minimum(np.arange(2048),2047-np.arange(2048))-1024.)
    # masks
    edge=np.interp(np.arange(HH),[0,246,283,284,363,477,512,514,550,552,553,HH],[156,156,156,142,142,146,158,163,168,168,240,300])
    pier=(mx<edge[:,None])&(yy>=247)&((yy<553)|(mx<330)); 
    below=(yy>arch[None,:])&(mx>=200)
    d=nd.distance_transform_edt(~below); rail=(yy<247)
    key=(~rail)&(np.abs(xx-1024)<=17.5)&(yy<345)
    rib=(~pier)&(~rail)&(~key)&((d<=31)|((mx<204)&(yy>488)))
    deck=(~pier)&(~rail)&(~key)&(~rib)
    def tall(src,flip):
        """Full pier height: repeat the lowest two courses down to the ledge, keeping the batter."""
        o=np.zeros((HH,2048,4),float); o[:768]=src; o[FOOT-1:]=0
        e=lambda y:212+(y-653)*.2
        for side in (0,1):
            for k in range(5):
                srcflip=(k%2==0)
                for r in range(73):
                    Y=FOOT-1+k*73+r; s=579+r; row=src[s] if not srcflip else src[s][::-1]
                    row=row[:300]; xo=np.arange(0,320); xi=15+(xo-15)*(e(s)-15)/(e(Y)-15)
                    v=np.stack([np.interp(xi,np.arange(300),row[:,ch]) for ch in range(4)],-1); v[xi>e(s)+3]=0; v[xi<11]=0
                    if side==0: o[Y,:320]=v
                    else: o[Y,2048-320:]=v[::-1]
        return o
    def place(a):
        im=Image.fromarray(np.clip(a,0,255).astype('uint8')); im=im.resize((1066,round(HH*S)),Image.LANCZOS)
        o=Image.new('RGBA',(W,H)); o.alpha_composite(im.crop((0,0,1066,min(im.height,H-round(Y0)))),(X0,round(Y0))); return o
    def quiet(im,k=.85):
        a=A(im);c=a[...,:3];g=(c@[.299,.587,.114])[...,None];a[...,:3]=g+(c-g)*k;return Image.fromarray(a.astype('uint8'))
    def noise(n,s,amp): v=nd.gaussian_filter1d(rng.normal(size=n+200),s)[100:-100]; return v/v.std()*amp
    # where rock stands in front of the masonry: a ragged line up the outer edge, and across the foot
    ro=446+noise(H,7,2.6)+noise(H,1.3,.8); rr=1494+noise(H,7,2.6)+noise(H,1.3,.8)
    # the foot follows the gravel bank, a few pixels above the waterline of art/gap.webp
    fl=np.interp(np.arange(W),[380,473,577,667,1260,1357,1493],[898,885,868,858,875,882,897])+noise(W,9,1.6)+noise(W,1.5,.8)
    Y,X=np.mgrid[0:H,0:W]
    front=(Y>fl[None,:])
    DAYGAP=A(Image.open(f'{OUT}/gap-1920.avif').convert('RGBA'))
    # shrubs already painted on the bank stay in front of the masonry's outer corners, along a leafy slope
    _g=DAYGAP[...,:3]; _d=_g[...,1]-_g[...,2]; _v=nd.gaussian_filter((_d>8).astype(float),2.2)>.42
    _x=np.arange(W); _s=np.interp(_x,[430,452,474,488],[846,858,878,900])*(_x<960)+np.interp(_x,[1446,1460,1482,1506],[906,884,862,848])*(_x>=960)
    _s+=6*np.abs(np.sin(_x/5.5+1.2*np.sin(_x/13)))-3+noise(W,1.6,1.2)
    front|=_v&(Y>_s[None,:])&((X<488)|(X>1446))
    def line(im,rgb=(47,96,121)):
        a=A(im);g=a[...,:3]@[.299,.587,.114]; soft=A(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(9)))
        l=np.clip((soft-g-4)/30,0,1)*a[...,3]; l[l<30]=0; o=np.zeros(a.shape,'uint8'); o[...,:3]=rgb; o[...,3]=l; return Image.fromarray(o)
    def cut(im,m): a=A(im); a[...,3]*=m; return Image.fromarray(a.astype('uint8'))
    for t in ('', '-night'):
        src=bridge(t).astype(float)
        full=tall(src,0)
        # the side of the pier that faces the river falls into shade
        P={}
        for n,m in dict(pier=pier,rib=rib,deck=deck,key=key,rail=rail).items():
            a=full.copy(); a[...,3]*=m; P[n]=place(a) if t else quiet(place(a))
        P['pier']=cut(P['pier'],nd.gaussian_filter((~front).astype(float),.6))
        whole=Image.new('RGBA',(W,H)); [whole.alpha_composite(P[n]) for n in ('pier','rib','deck','key','rail')]
        # contact shade: soft wide fall to the right plus a tight dark seam where stone meets rock
        gap=Image.open(f'{OUT}/gap{t}-1920.avif').convert('RGBA'); ga=A(gap)[...,3]/255
        pa=A(P['pier'])[...,3]/255; seam=np.clip(nd.gaussian_filter(pa,2.2)*1.5,0,1)*.4*(Y<fl[None,:]-6); wide=nd.shift(nd.gaussian_filter(pa,13)*(Y<fl[None,:]),(5,3))*.42
        thin=nd.shift(nd.gaussian_filter(A(whole)[...,3]/255,6),(5,2))*.2
        sh=np.zeros((H,W,4)); sh[...,:3]=(27,42,49); sh[...,3]=np.maximum(np.maximum(seam,wide)*(ga>.9),thin*(1-pa))*255; P['shade']=Image.fromarray(sh.astype('uint8'))
        if not t: P['plan']=line(whole)
        for n,im in P.items():
            for w in (1920,1200):
                (im if w==1920 else im.resize((1200,680),Image.LANCZOS)).save(f'{OUT}/span-{n}{t}-{w}.avif',quality=40 if n=='plan' else 58,speed=4)

# ── footer ────────────────────────────────────────────────────
def foot():
    a = A(art('footer').convert('RGB').resize((1536, 1024)))[520:]
    paper = np.median(a[:30].reshape(-1, 3), 0); al = np.clip((np.clip((paper - a).max(2) / paper.max(), 0, 1) - .018) / .80, 0, 1)
    ink = np.clip((a - paper * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0, 255)
    warm = np.clip(((a[..., 0] - a[..., 2]) - 26) / 40, 0, 1)[..., None]
    night = np.array([176, 199, 206]) * (1 - warm) + np.array([214, 140, 98]) * warm
    for c, l, n in ((ink, al ** .85, 'day'), (night, al, 'night')):
        Image.fromarray(np.dstack([c, l * 255]).astype('uint8')).save(f'{OUT}/foot-{n}.webp', quality=82, alpha_quality=88)

if __name__ == '__main__':
    what = sys.argv[1:] or ['land', 'gap', 'span', 'foot']; os.makedirs(OUT, exist_ok=True)
    jobs = [(n, t) for n in ([f'l{i}' for i in range(1, 7)] if 'land' in what else []) + (['gap'] if 'gap' in what else []) for t in ('', '-night')]
    with cf.ProcessPoolExecutor(4) as ex: print(*ex.map(plane, jobs))
    if 'span' in what: span()
    if 'foot' in what: foot()

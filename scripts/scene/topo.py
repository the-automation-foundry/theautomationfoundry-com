#!/usr/bin/env python3
"""Survey map behind "A new model": the Current River near Eminence, Missouri.

    python3 scripts/scene/topo.py        (needs Pillow, numpy, scipy)

Contours every 10 m with a heavier line every 50 m, and the river traced down its valley floor.
art/current-river-dem.png is the elevation grid (16-bit, value / 20 = metres), from the public
Terrain Tiles on AWS, zoom 13, which carry USGS 3DEP elevation data (public domain).
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('SCENE_OUT') or f'{HERE}/../../public/scene'
E = np.zeros((1280, 1792)); E[360:1220, 500:1620] = np.array(Image.open(f'{HERE}/art/current-river-dem.png')) / 20
x0,y0,w,h=640,500,860,460;K=3
e=nd.zoom(nd.gaussian_filter(E,2.6)[y0:y0+h,x0:x0+w],K,order=3)
gy,gx=np.gradient(e);g=np.maximum(np.hypot(gx,gy),1e-4)
def lines(step,wd):
    d=np.abs((e/step+.5)%1-.5)*step/g;return np.clip(wd-d+.5,0,1)*np.clip(g/.024,0,1)
# the river: cheapest walk along the valley floor between points on its course, drawn at a steady width
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
L=nd.gaussian_filter(E,1.5);X0,Y0,X1,Y1=560,460,1560,1160;sub=L[Y0:Y1:2,X0:X1:2];H2,W2=sub.shape;floor=nd.minimum_filter(sub,31);cost=.12+np.clip(sub-floor,0,40)**1.3+np.hypot(*np.gradient(sub))*.6
I=np.arange(H2*W2).reshape(H2,W2);R=[];C=[];V=[]
for dy,dx,q in((0,1,1),(1,0,1),(1,1,1.414),(1,-1,1.414)):
    A=I[:H2-dy,max(0,-dx):W2-max(0,dx)];B=I[dy:,max(0,dx):W2+min(0,dx)];v=(cost.ravel()[A]+cost.ravel()[B])*q/2;R+=[A.ravel(),B.ravel()];C+=[B.ravel(),A.ravel()];V+=[v.ravel()]*2
G=coo_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(C))),shape=(H2*W2,)*2).tocsr()
way=[(570,562),(745,660),(1030,565),(1130,700),(1085,930),(1145,1015),(1270,905),(1350,960),(1400,1140)];P=[]
for (ax,ay),(bx,by) in zip(way,way[1:]):
    s0=I[(ay-Y0)//2,(ax-X0)//2];t0=I[(by-Y0)//2,(bx-X0)//2];_,pr=dijkstra(G,indices=s0,return_predecessors=True);q=[t0]
    while q[-1]!=s0:q.append(pr[q[-1]])
    P+=q[::-1]
P=np.array(P);px=nd.gaussian_filter1d((P%W2*2+X0).astype(float),7);py=nd.gaussian_filter1d((P//W2*2+Y0).astype(float),7)
from PIL import ImageDraw
im=Image.new('L',(w*K,h*K));wd=np.interp(np.arange(len(px)),np.arange(0,len(px),40),np.random.default_rng(3).uniform(5.2,8.4,len(range(0,len(px),40))))
dr=ImageDraw.Draw(im)
for i in range(len(px)):
    cx,cy,q=(px[i]-x0)*K,(py[i]-y0)*K,wd[i]*K/2;dr.ellipse((cx-q,cy-q,cx+q,cy+q),fill=255)
ins=np.array(im)>127;D=nd.gaussian_filter(nd.distance_transform_edt(ins)-nd.distance_transform_edt(~ins),1.6)
riv=np.clip(D+.5,0,1);bank=np.clip(1.1-np.abs(D),0,1);rip=np.clip(1-np.abs((D+1.2)%4.2-2.1)*1.1,0,1)*(D>2)
fine=lines(10,.75)*(1-riv);idx=lines(50,1.45)*(1-riv)

def out(paper,c1,a1,c2,a2,c3,a3,c4,a4,name):
    col=np.ones(e.shape+(3,))*np.array(paper)
    for c,a in((c3,riv*a3),(c1,fine*a1),(c2,idx*a2),(c4,np.maximum(bank,rip*.4)*a4)):col+=(np.array(c)-col)*a[...,None]
    im=Image.fromarray(col.clip(0,255).astype('uint8'))
    for W_ in(2400,1300):o=im.resize((W_,round(W_*h/w)),Image.LANCZOS);o.save(f'{OUT}/{name}-{W_}.avif',quality=46,speed=5)
out((239,234,223),(176,104,60),.36,(166,88,44),.6,(150,186,200),.62,(47,96,121),.6,'topo')
out((23,37,43),(122,152,165),.27,(150,180,192),.42,(62,100,118),.7,(140,185,205),.6,'topo-night')

import numpy as np, os
from PIL import Image
from scipy import ndimage as nd
a=np.asarray(Image.open('/home/claude/work/gaia/art/gaia.png').convert('RGB')).astype(np.float32)/255; keep=np.load('/tmp/sea.npy'); H,W=keep.shape
T=np.asarray(Image.open('/tmp/sea-tile.png')).astype(np.float32)/255; N=T.shape[0]; tm=T.mean((0,1))
lab,n=nd.label(~keep[3:-3,3:-3]); lab=np.pad(lab,3,mode='edge'); land=np.zeros((H,W),bool); cl=np.zeros((H,W),bool)
for i in range(1,n+1):
    m=lab==i; ys,xs=np.where(m); edge=xs.min()<14 or xs.max()>W-15 or ys.min()<14 or ys.max()>H-15
    if edge and 150<len(ys)<3000: cl|=m
    elif len(ys)>8000: land|=m
wa=keep&~cl; w=nd.gaussian_filter(wa.astype(np.float32),26)+1e-4; low=np.stack([nd.gaussian_filter(a[...,i]*wa,26)/w for i in range(3)],-1)
yy,xx=np.mgrid[:H,:W]; sea=low+T[yy%N,xx%N]-tm; bp=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy)).astype(np.float32)
rng=np.random.default_rng(3); no=nd.gaussian_filter(rng.random((H,W)).astype(np.float32),7); no=(no-no.min())/(no.max()-no.min())
f=np.clip((bp-6-26*no)/52,0,1); f=f*f*(3-2*f)                       # 0 at the rim: sea; 1: the painting
area=nd.gaussian_filter(nd.binary_dilation(cl,iterations=22).astype(np.float32),5)*(1-np.clip(nd.gaussian_filter(nd.binary_dilation(land,iterations=9).astype(np.float32),2.5)*1.2,0,1))
k=(area*(1-f))[...,None]; o=a*(1-k)+sea*k
Image.fromarray((np.clip(o,0,1)*255+.5).astype('uint8')).save('/home/claude/wt-hero/assets/gaia/gaia.webp',quality=90,method=6); print('changed px',int((k>.02).sum()),'land touched',int((k[land]>.02).sum()),os.path.getsize('/home/claude/wt-hero/assets/gaia/gaia.webp')//1024,'KB')

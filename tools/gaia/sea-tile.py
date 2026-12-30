import numpy as np
from PIL import Image
from scipy import ndimage as nd
rng=np.random.default_rng(7)
a=np.asarray(Image.open('/home/claude/work/gaia/art/gaia.png').convert('RGB')).astype(np.float32)/255
keep=np.load('/tmp/sea.npy'); er=nd.binary_erosion(keep,iterations=4)
er[790:1020,370:670]=0; er[:130,90:410]=0; er[400:460,395:470]=0; er[1410:1500,450:570]=0
w=nd.gaussian_filter(keep.astype(np.float32),22)+1e-4
low=np.stack([nd.gaussian_filter(a[...,i]*keep,22)/w for i in range(3)],-1)
mean=a[er].mean(0); D=a-low+mean
P,S=52,36; O=P-S; N=S*14
ok=nd.uniform_filter(er.astype(np.float32),P,mode='constant',origin=0)>.9995
ys,xs=np.where(ok); ys=ys-P//2; xs=xs-P//2; print('patches',len(ys),'mean',mean,'tile',N)
def cut(E):   # vertical seam through E (h x w): boolean mask, True right of the seam
    h,w_=E.shape; C=E.copy()
    for i in range(1,h):
        l=np.r_[np.inf,C[i-1,:-1]]; r=np.r_[C[i-1,1:],np.inf]; C[i]+=np.minimum(np.minimum(l,C[i-1]),r)
    j=int(C[-1].argmin()); m=np.zeros((h,w_),bool)
    for i in range(h-1,-1,-1):
        m[i,j:]=1
        if i: lo=max(0,j-1); j=lo+int(C[i-1,lo:j+2].argmin())
    return m
T=np.zeros((N,N,3),np.float32); F=np.zeros((N,N),bool); use=np.zeros(len(ys))
for gy in range(N//S):
    for gx in range(N//S):
        iy=(np.arange(P)+gy*S)%N; ix=(np.arange(P)+gx*S)%N; t=T[np.ix_(iy,ix)]; f=F[np.ix_(iy,ix)]
        c=rng.choice(len(ys),min(2600,len(ys)),replace=False); 
        cost=np.array([(((D[ys[k]:ys[k]+P,xs[k]:xs[k]+P]-t)**2).sum(-1)*f).sum() if f.any() else rng.random() for k in c])
        # streaky, lively patches rather than the flattest that always fit; and none twice nearby
        var=np.array([D[ys[k]:ys[k]+P,xs[k]:xs[k]+P,1].std() for k in c]); cost=cost*(1+use[c])/(var+.012)
        k=c[rng.choice(np.argsort(cost)[:4])]; use[np.hypot(ys-ys[k],xs-xs[k])<26]+=1.2
        p=D[ys[k]:ys[k]+P,xs[k]:xs[k]+P]; m=np.ones((P,P),bool); E=((p-t)**2).sum(-1)
        if f[S//2,:O//2].any() or f[P//2,0]: m[:,:O]&=cut(E[:,:O])
        if f[P//2,-1]: m[:,-O:]&=cut(E[:,-O:][:,::-1])[:,::-1]
        if f[0,P//2]: m[:O]&=cut(E[:O].T).T
        if f[-1,P//2]: m[-O:]&=cut(E[-O:][::-1].T).T[::-1]
        m|=~f; mm=np.clip(nd.gaussian_filter(m.astype(np.float32),.8),0,1)[...,None]; mm[~f]=1
        T[np.ix_(iy,ix)]=t*(1-mm)+p*mm; F[np.ix_(iy,ix)]=1
T=np.stack([T[...,i]-nd.gaussian_filter(T[...,i],40,mode='wrap')+mean[i] for i in range(3)],-1)
im=Image.fromarray((np.clip(T,0,1)*255+.5).astype('uint8')); im.save('/tmp/sea-tile.png')
import os; im.save('/home/claude/wt-hero/assets/gaia/sea.webp',quality=88,method=6); print(os.path.getsize('/home/claude/wt-hero/assets/gaia/sea.webp')//1024,'KB')
W=Image.new('RGB',(N*2,N*2)); [W.paste(im,(x*N,y*N)) for x in (0,1) for y in (0,1)]
R=Image.new('RGB',(N*2+420,N*2)); R.paste(W,(0,0)); R.paste(Image.open('/home/claude/work/gaia/art/gaia.png').convert('RGB').crop((370,390,790,1398)),(N*2,0)); R.save('/tmp/t.jpg',quality=92)

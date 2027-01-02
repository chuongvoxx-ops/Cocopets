"""stage 7b: a small triangle whose corner takes another island's colour (skin on hair, light on dark) draws its corners in"""
import numpy as np
from PIL import Image
W_='/tmp/w-boy5/';u=dict(np.load(W_+'uvd.npz'));lo=np.load(W_+'low.npz');nm=[str(x) for x in lo['names']];f=u['f'].copy();uv=u['uv'];IM=np.stack([np.pad(np.asarray(Image.open(W_+'sheet%d.webp'%g).convert('RGB')).astype(float)/255,((0,1),(0,1),(0,0)),'edge') for g in range(int(u['pg'].max())+1)]);PGf=u['pg'][f[:,0]]
def samp(t):
    gp=PGf.reshape((-1,)+(1,)*(t.ndim-2));x=(t*1024-.5).clip(0,1022.9);i=x.astype(int);d=(x-i)[...,None];g=lambda a,b:IM[gp,i[...,1]+b,i[...,0]+a];return (g(0,0)*(1-d[...,0,:])+g(1,0)*d[...,0,:])*(1-d[...,1,:])+(g(0,1)*(1-d[...,0,:])+g(1,1)*d[...,0,:])*d[...,1,:]
q=uv[f];sz=np.ptp(q,axis=1).max(1)*1024;C=samp(q.mean(1));K=samp(q*.94+q.mean(1,keepdims=True)*.06);df=np.abs(K-C[:,None]).sum(2).max(1);hair=np.isin(lo['l'][u['vi'][f[:,0]]],[nm.index(k) for k in('head','pony','lockR','lockL') if k in nm])&(C[:,1]<C[:,0]*.5)&~((lo['P'][u['vi'][f]].mean(1)[:,2]<1.40)&(lo['P'][u['vi'][f]].mean(1)[:,2]>1.26)&(lo['P'][u['vi'][f]].mean(1)[:,0]<.120)&(lo['P'][u['vi'][f]].mean(1)[:,0]>.03)&(np.abs(lo['P'][u['vi'][f]].mean(1)[:,1])<.125))
bad=np.where(hair&(sz<14)&(df>.55)&((K[...,1]/K[...,0].clip(.05)).max(1)>.58))[0];vi,UV,pg=u['vi'].tolist(),uv.tolist(),u['pg'].tolist()
for t in bad:
    c=q[t].mean(0);new=[]
    for j in range(3):vi.append(vi[f[t,j]]);UV.append((c+(q[t,j]-c)*.25).tolist());pg.append(pg[f[t,j]]);new.append(len(vi)-1)
    f[t]=new
vi,UV,pg=np.array(vi),np.array(UV),np.array(pg);us,f=np.unique(f,return_inverse=True);u.update(vi=vi[us],uv=UV[us],pg=pg[us],f=f.reshape(-1,3));np.savez(W_+'uvd.npz',**u);print('corners drawn in',len(bad))

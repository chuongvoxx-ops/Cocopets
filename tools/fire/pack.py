import numpy as np,cv2,base64
from PIL import Image
def tone(c): return np.clip(1-np.exp(-np.maximum(c,0)*1.15),0,1)**(1/1.25)
def rgba(q):
    c=tone(q[...,:3]); al=np.clip(np.maximum(q[...,3:],c.max(-1,keepdims=True)),0,1); al[al<.012]=0
    un=np.where(al>0,c/np.maximum(al,1e-4),0); return np.concatenate([np.clip(un,0,1),al],-1)
def atlas(F,cols):
    n,h,w,_=F.shape; rows=-(-n//cols); A=np.zeros((rows*h,cols*w,4),np.float32)
    for i in range(n): A[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=F[i]
    return (A*255+.5).astype(np.uint8)
B=np.fromfile('R12.f',np.float32).reshape(-1,304,304,4)[:34]
al=B[...,3].max(0); ys=np.where(al.max(1)>.02)[0]; print('rows',ys[0],ys[-1]); y0=max(0,ys[0]-2); y1=min(304,ys[-1]+3)
g=(152+.33*304/1.13-y0); B=rgba(B[:,y0:y1]); print('burst',B.shape,'ground y',g, g/B.shape[1])
J=rgba(np.fromfile('j.f',np.float32).reshape(-1,290,112,4)); n=22; f=30-n; L=J[:n].copy()
pm=lambda q:np.concatenate([q[...,:3]*q[...,3:],q[...,3:]],-1)
for i in range(f): # loop: the last frames melt into what came before the first
    pass
P=pm(J); L=P[f:f+n].copy()
for i in range(f): k=(i+1)/(f+1); L[n-f+i]=L[n-f+i]*(1-k)+P[i]*k
L=np.concatenate([np.where(L[...,3:]>0,L[...,:3]/np.maximum(L[...,3:],1e-4),0),L[...,3:]],-1)
fade=np.clip(np.arange(290)[::-1]/26.,0,1)[None,:,None,None]; fade=fade*fade*(3-2*fade); L[...,3:]*=fade   # (its foot is soft: it is laid over light, never cut flat)

for nm,F,cols,qv in (('burst',B,6,62),('jet',L,11,60)):
    A=atlas(F,cols); im=Image.fromarray(A,'RGBA'); im.save(nm+'.webp',quality=qv,alpha_quality=55,method=6); import os; print(nm,A.shape,os.path.getsize(nm+'.webp')); im.save(nm+'.png')
    c=np.array(Image.open(nm+'.webp').convert('RGBA')).astype(float)/255; bg=np.array([0x60,0x74,0x72])/255.; o=c[...,:3]*c[...,3:]+bg*(1-c[...,3:]); cv2.imwrite(f'/tmp/{nm}.jpg',cv2.resize((o*255).astype(np.uint8)[...,::-1],None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA))

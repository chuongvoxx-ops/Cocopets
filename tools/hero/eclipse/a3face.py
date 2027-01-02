import numpy as np,cv2,json,base64,io,sys
from PIL import Image
T='/tmp/w-tripo/'
d=json.loads(open('/home/claude/wt-relics/assets/hero/a3.js').read().split('=',1)[1].rstrip().rstrip(';'));tex=[np.array(Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB')) for x in d['tex']]
lo=np.load(T+'low.npz');u=np.load(T+'uvd.npz');names=[str(x) for x in lo['names']];print(names)
P=lo['P'][u['vi']].astype(float);lab=lo['l'][u['vi']];UV=u['uv'].astype(float);F=u['f'];pg=u['pg'];print('uv',UV.min(0),UV.max(0),u['W'],u['H'],[t.shape for t in tex])
def raster(R,sel):
    pos=np.zeros((2,R,R,3),np.float32);lm=np.full((2,R,R),-1,np.int16)
    for t in np.where(sel)[0]:
        q=UV[F[t]]*R-.5;g=pg[F[t][0]];x0,y0=np.floor(q.min(0)-.6).astype(int);x1,y1=np.ceil(q.max(0)+.6).astype(int);xx,yy=np.meshgrid(np.arange(max(x0,0),min(x1,R-1)+1),np.arange(max(y0,0),min(y1,R-1)+1))
        a,b,c=q;dd=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(dd)<1e-9:continue
        w1=((xx-a[0])*(c[1]-a[1])-(yy-a[1])*(c[0]-a[0]))/dd;w2=((b[0]-a[0])*(yy-a[1])-(b[1]-a[1])*(xx-a[0]))/dd;w0=1-w1-w2;e=.5/np.sqrt(abs(dd));m=(np.minimum(np.minimum(w0,w1),w2)>-e)
        pos[g][yy[m],xx[m]]=(w0[...,None]*P[F[t][0]]+w1[...,None]*P[F[t][1]]+w2[...,None]*P[F[t][2]])[m];lm[g][yy[m],xx[m]]=lab[F[t][0]]
    return pos,lm
C3=P[F].mean(1);near=(np.abs(C3[:,1])<.15)&(C3[:,2]>1.24)&(C3[:,2]<1.43)&(C3[:,0]>.02)
if __name__=='__main__':
    pos,lm=raster(4096,near);pt=[];cc=[]
    for g in(0,1):
        big=cv2.resize(tex[g],(4096,4096),interpolation=cv2.INTER_LINEAR);k=lm[g]>=0;pt.append(pos[g][k]);cc.append(big[k])
    pt=np.concatenate(pt);cc=np.concatenate(cc);o=np.argsort(pt[:,0]);pt,cc=pt[o],cc[o];im=np.zeros((720,1400,3),np.uint8);x=((pt[:,1]+.14)*5000).astype(int);y=((1.402-pt[:,2])*5000).astype(int)
    for dx in range(-2,3):
        for dy in range(-2,3):
            X,Y=x+dx,y+dy;k=(X>=0)&(X<1400)&(Y>=0)&(Y<720);
            if dx or dy:
                pass
            im[Y[k],X[k]]=cc[k]
    # (depth right: the last written is the nearest; done once more in order of depth with a small dot)
    zb=np.full((720,1400),-9.,np.float32)
    for dx in range(-2,3):
        for dy in range(-2,3):
            X,Y=x+dx,y+dy;k=(X>=0)&(X<1400)&(Y>=0)&(Y<720);X,Y=X[k],Y[k];z=pt[k,0]-.0002*(abs(dx)+abs(dy));m=np.full((720,1400),-9.,np.float32);ix=np.zeros((720,1400),int);m[Y,X]=z;ix[Y,X]=np.where(k)[0];q=m>zb;zb[q]=m[q];im[q]=cc[ix[q]]
    for v in range(0,1400,100):cv2.line(im,(v,0),(v,8),(0,255,0),1);cv2.putText(im,str(v),(v+2,18),0,.4,(0,255,0),1)
    for v in range(0,720,100):cv2.line(im,(0,v),(8,v),(0,255,0),1);cv2.putText(im,str(v),(10,v+5),0,.4,(0,255,0),1)
    cv2.imwrite('/tmp/w-raven5/a3face.png',im[...,::-1])

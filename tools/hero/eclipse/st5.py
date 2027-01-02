"""stage 5: what the detailed model shows, laid on the light one's two sheets: colour, bent normal, metal. 2048 a sheet, halved later"""
from lib import *
import sys,gc
R_=2048
U='/mnt/user-data/uploads/';pic=lambda f:np.asarray(Image.open(U+f).convert('RGB'),np.float32)/255
d=np.load('/tmp/w-raven5/uvd.npz');lo=np.load('/tmp/w-raven5/low.npz');vi,uv,f,pg=d['vi'],d['uv'],d['f'],d['pg'];P=lo['P'];l=lo['l'].astype(int);W0,H0=int(d['W']),int(d['H'])
def vnorm(P,F,n):
    a=P[F[:,1]]-P[F[:,0]];b=P[F[:,2]]-P[F[:,0]];c=np.cross(a,b);N=np.zeros((n,3));ang=[]
    for i in range(3):
        u=P[F[:,(i+1)%3]]-P[F[:,i]];v=P[F[:,(i+2)%3]]-P[F[:,i]];an=np.arccos(np.clip((u*v).sum(1)/(np.linalg.norm(u,axis=1)*np.linalg.norm(v,axis=1)+1e-20),-1,1));k=an/(np.linalg.norm(c,axis=1)+1e-20)
        for j in range(3):N[:,j]+=np.bincount(F[:,i],c[:,j]*k,n)
    return N/np.maximum(1e-12,np.linalg.norm(N,axis=1))[:,None]
fl=vi[f];N=vnorm(P,fl,len(P));np.save('/tmp/w-raven5/lowN.npy',N)
h=np.load('/tmp/w-raven5/high.npz');HP=h['P'].astype(np.float64);HF=h['F'];HC=h['C'];huv=h['uv'];HN=vnorm(HP,HF,len(HP)).astype(np.float32);HT=np.load('/tmp/w-raven5/m.npz')['T'].astype(np.float32)
import scipy.sparse as sp
_e=np.concatenate([HF[:,[0,1]],HF[:,[1,2]],HF[:,[2,0]]]);_W=sp.coo_matrix((np.ones(len(_e),np.float32),(_e[:,0],_e[:,1])),(len(HP),)*2).tocsr();_W=_W+_W.T;_d=np.asarray(_W.sum(1)).ravel()+1e-9;_S=HP.copy()
for _ in range(36):_S=(_S+(_W@_S)/_d[:,None])/2
HK=((HP-_S)*HN).sum(1)/.0042
M=rmi(HP,HF);
# a place is asked only of its own piece (a sleeve must not take the colour of the plumes that lie on it)
GR=dict(head='H',crown='H',lockR='H',lockL='H',bow='H',pony='H',scarf='T',trunk='T',skirt='T',mantR='SR',pauR='SR',mantL='SL',pauL='SL',elbL='eupL');NM=[str(x) for x in h['names']];gn=sorted({GR.get(k,k) for k in NM});gl=np.array([gn.index(GR.get(k,k)) for k in NM]);HGf=gl[h['l'].astype(int)[HF[:,0]]];LGf=gl[l[vi[f[:,0]]]];GM={g:(np.where(HGf==g)[0],) for g in np.unique(LGf)};GM={g:(q,rmi(HP,HF[q])) for g,(q,) in GM.items() if len(q)};print('groups',len(GM))
fnH=M.mesh.face_normals.astype(np.float32)
# a small surface normal where a hard fold makes the smooth one lie is no trouble here: the original is dense
col=pic('1fa75989-image.jpg');nrm=pic('cf3cfe95-image.jpg');met=pic('189d24b0-image.jpg')[...,0];rgh=pic('28e5cdec-image.jpg')[...,0]
def samp(im,t):
    n=im.shape[0];x=t[:,0]*n-.5;y=(1-t[:,1])*n-.5;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[:,None] if im.ndim>2 else x-x0;fy=(y-y0)[:,None] if im.ndim>2 else y-y0;c=lambda a:a.clip(0,n-1)
    return (im[c(y0),c(x0)]*(1-fx)+im[c(y0),c(x0+1)]*fx)*(1-fy)+(im[c(y0+1),c(x0)]*(1-fx)+im[c(y0+1),c(x0+1)]*fx)*fy
V=P[vi];VN=N[vi]
# the flat gradients of each light face, as the shader will find them from its neighbours on the screen
a=V[f[:,1]]-V[f[:,0]];b=V[f[:,2]]-V[f[:,0]];s=uv[f[:,1]]-uv[f[:,0]];t=uv[f[:,2]]-uv[f[:,0]];det=s[:,0]*t[:,1]-s[:,1]*t[:,0];det=np.where(abs(det)<1e-14,1e-14,det)
TU=(a*t[:,1:]-b*s[:,1:])/det[:,None];TV=(b*s[:,:1]-a*t[:,:1])/det[:,None]
for page in range(2):
    fid=np.full((R_,R_),-1,np.int32);px=uv*R_
    fp=np.where(pg[f[:,0]]==page)[0]
    # which face lies on each dot: painted by halves of a dot, edges last so that none is missed
    bar=np.zeros((R_,R_,2),np.float32);best=np.full((R_,R_),-1e9,np.float32)
    for k in fp:
        q=px[f[k]];x0,y0=np.floor(q.min(0)-1).astype(int);x1,y1=np.ceil(q.max(0)+1).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,R_);y1=min(y1,R_)
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);e1=q[1]-q[0];e2=q[2]-q[0];D=e1[0]*e2[1]-e1[1]*e2[0]
        if abs(D)<1e-9:continue
        u=((X-q[0,0])*e2[1]-(Y-q[0,1])*e2[0])/D;v=(e1[0]*(Y-q[0,1])-e1[1]*(X-q[0,0]))/D
        mn=np.minimum(np.minimum(u/ (np.hypot(*e2)/abs(D)),v/(np.hypot(*e1)/abs(D))),(1-u-v)/(np.hypot(*(e2-e1))/abs(D)))   # how far inside, in dots
        S=best[y0:y1,x0:x1];g=(mn>-.75)&(mn>S);S[g]=mn[g];fid[y0:y1,x0:x1][g]=k;B_=bar[y0:y1,x0:x1];B_[g]=np.stack([u,v],-1)[g]
    yy,xx=np.where(fid>=0);k=fid[yy,xx];b2=bar[yy,xx];w=np.c_[1-b2.sum(1),b2].astype(np.float64);w=np.clip(w,0,1);w/=w.sum(1)[:,None];print('sheet',page,'dots',len(k),round(len(k)/R_**2,2),flush=True)
    oc=np.zeros((len(k),3),np.float32);on=np.zeros((len(k),3),np.float32);om=np.zeros((len(k),3),np.float32);od=np.zeros(len(k),np.float32)
    for i in range(0,len(k),400000):
        j=slice(i,i+400000);kk=k[j];ww=w[j];p=(V[f[kk]]*ww[...,None]).sum(1);n=(VN[f[kk]]*ww[...,None]).sum(1);n/=np.linalg.norm(n,axis=1)[:,None];bd=np.full(len(kk),9.);bt=np.full(len(kk),-1);bl=np.zeros((len(kk),3))
        gk=LGf[kk]
        for g_ in np.unique(gk):
            w_=np.where(gk==g_)[0];qf,Mg=GM[g_]
            for sg in(1,-1):
                o=p[w_]-n[w_]*sg*2e-4;loc,ir,it=Mg.intersects_location(o,n[w_]*sg,multiple_hits=False);dd=np.linalg.norm(loc-o[ir],axis=1);it=qf[it];g=((fnH[it]*n[w_][ir]).sum(1)>.05)&(dd<.02)&(dd<bd[w_[ir]]);z_=w_[ir[g]];bd[z_]=dd[g];bt[z_]=it[g];bl[z_]=loc[g]
        ms=bt<0
        if ms.any():   # nothing straight above or below: the nearest point of the original
            from scipy.spatial import cKDTree
            if 'KT' not in globals():KT=cKDTree(M.mesh.triangles_center)
            _,q=KT.query(p[ms],k=6);dn=(fnH[q]*n[ms][:,None]).sum(2);c=np.argmax(dn>.2,1);bt[ms]=q[np.arange(len(q)),c];bl[ms]=M.mesh.triangles_center[bt[ms]]
        bb=np.nan_to_num(trimesh.triangles.points_to_barycentric(M.mesh.triangles[bt],bl),nan=1/3).clip(0,1);bb/=bb.sum(1)[:,None];C=(HC[HF[bt]]*bb[...,None]).sum(1);hn=(HN[HF[bt]]*bb[...,None]).sum(1);hn/=np.linalg.norm(hn,axis=1)[:,None]+1e-9;mr=np.zeros((len(kk),3));mr[:,1]=.5;mr[:,2]=np.clip((HK[HF[bt]]*bb).sum(1)*.5+.5,0,1)
        g=huv[bt,0]>=0;tc=HT[huv[bt[g]]];tt=(tc*bb[g][...,None]).sum(1);C[g]=samp(col,tt);mr[g,0]=samp(met,tt);mr[g,1]=samp(rgh,tt)
        nm_=samp(nrm,tt)*2-1;tr=HP[HF[bt[g]]];a=tr[:,1]-tr[:,0];b=tr[:,2]-tr[:,0];s=tc[:,1]-tc[:,0];t=tc[:,2]-tc[:,0];D=s[:,0]*t[:,1]-s[:,1]*t[:,0];D=np.where(abs(D)<1e-12,1e-12,D)[:,None];Tt=(a*t[:,1:]-b*s[:,1:])/D;Bt=(b*s[:,:1]-a*t[:,:1])/D;h0=hn[g];Tt-=h0*(Tt*h0).sum(1)[:,None];Bt-=h0*(Bt*h0).sum(1)[:,None];Tt/=np.linalg.norm(Tt,axis=1)[:,None]+1e-12;Bt/=np.linalg.norm(Bt,axis=1)[:,None]+1e-12
        hq=Tt*nm_[:,:1]+Bt*nm_[:,1:2]+h0*np.maximum(nm_[:,2:],.2);hn[g]=hq/(np.linalg.norm(hq,axis=1)[:,None]+1e-9)
        # into the light face's own frame
        T1=TU[kk]-n*(TU[kk]*n).sum(1)[:,None];T1/=np.linalg.norm(T1,axis=1)[:,None]+1e-12;B1=TV[kk]-n*(TV[kk]*n).sum(1)[:,None];B1/=np.linalg.norm(B1,axis=1)[:,None]+1e-12
        A=np.stack([T1,B1,n],2);cd=abs(np.linalg.det(A))<.05;A[cd]=np.eye(3);z=np.linalg.solve(A,hn[...,None])[...,0];z[cd]=[0,0,1];z/=np.linalg.norm(z,axis=1)[:,None]+1e-9;z[z[:,2]<.15]=z[z[:,2]<.15]*[1,1,0]+[0,0,.15];z/=np.linalg.norm(z,axis=1)[:,None]
        oc[j]=C;on[j]=z;om[j]=mr;od[j]=np.where(ms,9,bd)
    print('  missed',(od>8).mean().round(4),'far',(od>.004).mean().round(4))
    np.savez('/tmp/w-raven5/bake%d.npz'%page,yy=yy.astype(np.int16),xx=xx.astype(np.int16),c=(oc*255).round().clip(0,255).astype(np.uint8),n=(on*127).round().astype(np.int8),m=(om*255).round().astype(np.uint8),lab=l[vi[f[k,0]]].astype(np.int8),p=(V[f[k]]*w[...,None]).sum(1).astype(np.float16),inside=best[yy,xx].astype(np.float16));gc.collect()

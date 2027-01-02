"""stage 3 (rank I): the detailed model whole in the rest pose, with what his pose hid made new; then the light one"""
from look import *
import fast_simplification as fs, sys
from scipy.spatial import cKDTree
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
D=v2();P,F,C,l,uv,nm=load();P=P.copy();I={k:i for i,k in enumerate(nm)};AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
PP=[P];FF=[F];CC=[C];LL=[l];UU=[uv];n0=len(P)
def add(p,f,c,lab,u=None):
    global n0
    if lab not in I:nm.append(lab);I[lab]=len(nm)-1
    PP.append(p);FF.append(f+n0);CC.append(np.broadcast_to(c,(len(p),3)).copy());LL.append(np.full(len(p),I[lab]));UU.append(np.full((len(f),3),-1) if u is None else u);n0+=len(p)
def outward(p,f):
    c=p.mean(0);n=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);return f[:,::-1] if (n*(p[f].mean(1)-c)).sum()>0 else f
def turned(rows,nu,close=True):   # rows of nu points, joined; its ends closed by a point
    R=np.array(rows);k=len(R);p=R.reshape(-1,3);i,j=np.meshgrid(np.arange(nu),np.arange(k-1));a=(j*nu+i).ravel();b=(j*nu+(i+1)%nu).ravel();f=[np.c_[a,a+nu,b],np.c_[b,a+nu,b+nu]]
    if close:
        m=len(p);p=np.concatenate([p,[R[0].mean(0),R[-1].mean(0)]]);u=np.arange(nu);f+=[np.c_[np.full(nu,m),u,(u+1)%nu],np.c_[np.full(nu,m+1),(k-1)*nu+(u+1)%nu,(k-1)*nu+u]]
    return p,np.concatenate(f)
def frame(d):d=nr(d);x=nr(np.cross(d,[0,1,.1]));return d,x,np.cross(d,x)
def limb(a,b,prof,nu,col,lab,rip=None):   # prof [(along 0..1 or beyond in units of its length, radius)]
    d,x,y=frame(b-a);L_=np.linalg.norm(b-a);u=np.arange(nu)/nu*2*np.pi;rows=[];cs=[]
    for t,r in prof:
        q=r*(1+(rip(t,u) if rip else 0*u));rows.append(a+d*t*L_+x*(q*np.cos(u))[:,None]+y*(q*np.sin(u))[:,None]);cs.append(np.tile(col(t) if callable(col) else col,(nu,1))*(1+1.2*(rip(t,u) if rip else 0*u))[:,None])
    p,f=turned(rows,nu);add(p,outward(p,f),np.concatenate(cs+[cs[0][:1],cs[-1][:1]]).clip(0,1),lab)
def cap(r0,t0,up,L_,n=9):return [(t0+(np.sin(v) if up else -np.sin(v))*r0/L_,np.cos(v)*r0+1e-5) for v in np.linspace(0,np.pi/2,n)[1:]]
hi=np.load('/tmp/w-nova/hi.npz');V,T_,FV,FT=tripo();HC_=hi['C']
hp_=hi['P'];bx=(np.abs(hp_[:,1])>.235)&(np.abs(hp_[:,1])<.285)&(hp_[:,2]>1.05)&(hp_[:,2]<1.078)&(hp_[:,0]>.03)&(hp_[:,0]<.09)&(HC_.mean(1)<.35);SL=np.median(HC_[bx],0);bx=(np.abs(hp_[:,1])>.31)&(np.abs(hp_[:,1])<.38)&(hp_[:,2]>1.05)&(hp_[:,2]<1.15);SK=np.median(HC_[bx],0);SK=np.array([.87,.615,.54]);SL=SL*np.array([1.03,1.0,1.06]);print('skin',SK.round(2),'sleeve',SL.round(2))
for s in 'RL':
    a,b,h=(AT[q+s] for q in('UpperArm_','Forearm_','Hand_'));La=np.linalg.norm(b-a);g=1 if s=='R' else -1;off_=np.array([-.006,0,-.004])
    # the sleeve: round over the shoulder, folds that gather at its hem, the hem turned up
    fold=lambda t,u,g=g:0*u if t>.64 else (.075*ss(.10,.30,t)*np.sin(2*u+t*14*g+np.sin(3*u)*.9)*np.sin(t*26+u*g)+.030*np.sin(t*52+2.4*np.sin(u*g+1))*ss(.30,.50,t))*(1-.9*ss(.60,.64,t))
    hem=.700;base=lambda t:np.interp(t,[.06,.35,.6,hem],[.0405,.0400,.0375,.0365]);pr=[(t,r) for t,r in cap(.0405,.06,False,La)][::-1]+[(t,base(t)) for t in np.linspace(.06,.640,40)]
    pr+=[(.645,.0362),(.648,.0384),(.655,.0390),(.685,.0388),(.697,.0380),(.701,.0362),(.690,.0325),(.66,.0300)]
    scol=lambda t:SL*.86 if t>.6465 else SL
    limb(a+off_,b,pr,72,scol,'slv'+s,fold)
    # the bare arm: two limbs that share one ball at the elbow
    r0=.0262;ec=lambda t:SK*np.array([1.,.97,.96]) if t>.9 else SK
    limb(b-nr(b-a)*.075,b,[(0.,.0268),(.3,.0272),(.6,.0268),(.85,.0263),(1.,r0)]+cap(r0,1.,True,.075),40,ec,'eup'+s);fd=nr(h-b);limb(b,b+fd*.055,cap(r0,0,False,.055)[::-1]+[(0,r0),(.35,r0*1.02),(.7,r0*1.0),(1.,r0*.96)],40,SK,'efo'+s)
    zz=np.load('/tmp/w-nova/st2.npz');hi2=zz['hw'+s][1];GLV=np.median(C[(l==I['handR'])&(C.mean(1)<.40)],0);pl=lambda t,u:.040*np.sin(t*23+.8*np.sin(2*u))
    # a tube of glove from the fist back to the joint, a soft ball there, and a short one out of the bracer: one glove, pleated at the bend
    dh=nr(hi2-h);Lh=np.linalg.norm(hi2-h)+.012;limb(h-dh*.004,h+dh*Lh,[(0,.0185),(.3,.0185),(.7,.0180),(1.,.0170)],32,GLV*.9,'wr'+s,pl)
    d,x,y=frame(nr(h-b));u=np.arange(44)/44*2*np.pi;rows=[h+d*(.0205*np.sin(v))+(x*np.cos(u)[:,None]+y*np.sin(u)[:,None])*(.0206*np.cos(v)*(1+.030*np.sin(v*9))+1e-5) for v in np.linspace(-np.pi/2,np.pi/2,25)];p,f=turned(rows,44);add(p,outward(p,f),GLV*.96,'wr'+s)
    limb(h-d*.030,h+d*.004,[(0,.0236),(.3,.0236),(.6,.0230),(.85,.0226),(1.,.0205)],44,GLV,'wf'+s,pl)
# the neck is his, as far as his choker; there a new one closes over it and goes on into the collar
hd_=(l==I['head']);k=np.where(hd_&(P[:,2]<1.220)&(P[:,2]>1.206)&(np.hypot(P[:,0]+.02,P[:,1])<.07)&(C[:,0]>.45))[0];nc=(P[k][:,:2].max(0)+P[k][:,:2].min(0))/2;v_=P[k][:,:2]-nc;ph=np.arctan2(v_[:,1],v_[:,0]);rn=np.linalg.norm(v_,axis=1);u=np.arange(72)/72*2*np.pi;rs=np.array([np.median(rn[np.abs(np.angle(np.exp(1j*(ph-q))))<.14]) if (np.abs(np.angle(np.exp(1j*(ph-q))))<.14).sum()>2 else np.nan for q in u]);ok=~np.isnan(rs);rs=np.interp(u,u[ok],rs[ok],period=2*np.pi);rs=np.convolve(np.r_[rs[-6:],rs,rs[:6]],np.ones(13)/13,'valid');print('neck',nc.round(3),rs.min().round(3),rs.max().round(3),ok.mean().round(2))
gone=hd_&(P[:,2]<1.2045)&(np.hypot(P[:,0],P[:,1])<.090);kf=~gone[FF[0]].any(1);FF[0]=FF[0][kf];UU[0]=UU[0][kf]
Z0=1.2085;pz=[(Z0,.95,0),(Z0+.0006,1.06,1),(Z0-.0004,1.12,1),(Z0-.0035,1.125,1),(Z0-.005,1.09,2)]+[(t,1.09+.05*np.sin((Z0-t)*60),2) for t in np.linspace(Z0-.006,Z0-.020,7)]+[(t,1.05+.80*np.clip((1.186-t)/.075,0,1)**1.7,3) for t in np.linspace(1.186,1.110,15)];NC=np.array([[.36,.22,.26],[.50,.40,.47],[.25,.15,.22],[.22,.12,.20]])
rows=[np.c_[nc[0]-.010*np.clip((1.20-z_)/.09,0,1)+rs*q*np.cos(u),nc[1]+rs*q*np.sin(u),np.full(72,z_)] for z_,q,_ in pz];nc_=NC[[q[2] for q in pz]];p,f=turned(rows,72);add(p,outward(p,f),np.concatenate([np.repeat(nc_,72,0),nc_[:1],nc_[-1:]]),'neck')
# ---- the daggers: Ravenveil's feathers (her design from the first rank on), already on their grips
import json
B=json.load(open('/tmp/w-nova/blades.json'));bv,bu,bt,bk=np.array(B['V']),np.array(B['U']),np.array(B['T']),np.array(B['K']);sh=[np.asarray(Image.open('/tmp/w-nova/rv%d.webp'%i).convert('RGB'))/255. for i in(0,1)]
tr,tu=bv[bt],bu[bt];tk=bk[bt[:,0]]
pg_=np.floor(tu[:,:1,0]);tu=tu-np.stack([np.repeat(pg_,3,1),0*np.repeat(pg_,3,1)],2)
for _ in range(2):
    mi=lambda a:np.stack([(a[:,0]+a[:,1])/2,(a[:,1]+a[:,2])/2,(a[:,2]+a[:,0])/2],1)
    def four(a):m=mi(a);return np.concatenate([np.stack([a[:,0],m[:,0],m[:,2]],1),np.stack([m[:,0],a[:,1],m[:,1]],1),np.stack([m[:,2],m[:,1],a[:,2]],1),m])
    tr,tu=four(tr),four(tu);tk=np.tile(tk,4);pg_=np.tile(pg_,(4,1))
c_=np.zeros(tr.shape)
for g in(0,1):
    k=pg_[:,0]==g;xy=tu[k]*1024;c_[k]=sh[g][xy[...,1].astype(int).clip(0,1023),xy[...,0].astype(int).clip(0,1023)]
for j,s in((0,'R'),(1,'L')):
    k=tk==j;p=tr[k].reshape(-1,3);u_,ix_,w_=np.unique(np.round(p*2e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);w_=w_.ravel();cc_=np.stack([np.bincount(w_,c_[k].reshape(-1,3)[:,i])/np.bincount(w_) for i in range(3)],1);f_=w_.reshape(-1,3);f_=f_[(f_[:,0]!=f_[:,1])&(f_[:,1]!=f_[:,2])&(f_[:,0]!=f_[:,2])];add(p[ix_],f_,cc_,'bl'+s);print('dagger',s,len(f_))
P=np.concatenate(PP);F=np.concatenate(FF);C=np.concatenate(CC);l=np.concatenate(LL);uv=np.concatenate(UU)
# which way out: each closed piece asked for itself
k_,cc=connected_components(sp.coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(P),)*2),False);ct=np.stack([np.bincount(cc,P[:,j],k_)/np.bincount(cc,minlength=k_) for j in range(3)],1);q=P-ct[cc];v=(np.cross(q[F[:,0]],q[F[:,1]])*q[F[:,2]]).sum(1);vol=np.bincount(cc[F[:,0]],v,k_);fl=vol[cc[F[:,0]]]<0;F=np.where(fl[:,None],F[:,::-1],F);uv=np.where(fl[:,None],uv[:,::-1],uv);print('pieces',k_,'turned',len(np.unique(cc[F[fl][:,0]])))
np.savez('/tmp/w-nova/high.npz',P=P.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),l=l.astype(np.int8),uv=uv.astype(np.int32),names=nm)
LENS=[(np.array([.08,0,1.315]),.115,1.7),(np.array([.045,.335,.755]),.055,.6),(np.array([.045,-.335,.755]),.055,.6)]
def lens(p,inv=False):
    p=p.copy()
    for c,s,k in (LENS[::-1] if inv else LENS):
        q=p-c;r=np.linalg.norm(q,axis=1)+1e-12;g=lambda r:r*(1+k*np.exp(-(r/s)**2))
        if not inv:n=g(r)
        else:
            lo=np.zeros_like(r);hi_=r.copy()
            for _ in range(40):m=(lo+hi_)/2;up=g(m)<r;lo=np.where(up,m,lo);hi_=np.where(up,hi_,m)
            n=(lo+hi_)/2
        p=c+q*(n/r)[:,None]
    return p
N=int(sys.argv[1]) if len(sys.argv)>1 else 42000
# the halo is light as it is; all else is lightened together
ha=np.zeros(len(F),bool);F1=F[~ha];us=np.unique(F1);mp=np.full(len(P),-1);mp[us]=np.arange(len(us));op,of=fs.simplify(lens(P[us]).astype(np.float32),mp[F1].astype(np.int32),target_count=N,agg=3);op=lens(op.astype(float),True);uh=np.unique(F[ha]);mh_=np.full(len(P),-1);mh_[uh]=np.arange(len(uh))+len(op);of=np.concatenate([of,mh_[F[ha]]]);op=np.concatenate([op,P[uh]])
a=np.linalg.norm(np.cross(op[of[:,1]]-op[of[:,0]],op[of[:,2]]-op[of[:,0]]),axis=1);of=of[a>1e-10];us,of=np.unique(of,return_inverse=True);of=of.reshape(-1,3);op=op[us]
GR=dict(head='H',lockR='H',lockL='H',bow='H',pony='H',scarf='T',trunk='T',skirt='T');gn=sorted(set(GR.values())|set(k for k in nm if k not in GR));gl=np.array([gn.index(GR.get(k,k)) for k in nm])
t=cKDTree(P);dd,ix=t.query(op);nc,cc=connected_components(sp.coo_matrix((np.ones(2*len(of)),(np.r_[of[:,0],of[:,1]],np.r_[of[:,1],of[:,2]])),(len(op),)*2),False);ix=ix.copy();trees={}
for c_ in range(nc):
    q=np.where(cc==c_)[0];g=np.bincount(gl[l[ix[q]]]).argmax()
    if g not in trees:k=np.where(gl[l]==g)[0];trees[g]=(k,cKDTree(P[k]))
    k,tt=trees[g];ix[q]=k[tt.query(op[q])[1]]
ll=l[ix];print('light',op.shape,of.shape,'pieces',nc,'off by',dd.max().round(4));print({k:int((ll[of[:,0]]==i).sum()) for i,k in enumerate(nm) if (ll[of[:,0]]==i).any()})
np.savez('/tmp/w-nova/low.npz',P=op,F=of,l=ll,names=nm,C=C[ix])
if __name__=='__main__' and len(sys.argv)>2:
    col=mkcol(F,C,uv);M=rmi(P,F);m=rmi(op,of);g=lambda it,b:np.full((len(it),3),.6);c=(0,0,.95)
    L=[shot(M,None,col,np.radians(y),np.radians(p),c=c_,h=h,W=480,H=480) for y,p,c_,h in((0,0,c,2.0),(180,0,c,2.0),(0,0,(0,.24,.93),.42),(-20,30,(0,0,1.2),.42),(0,0,(0,-.24,.93),.42),(150,10,(0,-.24,.93),.42),(30,0,(.04,.34,.75),.34),(-30,0,(.04,-.34,.75),.34))]+[shot(m,None,g,np.radians(y),0,c=c_,h=h,W=480,H=480) for y,c_,h in((0,c,2.0),(180,c,2.0),(0,(0,0,1.36),.5),(20,(0,.24,.93),.42))]
    o=Image.new('RGB',(1920,1440));[o.paste(i,(k%4*480,k//4*480)) for k,i in enumerate(L)];o.save('/tmp/w-nova/high.jpg',quality=90)

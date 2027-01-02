"""stage 3 (rank I): the detailed model whole in the rest pose, with what his pose hid made new; then the light one"""
from look import *
import fast_simplification as fs, sys
from scipy.spatial import cKDTree
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
D=old5.clips();P,F,C,l,uv,nm=load();P=P.copy();I={k:i for i,k in enumerate(nm)};AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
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
Lb=lambda *q:np.isin(l,[I[k] for k in q]);cool=C[:,2]>C[:,0]*1.02;NAVY=np.median(C[Lb('armR','farmR','legR')&(C.max(1)<.50)&cool],0);flesh=(C[:,0]>.50)&(C[:,1]>C[:,0]*.42)&(C[:,2]<C[:,0]*.90)&(C[:,2]>C[:,0]*.38);zz=np.load('/tmp/w-goon/st2.npz');print('navy',NAVY.round(2))
for s in 'RL':
    a,b,h=(AT[q+s] for q in('UpperArm_','Forearm_','Hand_'));La=np.linalg.norm(b-a);g=1 if s=='R' else -1
    fold=lambda t,u,g=g:(.055*ss(.05,.30,t)*np.sin(2*u+t*14*g+np.sin(3*u)*.9)*np.sin(t*26+u*g)+.022*np.sin(t*50+2.4*np.sin(u*g+1)))*ss(1.,.85,t)
    limb(a,b,[(t,r) for t,r in cap(.0305,.04,False,La)][::-1]+[(t,np.interp(t,[.04,.5,.85,1.],[.0305,.0295,.0305,.0310])) for t in np.linspace(.04,1.,46)]+cap(.0310,1.,True,La),64,NAVY,'slv'+s,fold)
    # the elbow's other half, out of the bracer
    fd=nr(h-b);limb(b,b+fd*.07,cap(.0308,0,False,.07)[::-1]+[(0,.0308),(.3,.0312),(.6,.0312),(1.,.0300)],56,NAVY*.97,'elb'+s,lambda t,u:.030*np.sin(t*9+np.sin(2*u)*1.1)*ss(0,.25,t))
    # the wrist: a tube from the fist back to the joint, a soft ball there, a short one out of the bracer
    hi2=zz['hw'+s][1].astype(float);pl=lambda t,u:.040*np.sin(t*23+.8*np.sin(2*u));dh=nr(hi2-h);Lh=np.linalg.norm(hi2-h)+.010
    limb(h-dh*.004,h+dh*Lh,[(0,.0195),(.3,.0198),(.7,.0200),(1.,.0190)],36,NAVY*.95,'wr'+s,pl)
    d_,x_,y_=frame(nr(h-b));u=np.arange(44)/44*2*np.pi;rows=[h+d_*(.0215*np.sin(v))+(x_*np.cos(u)[:,None]+y_*np.sin(u)[:,None])*(.0218*np.cos(v)*(1+.030*np.sin(v*9))+1e-5) for v in np.linspace(-np.pi/2,np.pi/2,25)];p,f=turned(rows,44);add(p,outward(p,f),NAVY*.97,'wr'+s)
    limb(h-d_*.045,h+d_*.003,[(0,.0250),(.3,.0250),(.6,.0245),(.85,.0235),(1.,.0215)],44,NAVY,'wf'+s,pl)
    # the thigh, up to the hip under the skirt
    a,b=AT['Thigh_'+s],AT['Shin_'+s];Lt=np.linalg.norm(b-a);limb(a,b,cap(.049,0.,False,Lt)[::-1]+[(t,np.interp(t,[0,.3,.6,.85],[.049,.0505,.0520,.050])) for t in np.linspace(0,.85,30)],60,NAVY*.95,'thi'+s)
# her neck: what of the collar clings to the head goes; a clean neck out of the jaw, down into the collar
p0=PP[0];ra=np.hypot(p0[:,0]+.005,p0[:,1]);nk=Lb('head')&flesh&(p0[:,2]>1.222)&(p0[:,2]<1.232)&(ra<.06);ctr=(p0[nk].min(0)+p0[nk].max(0))/2;hw=(p0[nk].max(0)-p0[nk].min(0))/2;SK=np.median(C[nk],0) if nk.sum() else np.array([.87,.56,.47]);print('neck',nk.sum(),ctr.round(3),hw.round(3),SK.round(2))
gone=Lb('head')&(ra<.090)&((p0[:,2]<1.228)|((p0[:,2]<1.243)&~flesh))&(p0[:,2]<1.245)&~((C[:,0]>C[:,1]*1.55)&(C[:,0]>C[:,2]*1.45)&(np.abs(p0[:,1])>.055));kf=~gone[FF[0]].any(1);FF[0]=FF[0][kf];UU[0]=UU[0][kf]
nc=np.array([float(__import__('os').environ.get('NX','-.006')),0.]);u=np.arange(72)/72*2*np.pi;rs=1/np.sqrt((np.cos(u)/.0345)**2+(np.sin(u)/.0365)**2)
pz=[(t,1+.9*np.clip((t-1.226)/.026,0,1)**2) for t in np.linspace(1.252,1.12,34)];rows=[np.c_[nc[0]-.008*np.clip((1.23-z_)/.09,0,1)+rs*q*np.cos(u),nc[1]+rs*q*np.sin(u),np.full(72,z_)] for z_,q in pz];NC=np.array([.84,.53,.44]);p,f=turned(rows,72);add(p,outward(p,f),np.tile(NC,(len(p),1)),'neck')
P=np.concatenate(PP);F=np.concatenate(FF);C=np.concatenate(CC);l=np.concatenate(LL);uv=np.concatenate(UU)
# which way out: each closed piece asked for itself
k_,cc=connected_components(sp.coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(P),)*2),False);ct=np.stack([np.bincount(cc,P[:,j],k_)/np.bincount(cc,minlength=k_) for j in range(3)],1);q=P-ct[cc];v=(np.cross(q[F[:,0]],q[F[:,1]])*q[F[:,2]]).sum(1);vol=np.bincount(cc[F[:,0]],v,k_);fl=vol[cc[F[:,0]]]<0;F=np.where(fl[:,None],F[:,::-1],F);uv=np.where(fl[:,None],uv[:,::-1],uv);print('pieces',k_,'turned',len(np.unique(cc[F[fl][:,0]])))
np.savez('/tmp/w-goon/high.npz',P=P.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),l=l.astype(np.int8),uv=uv.astype(np.int32),names=nm)
LENS=[(np.array([.10,0,1.32]),.115,1.7),(np.array([.19,.363,.996]),.055,.6),(np.array([.136,-.404,.920]),.055,.6)]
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
GR=dict(head='H',orn='H',trunk='T',skirt='T');gn=sorted(set(GR.values())|set(k for k in nm if k not in GR));gl=np.array([gn.index(GR.get(k,k)) for k in nm])
t=cKDTree(P);dd,ix=t.query(op);nc,cc=connected_components(sp.coo_matrix((np.ones(2*len(of)),(np.r_[of[:,0],of[:,1]],np.r_[of[:,1],of[:,2]])),(len(op),)*2),False);ix=ix.copy();trees={}
for c_ in range(nc):
    q=np.where(cc==c_)[0];g=np.bincount(gl[l[ix[q]]]).argmax()
    if g not in trees:k=np.where(gl[l]==g)[0];trees[g]=(k,cKDTree(P[k]))
    k,tt=trees[g];ix[q]=k[tt.query(op[q])[1]]
ll=l[ix];print('light',op.shape,of.shape,'pieces',nc,'off by',dd.max().round(4));print({k:int((ll[of[:,0]]==i).sum()) for i,k in enumerate(nm) if (ll[of[:,0]]==i).any()})
np.savez('/tmp/w-goon/low.npz',P=op,F=of,l=ll,names=nm,C=C[ix])
if __name__=='__main__' and len(sys.argv)>2:
    P2,F2,C2,uv2=lance(P,F,C,uv);col=mkcol(F2,C2,uv2);M=rmi(P2,F2);m=rmi(op,of);g=lambda it,b:np.full((len(it),3),.6);c=(0,0,.95)
    V=[(0,0,(0,.24,1.02),.45),(60,10,(.1,.28,1.02),.45),(150,10,(0,.24,1.02),.45),(0,0,(0,-.24,1.02),.45),(-60,10,(.1,-.28,1.0),.45),(-150,10,(0,-.24,1.02),.45),(0,0,(0,0,1.2),.3),(180,0,(0,0,1.2),.3),(0,-45,(0,0,.6),.8),(70,0,(0,0,1.2),.35)]
    L=[shot(M,None,col,np.radians(y),np.radians(p),c=c_,h=h,W=560,H=560) for y,p,c_,h in V]+[shot(m,None,g,np.radians(y),0,c=c_,h=h,W=560,H=560) for y,c_,h in((0,c,2.0),(0,(0,0,1.36),.5))]
    o=Image.new('RGB',(2240,1680));[o.paste(i,(k%4*560,k//4*560)) for k,i in enumerate(L)];o.save('/tmp/w-goon/high.jpg',quality=92)

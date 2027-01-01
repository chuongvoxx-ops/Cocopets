"""stage 3: the detailed model whole in the rest pose (body: shoulders filled; blades on their own grips), then a light one: points where the form needs them"""
from look import *
import fast_simplification as fs, sys
from scipy.spatial import cKDTree
D=v2();P,F,C,l,uv,nm=load();I={k:i for i,k in enumerate(nm)};AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a)
P=P.copy();PP=[P];FF=[F];CC=[C];LL=[l];UU=[uv];n0=len(P)
def add(p,f,c,lab,u=None):
    global n0
    PP.append(p);FF.append(f+n0);CC.append(np.broadcast_to(c,(len(p),3)).copy());LL.append(np.full(len(p),lab));UU.append(np.full((len(f),3),-1) if u is None else u);n0+=len(p)
def ell(c,r,ax,nu=48,nv=32):
    u,v=np.meshgrid(np.arange(nu)/nu*2*np.pi,np.linspace(0,np.pi,nv));X=np.stack([np.sin(v)*np.cos(u)*r[0],np.sin(v)*np.sin(u)*r[1],np.cos(v)*r[2]],-1).reshape(-1,3);z=nr(ax);x=nr(np.cross(z,[1,.1,0]));R=np.stack([x,np.cross(z,x),z],1);i,j=np.meshgrid(np.arange(nu),np.arange(nv-1));a=(j*nu+i).ravel();b=(j*nu+(i+1)%nu).ravel();return X@R.T+c,np.concatenate([np.c_[a,a+nu,b],np.c_[b,a+nu,b+nu]])
def outward(p,f):
    c=p.mean(0);n=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);return f[:,::-1] if (n*(p[f].mean(1)-c)).sum()>0 else f   # (as everything here: turned inward till the end, for her own winding is)
SL=np.array([.060,.118,.170]);nm+=['elbL','forL']
for s,lab in(('R','uarmR'),('L','skinL')):
    a,b=AT['UpperArm_'+s],AT['Forearm_'+s];d=nr(b-a);h_=AT['Hand_'+s];ax_=nr(nr(h_-b)+d);k=np.where(l==I[lab])[0];q=P[k]-b;t_=q@d;pr=q-t_[:,None]*d;rg=(t_<-.030)&(t_>-.045)&(C[k][:,0]>.4);c0=(pr[rg].max(0)+pr[rg].min(0))/2;rr=np.linalg.norm(pr[rg]-c0,axis=1);print(s,'arm',np.percentile(rr,[10,50,90]).round(3),'off',c0.round(3))
    if s=='L':   # her left elbow bends far in the guard: its skin is two smooth limbs that share one ball (the old skin is drawn in behind it)
        m_=t_>-.100;P[k[m_]]=b+np.minimum(t_[m_],-.040)[:,None]*d+c0+(pr[m_]-c0)*.45;r0=float(np.median(rr))*1.02;SKN=np.median(C[k][C[k][:,0]>.5],0)
        def limb(p0,p1,ra,rb,lb_,cl_=None):
            z=nr(p1-p0);x_=nr(np.cross(z,[1,.1,0]));y_=np.cross(z,x_);L_=np.linalg.norm(p1-p0);nu,w=36,[];
            for v in np.linspace(-np.pi/2,0,9)[:-1]:w.append((np.sin(v)*ra,np.cos(v)*ra))
            for v in np.linspace(0,1,10):w.append((v*L_,ra+(rb-ra)*v))
            for v in np.linspace(0,np.pi/2,9)[1:]:w.append((L_+np.sin(v)*rb,np.cos(v)*rb))
            u=np.arange(nu)/nu*2*np.pi;pp=np.array([p0+z*t+x_*(r*np.cos(u))[:,None]+y_*(r*np.sin(u))[:,None] for t,r in w]).reshape(-1,3);i,j=np.meshgrid(np.arange(nu),np.arange(len(w)-1));a_=(j*nu+i).ravel();b2=(j*nu+(i+1)%nu).ravel();g=np.concatenate([np.c_[a_,a_+nu,b2],np.c_[b2,a_+nu,b2+nu]]);add(pp,outward(pp,g),SKN*.97 if cl_ is None else cl_,nm.index(lb_))
        limb(b-d*.112+c0*.5,b-d*.056+c0,.0385,r0*1.13,'elbL',SL)
        # the sleeve's hem: a neat band of cloth
        x_=nr(np.cross(d,[1,.1,0]));y_=np.cross(d,x_);nu=44;v_=np.linspace(0,2*np.pi,15)[:-1];cs_=np.sign(np.cos(v_))*np.abs(np.cos(v_))**.6;sn_=np.sign(np.sin(v_))*np.abs(np.sin(v_))**.6;u=np.arange(nu)/nu*2*np.pi;pp=np.array([b-d*.052+c0+d*(t*.0105)+(x_*np.cos(u)[:,None]+y_*np.sin(u)[:,None])*(r0*1.13+r*.0062) for t,r in zip(cs_,sn_)]).reshape(-1,3);i,j=np.meshgrid(np.arange(nu),np.arange(14));a_=(j*nu+i).ravel();b2=(j*nu+(i+1)%nu).ravel();c2=(((j+1)%14)*nu+i).ravel();d2=(((j+1)%14)*nu+(i+1)%nu).ravel();g=np.concatenate([np.c_[a_,c2,b2],np.c_[b2,c2,d2]]);add(pp,outward(pp,g),np.array([.085,.150,.205]),nm.index('elbL'))
        limb(b-d*.080+c0,b,r0*1.02,r0,'elbL');limb(b,b+nr(h_-b)*.045,r0,r0*.98,'forL')
    p,f=ell(a+d*.040+np.array([0 if s=='L' else -.012,0,-.004]),[.046,.046,.072] if s=='L' else [.037,.037,.066],d);add(p,outward(p,f),SL,I[lab])
for s in 'RL':   # a wrist: a ball of glove leather where the hand turns against the cuff
    nm.append('wr'+s);h_=AT['Hand_'+s];x_=nr(h_-AT['Forearm_'+s]);p,f=ell(h_+x_*.004,[.0285,.0285,.030],x_,36,24);add(p,outward(p,f),np.array([.115,.10,.145]),nm.index('wr'+s))
I={k:i for i,k in enumerate(nm)}
k=np.where((l==I['head'])&(P[:,2]<1.235)&(np.hypot(P[:,0]+.01,P[:,1])<.10)&(C[:,0]>C[:,2]*1.05))[0];kk=k[(P[k][:,2]>1.222)];nc_=(P[kk][:,:2].max(0)+P[kk][:,:2].min(0))/2;nr_=np.median(np.linalg.norm(P[kk][:,:2]-nc_,axis=1));print('neck',nc_.round(3),nr_.round(3))
w_=np.clip((1.228-P[k][:,2])/.02,0,1)[:,None];v_=P[k][:,:2]-nc_;rn=np.linalg.norm(v_,axis=1)[:,None];P[k,:2]=nc_+v_*(1-w_+w_*np.minimum(1,nr_*.90/np.maximum(rn,1e-6)));PP[0]=P
NS=np.median(C[kk],0)
u_=np.arange(44)/44*2*np.pi;vz=np.r_[np.linspace(1.250,1.205,8),np.linspace(1.198,1.12,8)];rz=np.where(vz>1.205,nr_*.97,nr_*(.97+.55*np.clip((1.205-vz)/.085,0,1)**1.6));cx=np.interp(vz,[1.12,1.22],[nc_[0]-.012,nc_[0]]);pp=np.stack([cx[:,None]+rz[:,None]*np.cos(u_),nc_[1]+rz[:,None]*np.sin(u_),np.repeat(vz[:,None],44,1)],-1).reshape(-1,3);i,j=np.meshgrid(np.arange(44),np.arange(15));a_=(j*44+i).ravel();b2=(j*44+(i+1)%44).ravel();g=np.concatenate([np.c_[a_,a_+44,b2],np.c_[b2,a_+44,b2+44]]);nm.append('neck');add(pp,outward(pp,g),np.repeat(NS*np.interp(vz,[1.12,1.18,1.22],[.42,.70,.96])[:,None],44,0),nm.index('neck'));I={k:i for i,k in enumerate(nm)}
# is the whole winding outward? (volume by part)
nm+=['blR','blL'];I={k:i for i,k in enumerate(nm)};hi=np.load('/tmp/w-tripo/hi.npz');dg=np.load('/tmp/w-tripo/dag.npz');V,T_,FV,FT=tripo()
for s,w0,ax,wd,t0,k,lab in(('R',None,[.298,.63,-.717],[-.15,-.711,-.687],None,.862,'blR'),('L',None,[.429,-.698,-.573],[-.275,.503,-.819],-.131,.882,'blL')):
    fi=dg['dag'+s];f=hi['F'][fi];X=hi['P'].astype(float);ax=nr(ax);wd=np.array(wd);wd=nr(wd-ax*(wd@ax));nn=np.cross(ax,wd)
    if s=='L':c=np.array([.191,-.447,1.12]);ok=((X[f].mean(1)-c)@ax>t0)&(X[f].mean(1)[:,0]>.05);f=f[ok];fi=fi[ok]
    else:c=np.array([.332,.487,.621]);t0=((X[np.unique(f)]-c)@ax).min()+.004
    import scipy.sparse as sp
    from scipy.sparse.csgraph import connected_components
    k_,cc=connected_components(sp.coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(X),)*2),False);z=np.bincount(cc[f[:,0]]);o=cc[f[:,0]]==z.argmax();f=f[o];fi=fi[o];us=np.unique(f);mp=np.full(len(X),-1);mp[us]=np.arange(len(us));q=X[us]-c
    d=np.array(D['dir'][s]);w=np.array(D['wide'][s]);n=np.cross(d,w);a_=(q@ax-t0)*k+.060;b_=(q@wd)*k;c_=(q@nn)*k;ctr=np.median(b_[a_<.1]);p=np.array(D['grip'][s])+a_[:,None]*d+b_[:,None]*w+c_[:,None]*n
    add(p,mp[f],hi['C'][us],I[lab],FT[fi]);print(s,'dagger',a_.min().round(3),a_.max().round(3),b_.min().round(3),b_.max().round(3),len(f))
    # its handle, wound with cord, and a claw of gold at the end
    nu,nv=28,90;t=np.linspace(-.098,.068,nv);r=.0125+.0016*np.abs(np.sin(t*330))+.0015*np.exp(-((t-.06)/.01)**2);u=np.arange(nu)/nu*2*np.pi;pp=np.array(D['grip'][s])+t[:,None,None]*d+(r[:,None]*np.cos(u))[...,None]*w+(r[:,None]*np.sin(u))[...,None]*n
    i,j=np.meshgrid(np.arange(nu),np.arange(nv-1));a=(j*nu+i).ravel();b=(j*nu+(i+1)%nu).ravel();g=np.concatenate([np.c_[a,a+nu,b],np.c_[b,a+nu,b+nu]]);add(pp.reshape(-1,3),outward(pp.reshape(-1,3),g),np.repeat(np.array([.150,.125,.185])*(.62+.5*np.abs(np.sin(t*330)))[:,None],nu,0),I[lab])
    p,g=ell(np.array(D['grip'][s])-.100*d,[.0175,.0175,.014],d,28,18);add(p,outward(p,g),np.array([.62,.46,.30]),I[lab])
P=np.concatenate(PP);F=np.concatenate(FF);C=np.concatenate(CC);l=np.concatenate(LL);uv=np.concatenate(UU)
F=F[:,::-1].copy();uv=uv[:,::-1].copy()
np.savez('/tmp/w-tripo/high.npz',P=P.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),l=l.astype(np.int8),uv=uv.astype(np.int32),names=nm)
v=(np.cross(P[F[:,0]],P[F[:,1]])*P[F[:,2]]).sum(1)
for i,k in enumerate(nm):
    q=l[F[:,0]]==i
    if q.any():print(k,q.sum(),'volume',(v[q].sum()/6*1e3).round(3),end=' | ')
print()
# ---- light: a lens over the face and the hands keeps more points there
LENS=[(np.array([.10,0,1.315]),.115,1.5),(np.array([.06,.335,.745]),.07,.9),(np.array([.06,-.335,.745]),.07,.9),(np.array([.11,0,1.10]),.06,.3)]
def lens(p,inv=False):
    p=p.copy()
    for c,s,k in (LENS[::-1] if inv else LENS):
        q=p-c;r=np.linalg.norm(q,axis=1)+1e-12
        g=lambda r:r*(1+k*np.exp(-(r/s)**2))
        if not inv:n=g(r)
        else:
            lo=np.zeros_like(r);hi_=r.copy()
            for _ in range(40):m=(lo+hi_)/2;up=g(m)<r;lo=np.where(up,m,lo);hi_=np.where(up,hi_,m)
            n=(lo+hi_)/2
        p=c+q*(n/r)[:,None]
    return p
assert abs(lens(lens(P[:5000]),True)-P[:5000]).max()<1e-6
N=int(sys.argv[1]) if len(sys.argv)>1 else 84000
q=lens(P);op,of=fs.simplify(q.astype(np.float32),F.astype(np.int32),target_count=N,agg=3);op=lens(op.astype(float),True)
# a thin crumb or a fold: away with triangles of no area
a=np.linalg.norm(np.cross(op[of[:,1]]-op[of[:,0]],op[of[:,2]]-op[of[:,0]]),axis=1);of=of[a>1e-10];us,of=np.unique(of,return_inverse=True);of=of.reshape(-1,3);op=op[us]
# a point's part is asked only of the piece it belongs to (a hand at rest touches the skirt)
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
GR=dict(head='H',lockR='H',lockL='H',bow='H',pony='H',deco='D',scarf='T',trunk='T',mantR='T',mantL='T',skirt='T',uarmR='AR',farmR='AR',handR='FR',farmL='AL',legR='LR',legL='LL',skinL='SL',skinR='SL',fistL='FL',blR='BR',blL='BL',elbL='EL',forL='EF',neck='NK',wrR='WR',wrL='WL',handL='x',dagL='x',dagR='x',uarmL='x');gn=sorted(set(GR.values()));gl=np.array([gn.index(GR[k]) for k in nm])
t=cKDTree(P);dd,ix=t.query(op);nc,cc=connected_components(sp.coo_matrix((np.ones(2*len(of)),(np.r_[of[:,0],of[:,1]],np.r_[of[:,1],of[:,2]])),(len(op),)*2),False);ll=np.zeros(len(op),int);ix=ix.copy();trees={}
for c_ in range(nc):
    q=np.where(cc==c_)[0];g=np.bincount(gl[l[ix[q]]]).argmax()
    if g not in trees:k=np.where(gl[l]==g)[0];trees[g]=(k,cKDTree(P[k]))
    k,tt=trees[g];ix[q]=k[tt.query(op[q])[1]]
ll=l[ix];print('pieces',nc);print('light',op.shape,of.shape,'off by',dd.max().round(4));print({k:int((ll[of[:,0]]==i).sum()) for i,k in enumerate(nm)})
np.savez('/tmp/w-tripo/low.npz',P=op,F=of,l=ll,names=nm,C=C[ix])
m=rmi(op,of);g=lambda it,b:np.full((len(it),3),.75);mh=rmi(P,F)
L=[shot(k,None,g,np.radians(y),0,c=c,h=h,W=480,H=560) for c,h,y in(((0,0,.87),1.8,0),((0,0,1.33),.45,20),((0,.27,.9),.4,40),((0,-.3,.8),.4,-30)) for k in(mh,m)];o=Image.new('RGB',(1920,1120));[o.paste(i,(k%4*480,k//4*560)) for k,i in enumerate(L)];o.save('/tmp/w-tripo/low.jpg',quality=92)

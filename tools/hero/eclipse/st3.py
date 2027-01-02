"""stage 3 (rank V): the detailed model whole in the rest pose, with what his pose hid made new; then the light one"""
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
hi=np.load('/tmp/w-raven5/hi.npz');dg=np.load('/tmp/w-raven5/dag.npz');V,T_,FV,FT=tripo();HC_=hi['C'];lab0=np.load('/tmp/w-raven5/hl.npy')
import seg as _s
n_=list(_s.names);um=lab0==n_.index('uarmR');sk_=(HC_[:,0]>HC_[:,2]*1.08)&(HC_.mean(1)>.40);SK=np.median(HC_[um&sk_],0) if (um&sk_).sum()>50 else np.array([.74,.57,.51]);SL=np.median(HC_[um&~sk_&(hi['P'][:,2]<1.06)&(hi['P'][:,0]>.07)],0);print('skin',SK.round(2),'sleeve',SL.round(2))
SK=np.array([.76,.58,.52])*.5+SK*.5
for s in 'RL':
    a,b,h=(AT[q+s] for q in('UpperArm_','Forearm_','Hand_'));La=np.linalg.norm(b-a);g=1 if s=='R' else -1;off_=np.array([-.006,0,-.004])
    # the sleeve: round over the shoulder, folds that gather at its hem, the hem turned up
    fold=lambda t,u,g=g:.045*ss(.15,.75,t)*np.sin(3*u+t*9*g+np.sin(2*u)*1.3)*np.cos(t*17+u*g)+.030*np.sin(t*40+2*u*g)*ss(.45,.8,t)
    hem=.800;pr=[(t,r) for t,r in cap(.041,.06,False,La)][::-1]+[(t,np.interp(t,[.06,.35,.6,hem],[.041,.0395,.0350,.0325])) for t in np.linspace(.06,hem-.07,34)]
    pr+=[(hem-.066,.0335),(hem-.060,.0362),(hem-.050,.0372),(hem-.012,.0368),(hem-.002,.0352),(hem+.002,.0328),(hem-.006,.0300),(hem-.03,.0285)]
    limb(a+off_,b,pr,64,lambda t:SL*(1.18 if t>hem-.061 else .95),'slv'+s,fold)
    # the bare arm: two limbs that share one ball at the elbow
    r0=.0262;ec=lambda t:SK*np.array([1.,.97,.96]) if t>.9 else SK
    limb(b-nr(b-a)*.075,b,[(0.,.0268),(.3,.0272),(.6,.0268),(.85,.0263),(1.,r0)]+cap(r0,1.,True,.075),40,ec,'eup'+s);fd=nr(h-b);limb(b,b+fd*.055,cap(r0,0,False,.055)[::-1]+[(0,r0),(.35,r0*1.02),(.7,r0*1.0),(1.,r0*.96)],40,SK,'efo'+s)
    x_=nr(h-b);d,x,y=frame(x_);u=np.arange(36)/36*2*np.pi;rows=[h+x_*(.002+.029*np.sin(v))+(x*np.cos(u)[:,None]+y*np.sin(u)[:,None])*(.0262*np.cos(v)+1e-5) for v in np.linspace(-np.pi/2,np.pi/2,17)];p,f=turned(rows,36);add(p,outward(p,f),np.median(C[(l==I['handR'])&(C.mean(1)<.35)],0),'wr'+s)
# the neck goes whole into the collar: skin, his choker with its thin gold edge, dark cloth
k=np.where((l==I['head'])&(P[:,2]<1.262)&(np.hypot(P[:,0]-.009,P[:,1]-.004)<.052))[0];kk=k[(P[k][:,2]>1.236)&(P[k][:,2]<1.255)&(C[k].mean(1)>.35)];nc=(P[kk][:,:2].max(0)+P[kk][:,:2].min(0))/2;nr_=np.median(np.linalg.norm(P[kk][:,:2]-nc,axis=1));NS=np.median(C[kk],0);print('neck',nc.round(3),nr_.round(3),NS.round(2))
w_=np.clip((1.240-P[k][:,2])/.016,0,1)[:,None];v_=P[k][:,:2]-nc;rn=np.linalg.norm(v_,axis=1)[:,None];P[k,:2]=nc+v_*(1-w_+w_*np.minimum(1,nr_*.88/np.maximum(rn,1e-6)));PP[0]=P;gone=np.zeros(len(P),bool);gone[(l==I['head'])&(P[:,2]<1.224)&(np.hypot(P[:,0]-.0,P[:,1]-.0)<.090)]=1;kf=~gone[FF[0]].any(1);FF[0]=FF[0][kf];UU[0]=UU[0][kf]   # (the old neck's end is inside the new one: away)
vz=np.r_[1.262,np.linspace(1.255,1.2165,10),1.2160,1.2150,1.2135,1.2125,np.linspace(1.212,1.1975,6),1.1970,1.1955,1.1945,np.linspace(1.193,1.11,14)];ch=(vz<=1.2150)&(vz>=1.1950);ed=((vz<=1.2155)&(vz>=1.2128))|((vz<=1.1972)&(vz>=1.1950));u=np.arange(56)/56*2*np.pi
rz=nr_*np.where(vz>1.2155,.985,np.where(vz>1.1945,1.035,1.0+.75*np.clip((1.194-vz)/.08,0,1)**1.7))+np.where(ed,.0012,0);rz[0]*=.90;nx=np.interp(vz,[1.11,1.24],[nc[0]-.010,nc[0]]);rows=[np.c_[x0+r*np.cos(u),nc[1]+r*np.sin(u),np.full(56,z0)] for x0,r,z0 in zip(nx,rz,vz)]
nc_=np.where(ed[:,None],[.60,.45,.29],np.where(ch[:,None],[.13,.09,.14],np.where(vz[:,None]>1.215,NS*.97,np.array([.16,.08,.16]))));p,f=turned(rows,56);add(p,outward(p,f),np.concatenate([np.repeat(nc_,56,0),nc_[:1],nc_[-1:]]),'neck')
# ---- the daggers on their own grips, his pommel on both
def piece(f,fi):
    k_,cc=connected_components(sp.coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(hi['P']),)*2),False);z=np.bincount(cc[f[:,0]]);o=cc[f[:,0]]==z.argmax();return f[o],fi[o]
KB=.90;HX=hi['P'].astype(float);DG={};HD=dict(R=np.array([.203,.422,.783]),L=HX[lab0==n_.index('handL')]);HD['L']=HD['L'][HD['L'][:,0]>.07].mean(0);PM=None
for s,ax,wd,c in(('L',[.578,-.568,-.586],[.806,.508,.302],[.223,-.312,1.09]),('R',[.453,.580,-.677],[-.059,.777,.626],[.321,.572,.638])):
    fi=dg['dag'+s];f=hi['F'][fi];ax=nr(ax);wd=np.array(wd);wd=nr(wd-ax*(wd@ax));nn=np.cross(ax,wd);c=np.array(c);tt=(HX-c)@ax;tg=(HD[s]-c)@ax;lo=[q for q in(f[(tt[f]>tg+.03).all(1)],)][0];fl=(tt[f]>tg+.03).all(1);loc=lambda q:np.c_[((q-c)@ax-tg)*KB,(q-c)@wd*KB,(q-c)@nn*KB]
    # the guard's own middle is the handle's line
    f1,fi1=piece(f[fl],fi[fl]);us=np.unique(f1);q=loc(HX[us]);ctr=q[q[:,0]<q[:,0].min()+.03][:,1:].mean(0);mp=np.full(len(HX),-1);mp[us]=np.arange(len(us));q[:,1:]-=ctr
    if s=='L':
        pf=(tt[f]<tg-.035).all(1);f2,fi2=piece(f[pf],fi[pf]);u2=np.unique(f2);q2=loc(HX[u2]);m2=np.full(len(HX),-1);m2[u2]=np.arange(len(u2));q2[:,1:]-=q2[:,1:].mean(0);PM=(q2,m2[f2],hi['C'][u2],FT[fi2]);print('pommel',len(f2),q2.min(0).round(3),q2.max(0).round(3))
    gp,d,w=np.array(D['grip'][s]),np.array(D['dir'][s]),np.array(D['wide'][s]);n=np.cross(d,w);put=lambda q:gp+q[:,:1]*d+q[:,1:2]*w+q[:,2:]*n;add(put(q),mp[f1],hi['C'][us],'bl'+s,FT[fi1]);print(s,'dagger',q.min(0).round(3),q.max(0).round(3),len(f1));DG[s]=(put,q[:,0].min())
for s in 'LR':
    put,g0=DG[s];q2,f2,c2,t2=PM;add(put(q2),f2,c2,'bl'+s,t2);a0=q2[:,0].max()-.006;t=np.linspace(a0,g0+.012,110);u=np.arange(30)/30*2*np.pi;r=.0118+.0014*np.abs(np.sin(t*300));p,f=turned([put(np.c_[np.full(30,x),q*np.cos(u),q*np.sin(u)]) for x,q in zip(t,r)],30);cc=np.array([.25,.14,.22])*(.62+.55*np.abs(np.sin(t*300)))[:,None];add(p,outward(p,f),np.concatenate([np.repeat(cc,30,0),cc[:1],cc[-1:]]),'bl'+s)
# ---- what floats behind her: his three blades of the right side and their mirror, his halo drawn clean
S_=.985;hx=np.array([-.143,.015,1.4484]);to=np.array([-.205,0,1.452])
for i in range(3):
    fi=dg['wb%d'%i];f=hi['F'][fi];us=np.unique(f);q=(HX[us]-hx)*S_+to+[.012,0,0];mp=np.full(len(HX),-1);mp[us]=np.arange(len(us));W_n='wing'+['','1','2'][i];add(q,mp[f],HC_[us],W_n,FT[fi]);add(q*[1,-1,1],mp[f][:,::-1],HC_[us],W_n,FT[fi][:,::-1])
GO,GL,GD=np.array([.80,.62,.38]),np.array([.97,.86,.62]),np.array([.52,.35,.20])
def ring(r,a0,a1,th,lab='halo'):
    n=int(132*(a1-a0)/360);A=np.radians(np.linspace(a0,a1,n));full=a1-a0>359;rows=[]
    for i,a in enumerate(A):
        k=1 if full else ss(0,.10,min(i,n-1-i)/n)*.9+.1;e=np.array([0,np.sin(a),np.cos(a)]);prof=[(-.55,-.75),(.55,-.75),(1,0),(.55,.75),(-.55,.75),(-1,0)];rows.append([to+e*(r+x*th*k)+np.array([y*th*.8*k,0,0]) for x,y in prof])
    if full:rows[-1]=rows[0]
    p,f=turned(rows,6,not full);c=np.tile([GO*.85,GL,GL*.95,GL,GO*.85,GD],(len(rows),1));c=np.concatenate([c,[GO,GO]]) if not full else c;add(p,outward(p,f) if not full else f,c,lab)
def star(a,r,L_,W_,th):   # a needle of four points, ridged
    a=np.radians(a);e=np.array([0,np.sin(a),np.cos(a)]);t=np.array([0,np.cos(a),-np.sin(a)]);o=to+e*r;X0=np.array([1,0,0]);k=.20;R=[e*L_,(e+t)*W_*k*1.15,t*W_,(-e+t)*W_*k*1.15,-e*L_*.92,(-e-t)*W_*k*1.15,-t*W_,(e-t)*W_*k*1.15];p=np.array([o+q for q in R]+[o+X0*th,o-X0*th]);f=[]
    for i in range(8):f+=[[i,(i+1)%8,8],[(i+1)%8,i,9]]
    f=np.array(f);p2=p[f].reshape(-1,3);c=np.tile(np.array([GL,GO]).repeat(3,0),(8,1));c=np.concatenate([np.tile((GL if i%4<2 else GO*.9),(3,1)) for i in range(16)]);f2=np.arange(len(p2)).reshape(-1,3);add(p2,outward(p2,f2),c,'halo')
ring(.3445,0,360,.0062);ring(.3760,48,312,.0052)
for a,L_,W_ in((0,.085,.022),(28,.040,.012),(-28,.040,.012),(52,.062,.018),(-52,.062,.018),(90,.070,.020),(-90,.070,.020),(124,.040,.013),(-124,.040,.013),(180,.060,.018)):star(a,.3445+(.012 if abs(a) in(90,124) else 0),L_,W_,.013)
P=np.concatenate(PP);F=np.concatenate(FF);C=np.concatenate(CC);l=np.concatenate(LL);uv=np.concatenate(UU)
# which way out: each closed piece asked for itself
k_,cc=connected_components(sp.coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(P),)*2),False);ct=np.stack([np.bincount(cc,P[:,j],k_)/np.bincount(cc,minlength=k_) for j in range(3)],1);q=P-ct[cc];v=(np.cross(q[F[:,0]],q[F[:,1]])*q[F[:,2]]).sum(1);vol=np.bincount(cc[F[:,0]],v,k_);fl=vol[cc[F[:,0]]]<0;F=np.where(fl[:,None],F[:,::-1],F);uv=np.where(fl[:,None],uv[:,::-1],uv);print('pieces',k_,'turned',len(np.unique(cc[F[fl][:,0]])))
np.savez('/tmp/w-raven5/high.npz',P=P.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),l=l.astype(np.int8),uv=uv.astype(np.int32),names=nm)
LENS=[(np.array([.10,0,1.315]),.115,1.6),(np.array([.06,.335,.745]),.065,.8),(np.array([.06,-.335,.745]),.065,.8),(np.array([.12,0,1.50]),.09,.35)]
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
N=int(sys.argv[1]) if len(sys.argv)>1 else 71500
# the halo is light as it is; all else is lightened together
ha=l[F[:,0]]==I['halo'];F1=F[~ha];us=np.unique(F1);mp=np.full(len(P),-1);mp[us]=np.arange(len(us));op,of=fs.simplify(lens(P[us]).astype(np.float32),mp[F1].astype(np.int32),target_count=N,agg=3);op=lens(op.astype(float),True);uh=np.unique(F[ha]);mh_=np.full(len(P),-1);mh_[uh]=np.arange(len(uh))+len(op);of=np.concatenate([of,mh_[F[ha]]]);op=np.concatenate([op,P[uh]])
a=np.linalg.norm(np.cross(op[of[:,1]]-op[of[:,0]],op[of[:,2]]-op[of[:,0]]),axis=1);of=of[a>1e-10];us,of=np.unique(of,return_inverse=True);of=of.reshape(-1,3);op=op[us]
GR=dict(head='H',crown='H',lockR='H',lockL='H',bow='H',pony='H',scarf='T',trunk='T',skirt='T',mantR='SR',pauR='SR',mantL='SL',pauL='SL',farmR='AF',farmL='BF',handR='FR',fistL='FL',legR='LR',legL='LL');gn=sorted(set(GR.values())|set(k for k in nm if k not in GR));gl=np.array([gn.index(GR.get(k,k)) for k in nm])
t=cKDTree(P);dd,ix=t.query(op);nc,cc=connected_components(sp.coo_matrix((np.ones(2*len(of)),(np.r_[of[:,0],of[:,1]],np.r_[of[:,1],of[:,2]])),(len(op),)*2),False);ix=ix.copy();trees={}
for c_ in range(nc):
    q=np.where(cc==c_)[0];g=np.bincount(gl[l[ix[q]]]).argmax()
    if g not in trees:k=np.where(gl[l]==g)[0];trees[g]=(k,cKDTree(P[k]))
    k,tt=trees[g];ix[q]=k[tt.query(op[q])[1]]
ll=l[ix];print('light',op.shape,of.shape,'pieces',nc,'off by',dd.max().round(4));print({k:int((ll[of[:,0]]==i).sum()) for i,k in enumerate(nm) if (ll[of[:,0]]==i).any()})
np.savez('/tmp/w-raven5/low.npz',P=op,F=of,l=ll,names=nm,C=C[ix])
if __name__=='__main__' and len(sys.argv)>2:
    col=mkcol(F,C,uv);M=rmi(P,F);m=rmi(op,of);g=lambda it,b:np.full((len(it),3),.6);c=(0,0,.95)
    L=[shot(M,None,col,np.radians(y),np.radians(p),c=c_,h=h,W=480,H=480) for y,p,c_,h in((0,0,c,2.0),(180,0,c,2.0),(0,0,(0,.24,.93),.42),(0,30,(0,0,1.2),.42),(0,0,(0,-.24,.93),.42),(150,10,(0,-.24,.93),.42),(20,0,(.06,.38,.68),.5),(-20,0,(.06,-.38,.68),.5))]+[shot(m,None,g,np.radians(y),0,c=c_,h=h,W=480,H=480) for y,c_,h in((0,c,2.0),(180,c,2.0),(0,(0,0,1.36),.5),(20,(0,.24,.93),.42))]
    o=Image.new('RGB',(1920,1440));[o.paste(i,(k%4*480,k//4*480)) for k,i in enumerate(L)];o.save('/tmp/w-raven5/high.jpg',quality=90)

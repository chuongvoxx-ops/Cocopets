"""stage 1: her pieces, closed: daggers, left fist and loose feathers away, what must move apart cut apart"""
from lib import *
from scipy.spatial import cKDTree
import scipy.sparse as sp, scipy.sparse.linalg as sl, triangle
from scipy.sparse.csgraph import connected_components
V,T,FV,FT=tripo();u,ix,w=np.unique(np.round(V*1e6).astype(np.int64),axis=0,return_index=True,return_inverse=True);w=w.ravel();P=game(V)[ix];F=w[FV];C=np.load('/tmp/w-raven5/hi.npz')['C'].astype(float)
md=np.load('/tmp/w-raven5/mid.npz');s=np.load('/tmp/w-raven5/seg.npz');names=[str(x) for x in s['names']];I={k:i for i,k in enumerate(names)}
tm=cKDTree(md['P']);l=s['l'][tm.query(P)[1]]
# loose feathers
k,cc=connected_components(sp.coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(P),)*2),False)
cn=np.bincount(cc[F[:,0]],minlength=k);main=cn.argmax();loose=cc!=main
# her right side's three feather blades: whole pieces of his (top, middle, low); the left ones are theirs, mirrored
bl=[j for j in range(k) if cn[j]>20000 and j!=main and P[cc==j][:,1].mean()>0];bl.sort(key=lambda j:-P[cc==j][:,2].mean());print('blades',[(int(cn[j]),P[cc==j].mean(0).round(3).tolist()) for j in bl]);WBF=[np.where(cc[F[:,0]]==j)[0] for j in bl[:3]]
def grow(src,into,r):
    a=np.where(np.isin(l,[I[q] for q in src]))[0];b=np.where(np.isin(l,[I[q] for q in into]))[0];d,_=cKDTree(P[a]).query(P[b],distance_upper_bound=r);l[b[d<r]]=l[a[0]]
def off(p,a,b):   # how far from the line a-b
    a=np.array(a,float);d=np.array(b,float)-a;d/=np.linalg.norm(d);q=p-a;return np.linalg.norm(q-(q@d)[:,None]*d,axis=1)
L_=lambda *q:np.isin(l,[I[k] for k in q])
# where the colours led a label astray: told by the limbs' own lines
SHR,ELR,WRR=(.064,.186,1.108),(.127,.300,.957),(.185,.400,.815)
l[L_('uarmR')&((off(P,SHR,ELR)>.050)|(P[:,2]<.90))]=I['mantR'];l[L_('farmR')&(off(P,ELR,WRR)>.062)]=I['mantR'];l[L_('mantR')&(off(P,SHR,ELR)<.040)&(P[:,2]<1.03)&(P[:,2]>.90)&(P[:,0]>.085)]=I['uarmR']
l[L_('farmL')&(off(P,(.03,-.16,1.03),(.12,-.15,1.19))>.060)]=I['mantL'];l[L_('dagL')&(off(P,(.223,-.312,1.09),(.223+.578,-.312-.568,1.09-.586))>.095)]=I['pony'];l[L_('handL')&(P[:,0]<.02)]=I['pony'];l[L_('handL')&(P[:,2]>1.24)&(P[:,0]<.07)]=I['pony'];l[L_('dagL')&(P[:,0]<-.02)]=I['pony']
for s_,a_,b_ in(('R',(.13,.18,.70),(.118,.262,.44)),('L',(.065,-.07,.70),(.008,-.152,.445))):l[L_('leg'+s_)&(P[:,2]>.47)&(off(P,a_,b_)>.078)]=I['skirt']
skin=(C[:,0]>C[:,2]*1.08)&(C.mean(1)>.40)&(C[:,1]>C[:,2]*.90)
red=(C[:,0]>C[:,2]*1.22)&(C[:,1]<C[:,0]*.50)&(C[:,0]>.26);l[L_('pauR','mantR')&red&(off(P,(.05,.085,1.0),(.05,.085,1.3))<.175)&(P[:,2]>1.10)]=I['scarf']
axd=np.array([.456,.581,-.675]);axd/=np.linalg.norm(axd);l[L_('handR')&(((P-np.array([.321,.572,.637]))@axd)>-.199)]=I['dagR']   # (the handle between fist and guard is made new, whole)
mid_=((P-np.array([.05,.082,1.]))@np.array([.342,.940,0]));l[L_('mantR')&(mid_<.034)]=I['deco'];l[L_('pauR')&(mid_<.012)]=I['deco']
elb=(L_('uarmR','farmR'))&skin&(np.linalg.norm(P-np.array(ELR),axis=1)<.062)&(off(P,SHR,ELR)<.036)
names.append('elbR');I['elbR']=len(names)-1;l[elb]=I['elbR']
grow(['halo'],['pony','scarf','pauR','pauL','head'],.004);grow(['deco'],['pony'],.014);grow(['handL'],['pony','scarf','head','lockL'],.003);grow(['farmL','uarmL'],['mantL','pauL'],.003);grow(['dagR'],['handR'],.003);grow(['dagL'],['pony'],.003)
# the loose wisp on the coat's side: its free end goes, the rest takes the cloth's colour
wl=np.array([[.0,.345,.590],[.0,.38,.555],[.0,.42,.525],[-.0,.47,.505],[-.0,.58,.498],[-.0,.63,.465]]);dw=np.full(len(P),9.)
for a_,b_ in zip(wl[:-1],wl[1:]):
    d_=b_-a_;t_=np.clip((P-a_)@d_/(d_@d_),0,1);dw=np.minimum(dw,np.hypot(*(P-(a_+t_[:,None]*d_))[:,1:].T)+9*(np.abs(P[:,0])>.045))
wisp=L_('skirt')&(dw<.020)&(P[:,1]>.475);names.append('wisp');I['wisp']=len(names)-1;l[wisp]=I['wisp'];stain=L_('skirt')&(dw<.018)
# a label's small islands go to what lies round them
for q in names:
    a=np.where(l==I[q])[0];fm=(l[F]==I[q]).all(1)
    if not len(a):continue
    g=F[fm];n_,c_=connected_components(sp.coo_matrix((np.ones(2*len(g)),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),(len(P),)*2),False);z_=np.bincount(c_[a],minlength=n_);sm=a[z_[c_[a]]<max(300,z_[c_[a]].max()*.04)]
    if q!='skirt' and len(sm):
        o_=np.where(l!=I[q])[0];l[sm]=l[o_[cKDTree(P[o_]).query(P[sm])[1]]]
gone=loose|np.isin(l,[I[q] for q in('handL','dagL','uarmL','farmL','dagR','halo','deco','elbR','wisp','mantL','pauL','uarmR')])
# daggers kept apart
np.savez('/tmp/w-raven5/dag.npz',**{k:np.where((l[F]==I[k]).any(1)&~loose[F].any(1))[0] for k in('dagR','dagL')},**{'wb%d'%i:x for i,x in enumerate(WBF)})
GR=dict(head='H',crown='H',lockR='H',lockL='H',bow='H',pony='H',scarf='T',trunk='T',mantR='SR',pauR='SR',skirt='T',farmR='AF',handR='FR',legR='LR',legL='LL')
gid={g:i for i,g in enumerate(sorted(set(GR.values())))};gl=np.array([gid[GR[n]] if n in GR else -1 for n in names])[l]
keep=~gone[F].any(1)&(gl[F]==gl[F[:,:1]]).all(1)
# the ribbon's tails lie on the head: apart below 1.52
rt=(l==I['bow'])&(P[:,2]<1.47);hd=np.isin(l,[I['head'],I['lockL'],I['pony'],I['crown']]);keep&=~(rt[F].any(1)&hd[F].any(1))
F1=F[keep];UVi=FT[keep]
# small crumbs off
k,cc=connected_components(sp.coo_matrix((np.ones(2*len(F1)),(np.r_[F1[:,0],F1[:,1]],np.r_[F1[:,1],F1[:,2]])),(len(P),)*2),False);cn=np.bincount(cc[F1[:,0]],minlength=k);ok=cn[cc[F1[:,0]]]>1500;F1=F1[ok];UVi=UVi[ok]
for j in np.argsort(-cn)[:10]:
    if cn[j]>1500:q=np.where(cc==j)[0];print('piece',cn[j],P[q].min(0).round(2),P[q].max(0).round(2),{names[a]:int(b) for a,b in zip(*np.unique(l[q],return_counts=True))})
stain&=np.isin(np.arange(len(P)),F1)
# loops
def loops(F):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);key=e[:,0].astype(np.int64)*len(P)+e[:,1];rk=e[:,1].astype(np.int64)*len(P)+e[:,0];b=e[~np.isin(key,rk)];nx={}
    for a,c in b:nx.setdefault(int(a),[]).append(int(c))
    out=[]
    while nx:
        a=next(iter(nx));L=[a];c=nx[a].pop()
        if not nx[a]:del nx[a]
        while c!=a and c in nx:
            if c in L:  # a pinch: the small loop comes off by itself
                i=L.index(c);out.append(L[i:]);L=L[:i]
            L.append(c);n=nx[c].pop()
            if not nx[c]:del nx[c]
            c=n
        out.append(L)
    return out
Lp=loops(F1);print(len(Lp),'loops',sorted([len(x) for x in Lp],reverse=True)[:20])
adj=sp.coo_matrix((np.ones(6*len(F1)),(np.r_[F1[:,0],F1[:,1],F1[:,2],F1[:,1],F1[:,2],F1[:,0]],np.r_[F1[:,1],F1[:,2],F1[:,0],F1[:,0],F1[:,1],F1[:,2]])),(len(P),)*2).tocsr();adj.data[:]=1
def even(L,it=40):
    L=np.array(L);X=P[L].copy()
    for _ in range(it):X=X*.5+.25*(np.roll(X,1,0)+np.roll(X,-1,0))
    P[L]=X;ring=set(L.tolist());fr_=L;R_=[]
    for r in range(5):
        nb_=np.unique(adj[fr_].indices);nb_=np.array([q for q in nb_ if q not in ring]);ring|=set(nb_.tolist());fr_=nb_;R_.append(nb_)
        if not len(nb_):break
    A=np.concatenate(R_);sub=adj[A];dg_=np.asarray(sub.sum(1)).ravel()
    for _ in range(12):P[A]=P[A]*.4+.6*(sub@P)/dg_[:,None]
P=P.astype(float)
newP=[];newF=[];newC=[];newL=[];RIM=[];nb=len(P);info=[]
def fill(L,mode=None,bulge=0.,col=None,cfn=None):
    global nb
    L=np.array(L);X=P[L];c=X.mean(0)
    if len(L)<4:
        if len(L)==3:newF.append([[L[0],L[2],L[1]]])
        return
    if mode=='head':
        h=np.array([.085,-.058]);a=np.unwrap(np.arctan2(X[:,1]-h[1],X[:,0]-h[0]));Q=np.c_[a*.16,X[:,2]]
    else:
        # plane by the loop's area vector
        n=np.cross(X-c,np.roll(X,-1,0)-c).sum(0);n/=np.linalg.norm(n)+1e-12;t=np.cross(n,[0,0,1.] if abs(n[2])<.9 else [1.,0,0]);t/=np.linalg.norm(t);Q=np.c_[(X-c)@t,(X-c)@np.cross(n,t)]
    from shapely.geometry import Polygon
    k=len(L);Q0=Q.copy();it=0
    while not Polygon(Q).is_valid and it<4000:Q=Q*.5+.25*(np.roll(Q,1,0)+np.roll(Q,-1,0));it+=1
    if it:print('  loop',k,c.round(2),'made simple after',it)
    if it>=4000:Q=np.c_[np.cos(np.arange(k)/k*2*np.pi),np.sin(np.arange(k)/k*2*np.pi)]
    ar=.5*abs((Q[:,0]*np.roll(Q[:,1],-1)-Q[:,1]*np.roll(Q[:,0],-1)).sum());step=np.linalg.norm(np.diff(Q,axis=0),axis=1).mean()
    q=Polygon(Q).representative_point();r=triangle.triangulate(dict(vertices=Q,segments=np.c_[np.arange(k),(np.arange(k)+1)%k]),'pYYq25a%.9f'%max(ar/4000,step*step*1.2));QV=r['vertices'];T_=r['triangles'];ni=len(QV)-k;idx=np.r_[L,np.arange(nb,nb+ni)]
    # orientation against the loop's own
    a_=QV[T_];sg=np.sign((a_[:,1,0]-a_[:,0,0])*(a_[:,2,1]-a_[:,0,1])-(a_[:,1,1]-a_[:,0,1])*(a_[:,2,0]-a_[:,0,0]));o=np.sign((Q[:,0]*np.roll(Q[:,1],-1)-Q[:,1]*np.roll(Q[:,0],-1)).sum());T_=np.where((sg*o>0)[:,None],T_[:,::-1],T_)
    if ni:
        # where the new points lie: a thin plate through the edge and the surface beside it
        N=len(QV);ee=np.concatenate([T_[:,[0,1]],T_[:,[1,2]],T_[:,[2,0]]]);W=sp.coo_matrix((np.ones(len(ee)),(ee[:,0],ee[:,1])),(N,N));W=((W+W.T)>0).astype(float);Lm=sp.diags(np.asarray(W.sum(1)).ravel())-W;
        A=Lm[k:][:,k:].tocsc();B=-Lm[k:][:,:k];lu=sl.splu(A);Y=lu.solve(B@X);
        if mode=='head':   # out along the head's own roundness: radius blended between the edges
            h=np.array([.085,-.058]);rad=np.hypot(X[:,0]-h[0],X[:,1]-h[1]);rr=lu.solve(B@rad);a=lu.solve(B@Q0[:,0])/.16;Zz=lu.solve(B@X[:,2]);Y=np.c_[h[0]+rr*np.cos(a),h[1]+rr*np.sin(a),Zz];dd=lu.solve(np.full(ni,1.));dd/=dd.max();Y[:,0]+=np.cos(a)*dd*bulge;Y[:,1]+=np.sin(a)*dd*bulge
        elif bulge:
            dd=lu.solve(np.full(ni,1.));dd=np.sqrt(dd/dd.max());Y=Y+bulge*dd[:,None]*(-n)
        cl=lu.solve(B@C[L]) if col is None else np.tile(col,(ni,1))
        if cfn is not None:cl=cfn(np.c_[a*.16,Y[:,2]],Q0,C[L],cl)
        newP.append(Y);newC.append(cl);newL.append(np.full(ni,lb))
    newF.append(idx[T_]);nb+=ni;info.append((mode or 'plane',k,c.round(2),round(ar*1e4,2)))
DARK=np.array([.13,.09,.13]);GLOVE=np.median(C[(l==I['handR'])&(C.mean(1)<.35)],0);LEG=np.median(C[(l==I['legR'])&(P[:,2]>.55)],0);print('glove',GLOVE,'leg',LEG)
for L in Lp:
    c=P[L].mean(0);lb=np.bincount(l[L],minlength=len(names)).argmax();nl=names[lb]
    if len(L)>40 and nl not in('head','bow','crown','lockR','lockL'):even(L);c=P[L].mean(0)
    if nl=='handR' and len(L)>40:fill(L,None,.006 if c[1]>.43 else .045,GLOVE)
    elif nl in('uarmR','farmR') and len(L)>40:fill(L,None,-.010,DARK)
    elif nl in('legR','legL') and len(L)>60:fill(L,None,.030,LEG)
    else:
        cn_=None
        if len(L)>12:   # closed in the colour of what lies round it, not of what was cut off
            o_=np.where(l==I[nl])[0];d_,_=cKDTree(P[L]).query(P[o_],distance_upper_bound=.05);o_=o_[(d_>.008)&(d_<.030)]
            if len(o_)>20:cn_=np.median(C[o_],0);h_=(cKDTree(P[L]).query(P,distance_upper_bound=.007)[0]<.007)&(l==I[nl]);C[h_]=cn_;RIM.append(np.where(h_)[0])
        fill(L,None,0.,cn_)
for x in info:
    if x[1]>40:print(x)
P2=np.concatenate([P]+newP);C2=np.concatenate([C]+newC);Fn=np.concatenate([np.array(f) for f in newF if len(f)]);F2=np.concatenate([F1,Fn]);uv=np.concatenate([UVi,np.full((len(Fn),3),-1)])
l2=np.r_[l,np.concatenate(newL)]
mk=np.zeros(len(P2),bool)
st_=np.where(stain)[0];cl_=np.where((l==I['skirt'])&~stain&(P[:len(l),2]>.40)&(P[:len(l),2]<.66)&(P[:len(l),1]>.25))[0]
if len(st_):d_,q_=cKDTree(P[cl_]).query(P[st_],k=24);C2[st_]=np.median(C[cl_[q_]],1)*.97;mk[st_]=1
for r_ in RIM:mk[r_]=1
uv[mk[F2].any(1)]=-1
us=np.unique(F2);mp=np.full(len(P2),-1);mp[us]=np.arange(len(us));F2=mp[F2];P2=P2[us];C2=C2[us];l2=l2[us]
e=np.sort(np.concatenate([F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]]),1);_,ec=np.unique(e,axis=0,return_counts=True);print('edges',np.bincount(ec),len(P2),len(F2),'new',len(Fn))
np.savez('/tmp/w-raven5/st1.npz',P=P2.astype(np.float32),F=F2.astype(np.int32),C=C2.astype(np.float32),uv=uv.astype(np.int32),l=l2.astype(np.int8),names=names)
if __name__=='__main__':
    m=rmi(P2,F2);tx=np.asarray(Image.open('/mnt/user-data/uploads/1fa75989-image.jpg').convert('RGB'))/255.
    def col(it,b):
        o=(C2[F2[it]]*b[:,:,None]).sum(1);k=uv[it,0]>=0;t=(T[uv[it[k]]]*b[k][:,:,None]).sum(1);n=tx.shape[0];o[k]=tx[((1-t[:,1])*n).astype(int).clip(0,n-1),(t[:,0]*n).astype(int).clip(0,n-1)];return o
    L=[shot(m,None,col,np.radians(y),np.radians(p),c=c,h=h,W=480,H=480) for y,p,c,h in((0,0,(0,.05,.9),1.8),(180,0,(0,.05,.9),1.8),(-80,0,(0,.05,.9),1.8),(0,-30,(.09,.0,.7),.5),(180,0,(-.2,-.2,1.3),.5),(-60,10,(.02,-.14,1.08),.4),(0,-30,(.05,.2,1.0),.36),(180,0,(-.05,.45,.5),.4),(60,-10,(.17,.37,.86),.34),(-30,0,(.05,0,1.2),.4),(150,20,(0,.1,1.15),.5),(-120,-20,(0,-.1,1.05),.45))]
    o=Image.new('RGB',(1920,1440));[o.paste(i,(k%4*480,k//4*480)) for k,i in enumerate(L)];o.save('/tmp/w-raven5/st1.jpg',quality=90)

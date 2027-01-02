"""stage 1 (rank I): a clean T: her arms off between collar and bracers (made new in st3), plumes, scarf tails, legs and hands apart, every hole closed"""
from lib import *
from scipy.spatial import cKDTree
import scipy.sparse as sp, scipy.sparse.linalg as sl, triangle
from scipy.sparse.csgraph import connected_components
V,T,FV,FT=tripo();u,ix,w=np.unique(np.round(V*1e6).astype(np.int64),axis=0,return_index=True,return_inverse=True);w=w.ravel();P=game(V)[ix];F=w[FV];C=np.load('/tmp/w-boy5/hi.npz')['C'].astype(float)
md=np.load('/tmp/w-boy5/mid.npz');s=np.load('/tmp/w-boy5/seg.npz');names=[str(x) for x in s['names']];I={k:i for i,k in enumerate(names)}
l=s['l'][cKDTree(md['P']).query(P)[1]].astype(int);L_=lambda *q:np.isin(l,[I[k] for k in q]);ay=np.abs(P[:,1]);side=P[:,1]>0
def off(p,a,b):
    a=np.array(a,float);d=np.array(b,float)-a;d/=np.linalg.norm(d);q=p-a;return np.linalg.norm(q-(q@d)[:,None]*d,axis=1)
hair=(C[:,0]>C[:,2]*1.25)&(C[:,0]>C[:,1]*1.35)
l[~L_('orn','head','scarf','halo')&(P[:,2]>1.235)]=I['head'];ohr=L_('orn')&(C[:,1]<C[:,0]*.50)&(C[:,1]>C[:,0]*.28)&(C[:,2]>C[:,0]*.26)&(C[:,2]<C[:,0]*.60)&(C[:,0]<.97)&~((np.abs(P[:,1]+.0188)<.05)&(P[:,0]>.19));l[ohr]=I['head'];l[L_('head')&(C[:,1]>C[:,0]*.52)&(C[:,2]<C[:,0]*.52)&(C[:,0]>.38)&(np.abs(P[:,2]-1.487)<.055)&(P[:,0]<.10)]=I['orn']
# what of the broken halo's violet skin and gold clings to his hair goes with it
l[L_('head','orn')&(P[:,0]<-.155)&((C[:,2]>C[:,0]*.80)|((C[:,1]>C[:,0]*.52)&(P[:,0]<-.175)))]=I['halo']
# the limbs' own planes
arm=(P[:,2]>1.0)&(P[:,2]<1.19);YB,YH=.3460,.5330;plate=np.zeros(len(P),bool)
for g,s_ in((1,'R'),(-1,'L')):
    q=arm&(P[:,1]*g>0);l[q&(ay>YH)]=I['hand'+s_];l[q&(ay>YB)&((ay<=YH)|plate)]=I['farm'+s_];l[q&(ay>.30)&(ay<=YB)&(off(P,(.043,g*.3,1.093),(.043,g*.4,1.093))<.055)]=I['arm'+s_]
# scraps at the shoulder: silver fins are the plumes', skin under the arm goes with it, hair on the collar's edge is hair
sil=(C[:,0]>.45)&(C[:,1]>C[:,0]*.5)&(C[:,2]<C[:,0]*.58);blu=sil;flesh=(C[:,0]>.55)&(C[:,1]>C[:,0]*.48)&(C[:,2]>C[:,0]*.50)&(C[:,2]>C[:,1]*.72)
for g,s_ in((1,'R'),(-1,'L')):
    q=(P[:,1]*g>.098)&(P[:,2]>1.045)&(P[:,2]<1.235);l[q&L_('scarf','trunk')&(sil|blu)&(ay>.125)]=I['pau'+s_];l[q&L_('scarf','trunk','pau'+s_)&flesh]=I['arm'+s_];q=(P[:,1]*g>.085)&(P[:,2]>.98)&(P[:,2]<1.10);l[q&L_('trunk')&flesh]=I['arm'+s_]
l[L_('scarf')&flesh&(P[:,2]>1.19)]=I['head']
for g,s_ in((1,'R'),(-1,'L')):l[L_('scarf','trunk')&(P[:,1]*g>.150)&(P[:,2]>1.02)&(P[:,2]<1.19)]=I['pau'+s_]
# the sleeves under the plumes go with the arms
dk=(C.max(1)<.42)&(C[:,2]-C[:,1]<.15);rs=off(P,(.043,.2,1.095),(.043,.3,1.095));rs=np.where(side,rs,off(P,(.043,-.2,1.095),(.043,-.3,1.095)))
for s_ in 'RL':l[L_('pau'+s_)&dk&(rs<.058)&(ay>.150)&(P[:,2]<1.125)]=I['arm'+s_]
# small islands of a label go to what lies round them
for q in names:
    a=np.where(l==I[q])[0];g=F[(l[F]==I[q]).all(1)]
    if not len(g):continue
    n_,c_=connected_components(sp.coo_matrix((np.ones(2*len(g)),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),(len(P),)*2),False);z_=np.bincount(c_[a],minlength=n_);sm=a[z_[c_[a]]<max(300,z_[c_[a]].max()*.06)]
    if len(sm):o_=np.where(l!=I[q])[0];l[sm]=l[o_[cKDTree(P[o_]).query(P[sm])[1]]]
GR=dict(head='H',orn='H',scarf='T',trunk='T',skirt='T',pauR='PR',pauL='PL',sctR='CR',sctL='CL',farmR='AR',farmL='AL',handR='HR',handL='HL',legR='LR',legL='LL')
gid={g:i for i,g in enumerate(sorted(set(GR.values())))};gl=np.array([gid[GR[n]] if n in GR else -1 for n in names])[l]
keep=(gl[F]>=0).all(1)&(gl[F]==gl[F[:,:1]]).all(1)
F1=F[keep];UVi=FT[keep]
k,cc=connected_components(sp.coo_matrix((np.ones(2*len(F1)),(np.r_[F1[:,0],F1[:,1]],np.r_[F1[:,1],F1[:,2]])),(len(P),)*2),False);cn=np.bincount(cc[F1[:,0]],minlength=k);ok=cn[cc[F1[:,0]]]>1200;F1=F1[ok];UVi=UVi[ok]
for j in np.argsort(-cn)[:24]:
    if cn[j]>1200:q=np.where(cc==j)[0];print('piece',cn[j],P[q].min(0).round(2),P[q].max(0).round(2),{names[a]:int(b) for a,b in zip(*np.unique(l[q],return_counts=True))})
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
MED=lambda q:np.median(C[q],0)
SKIN=MED((ay>.325)&(ay<.352)&arm&(P[:,2]<1.10));LEG=MED(L_('legR','legL')&(P[:,2]<.60)&(P[:,2]>.50));GLOVE=MED(L_('handR','handL')&(C.mean(1)<.40));CLD=MED(L_('trunk')&(P[:,2]>.97)&(P[:,2]<1.05)&(C.max(1)<.32));CLOTH=MED(L_('sctR','sctL'));teal=np.where(L_('legR','legL')&(P[:,2]>.47)&(C[:,0]>C[:,2]*1.5)&(C[:,0]>.30))[0];C[teal]=LEG;RIM.append(teal);print('skin',SKIN.round(2),'leg',LEG.round(2),'glove',GLOVE.round(2))
for L in Lp:
    c=P[L].mean(0);lb=np.bincount(l[L],minlength=len(names)).argmax();nl=names[lb]
    if len(L)>40 and nl!='head':even(L,25);c=P[L].mean(0)
    if nl in('handR','handL','farmR','farmL') and len(L)>40:fill(L,None,-.004,GLOVE)
    elif nl in('legR','legL') and len(L)>60:fill(L,None,.030,LEG)
    elif nl in('scarf','trunk') and len(L)>40 and abs(c[1])>.075 and c[2]>1.0:fill(L,None,0.,CLD)
    elif nl in('trunk','skirt') and len(L)>60:fill(L,None,.0,LEG if c[2]<.85 else SKIN if c[2]<1.13 else None)
    else:
        cn_=None
        if len(L)>12:
            o_=np.where(l==I[nl])[0];d_,_=cKDTree(P[L]).query(P[o_],distance_upper_bound=.05);o_=o_[(d_>.006)&(d_<.030)]
            if len(o_)>20:cn_=np.median(C[o_],0);h_=(cKDTree(P[L]).query(P,distance_upper_bound=.004)[0]<.004)&(l==I[nl]);C[h_]=cn_;RIM.append(np.where(h_)[0])
        if nl in('pauR','pauL'):cn_=np.array([.40,.13,.18])
        if nl=='scarf' and len(L)>40:cn_=MED(L_('scarf')&(P[:len(l),2]>1.13))*.86
        fill(L,None,0.,cn_)
for x in info:
    if x[1]>40:print(x)
P2=np.concatenate([P]+newP);C2=np.concatenate([C]+newC);Fn=np.concatenate([np.array(f) for f in newF if len(f)]);F2=np.concatenate([F1,Fn]);uv=np.concatenate([UVi,np.full((len(Fn),3),-1)])
l2=np.r_[l,np.concatenate(newL)]
mk=np.zeros(len(P2),bool)
for r_ in RIM:mk[r_]=1
uv[mk[F2].any(1)]=-1
us=np.unique(F2);mp=np.full(len(P2),-1);mp[us]=np.arange(len(us));F2=mp[F2];P2=P2[us];C2=C2[us];l2=l2[us]
e=np.sort(np.concatenate([F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]]),1);_,ec=np.unique(e,axis=0,return_counts=True);print('edges',np.bincount(ec),len(P2),len(F2),'new',len(Fn))
np.savez('/tmp/w-boy5/st1.npz',P=P2.astype(np.float32),F=F2.astype(np.int32),C=C2.astype(np.float32),uv=uv.astype(np.int32),l=l2.astype(np.int8),names=names)
if __name__=='__main__':
    tx=np.asarray(Image.open('/mnt/user-data/uploads/6bda21a5-image.jpg').convert('RGB'))/255.;L=[]
    gg=gl2=np.array([gid[GR[n]] if n in GR else -1 for n in names])[l2]
    def view(sel,V_):
        f=F2[sel];v_=uv[sel];m=rmi(P2,f)
        def col(it,b):
            o=(C2[f[it]]*b[:,:,None]).sum(1);k=v_[it,0]>=0;t=(T[v_[it[k]]]*b[k][:,:,None]).sum(1);n=tx.shape[0];o[k]=tx[((1-t[:,1])*n).astype(int).clip(0,n-1),(t[:,0]*n).astype(int).clip(0,n-1)];return o
        for y,p,c,h in V_:L.append(shot(m,None,col,np.radians(y),np.radians(p),c=c,h=h,W=480,H=480))
    w=lambda *k:np.isin(gg[F2[:,0]],[gid[q] for q in k])
    view(w('H'),[(0,0,(0,-.05,1.45),.9),(180,0,(0,-.05,1.45),.9),(0,-50,(0,-.05,1.4),.7),(-90,0,(0,-.05,1.45),.9)])
    view(w('T'),[(0,0,(0,0,.85),.9),(180,0,(0,0,.85),.9),(90,0,(0,0,.85),.9),(0,-60,(0.05,0,.75),.7)])
    view(w('PR','CR','AR','HR','LR'),[(0,0,(0,.35,1.0),.9),(180,0,(0,.35,1.),.9),(90,0,(0,.35,1.0),.5),(0,-80,(.05,.3,1.),.8)])
    view(w('PR'),[(0,0,(.05,.24,1.11),.3),(180,0,(.05,.24,1.11),.3),(0,-89,(.05,.24,1.11),.3),(-90,0,(.05,.24,1.11),.3)])
    o=Image.new('RGB',(1920,1920));[o.paste(i,(k%4*480,k//4*480)) for k,i in enumerate(L)];o.save('/tmp/w-boy5/st1.jpg',quality=90)

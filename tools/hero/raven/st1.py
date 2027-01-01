"""stage 1: her pieces, closed: daggers, left fist and loose feathers away, what must move apart cut apart"""
from lib import *
from scipy.spatial import cKDTree
import scipy.sparse as sp, scipy.sparse.linalg as sl, triangle
from scipy.sparse.csgraph import connected_components
V,T,FV,FT=tripo();u,ix,w=np.unique(np.round(V*1e6).astype(np.int64),axis=0,return_index=True,return_inverse=True);w=w.ravel();P=game(V)[ix];F=w[FV];C=np.load('/tmp/w-tripo/hi.npz')['C'].astype(float)
md=np.load('/tmp/w-tripo/mid.npz');s=np.load('/tmp/w-tripo/seg.npz');names=[str(x) for x in s['names']];I={k:i for i,k in enumerate(names)}
tm=cKDTree(md['P']);l=s['l'][tm.query(P)[1]]
# loose feathers
e=F[:,[0,1]];e2=F[:,[1,2]];k,cc=connected_components(sp.coo_matrix((np.ones(2*len(F)),(np.r_[e[:,0],e2[:,0]],np.r_[e[:,1],e2[:,1]])),(len(P),)*2),False)
cn=np.bincount(cc[F[:,0]]);big=[j for j in range(k) if cn[j]>50000];loose=~np.isin(cc,big);deco=cc==big[np.argmin([cn[j] for j in big])];l[deco]=I['deco']
def grow(src,into,r):
    a=np.where(np.isin(l,[I[q] for q in src]))[0];b=np.where(np.isin(l,[I[q] for q in into]))[0];d,_=cKDTree(P[a]).query(P[b],distance_upper_bound=r);l[b[d<r]]=l[a[0]]
grow(['dagL'],['head'],.013);grow(['dagL'],['bow','pony'],.005);grow(['handL'],['mantL','scarf'],.003);grow(['uarmL'],['mantL'],.003)
grow(['dagR'],['handR'],.004)
a=np.where(l==I['handL'])[0];b=np.where((l==I['farmL'])&(C.mean(1)<.30))[0];d,_=cKDTree(P[a]).query(P[b]);b=b[d<.03];ax=np.array([.06,-.015,.18]);ax/=np.linalg.norm(ax);l[b[((P[b]-np.array([.06,-.315,1.165]))@ax)>0]]=I['handL']
l[(l==I['farmL'])&(C[:,0]>C[:,2]*1.15)&(C[:,0]>.33)&(P[:,2]<1.04)]=I['uarmL'];l[(l==I['mantL'])&(C[:,0]>C[:,2]*1.12)&(C[:,0]>.28)]=I['uarmL']
gone=loose|np.isin(l,[I['handL'],I['dagL'],I['uarmL'],I['dagR']])
# a label's small islands go to what lies round them
for q in names:
    a=np.where(l==I[q])[0];fm=(l[F]==I[q]).all(1)
    if not len(a):continue
    g=F[fm];n_,c_=connected_components(sp.coo_matrix((np.ones(2*len(g)),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),(len(P),)*2),False);z_=np.bincount(c_[a],minlength=n_);sm=a[z_[c_[a]]<max(300,z_[c_[a]].max()*.04)]
    if q!='skirt' and len(sm):
        o_=np.where(l!=I[q])[0];l[sm]=l[o_[cKDTree(P[o_]).query(P[sm])[1]]]
gone=loose|np.isin(l,[I['handL'],I['dagL'],I['uarmL'],I['dagR']])
# daggers kept apart
np.savez('/tmp/w-tripo/dag.npz',**{k:np.where((l[F]==I[k]).any(1))[0] for k in('dagR','dagL')})
GR=dict(head='H',lockR='H',lockL='H',bow='H',pony='H',deco='D',scarf='T',trunk='T',mantR='T',mantL='T',skirt='T',uarmR='AR',farmR='AR',handR='FR',farmL='AL',legR='LR',legL='LL')
gid={g:i for i,g in enumerate(sorted(set(GR.values())))};gl=np.array([gid[GR[n]] if n in GR else -1 for n in names])[l]
keep=~gone[F].any(1)&(gl[F]==gl[F[:,:1]]).all(1)
# the ribbon's tails lie on the head: apart below 1.52
rt=(l==I['bow'])&(P[:,2]<1.50);hd=np.isin(l,[I['head'],I['lockL'],I['pony']]);keep&=~(rt[F].any(1)&hd[F].any(1))
F1=F[keep];UVi=FT[keep]
sk=(l[F1]==I['uarmR']).any(1);SK=F1[sk];SU=UVi[sk]
k_,c_=connected_components(sp.coo_matrix((np.ones(2*len(SK)),(np.r_[SK[:,0],SK[:,1]],np.r_[SK[:,1],SK[:,2]])),(len(P),)*2),False);z_=np.bincount(c_[SK[:,0]]);ok_=c_[SK[:,0]]==z_.argmax();SK=SK[ok_];SU=SU[ok_]
# small crumbs off
k,cc=connected_components(sp.coo_matrix((np.ones(2*len(F1)),(np.r_[F1[:,0],F1[:,1]],np.r_[F1[:,1],F1[:,2]])),(len(P),)*2),False);cn=np.bincount(cc[F1[:,0]],minlength=k);ok=cn[cc[F1[:,0]]]>1500;F1=F1[ok];UVi=UVi[ok]
for j in np.argsort(-cn)[:10]:
    if cn[j]>1500:q=np.where(cc==j)[0];print('piece',cn[j],P[q].min(0).round(2),P[q].max(0).round(2),{names[a]:int(b) for a,b in zip(*np.unique(l[q],return_counts=True))})
SKo=len(P);us=np.unique(SK);mp=np.full(len(P),-1);mp[us]=np.arange(len(us))+SKo;P=np.concatenate([P,P[us]]);C=np.concatenate([C,C[us]]);names.append('skinR');I['skinR']=len(names)-1;l=np.r_[l,np.full(len(us),I['skinR'])];F1=np.concatenate([F1,mp[SK]]);UVi=np.concatenate([UVi,SU]);print('skin',len(SK))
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
        if names[lb] in('uarmR','skinR'):
            q_=lu.solve(B@(C[L][:,2]>C[L][:,0]).astype(float));cl=np.where(q_[:,None]>.5,SLC*1.15,SKC*.95)
        if cfn is not None:cl=cfn(np.c_[a*.16,Y[:,2]],Q0,C[L],cl)
        newP.append(Y);newC.append(cl);newL.append(np.full(ni,lb))
    newF.append(idx[T_]);nb+=ni;info.append((mode or 'plane',k,c.round(2),round(ar*1e4,2)))
def strands(q,Q,Cl,cl):
    """hair runs from the tail's root: a new point takes the colour of the edge nearer to the root and of the edge beyond it, along its own strand"""
    r=np.array([-1.9*.16,1.60]);pol=lambda p:(np.arctan2(p[:,0]-r[0],r[1]-p[:,1]),np.hypot(p[:,0]-r[0],p[:,1]-r[1]))
    t,d=pol(q);tb,db=pol(Q);o=cl.copy();hairy=~((Cl[:,1]>.58*Cl[:,0])&(Cl[:,1]>Cl[:,2]*.98))&(Cl[:,0]>Cl[:,2]*1.1)
    for i in range(len(q)):
        w=np.exp(-((tb-t[i])/.02)**2)*hairy+1e-12;a=w*(db<d[i]);b=w*(db>=d[i])
        if a.max()<1e-3 and b.max()<1e-3:continue
        ca=(Cl*a[:,None]).sum(0)/a.sum() if a.max()>1e-3 else None;cb=(Cl*b[:,None]).sum(0)/b.sum() if b.max()>1e-3 else None
        if ca is None:o[i]=cb
        elif cb is None:o[i]=ca
        else:da=d[i]-(db*a).sum()/a.sum();dd=(db*b).sum()/b.sum()-d[i];u=da/(da+dd+1e-9);u=u*u*(3-2*u);o[i]=ca*(1-u)+cb*u
    return o
SKC=np.median(C[(l==I['uarmR'])&(C[:,0]>.5)],0);SLC=np.median(C[(l==I['uarmR'])&(C[:,0]<C[:,2])],0);print('skin',SKC,'sleeve',SLC)
for L in Lp:
    c=P[L].mean(0);lb=np.bincount(l[L],minlength=len(names)).argmax();nl=names[lb];headstrip=nl in('head','pony','bow') and len(L)>150 and abs(c[2]-1.38)<.09 and c[0]<.1
    if not headstrip and len(L)>40 and nl!='head' and nl!='bow':even(L);c=P[L].mean(0)
    if headstrip:fill(L,'head',.004,None,strands)
    elif nl in('skinR','uarmR','legR','legL','head','farmL','handR','farmR') and len(L)>60:fill(L,None,dict(handR=.006 if c[1]>.36 else .045,uarmR=.010 if c[2]>1.03 else .03,skinR=.010 if c[2]>1.03 else .03,farmR=-.012,farmL=-.012 if c[2]>1.1 else .024).get(nl,.028),(SKC*.9 if c[2]<1.03 else SLC) if nl in('uarmR','skinR') else C[L].mean(0)*.9 if nl not in('handR','farmR','farmL') else np.array([.13,.115,.16])*(1 if nl=='handR' or (nl=='farmL' and c[2]<1.1) else .5))
    else:
        cn_=None
        if len(L)>12 and nl in('mantL','mantR','trunk','skirt','scarf','pony','bow'):   # closed in the colour of what lies round it, not of what was cut off
            o_=np.where(l==I[nl])[0];d_,_=cKDTree(P[L]).query(P[o_],distance_upper_bound=.05);o_=o_[(d_>.010)&(d_<.035)]
            if len(o_)>20:cn_=np.median(C[o_],0);h_=(cKDTree(P[L]).query(P,distance_upper_bound=.012)[0]<.012)&(l==I[nl]);C[h_]=cn_;RIM.append(np.where(h_)[0])
        fill(L,None,0.,cn_)
for x in info:
    if x[1]>40:print(x)
P2=np.concatenate([P]+newP);C2=np.concatenate([C]+newC);Fn=np.concatenate([np.array(f) for f in newF if len(f)]);F2=np.concatenate([F1,Fn]);uv=np.concatenate([UVi,np.full((len(Fn),3),-1)])
l2=np.r_[l,np.concatenate(newL)]
hl=[L for L in Lp if names[np.bincount(l[L],minlength=len(names)).argmax()]=='handR' and len(L)>40][0];d,_=cKDTree(P[hl]).query(P2);br=(d<.03)&(l2==I['handR']);col_=C2[br];lum=col_.mean(1);wm=(col_[:,0]>col_[:,2]*1.12)&(lum<.45);ii=np.where(br)[0][wm];print('glove repainted',len(ii));C2[ii]=C2[ii].mean(1,keepdims=True)*np.array([.85,.78,1.])*.62;mk=np.zeros(len(P2),bool);mk[ii]=1;
for r_ in RIM:mk[r_]=1
uv[mk[F2].any(1)]=-1
us=np.unique(F2);mp=np.full(len(P2),-1);mp[us]=np.arange(len(us));F2=mp[F2];P2=P2[us];C2=C2[us];l2=l2[us]
e=np.sort(np.concatenate([F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]]),1);_,ec=np.unique(e,axis=0,return_counts=True);print('edges',np.bincount(ec),len(P2),len(F2),'new',len(Fn))
np.savez('/tmp/w-tripo/st1.npz',P=P2.astype(np.float32),F=F2.astype(np.int32),C=C2.astype(np.float32),uv=uv.astype(np.int32),l=l2.astype(np.int8),names=names)
if __name__=='__main__':
    m=rmi(P2,F2);tx=np.asarray(Image.open('/mnt/user-data/uploads/ba282d8a-image.jpg').convert('RGB'))/255.
    def col(it,b):
        o=(C2[F2[it]]*b[:,:,None]).sum(1);k=uv[it,0]>=0;t=(T[uv[it[k]]]*b[k][:,:,None]).sum(1);o[k]=tx[((1-t[:,1])*2048).astype(int).clip(0,2047),(t[:,0]*2048).astype(int).clip(0,2047)];return o
    L=[shot(m,None,col,np.radians(y),np.radians(p),c=c,h=h,W=640,H=640) for y,p,c,h in((180,0,(0,-.05,1.42),.55),(150,20,(0,-.05,1.42),.55),(230,-10,(0,-.05,1.38),.55),(0,0,(.1,0,.9),1.8),(60,-30,(.28,.33,.75),.34),(-60,0,(.07,-.2,1.1),.6))]
    o=Image.new('RGB',(1920,1280));[o.paste(i,(k%3*640,k//3*640)) for k,i in enumerate(L)];o.save('/tmp/w-tripo/st1.jpg',quality=92)

"""stage 1 (rank I): a clean T: her arms off between collar and bracers (made new in st3), plumes, scarf tails, legs and hands apart, every hole closed"""
from lib import *
from scipy.spatial import cKDTree
import scipy.sparse as sp, scipy.sparse.linalg as sl, triangle
from scipy.sparse.csgraph import connected_components
V,T,FV,FT=tripo();F=None;u,ix,w=np.unique(np.round(V*1e6).astype(np.int64),axis=0,return_index=True,return_inverse=True);w=w.ravel();P=game(V)[ix];F=w[FV];C=np.load('/tmp/w-b3/hi.npz')['C'].astype(float)
from scipy.sparse.csgraph import connected_components as cc0
_,c0_=cc0(sp.coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(P),)*2),False);k0=c0_==np.bincount(c0_).argmax()
for c_ in np.unique(c0_):   # her wings are pieces of their own
    if c_==np.bincount(c0_).argmax():continue
    q=np.where(c0_==c_)[0];fk=c0_[F[:,0]]==c_;mp=np.full(len(P),-1);mp[q]=np.arange(len(q));np.savez('/tmp/w-b3/wing%s.npz'%('R' if P[q,1].mean()>0 else 'L'),P=P[q].astype(np.float32),F=mp[F[fk]].astype(np.int32),uv=FT[fk],C=C[q].astype(np.float32))
mp=np.full(len(P),-1);mp[k0]=np.arange(k0.sum());fk=k0[F[:,0]];F=mp[F[fk]];FT=FT[fk];P=P[k0];C=C[k0]
s=np.load('/tmp/w-b3/seg.npz');names=[str(x) for x in s['names']]+['gone'];I={k:i for i,k in enumerate(names)}
l=s['l'][cKDTree(s['P']).query(P)[1]].astype(int);L_=lambda *q:np.isin(l,[I[k] for k in q if k in I]);ay=np.abs(P[:,1]);side=P[:,1]>0;x,y,z=P.T
def off(p,a,b):
    a=np.array(a,float);d=np.array(b,float)-a;d/=np.linalg.norm(d);q=p-a;return np.linalg.norm(q-(q@d)[:,None]*d,axis=1)
def near(k,to):   # these points go to the nearest of the labels `to`
    o=np.where(L_(*to)&~k)[0];l[k]=l[o[cKDTree(P[o]).query(P[k])[1]]]
red=(C[:,0]>C[:,1]*2.0)&(C[:,0]>C[:,2]*1.7)&(C[:,0]>.22);flesh=(C[:,0]>.55)&(C[:,1]>C[:,0]*.42)&(C[:,1]<C[:,0]*.93)&(C[:,2]<C[:,0]*.90)&(C[:,2]>C[:,0]*.38);cool=(C[:,2]>C[:,0]*1.02)
near(red&L_('trunk','pauR','pauL','armR','armL','skirt')&(z>1.13),('head','pony'))
q=L_('head','pony')&cool&(z<1.262)&(ay>.095);near(q,('pauR','pauL'))
ra=np.hypot(x+.005,y);q=L_('head')&(z<1.245)&(ra<.088)&~flesh&~red;l[q]=I['trunk'];l[L_('trunk')&flesh&(z>1.212)&(ra<.045)]=I['head']
l[L_('head','pony')&cool&(z>1.40)&(x>.06)&(C[:,2]>.3)]=I['orn'];l[L_('orn')&red]=I['head']
l[L_('trunk')&(ay>.138)&(z>1.10)]=I['gone']
# the collar stands close round the jaw: navy, and what lies as far out as the collar does, is the collar's
ang=np.abs(np.degrees(np.arctan2(y,x+.01)));rc=np.hypot(x+.01,y);out_=np.interp(ang,[0,30,60,90,120,150,180],[.118,.115,.112,.103,.099,.093,.093]);hairy=(C[:,0]>C[:,1]*1.75)&(C[:,0]>C[:,2]*1.6)
l[L_('head')&(z<1.243)&(C[:,2]>C[:,0]*.95)]=I['trunk'];l[L_('head')&(z<1.236)&(ang>27)&(rc>out_-.013)&(rc<out_+.02)&~hairy]=I['trunk']
# the ribbons: all that hangs behind his back's own surface; what of the back had their name goes back
bk=np.interp(z,[.84,.88,.92,.95,.98,1.01,1.045],[-.235,-.195,-.165,-.140,-.118,-.106,-.100]);rib=L_('trunk','skirt','strR','strL')&(z>.80)&(z<1.045)&(x<bk)&(ay>.030+(1.045-z)*.75)&(ay<.075+(1.045-z)*1.05)
back_=L_('strR','strL')&(z>.80)&~rib&(x>bk);l[back_&(z>.955)]=I['trunk'];l[back_&(z<=.955)]=I['skirt'];l[rib&(y>0)]=I['strR'];l[rib&(y<0)]=I['strL']
# round her eyes the face is one smooth skin (the sculpted rims would break the line of a shut lid)
import cv2
from lid import DB3
pl=np.zeros((1400,1900),np.uint8)
for q_ in DB3.P:cv2.fillPoly(pl,[np.array(q_,np.int32)+[200,400]],255)
pl=cv2.erode(pl,np.ones((9,9),np.uint8));ui,vi_=((y+.14)*5000+200).astype(int).clip(0,1899),((1.402-z)*5000+400).astype(int).clip(0,1399);q_=np.abs(y-.0030)-.074
em=L_('head')&(x>.050)&(pl[vi_,ui]>0)&((q_/.060)**2+((z-1.324)/.044)**2<1);fr_=np.median(x[em]);print('round her eyes',em.sum(),'x',np.percentile(x[em],[1,50,99]).round(3))
Ad=sp.coo_matrix((np.ones(3*len(F)),(np.r_[F[:,0],F[:,1],F[:,2]],np.r_[F[:,1],F[:,2],F[:,0]])),(len(P),)*2).tocsr();Ad=Ad+Ad.T;ei=np.where(em)[0];Se=Ad[ei];dg_=np.asarray(Se.sum(1)).ravel();xx=P[:,0].copy();x0_=xx[ei].copy()
for _ in range(900):xx[ei]=xx[ei]*.1+.9*(Se@xx)/dg_
P[ei,0]=xx[ei];print('moved',np.abs(xx[ei]-x0_).max().round(4))
# the limbs' own planes
arm=(z>1.03)&(z<1.19);YS_,YB,YH=.255,.340,.545   # (in the dark strap above the elbow; behind the cuff)
for g,s_ in((1,'R'),(-1,'L')):
    l[L_('arm'+s_)&(ay<.255)&(z>1.088)&(C.max(1)>.46)&((C.max(1)-C.min(1))<C.max(1)*.45)]=I['pau'+s_]
    q=arm&(y*g>0)&~L_('pau'+s_,'head','pony','strL','strR')&~((ay>YH)&(ay<.580)&(z>1.108)&(C.max(1)>.36)&~flesh);l[q&(ay>YH)]=I['hand'+s_];l[q&(ay>YB)&(ay<=YH)]=I['farm'+s_];l[q&(ay>YS_)&(ay<=YB)]=I['arm'+s_];l[q&(ay>.128)&(ay<=YS_)&(off(P,(-.010,0,1.090),(-.010,g*.1,1.090))<.072)]=I['gone']
    l[L_('hand'+s_,'farm'+s_,'arm'+s_)&(ay<=YS_)]=I['gone'];l[L_('arm'+s_)&(z>1.132)&(ay>.316)&(C.max(1)>.40)&~((C[:,2]>C[:,0]*1.5)&(C.max(1)<.55))]=I['farm'+s_]   # (the bracer's points)
for g,s_,y0,z1 in((1,'R',.106,.62),(-1,'L',-.106,.62)):   # the thighs, as far as the skirt had taken them
    l[L_('skirt','leg'+s_)&(z>.48)&(z<z1)&(np.hypot(x-.012,y-y0)<.080)]=I['leg'+s_]
l[L_('legR','legL')&(z>.74)]=I['gone']
th=(C[:,0]-C[:,1]>.17)&(C[:,0]>C[:,2]);q=L_('head')&~hairy&(z<1.215)&(np.hypot(x,y)<.112)&(ang>18)&(z<1.196+.016*np.clip((ang-20)/30,0,1));l[q&~th]=I['trunk'];l[L_('head')&~hairy&(z<1.192)&(x<.104)]=I['gone'];l[L_('trunk')&th&(z>1.155)&(np.hypot(x,y)<.100)&(ang<75)]=I['gone']   # (his throat is made new, n3; the inner collar stays whole)
# small islands of a label go to what lies round them
for q in names:
    a=np.where(l==I[q])[0];g=F[(l[F]==I[q]).all(1)]
    if not len(g):continue
    n_,c_=connected_components(sp.coo_matrix((np.ones(2*len(g)),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),(len(P),)*2),False);z_=np.bincount(c_[a],minlength=n_);sm=a[z_[c_[a]]<max(300,z_[c_[a]].max()*.06)]
    if len(sm):o_=np.where(l!=I[q])[0];l[sm]=l[o_[cKDTree(P[o_]).query(P[sm])[1]]]
GR=dict(head='H',orn='H',pony='P',trunk='T',skirt='T',strR='SR',strL='SL',pauR='PR',pauL='PL',armR='UR',armL='UL',farmR='AR',farmL='AL',handR='HR',handL='HL',legR='LR',legL='LL')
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
NAVY=MED(L_('trunk')&(z<1.0)&(C.max(1)<.55)&cool);HAIR=MED(L_('head')&red)*.55;SILV=MED(L_('pauR')&cool);CLO=MED(L_('skirt')&(z<.75)&cool);SKIN=MED(L_('head')&flesh&(z<1.3)&(x>.05));print('navy',NAVY.round(2),'hair',HAIR.round(2),'silver',SILV.round(2),'cloth',CLO.round(2),'skin',SKIN.round(2))
for L in Lp:
    c=P[L].mean(0);lb=np.bincount(l[L],minlength=len(names)).argmax();nl=names[lb]
    if len(L)>40:even(L,18);c=P[L].mean(0)
    col=dict(str=np.array([.50,.66,.85]),hand=NAVY,farm=NAVY,arm=NAVY,leg=NAVY,pau=SILV*.5,pony=HAIR,trunk=NAVY,skirt=NAVY if c[2]>.5 else CLO*.6,head=HAIR,orn=SILV*.6)
    k_=nl[:3] if nl[:3] in('arm','leg','pau','str') else nl[:4] if nl[:4] in('hand','farm') else nl
    if nl=='head' and c[2]<1.26:fill(L,None,.02,SKIN)
    elif k_=='pau' and c[2]>1.10:fill(L,None,0.,NAVY*.8)
    elif len(L)>25:fill(L,None,{'pony':.02,'head':.0,'leg':.02}.get(k_,0.),col[k_])
    else:fill(L,None,0.,None)
for x in info:
    if x[1]>40:print(x)
P2=np.concatenate([P]+newP);C2=np.concatenate([C]+newC);Fn=np.concatenate([np.array(f) for f in newF if len(f)]);F2=np.concatenate([F1,Fn]);uv=np.concatenate([UVi,np.full((len(Fn),3),-1)])
l2=np.r_[l,np.concatenate(newL)]
mk=np.zeros(len(P2),bool)
for r_ in RIM:mk[r_]=1
uv[mk[F2].any(1)]=-1
us=np.unique(F2);mp=np.full(len(P2),-1);mp[us]=np.arange(len(us));F2=mp[F2];P2=P2[us];C2=C2[us];l2=l2[us]
e=np.sort(np.concatenate([F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]]),1);_,ec=np.unique(e,axis=0,return_counts=True);print('edges',np.bincount(ec),len(P2),len(F2),'new',len(Fn))
np.savez('/tmp/w-b3/st1.npz',P=P2.astype(np.float32),F=F2.astype(np.int32),C=C2.astype(np.float32),uv=uv.astype(np.int32),l=l2.astype(np.int8),names=names)
if __name__=='__main__':
    tx=np.asarray(Image.open('/mnt/user-data/uploads/baec6b41-image.jpg').convert('RGB'))/255.;L=[]
    gg=np.array([gid[GR[n]] if n in GR else -1 for n in names])[l2]
    def view(sel,V_):
        f=F2[sel];v_=uv[sel];m=rmi(P2,f)
        def col(it,b):
            o=(C2[f[it]]*b[:,:,None]).sum(1);k=v_[it,0]>=0;t=(T[v_[it[k]]]*b[k][:,:,None]).sum(1);n=tx.shape[0];o[k]=tx[((1-t[:,1])*n).astype(int).clip(0,n-1),(t[:,0]*n).astype(int).clip(0,n-1)];return o
        for y,p,c,h in V_:L.append(shot(m,None,col,np.radians(y),np.radians(p),c=c,h=h,W=480,H=480))
    w=lambda *k:np.isin(gg[F2[:,0]],[gid[q] for q in k])
    view(w('H'),[(0,0,(0,0,1.5),.7),(180,0,(0,0,1.5),.7),(0,-50,(0,0,1.4),.7),(-90,0,(0,0,1.5),.7)])
    view(w('T'),[(0,0,(0,0,.78),1.0),(180,0,(0,0,.78),1.0),(90,0,(0,0,.78),1.0),(0,-70,(0.05,0,.6),.9)])
    view(w('PR','UR','AR','HR','LR'),[(0,0,(0,.35,1.0),.9),(180,0,(0,.35,1.),.9),(0,-80,(.05,.35,1.),.8)]);view(w('PR','PL'),[(0,-60,(0,0,1.15),.6),(-90,0,(0,0,1.15),.3)]);view(w('SR','SL'),[(180,0,(0,0,.6),1.2),(90,0,(-.2,0,.6),.8)]);view(w('LR','LL'),[(0,0,(0,0,.38),.8)])
    o=Image.new('RGB',(1920,2160//480*480));[o.paste(i,(k%4*480,k//4*480)) for k,i in enumerate(L)];o.save('/tmp/w-b3/st1.jpg',quality=90)

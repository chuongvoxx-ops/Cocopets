"""stage 8: her bones (two a point), her soft shadows, and everything packed small into one file: assets/hero/boy1.js
   points: 14 bits, turned normals 2 x 8, two bones and a weight, the shadow where things touch, sheets' places 12 bits; told from their neighbours (a parallelogram across the last edge), the rest through a small binary coder (31y1b has its other half)"""
from lib import *
import sys
import old5
D=old5.clips();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};OB=[D['names'][i] for i in old5.body()['bones']];OB=[b for b in OB if not b.startswith('Sash')]+['Grip_L'];BN={n:i for i,n in enumerate(OB)};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lo=np.load('/tmp/w-goon/low.npz');P,l,nm=lo['P'],lo['l'].astype(int),[str(x) for x in lo['names']];I={k:i for i,k in enumerate(nm)};u=np.load('/tmp/w-goon/uvd.npz');vi,uv,f,pg=u['vi'],u['uv'],u['f'],u['pg'];N=np.load('/tmp/w-goon/lowN.npy');N[~np.isfinite(N).all(1)|(np.abs(N).sum(1)<.1)]=[0,0,1.]
x,y,z=P.T;n=len(P);lc=lo['C'];A=np.full(n,BN['Chest']);B=A.copy();W=np.zeros(n)      # bone A, bone B, B's share
def put(k,a,b,w):A[k]=a if np.isscalar(a) else np.asarray(a)[k];B[k]=b if np.isscalar(b) else np.asarray(b)[k];W[k]=(w if np.isscalar(w) else np.asarray(w)[k])
L=lambda *q:np.isin(l,[I[k] for k in q if k in I]);b_=BN
def along(Q,X):
    Q=np.array(Q);S=np.linalg.norm(np.diff(Q,axis=0),axis=1);at=np.r_[0,np.cumsum(S)];best=np.full(len(X),9.);o=np.zeros(len(X))
    for i in range(len(S)):
        d=Q[i+1]-Q[i];t=np.clip((X-Q[i])@d/(d@d),0,1);e=np.linalg.norm(X-(Q[i]+t[:,None]*d),axis=1);m=e<best;best[m]=e[m];o[m]=(at[i]+t[m]*S[i])/at[-1]
    return o
def top2(k,names,ws):   # the two that hold most
    w=np.stack([np.broadcast_to(q,(len(P),)) for q in ws],1)[k].astype(float);ids=np.stack([np.broadcast_to(np.asarray(q),(len(P),)) for q in names],1)[k];o=np.argsort(-w,1)[:,:2];a=np.take_along_axis(w,o,1);q=np.take_along_axis(ids,o,1);A[k]=q[:,0];B[k]=q[:,1];W[k]=a[:,1]/np.maximum(a.sum(1),1e-9)
# head, neck
put(L('head','orn'),b_['Head'],b_['Neck'],0.);k=L('neck');put(k,b_['Neck'],b_['Chest'],ss(1.165,1.120,z));k=L('neck')&(z>1.165);put(k,b_['Head'],b_['Neck'],ss(1.222,1.176,z))
# the tail of hair: along its own three joints, by how far from the tie
k=L('pony');r=np.linalg.norm(P-AT['Ponytail_1'],axis=1);p1,p2,p3=(b_['Ponytail_%d'%i] for i in(1,2,3));put(k,p1,p2,ss(.09,.26,r));put(k&(r>.26),p2,p3,ss(.27,.48,r))
# trunk and belt
k=L('trunk','skirt');put(k&(z>.995),b_['Chest'],b_['Spine'],ss(1.065,.995,z));put(k&(z<=.995),b_['Spine'],b_['Hips'],ss(.990,.945,z));k=L('trunk')&(z>1.15);put(k,b_['Chest'],b_['Neck'],.35*ss(1.15,1.215,z))
# the skirt: her hips at the belt; the sides with the tassets, the back with the train, the middle of the front with both tassets
k=L('skirt')&(z<.945);ph=np.degrees(np.arctan2(y,x+.02));aph=np.abs(ph);t=ss(.885,.745,z);back=ss(112,150,aph);rt=ss(-24,24,ph);rt=np.where(aph>90,(y>0)*1.,rt);top2(k,[b_['Hips'],b_['Tasset_R'],b_['Tasset_L'],b_['Train']],[1-t,t*(1-back)*rt,t*(1-back)*(1-rt),t*back])
for s in 'RL':
    g=1 if s=='R' else -1;put(L('pau'+s),b_['Clavicle_'+s],b_['UpperArm_'+s],.34*ss(.15,.30,y*g))
    for q,b in(('slv','UpperArm_'),('arm','UpperArm_'),('elb','Forearm_'),('farm','Forearm_'),('wf','Forearm_')):put(L(q+s),b_[b+s],b_[b+s],0.)
    hw=np.load('/tmp/w-goon/st2.npz')['hw'+s][1].astype(float);H_=AT['Hand_'+s];dv=hw-H_;Lh=np.linalg.norm(dv);t=((P-H_)@dv)/Lh**2;put(L('wr'+s),b_['Hand_'+s],b_['Grip_'+s],ss(.45,1.,t));put(L('hand'+s),b_['Grip_'+s],b_['Grip_'+s],0.)
    k=L('leg'+s);put(k&(z>.30),b_['Thigh_'+s],b_['Shin_'+s],ss(.555,.465,z));put(k&(z<=.30),b_['Shin_'+s],b_['Foot_'+s],ss(.175,.115,z));put(L('thi'+s),b_['Thigh_'+s],b_['Thigh_'+s],0.)
# her tail: along its own middle line
from scipy.sparse.csgraph import dijkstra
import scipy.sparse as sp
k=np.where(L('tail'))[0];tf=vi[f];tf=tf[np.isin(tf,k).all(1)];e=np.concatenate([tf[:,[0,1]],tf[:,[1,2]],tf[:,[2,0]]]);Wg=sp.coo_matrix((np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)+1e-9,(e[:,0],e[:,1])),(n,n)).tocsr();rt_=k[np.argmin(np.linalg.norm(P[k]-np.array([-.12,0,.83]),axis=1))];dg=dijkstra(Wg,directed=False,indices=rt_)[k];dg[~np.isfinite(dg)]=0;print('tail long',dg.max().round(3));q=np.full(n,0.);q[k]=dg;k=L('tail');t1,t2,t3=(b_['Tail_%d'%i] for i in(1,2,3));put(k,t1,t2,ss(.24,.44,q));put(k&(q>.46),t2,t3,ss(.50,.72,q))
# the wing: its arm from her back to the stone, and all that fans out of the stone
k=L('wingR');RT,HUB=np.array([-.13,.09,1.10]),np.array([-.2962,.382,1.3819]);u_=(y-RT[1])/(HUB[1]-RT[1]);put(k,b_['Wing_R'],b_['WingTip_R'],ss(.45,1.0,u_))
sw=W>.5;A[sw],B[sw]=B[sw],A[sw].copy();W=np.where(sw,1-W,W);W=np.round(W*63)/63;B=np.where(W<=0,A,B)
# ---- the soft dark where things touch
solid=~np.isin(l[vi[f[:,0]]],[I['wingR']]);m=rmi(P,vi[f][solid]);S=96;i=np.arange(S)+.5;ph=i*2.399963;r=np.sqrt(i/S);D0=np.stack([r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i/S)],1);up=np.where(np.abs(N[:,2:])<.9,[[0,0,1.]],[[1.,0,0]]);T=np.cross(up,N);T/=np.linalg.norm(T,axis=1)[:,None]+1e-12;Bt=np.cross(N,T);O=np.zeros(n)
for d in D0:
    dr=T*d[0]+Bt*d[1]+N*d[2];t=np.full(n,9.);o=P+N*.0025;loc,ir,_=m.intersects_location(o,dr,multiple_hits=False);t[ir]=np.linalg.norm(loc-o[ir],axis=1);O+=np.clip(1-t/.14,0,1)**.7
ao=np.clip(1-O/S,0,1);ao=.30+.70*ao;ao=np.where(L('wingR'),np.maximum(ao,.8),np.where(L('pauR','pauL'),np.maximum(ao,.50),ao))
head=np.where(L('head'),1,np.where(L('pony'),2,0))
# round her eyes: one smooth normal, no shade (folds of the sculpted rims lie under the skin there)
from scipy.spatial import cKDTree
q_=np.abs(y-.0095)-.066;em=np.where(L('head')&(x>.050)&((q_/.064)**2+((z-1.327)/.050)**2<1)&(N[:,0]>-.3))[0];far_=L('head')&(x>.05)&(N[:,0]>.5)&(lc[:,1]>lc[:,0]*.55)&(lc[:,0]>.6);fi_=np.where(far_)[0];tr_=cKDTree(P[fi_][:,1:]);d_,i_=tr_.query(P[em][:,1:],k=24);w_=1/(d_+.006)**2;Nn=(N[fi_][i_]*w_[...,None]).sum(1);Nn/=np.linalg.norm(Nn,axis=1)[:,None];sk_=(lc[em,0]>.02);fl_=np.where(np.abs(P[em,0]-np.array([np.median(P[fi_][j,0]) for j in i_]))<.014)[0];N[em[fl_]]=Nn[fl_];ao[em[fl_]]=np.maximum(ao[em[fl_]],.9);print('smooth points round her eyes',len(fl_),'of',len(em))
np.savez('/tmp/w-goon/rig.npz',A=A,B=B,W=W,ao=ao,head=head)
# ---- the coder
class Enc:
    def __init__(s):s.low=0;s.rng=0xffffffff;s.out=bytearray();s.cache=0;s.cs=1;s.p={}
    def sh(s):
        if s.low<0xff000000 or s.low>0xffffffff:
            c=s.low>>32;s.out.append((s.cache+c)&255)
            for _ in range(s.cs-1):s.out.append((255+c)&255)
            s.cs=0;s.cache=(s.low>>24)&255
        s.cs+=1;s.low=(s.low&0xffffff)<<8
    def bit(s,c,b):
        p=s.p.get(c,1024);bd=(s.rng>>11)*p
        if b:s.low+=bd;s.rng-=bd;s.p[c]=p-(p>>4)
        else:s.rng=bd;s.p[c]=p+((2048-p)>>4)
        while s.rng<0x1000000:s.rng=(s.rng<<8)&0xffffffff;s.sh()
    def uint(s,st,v):   # st: which row of chances (64 each)
        k=int(v).bit_length();c=1;assert k<20
        for i in(4,3,2,1,0):b=(k>>i)&1;s.bit(st*96+c,b);c=c*2+b
        for i in range(k-2,-1,-1):j=k-2-i;s.bit(st*96+(32+j*20+k if j<2 else 72+min(i,8)),(v>>i)&1)
    def int(s,st,v):s.uint(st,(v<<1) if v>=0 else ((-v)<<1)-1)
    def end(s):
        for _ in range(5):s.sh()
        return bytes(s.out)
def octa(N):
    q=N/np.abs(N).sum(1)[:,None];o=q[:,:2].copy();k=q[:,2]<0;o[k]=(1-np.abs(q[k][:,[1,0]]))*np.where(q[k][:,:2]>=0,1,-1);return np.round(o*127).astype(int)
def pack(sel):
    """sel: triangles of f"""
    F=f[sel];us=np.unique(vi[F]);lo_=P[us].min(0);stp=float((P[us].max(0)-lo_).max()/16383);QP=np.round((P-lo_)/stp).astype(int).tolist();QN=octa(N).tolist();QA=np.round(ao*63).astype(int).tolist();QW=np.round(W*63).astype(int).tolist();AL,BL,HL=A.tolist(),B.tolist(),head.tolist()
    UV=np.round(uv*4095).astype(int);UV[:,0]+=pg*4096;UV=UV.tolist();VI=vi.tolist()
    F=F.tolist();edge={};
    for t,(a,b,c) in enumerate(F):
        for p,q in((a,b),(b,c),(c,a)):edge.setdefault((p,q),[]).append(t)
    E=Enc();done=[False]*len(F);num={};pt={};seq=[];pts=[];Es=set();stack=[];order=sorted(range(len(F)),key=lambda t:(pg[F[t][0]],))
    st=dict(n=0)
    def vert(v,a,b,d):   # a new corner: a, b, d corners known (or None)
        num[v]=len(seq);seq.append(v);p=VI[v];known=p in pt;E.bit(7000,int(known));a_=a if a is not None else (seq[-2] if len(seq)>1 else None)
        if known:E.uint(1,len(pts)-1-pt[p])
        else:
            pt[p]=len(pts);pts.append(p)
            if a_ is None:q=[0,0,0];nq=[0,0];aq=32;ba,bb,wq,hq=0,0,0,0
            else:
                pa=VI[a_]
                if d is None:q=QP[pa];nq=QN[pa];aq=QA[pa]
                else:pb,pd=VI[b],VI[d];q=[QP[pa][i]+QP[pb][i]-QP[pd][i] for i in range(3)];nq=[(QN[pa][i]+QN[pb][i])>>1 for i in range(2)];aq=(QA[pa]+QA[pb])>>1
                ba,bb,wq,hq=AL[pa],BL[pa],QW[pa],HL[pa]
            for i in range(3):E.int(2+i if d is not None else 5+i,QP[p][i]-q[i])
            for i in range(2):E.int(8+i,QN[p][i]-nq[i])
            E.int(10,QA[p]-aq);s1=(AL[p],BL[p])==(ba,bb);E.bit(7001,int(s1))
            if not s1:E.uint(11,AL[p]);E.uint(12,BL[p]);wq=0
            if AL[p]!=BL[p]:E.int(13 if s1 else 14,QW[p]-wq)
            E.uint(21,(HL[p]-hq)%3)
        if a_ is None:q=[0,0]
        elif d is None:q=UV[a_]
        else:q=[UV[a_][i]+UV[b][i]-UV[d][i] for i in range(2)]
        for i in range(2):E.int((15 if d is not None else 17)+i,UV[v][i]-q[i])
    def ref(v,g):
        # most often a corner of an edge still waiting
        C=[]
        for e in stack[::-1][:2]:C+=[e[0],e[1]]
        j=C.index(v) if v in C else -1;E.bit(7010,int(j>=0))
        if j>=0:E.bit(7011,j>>1);E.bit(7012+(j>>1),j&1)
        else:E.uint(19,len(seq)-1-num[v])
    def tri(a,b,c):Es.add((a,b));Es.add((b,c));Es.add((c,a))
    for t0 in order:
        if done[t0]:continue
        done[t0]=True;T_=F[t0];prev=None
        for v in T_:
            E.bit(7020,int(v not in num))
            if v not in num:vert(v,prev,None,None)
            else:E.uint(20,len(seq)-1-num[v])
            prev=v
        a,b,c=T_;tri(a,b,c);stack+=[(a,b,c),(b,c,a),(c,a,b)]
        while stack:
            a,b,d=stack.pop()
            if (b,a) in Es:continue
            g=[t for t in edge.get((b,a),()) if not done[t]]
            if not g:E.bit(7030,0);continue
            t=g[0];done[t]=True;T_=F[t];i=[i for i in range(3) if T_[i]==b and T_[(i+1)%3]==a][0];c=T_[(i+2)%3];E.bit(7030,1);nw=c not in num;E.bit(7031,int(nw))
            if nw:vert(c,a,b,d)
            else:ref(c,(a,b))
            tri(b,a,c);stack+=[(a,c,b),(c,b,a)];st['n']+=1
    raw=E.end();r=lambda a:[round(float(v),6) for v in a];print(len(seq),'corners',len(pts),'points',len(F),'triangles ->',len(raw),'bytes');return dict(n=len(seq),t=len(F),lo=r(lo_),s=stp,d=base64.b64encode(raw).decode()),seq
lf=l[vi[f[:,0]]];isw=lf==I['wingR']
# the left wing: the right one in the mirror, on the same places of the sheets
fw=f[isw];uc=np.unique(fw);pw=np.unique(vi[uc]);mpP=np.full(len(P),-1);mpP[pw]=np.arange(len(pw))+len(P);mpC=np.full(len(vi),-1);mpC[uc]=np.arange(len(uc))+len(vi);m_=np.array([1,-1,1.]);sw_=np.arange(len(OB));sw_[b_['Wing_R']]=b_['Wing_L'];sw_[b_['WingTip_R']]=b_['WingTip_L']
P=np.concatenate([P,P[pw]*m_]);N=np.concatenate([N,N[pw]*m_]);A=np.r_[A,sw_[A[pw]]];B=np.r_[B,sw_[B[pw]]];W=np.r_[W,W[pw]];ao=np.r_[ao,ao[pw]];head=np.r_[head,head[pw]];vi=np.r_[vi,mpP[vi[uc]]];uv=np.concatenate([uv,uv[uc]]);pg=np.r_[pg,pg[uc]];f=np.concatenate([f,mpC[fw][:,::-1]]);isw=np.r_[isw,np.ones(len(fw),bool)]
body,_=pack(~isw);wing,_=pack(isw);print('all triangles',len(f))
# lance and seal: those of the look before
G=old5.body()['meta'];tex=['data:image/webp;base64,'+base64.b64encode(open('/tmp/w-goon/sheet%d.webp'%i,'rb').read()).decode() for i in range(int(pg.max())+2)]
S_=dict(bones=[D['names'].index(q) for q in OB],new=1,tip=G['tip'],butt=G['butt'],body=body,wing=wing,lance=G['lance'],sigil=G['sigil'],tex=tex)
s='/* v747 HERO: the Dragoon, rank V, the girl: the user\'s own model (tools/hero/wyvern-girl) */\nwindow.HERO_DRAGOON=window.HERO_DRAGOON||{};window.HERO_DRAGOON.g5n='+json.dumps(S_,separators=(',',':'))+';\n';o=sys.argv[1] if len(sys.argv)>1 else '/home/claude/wt-hero/assets/hero/dragoon-girl5.js';open(o,'w').write(s);print('file',len(s))

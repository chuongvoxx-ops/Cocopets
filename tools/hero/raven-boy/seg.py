from lib import *
import scipy.sparse as sp, scipy.sparse.linalg as sl, sys
d=np.load('/tmp/w-boy3/mid.npz');P,F,C=d['P'],d['F'],d['C'];n=len(P);m=rmi(P,F);FN=m.mesh.face_normals
VW={'f':0,'r':np.pi/2,'b':np.pi,'l':-np.pi/2}
def pick(v,u,z,skip=0):
    up_=isinstance(v,str) and v.isupper()
    if not up_:u,z=u*K_,z*K_
    y=VW[v.lower()] if isinstance(v,str) else np.radians(v);d=-np.array([np.cos(y),np.sin(y),0]);o=np.array([np.sin(y)*u,-np.cos(y)*u,z])-d*4
    loc,ir,it=m.intersects_location(o[None],d[None],multiple_hits=True);k=np.argsort((loc-o)@d)
    if len(k)<=skip:print('no hit',v,u,z);return -1
    i=k[skip];f=F[it[i]];return f[np.argmin(np.linalg.norm(P[f]-loc[i],axis=1))]
K_=1.0
def pick3(x,y,dz):   # straight down (-1) or up (1)
    o=np.array([[x,y,3.*-dz]]);loc,ir,it=m.intersects_location(o,np.array([[0,0,float(dz)]]),multiple_hits=False)
    if not len(it):print('no hit from above/below',x,y,dz);return -1
    f=F[it[0]];return f[np.argmin(np.linalg.norm(P[f]-loc[0],axis=1))]
MI=lambda L:[(q[0].replace('r','#').replace('l','r').replace('#','l') if q[0] in 'rl' else q[0],(q[1] if q[0] in 'rl' else -q[1]) if q[0] not in('down','up') else q[1],q[2] if q[0] not in('down','up') else -q[2]) for q in L]
S=dict(
 trunk=[('f',.05,1.03),('f',-.05,1.03),('f',0,.97),('f',-.08,1.0),('f',.08,1.0),('f',-.03,1.05),('b',0,1.03),('b',.08,1.05),('b',-.08,1.05),('b',0,.98),('r',.1,1.03),('l',-.1,1.03),('f',0,.935),('f',-.1,.93),('f',.1,.93),('f',.03,.88),('f',-.12,.87),('f',.12,.87),('b',0,.93),('b',0,.905),('b',.1,.87),('b',-.1,.87),('r',.05,.93),('r',.05,.86),('l',-.05,.93),('l',-.05,.86)],
 head=[('f',0,1.30),('f',-.07,1.33),('f',.07,1.33),('f',-.08,1.28),('f',.08,1.28),('f',0,1.45),('f',0,1.6),('f',-.12,1.5),('f',.12,1.5),('f',.2,1.42),('f',.24,1.52),('f',-.1,1.62),('f',0,1.72),('f',-.2,1.37),('b',0,1.35),('b',0,1.5),('b',.1,1.4),('b',.1,1.6),('b',-.08,1.4),('b',-.1,1.6),('b',.2,1.42),('b',-.2,1.45),('b',0,1.27),('b',.1,1.3),('b',-.1,1.3),('r',.05,1.33),('r',.05,1.27),('r',-.1,1.5),('r',-.1,1.35),('r',-.2,1.43),('r',.15,1.35),('l',-.05,1.33),('l',-.1,1.3),('l',-.15,1.5),('l',0,1.5),('l',.15,1.45),('f',0,1.215),('r',.2,1.5),('r',.1,1.68)],
 orn=[('f',-.21,1.50),('f',-.225,1.46),('f',-.23,1.42),('f',-.3,1.56),('f',-.3,1.5),('f',-.32,1.63),('f',-.36,1.55),('f',-.37,1.49),('b',.3,1.62),('b',.33,1.55),('b',.35,1.5),('r',.16,1.5),('r',.13,1.44),('r',.07,1.55),('r',.05,1.49),('r',.06,1.62)],
 scarf=[('f',-.08,1.2),('f',.08,1.2),('f',-.1,1.15),('f',.1,1.15),('f',0,1.12),('f',0,1.07),('f',0,1.19),('f',-.05,1.11),('f',.05,1.11),('b',0,1.22),('b',0,1.17),('b',.1,1.17),('b',-.1,1.17),('b',.08,1.22),('b',-.08,1.22),('b',0,1.13),('f',-.12,1.2),('f',.12,1.2)],
 sctR=[('b',.14,1.05),('b',.17,.98),('b',.24,.9),('b',.32,.83),('b',.4,.8),('b',.44,.72),('b',.42,.63),('b',.4,.55),('b',.36,.67),('b',.47,.68),('f',-.15,.98),('f',-.3,.83),('f',-.4,.78),('f',-.47,.7),('f',-.4,.6)],
 pauR=[('f',-.19,1.15),('f',-.25,1.17),('f',-.27,1.2),('f',-.22,1.13),('f',-.24,1.105),('f',-.2,1.08),('f',-.27,1.13),('b',.19,1.15),('b',.25,1.17),('b',.27,1.2),('b',.22,1.13),('b',.24,1.105),('b',.27,1.13),('down',.03,.24),('down',.03,.28),('down',.08,.24),('down',-.01,.24),('f',-.3,1.14)],
 armR=[('f',-.32,1.1),('b',.32,1.1),('up',.03,.32),('up',.03,.26),('down',.03,.325),('f',-.28,1.08),('b',.28,1.08)],
 farmR=[('f',-.42,1.13),('f',-.48,1.14),('f',-.52,1.13),('f',-.37,1.1),('f',-.39,1.14),('b',.42,1.13),('b',.48,1.14),('b',.52,1.13),('b',.37,1.1),('down',.03,.42),('down',.03,.48),('up',.03,.42),('up',.03,.48),('up',.03,.37)],
 handR=[('f',-.6,1.11),('f',-.64,1.11),('f',-.7,1.1),('f',-.62,1.08),('b',.6,1.11),('b',.64,1.11),('b',.7,1.1),('down',.03,.62),('up',.03,.62)],
 legR=[('f',-.13,.5),('f',-.13,.55),('f',-.10,.58),('f',-.13,.45),('f',-.13,.36),('f',-.13,.3),('f',-.18,.4),('f',-.07,.4),('f',-.13,.2),('f',-.13,.1),('f',-.13,.05),('b',.13,.45),('b',.13,.37),('b',.13,.3),('b',.13,.1),('b',.13,.02),('r',.1,.35),('r',0,.42),('r',.1,.05),('r',0,.25),('up',.08,.126)],
 skirt=[('f',0,.76),('f',.03,.72),('f',-.09,.79),('f',-.1,.69),('f',-.08,.63),('f',-.04,.66),('f',.1,.75),('f',.11,.64),('f',.11,.69),('f',.18,.78),('f',-.18,.78),('f',.2,.68),('f',-.2,.68),('f',.25,.58),('f',-.25,.58),('f',.25,.45),('f',-.25,.45),('f',0,.52),('f',0,.47),('f',.17,.65),('f',-.17,.65),('b',0,.77),('b',0,.68),('b',0,.58),('b',.15,.72),('b',-.15,.72),('b',.2,.6),('b',-.2,.6),('b',.15,.78),('b',-.15,.78),('b',.24,.5),('b',-.24,.5),('b',0,.5),('r',.03,.78),('r',0,.65),('r',.1,.68),('r',.08,.55),('r',-.1,.6),('l',-.03,.78),('l',0,.65),('l',-.1,.68),('l',-.08,.55),('l',.1,.6),('up',-.12,.05),('up',-.1,.18),('up',-.1,-.18)],
)
for a_,b_ in(('sctR','sctL'),('pauR','pauL'),('armR','armL'),('farmR','farmL'),('handR','handL'),('legR','legL')):S[b_]=[q for q in MI(S[a_]) if 1]
names=list(S)
def solve(S,P,F,C,beta=14.,cb=6.):
    n=len(P);e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);op=np.tile(np.arange(len(F)),3);a,b=e.min(1),e.max(1);k=np.lexsort((b,a));a,b,op=a[k],b[k],op[k]
    s=(a[1:]==a[:-1])&(b[1:]==b[:-1]);i=np.where(s)[0];a,b,f,g=a[i],b[i],op[i],op[i+1]
    cg=P[F].mean(1);nd=(FN[f]*FN[g]).sum(1);conc=((cg[g]-cg[f])*FN[f]).sum(1)>0;ang=np.arccos(np.clip(nd,-1,1))
    w=np.exp(-beta*np.where(conc,1,.06)*(1-np.cos(ang)))*np.exp(-cb*np.linalg.norm(C[a]-C[b],axis=1))+1e-5
    W=sp.coo_matrix((np.r_[w,w],(np.r_[a,b],np.r_[b,a])),(n,n)).tocsr();L=sp.diags(np.asarray(W.sum(1)).ravel())-W
    lab=np.full(n,-1)
    for i,k in enumerate(names):
        for q in S[k]:
            v=pick3(q[1],q[2],-1 if q[0]=='down' else 1) if q[0] in('down','up') else pick(*q)
            if v>=0:
                if lab[v]>=0 and lab[v]!=i:print('clash',k,q,names[lab[v]])
                lab[v]=i
    fx=lab>=0;u=~fx;B=np.zeros((fx.sum(),len(names)));B[np.arange(fx.sum()),lab[fx]]=1
    lu=sl.splu((L[u][:,u]+1e-9*sp.eye(u.sum())).tocsc());X=np.zeros((n,len(names)));X[fx]=B;X[u]=lu.solve(-(L[u][:,fx]@B));return X
if __name__=='__main__':
    X=solve(S,P,F,C);l=X.argmax(1);np.savez('/tmp/w-boy3/seg.npz',X=X.astype(np.float32),l=l,names=names)
    rng=np.random.default_rng(4);pal=np.array([(lambda h:[.55+.45*np.cos(6.283*(h+q)) for q in(0,.33,.67)])(i*.381) for i in range(len(names))]) if 1 else np.array([[.9,.9,.9],[1,.6,.4],[0,.9,.9],[1,.1,.1],[.5,.2,1],[1,1,0],[1,1,0],[.8,0,.8],[.1,.5,1],[.2,1,.4],[1,.5,0],[.5,.9,.1],[1,.2,.6],[1,1,1],[.1,.7,.5],[.4,.6,1],[1,0,0],[.7,.7,.1],[.9,.5,.9],[.5,1,1],[.35,.45,.6]])
    vc=lambda it,b:pal[l[F[it]][np.arange(len(it)),b.argmax(1)]]*.75+.25*C[F[it[:]]][:,0]
    c=(0,0,.9);L=[shot(m,None,vc,VW[v],0,c=c,h=1.86,W=900,H=950) for v in 'frbl']
    o=Image.new('RGB',(1800,1900));[o.paste(i,(k%2*900,k//2*950)) for k,i in enumerate(L)];o.save('/tmp/w-boy3/seg.jpg',quality=90)

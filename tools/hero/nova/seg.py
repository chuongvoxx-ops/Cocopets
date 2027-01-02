from lib import *
import scipy.sparse as sp, scipy.sparse.linalg as sl, sys
d=np.load('/tmp/w-nova/mid.npz');P,F,C=d['P'],d['F'],d['C'];n=len(P);m=rmi(P,F);FN=m.mesh.face_normals
VW={'f':0,'r':np.pi/2,'b':np.pi,'l':-np.pi/2}
def pick(v,u,z,skip=0):
    up_=isinstance(v,str) and v.isupper()
    if not up_:u,z=u*K_,z*K_
    y=VW[v.lower()] if isinstance(v,str) else np.radians(v);d=-np.array([np.cos(y),np.sin(y),0]);o=np.array([np.sin(y)*u,-np.cos(y)*u,z])-d*4
    loc,ir,it=m.intersects_location(o[None],d[None],multiple_hits=True);k=np.argsort((loc-o)@d)
    if len(k)<=skip:print('no hit',v,u,z);return -1
    i=k[skip];f=F[it[i]];return f[np.argmin(np.linalg.norm(P[f]-loc[i],axis=1))]
K_=.967   # (read off the first pictures; capitals: off the closer ones)
def pick3(x,y,dz):   # straight down (-1) or up (1)
    o=np.array([[x,y,3.*-dz]]);loc,ir,it=m.intersects_location(o,np.array([[0,0,float(dz)]]),multiple_hits=False)
    if not len(it):print('no hit from above/below',x,y,dz);return -1
    f=F[it[0]];return f[np.argmin(np.linalg.norm(P[f]-loc[0],axis=1))]
MI=lambda L:[(q[0].replace('r','#').replace('l','r').replace('#','l') if q[0] in 'rl' else q[0],(q[1] if q[0] in 'rl' else -q[1]) if q[0] not in('down','up') else q[1],q[2] if q[0] not in('down','up') else -q[2]) for q in L]
S=dict(
 trunk=[('f',0,1.05),('f',-.08,1.05),('f',.08,1.05),('f',0,.98),('f',-.01,.965),('f',-.1,.92),('f',.1,.92),('f',.06,.86),('b',0,1.03),('b',.05,1.11),('b',-.05,1.11),('b',-.045,.845),('b',0,.91),('b',.1,.9),('b',-.1,.9),('b',.05,.965),('r',.1,.95),('r',.1,.9),('r',.15,1.05),('l',-.1,.95),('l',-.1,.9),('l',-.15,1.05),('F',-.105,1.085),('F',.105,1.085)],
 head=[('f',0,1.36),('f',0,1.30),('f',-.07,1.37),('f',.07,1.37),('f',-.08,1.30),('f',.08,1.30),('f',0,1.45),('f',0,1.6),('f',-.15,1.5),('f',.12,1.5),('f',-.22,1.5),('f',-.25,1.42),('f',-.1,1.6),('b',0,1.35),('b',0,1.5),('b',.1,1.4),('b',.1,1.55),('b',-.08,1.4),('b',.2,1.45),('r',.05,1.4),('r',.09,1.34),('r',.2,1.5),('r',0,1.5),('l',-.09,1.34),('l',-.2,1.45),('l',-.24,1.5),('f',0,1.249),('b',0,1.275)],
 bow=[('f',-.02,1.74),('f',.05,1.70),('f',.11,1.665),('f',.2,1.62),('f',.25,1.55),('f',.27,1.42),('f',.22,1.45),('b',0,1.72),('b',-.2,1.45),('b',-.16,1.5),('l',-.03,1.6),('l',.08,1.45)],
 pony=[('f',.2,1.78),('f',.3,1.7),('f',.35,1.5),('f',.5,1.45),('f',.5,1.6),('f',.3,1.3),('f',.45,1.3),('f',.55,1.4),('b',-.2,1.75),('b',-.3,1.65),('b',-.3,1.45),('b',-.5,1.45),('b',-.45,1.3),('b',-.25,1.25),('b',-.3,1.55),('b',-.15,1.8),('b',-.47,1.6),('l',.05,1.75),('l',.15,1.6),('l',.15,1.4),('l',.2,1.3)],
 lockR=[('f',-.2,1.27),('f',-.16,1.25),('f',-.21,1.3),('b',.2,1.27)],lockL=[('f',.16,1.25),('f',.16,1.30),('f',.145,1.235)],
 scarf=[('f',-.08,1.235),('f',.08,1.235),('f',-.1,1.17),('f',.1,1.17),('f',0,1.165),('f',0,1.205),('f',.035,1.165),('f',-.035,1.165),('f',0,1.135),('f',-.06,1.14),('f',.06,1.14),('b',0,1.23),('b',0,1.17),('b',.1,1.17),('b',-.1,1.17),('b',.1,1.23),('b',-.1,1.23),('b',.14,1.18),('b',-.14,1.18),('b',0,1.14)],
 sctR=[('b',.13,1.02),('b',.12,1.07),('b',.2,.92),('b',.3,.86),('b',.4,.82),('b',.5,.75),('b',.45,.6),('b',.41,.68),('b',.54,.71),('f',-.14,1.0),('f',-.3,.85),('f',-.5,.75),('f',-.45,.6),('f',-.42,.7),('f',-.2,.93)],
 pauR=[('F',-.24,1.172),('F',-.21,1.140),('F',-.29,1.172),('F',-.29,1.145),('F',-.25,1.11),('F',-.2,1.08),('F',-.18,1.055),('F',-.17,1.14),('B',.22,1.17),('B',.2,1.13),('B',.29,1.172),('B',.28,1.14),('B',.25,1.11),('B',.2,1.08),('B',.17,1.07),('B',.17,1.15),('down',.057,.293),('down',.01,.30),('down',.103,.30),('down',.044,.23),('down',-.007,.21),('down',.132,.28)],
 armR=[('F',-.35,1.1),('F',-.32,1.1),('F',-.27,1.07),('F',-.26,1.065),('B',.35,1.1),('B',.27,1.07),('up',.05,.35),('up',.05,.27),('up',.05,.32),('down',.05,.36),('F',-.133,1.085)],
 farmR=[('f',-.45,1.15),('f',-.52,1.15),('f',-.57,1.15),('f',-.41,1.13),('b',.45,1.15),('b',.52,1.15),('b',.57,1.15),('b',.41,1.13),('down',.05,.43),('down',.05,.48),('up',.05,.43),('up',.05,.48)],
 handR=[('f',-.62,1.14),('f',-.67,1.14),('f',-.75,1.14),('f',-.68,1.11),('b',.62,1.14),('b',.67,1.14),('b',.75,1.14),('down',.05,.62),('up',.05,.62)],
 legR=[('f',-.13,.5),('f',-.13,.42),('f',-.11,.64),('f',-.13,.36),('f',-.13,.3),('f',-.13,.2),('f',-.13,.08),('f',-.13,.03),('f',-.12,.72),('b',.13,.45),('b',.13,.37),('b',.13,.3),('b',.13,.1),('b',.13,.02),('r',.05,.5),('r',.1,.05),('r',.05,.25),('up',.08,.126)],
 skirt=[('f',-.06,.8),('f',0,.75),('f',.07,.75),('f',.08,.6),('f',-.2,.78),('f',-.23,.65),('f',.2,.75),('f',.23,.65),('f',.22,.55),('f',-.22,.55),('f',0,.45),('b',0,.7),('b',0,.5),('b',.15,.7),('b',-.15,.7),('b',.2,.55),('b',-.2,.55),('b',.24,.65),('b',-.24,.65),('b',.2,.8),('b',-.2,.8),('r',.08,.8),('r',.09,.65),('r',.22,.7),('r',-.08,.65),('l',-.08,.8),('l',-.09,.65),('l',-.22,.7),('l',.08,.65),('f',.12,.8),('f',.1,.7),('f',.09,.66),('f',.115,.72)],
)
for a_,b_ in(('sctR','sctL'),('pauR','pauL'),('armR','armL'),('farmR','farmL'),('handR','handL'),('legR','legL')):S[b_]=[q for q in MI(S[a_]) if not(b_=='pauL' and q[0]=='down') and q[:3]!=('f',.12,.72)]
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
    X=solve(S,P,F,C);l=X.argmax(1);np.savez('/tmp/w-nova/seg.npz',X=X.astype(np.float32),l=l,names=names)
    rng=np.random.default_rng(4);pal=np.array([(lambda h:[.55+.45*np.cos(6.283*(h+q)) for q in(0,.33,.67)])(i*.381) for i in range(len(names))]) if 1 else np.array([[.9,.9,.9],[1,.6,.4],[0,.9,.9],[1,.1,.1],[.5,.2,1],[1,1,0],[1,1,0],[.8,0,.8],[.1,.5,1],[.2,1,.4],[1,.5,0],[.5,.9,.1],[1,.2,.6],[1,1,1],[.1,.7,.5],[.4,.6,1],[1,0,0],[.7,.7,.1],[.9,.5,.9],[.5,1,1],[.35,.45,.6]])
    vc=lambda it,b:pal[l[F[it]][np.arange(len(it)),b.argmax(1)]]*.75+.25*C[F[it[:]]][:,0]
    c=(0,0,.9);L=[shot(m,None,vc,VW[v],0,c=c,h=1.86,W=900,H=950) for v in 'frbl']
    o=Image.new('RGB',(1800,1900));[o.paste(i,(k%2*900,k//2*950)) for k,i in enumerate(L)];o.save('/tmp/w-nova/seg.jpg',quality=90)

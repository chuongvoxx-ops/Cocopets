"""stage 8: her bones (two a point), her soft shadows, and everything packed small into one file: assets/hero/a3.js
   points: 14 bits, turned normals 2 x 8, two bones and a weight, the shadow where things touch, sheets' places 12 bits; told from their neighbours (a parallelogram across the last edge), the rest through a small binary coder (31y1b has its other half)"""
from lib import *
import sys
D=v2();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};BN={n:i for i,n in enumerate(D['names'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lo=np.load('/tmp/w-raven5/low.npz');P,l,nm=lo['P'],lo['l'].astype(int),[str(x) for x in lo['names']];I={k:i for i,k in enumerate(nm)};u=np.load('/tmp/w-raven5/uvd.npz');vi,uv,f,pg=u['vi'],u['uv'],u['f'],u['pg'];N=np.load('/tmp/w-raven5/lowN.npy');N[~np.isfinite(N).all(1)|(np.abs(N).sum(1)<.1)]=[0,0,1.]
x,y,z=P.T;n=len(P);lc=lo['C'];A=np.full(n,BN['Chest']);B=A.copy();W=np.zeros(n)      # bone A, bone B, B's share
def put(k,a,b,w):A[k]=a if np.isscalar(a) else np.asarray(a)[k];B[k]=b if np.isscalar(b) else np.asarray(b)[k];W[k]=(w if np.isscalar(w) else np.asarray(w)[k])
L=lambda *q:np.isin(l,[I[k] for k in q if k in I]);b_=BN
def along(Q,X):
    Q=np.array(Q);S=np.linalg.norm(np.diff(Q,axis=0),axis=1);at=np.r_[0,np.cumsum(S)];best=np.full(len(X),9.);o=np.zeros(len(X))
    for i in range(len(S)):
        d=Q[i+1]-Q[i];t=np.clip((X-Q[i])@d/(d@d),0,1);e=np.linalg.norm(X-(Q[i]+t[:,None]*d),axis=1);m=e<best;best[m]=e[m];o[m]=(at[i]+t[m]*S[i])/at[-1]
    return o
# head, tail, ribbon, locks (L of a part he has not: nothing)
k=L('head','crown','bow','lockR','lockL');put(k,b_['Head'],b_['Neck'],0.)
k=L('neck');put(k,b_['Neck'],b_['Chest'],ss(1.200,1.140,z));k=L('neck')&(z>1.200);put(k,b_['Head'],b_['Neck'],ss(1.250,1.212,z));k=L('head')&(z<1.250)&(np.hypot(x-.006,y)<.056);put(k,b_['Head'],b_['Neck'],ss(1.250,1.212,z))
k=L('bow')&(z<1.53)&(y<-.05);put(k,b_['Head'],b_['Ribbon'],ss(1.52,1.38,z)*.95)
for s,g in(('R',1),('L',-1)):
    k=L('head','lockR','lockL')&(y*g>.088)&(x>.045)&(z<1.325);put(k,b_['Head'],b_['Lock_'+s],ss(1.320,1.225,z)*.9);k=L('lock'+s);put(k,b_['Head'],b_['Lock_'+s],ss(1.320,1.225,z)*.9)
tail=[[-.120,-.080,1.606],[-.200,-.122,1.640],[-.265,-.160,1.530],[-.312,-.185,1.415],[-.360,-.205,1.310],[-.420,-.225,1.200]];k=L('pony');t=along(tail,P)*5-.5;i=np.clip(np.floor(t).astype(int),0,3);w=np.clip(t-i,0,1);root=t<0
put(k,np.where(root,b_['Head'],b_['Tail_1']+i),np.where(root,b_['Tail_1'],b_['Tail_1']+i+1),np.where(root,np.clip(t*2+1,0,1),w))
# trunk, collar
k=L('trunk','scarf');lowr=z<.992;put(k&lowr,b_['Hips'],b_['Spine'],ss(.935,.992,z));put(k&~lowr,b_['Spine'],b_['Chest'],ss(.992,1.06,z));k=L('scarf')&(z>1.10);put(k,b_['Chest'],b_['Neck'],.40*ss(1.14,1.225,z))
# her shoulders: plates and plumes one stiff thing each, on the collar bone; only the longest plumes of the back lag a little
for s in 'RL':k=L('pau'+s,'mant'+s);put(k,b_['Clavicle_'+s],b_['Scarf_%s_2'%s],.26*ss(1.00,.86,z)*ss(-.04,-.14,x)*(l!=I['pau'+s]))
for s in 'RL':
    a,e,h=AT['UpperArm_'+s],AT['Forearm_'+s],AT['Hand_'+s]
    for q,b in(('slv','UpperArm_'),('eup','UpperArm_'),('efo','Forearm_'),('farm','Forearm_'),('wr','Hand_'),('wf','Forearm_')):put(L(q+s),b_[b+s],b_[b+s],0.)
put(L('handR'),b_['Hand_R'],b_['Hand_R'],0.);put(L('fistL'),b_['Hand_L'],b_['Hand_L'],0.)
# legs
for s in 'RL':
    k=L('leg'+s);up=z>.30;put(k&up,b_['Thigh_'+s],b_['Shin_'+s],ss(.565,.480,z));put(k&~up,b_['Shin_'+s],b_['Foot_'+s],ss(.185,.120,z));k2=k&(x>.055)&(z<.12);put(k2,b_['Foot_'+s],b_['Toe_'+s],ss(.055,.115,x))
# the coat: panels in a ring of eight, belted to her hips
k=L('skirt');an=(np.arctan2(y/1.2,x)/(2*np.pi)*8)%8;i=np.floor(an).astype(int)%8;near=np.round(an).astype(int)%8;w=an-np.floor(an);top=ss(.905,.825,z);hi=z>.825
put(k&hi,b_['Hips'],b_['Skirt_0']+near,top);put(k&~hi,b_['Skirt_0']+i,b_['Skirt_0']+(i+1)%8,w)
put(L('halo'),0,0,0.)   # (bones of their own: 31y1 `wing`)
for j,q in enumerate(('wing','wing1','wing2')):k=L(q);put(k,np.where(y>0,1+2*j,2+2*j),np.where(y>0,1+2*j,2+2*j),0.)
for s,j in(('R',0),('L',1)):k=L('bl'+s);put(k,j,j,0.)
sw=W>.5;A[sw],B[sw]=B[sw],A[sw].copy();W=np.where(sw,1-W,W);W=np.round(W*63)/63;B=np.where(W<=0,A,B)
# ---- the soft dark where things touch
solid=~np.isin(l[vi[f[:,0]]],[I['wing'],I['wing1'],I['wing2'],I['halo']]);m=rmi(P,vi[f][solid]);S=96;i=np.arange(S)+.5;ph=i*2.399963;r=np.sqrt(i/S);D0=np.stack([r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i/S)],1);up=np.where(np.abs(N[:,2:])<.9,[[0,0,1.]],[[1.,0,0]]);T=np.cross(up,N);T/=np.linalg.norm(T,axis=1)[:,None]+1e-12;Bt=np.cross(N,T);O=np.zeros(n)
for d in D0:
    dr=T*d[0]+Bt*d[1]+N*d[2];t=np.full(n,9.);o=P+N*.0025;loc,ir,_=m.intersects_location(o,dr,multiple_hits=False);t[ir]=np.linalg.norm(loc-o[ir],axis=1);O+=np.clip(1-t/.14,0,1)**.7
ao=np.clip(1-O/S,0,1);ao=.30+.70*ao;ao=np.where(L('wing','wing1','wing2','halo'),1,np.where(L('mantR','mantL'),np.maximum(ao,.62),ao))
head=np.where(l==I['head'],1,np.where(L('pony','lockR','lockL'),2,np.where(L('wing1'),1,np.where(L('wing2'),2,0))))
np.savez('/tmp/w-raven5/rig.npz',A=A,B=B,W=W,ao=ao,head=head)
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
lf=l[vi[f[:,0]]];isb=np.isin(lf,[I['blR'],I['blL']]);isw=np.isin(lf,[I['wing'],I['wing1'],I['wing2'],I['halo']]);body,sq=pack(~isb&~isw);blade,_=pack(isb);wing,_=pack(isw)
# the seal on the floor and the wisps round her: of her look before (its halo and blades are his new ones now)
import os
AU='/home/claude/wt-relics/tools/hero/raven/aura5.npz'
if os.path.exists(R+'31y0b-hero-a5.js'):
    t5=open(R+'31y0b-hero-a5.js').read();O5=unpack(json.loads(t5[t5.index('{"body"'):t5.rindex('}')+1])['body']);K=O5['K'];k=((K==5)|(K==6))&(O5['Q'][:,0]==47)&((K==5)|(O5['P'][:,2]<.05));mp=np.cumsum(k)-1;fk=k[O5['I']].all(1);np.savez(AU,P=O5['P'][k].astype(np.float32),C=(O5['C'][k]*255).round().astype(np.uint8),Q=O5['Q'][k].astype(np.uint8),I=mp[O5['I'][fk]].astype(np.uint16))
o=np.load(AU);lo_,hi_=o['P'].min(0),o['P'].max(0);raw=np.round((o['P']-lo_)/(hi_-lo_)*65535).astype('<u2').tobytes()+o['I'].astype('<u2').tobytes()+o['C'].tobytes()+o['Q'].tobytes();rr=lambda a:[round(float(v),5) for v in a]
aura=dict(n=len(o['P']),t=len(o['I']),lo=rr(lo_),hi=rr(hi_),d=base64.b64encode(raw).decode());print('aura',aura['n'],aura['t'],len(raw),'all triangles',len(f)+aura['t'])
tex=['data:image/webp;base64,'+base64.b64encode(open('/tmp/w-raven5/sheet%d.webp'%i,'rb').read()).decode() for i in range(3)]
s='window.HERO_ECLIPSE='+json.dumps(dict(body=body,blade=blade,wing=wing,aura=aura,tex=tex),separators=(',',':'))+';\n';o=sys.argv[1] if len(sys.argv)>1 else '/home/claude/wt-relics/assets/hero/a5.js';open(o,'w').write(s);print('file',len(s))

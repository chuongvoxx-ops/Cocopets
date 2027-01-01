"""stage 2: out of her pose. Every part is carried by the bones of the game's skeleton from where they stand in her to where they rest."""
from lib import *
from scipy.spatial import cKDTree
d=np.load('/tmp/w-tripo/st1.npz');P,F,C,l,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'];nm=[str(x) for x in d['names']];I={k:i for i,k in enumerate(nm)}
D=v2();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Lb=lambda *k:np.isin(l,[I[q] for q in k])
def fr(z,x):   # a frame: z the long way, x ahead
    z=nr(z);x=np.array(x,float);x=nr(x-z*(x@z));return np.stack([x,np.cross(z,x),z],1)
def Rz(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def Ry(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rx(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
class X:   # x -> A (x - o) + t
    def __init__(s,A,o,t):s.A=np.array(A);s.o=np.array(o,float);s.t=np.array(t,float)
    def __call__(s,p):return (p-s.o)@s.A.T+s.t
def bone(a,b,f,ra,rb,rf,cs):   # bone a->b looking f, to ra->rb looking rf, its girth times cs
    k=np.linalg.norm(np.array(rb)-ra)/np.linalg.norm(np.array(b)-a);return X(fr(np.array(rb)-ra,rf)@np.diag([cs,cs,k])@fr(np.array(b)-a,f).T,a,ra)
def go(w,p):   # [(weights, X)]
    s=sum(a for a,_ in w);o=0
    for a,T in w:o=o+(a/s)[:,None]*T(p)
    return o
# ---- where her joints stand
YH=-26.;YC=-27.;YF=22.
hipC=np.array([.118,-.088,.80]);belt=np.array([.118,-.088,.93]);nk=np.array([.078,-.05,1.20]);ear=np.array([.085,-.058,1.344])
Hips=X(Rz(-YH),belt,[0,0,.905])
lean=nr(nk-np.array([.110,-.080,1.0]));up=Rz(-YC)@lean;Rc=fr([0,0,1],[1,0,0])@fr(nr(up*.55+np.array([0,0,1])*.45),[1,0,0]).T@Rz(-YC)
Chest=X(Rc,nk,[-.012,0,1.175]);Head=X(Rz(-YF)@np.eye(3),ear,[-.012,0,1.330])
E=dict(R=np.array([.152,.180,.978]),L=None);W_=np.array([.238,.317,.820]);SH=np.array([.146,.050,1.100])
AS=.84
rax=nr(E['R']-SH);UA=bone(SH,E['R'],[.8,-.3,.3],AT['UpperArm_R'],AT['Forearm_R'],[1,0,.15],AS)
# the winged plate of the bracer looks outward and ahead in both poses
AE=lambda s,k:AT['Hand_'+s]+k*nr(AT['Hand_'+s]-AT['Forearm_'+s])
FA=bone(E['R'],W_,[.6,.6,.5],AT['Forearm_R'],AE('R',.022),[.35,.93,.2],AS)
# the fist: along the dagger it held, its knuckles out
dg=np.load('/tmp/w-tripo/dag.npz');V0,_,FV0,_=tripo();G0=game(V0);bl=G0[FV0[dg['dagR']].ravel()] if False else None
hi=np.load('/tmp/w-tripo/hi.npz');br=hi['P'][np.unique(hi['F'][dg['dagR']])].astype(float);c=br.mean(0);ax=np.linalg.svd(br-c,full_matrices=False)[2][0];ax*=np.sign(ax[1]);HC=P[Lb('handR')].mean(0);print('dagger',c,ax)
gr=np.array(D['grip']['R']);HA=X(fr(nr(D['dir']['R']),nr(gr-AT['Hand_R']))@np.diag([AS*.98]*3)@fr(ax,HC-W_).T,HC,gr+np.array([-.004,-.004,.004]))
# ---- her parts
Q=P.copy();z=P[:,2]
t=Lb('trunk','scarf','skirt','mantL','mantR');k=ss(.90,1.08,z)
Q[t]=go([(1-k[t],Hips),(k[t],Chest)],P[t])
k=Lb('skirt');Q[k]=Hips(P[k]);t=Lb('trunk')&(z<.93);
# the right shoulder's feathers come down with the arm (they were lifted by it), from the collar outward
def shoulder(lab,sg):
    k=Lb(lab);p=Chest(P[k]);o=(p[:,1]*sg)
    return k,p,o
# v736b: where the collar ends and the plates begin is told by the colour (purple or slate), calmed over the surface: a plate is never cut in two
import scipy.sparse as sp
e_=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);W_g=sp.coo_matrix((np.ones(len(e_)),(e_[:,0],e_[:,1])),(len(P),)*2).tocsr();W_g=W_g+W_g.T;dg_=np.asarray(W_g.sum(1)).ravel()+1e-9
pu=ss(1.45,1.95,C[:,2]/np.maximum(C[:,1],.03))
for _ in range(60):pu=(pu+(W_g@pu)/dg_)/2
pc=Chest(P);o_=np.abs(pc[:,1]);rr=np.hypot(pc[:,0],pc[:,1]);col=Lb('scarf','mantR','mantL');side=np.where(pc[:,1]>0,I['mantR'],I['mantL'])
on_=(pc[:,2]>1.170)&(rr<.1385+.25*np.clip(pc[:,2]-1.185,0,.03));plate=col&(pu<.5)&(o_>.085)&(pc[:,2]>1.115)&~on_;under=Lb('scarf')&(o_>.075)&(pc[:,2]<=1.115)&(pc[:,0]<.045);scf=Lb('mantR','mantL')&(((pu>=.5)&(rr<.15))|on_)&(pc[:,2]>1.125)
l[plate]=side[plate];l[under]=I['trunk'];l[scf]=I['scarf'];
# the plates stay whole: a turn about one hinge at the collar's edge, its angle growing smoothly outward (never a blend with the arm)
for lb_,g_,A_ in(('mantR',1,-9),('mantL',-1,0)):
    k=Lb(lb_);p=Q[k];r_=np.hypot(p[:,0],p[:,1]);a=np.radians(A_)*ss(.115,.215,r_)*ss(.02,.10,p[:,1]*g_);hg=np.array([0,.115*g_,1.150]);c_,s_=np.cos(a),np.sin(a);d_=p-hg
    Q[k]=np.stack([p[:,0],hg[1]+d_[:,1]*c_-d_[:,2]*s_,hg[2]+d_[:,1]*s_+d_[:,2]*c_],1)
# legs
fin={}
for s,yw,hp,kn,an in(('R',0,[.155,-.005,.78],[.148,.178,.440],[.128,.284,.140]),('L',-45,[.085,-.165,.78],[-.043,-.262,.440],[-.122,-.330,.140])):
    g=1 if s=='R' else -1;f=Rz(yw)@np.array([1,0,0]);hp,kn,an=map(np.array,(hp,kn,an));k=Lb('leg'+s);p=P[k]
    th=bone(hp,kn,f,AT['Thigh_'+s],AT['Shin_'+s],[1,0,0],.93);sh=bone(kn,an,f,AT['Shin_'+s],AT['Foot_'+s],[1,g*.10,0],.93)
    fy=6.7 if s=='R' else -47.4;X0=p[p[:,2]<.06];a=Rz(fy)@np.array([1,0,0]);tt=(X0-an)@a;pit=np.degrees(np.arctan2(.036,.20)) if s=='R' else np.degrees(np.arctan2(.022,.20))
    Rf=Rz(g*8)@Ry(-pit if False else pit)@Rz(-fy);sole=((p[p[:,2]<.08]-an)@Rf.T*.92)[:,2].min();ft=X(Rf*.92,an,[AT['Foot_'+s][0]-.012,AT['Foot_'+s][1],-sole]);print(s,'sole',(-sole).round(3),'pitch',pit)
    ta=(p-hp)@nr(kn-hp)/np.linalg.norm(kn-hp);tb=(p-kn)@nr(an-kn)/np.linalg.norm(an-kn);wk=ss(-.16,.16,(p-kn)@nr(an-hp)/.3);wa=ss(.84,1.12,tb)
    Q[k]=go([((1-wk),th),(wk*(1-wa),sh),(wk*wa,ft)],p)
# head
k=Lb('head','lockR','lockL','bow','pony','deco');w=np.where(Lb('head'),ss(1.285,1.215,z)*(np.hypot(P[:,0]-.07,P[:,1]+.05)<.085),0)[k];Q[k]=Head(P[k])*(1-w[:,None])+(Chest(P[k])*.6+Head(P[k])*.4)*w[:,None]
# the tail turns back over her shoulder as her present one hangs
TW=-20.;root=Head(np.array([.045,-.165,1.60]));k=Lb('pony');p=Q[k];w=ss(.02,.13,np.linalg.norm(p-root,axis=1))
def turn(p,a):a=np.radians(a);c,s=np.cos(a),np.sin(a);q=p-root;return np.stack([q[:,0]*c-q[:,1]*s,q[:,0]*s+q[:,1]*c,q[:,2]],1)+root
Q[k]=turn(p,TW*w);print('tail root',root)
# right arm and the same arm once more, mirrored, for the left: its skin and its fist; the left bracer is hers
k=Lb('uarmR','farmR','handR','skinR');p=P[k];tu=(p-E['R'])@nr(nr(W_-E['R'])+nr(E['R']-SH));tw=(p-W_)@nr(W_-E['R']);we=ss(-.035,.035,tu);ww=(l[k]==I['handR'])*1.
def thin(p,o,a,k):   # closer to the line through o along a by k (each point its own)
    t=(p-o)@a;c=o+t[:,None]*a;return c+(p-c)*k[:,None]
up_=nr(E['R']-SH);tl=(p-E['R'])@up_;lk=l[k];kk=np.ones(len(p));sk=np.isin(lk,[I['uarmR'],I['skinR']]);kk=np.ones(len(p));kk=np.where(lk==I['skinR'],kk*(1-.22*ss(-.012,.010,tl)),kk);p=thin(p,E['R']-up_*.06,up_,kk)
fa_=nr(W_-E['R']);kk=np.where(lk==I['handR'],1-.25*ss(.012,-.012,tw),1);p=thin(p,W_+np.array([.0,.0,.0]),fa_,kk)
armR=go([(1-we,UA),(we*(1-ww),FA),(we*ww,HA)],p);Q[k]=armR
np.savez('/tmp/w-tripo/arm.npz',we=we,ww=ww)
EL=np.array([-.005,-.300,1.005]);WL=np.array([.066,-.313,1.170]);k=Lb('farmL');m=np.array([1,-1,1.]);p=P[k]
FL=bone(EL,WL,[.15,-.95,.1],AT['Forearm_L']+np.array([0,.012,.006]),AE('L',.020),[.35,-.93,.2],AS);Q[k]=FL(p)
fa=np.isin(l[F],[I['skinR'],I['handR']]).all(1)
us=np.unique(F[fa]);mp=np.full(len(P),-1);mp[us]=np.arange(len(us))+len(P);P2=Q[us]*m;
nmz=nm+['skinL','fistL'];l2=np.where(l[us]==I['handR'],len(nm)+1,len(nm))
Fo_=F;F2=mp[F[fa]][:,::-1];uv2=uv[fa][:,::-1];src=np.r_[np.arange(len(P)),us]
Q=np.concatenate([Q,P2]);C=np.concatenate([C,C[us]]);l=np.r_[l,l2];F=np.concatenate([F,F2]);uv=np.concatenate([uv,uv2])
dr=(l[F]==I['skinR']).any(1);F=F[~dr];uv=uv[~dr];print('all',Q.min(0).round(3),Q.max(0).round(3),len(F))
np.savez('/tmp/w-tripo/st2.npz',P=Q.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),uv=uv.astype(np.int32),l=l.astype(np.int8),names=nmz,src=src)

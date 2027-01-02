"""stage 2 (rank V): out of her pose. Every part is carried whole by the bone it belongs to, from where it stands in his model to where the game's skeleton rests"""
from lib import *
from scipy.spatial import cKDTree
d=np.load('/tmp/w-raven5/st1.npz');P,F,C,l,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'];nm=[str(x) for x in d['names']];I={k:i for i,k in enumerate(nm)}
D=v2();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Lb=lambda *k:np.isin(l,[I[q] for q in k])
def fr(z,x):
    z=nr(z);x=np.array(x,float);x=nr(x-z*(x@z));return np.stack([x,np.cross(z,x),z],1)
def Rz(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def Ry(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rx(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
class X:
    def __init__(s,A,o,t):s.A=np.array(A);s.o=np.array(o,float);s.t=np.array(t,float)
    def __call__(s,p):return (p-s.o)@s.A.T+s.t
def bone(a,b,f,ra,rb,rf,cs):
    k=np.linalg.norm(np.array(rb)-ra)/np.linalg.norm(np.array(b)-a);return X(fr(np.array(rb)-ra,rf)@np.diag([cs,cs,k])@fr(np.array(b)-a,f).T,a,ra)
def go(w,p):
    s=sum(a for a,_ in w);o=0
    for a,T in w:o=o+(a/s)[:,None]*T(p)
    return o
YH=-18.;YC=-20.;YF=19.5
belt=np.array([.108,.045,.93]);nk=np.array([.050,.082,1.205]);ear=np.array([.046,.072,1.325])
Hips=X(Rz(-YH),belt,[0.01,0,.905])
up=Rz(-YC)@nr(nk-np.array([.112,.052,.99]));Rc=fr([0,0,1],[1,0,0])@fr(nr(up*.6+np.array([0,0,1])*.4),[1,0,0]).T@Rz(-YC)
Chest=X(Rc,nk,[-.014,0,1.178]);Head=X(Rx(1.2)@Rz(-YF),ear,[-.012,0,1.329]);print('lean',np.degrees(np.arccos(up[2])).round(1),'chest of the trunk middle',Chest(np.array([[.112,.052,.99]])).round(3))
Q=P.copy();z=P[:,2]
t=Lb('trunk','scarf');k=ss(.93,1.06,z);Q[t]=go([(1-k[t],Hips),(k[t],Chest)],P[t]);k=Lb('skirt');Q[k]=Hips(P[k])
# the shoulder: plates and plumes one closed thing; it comes down with the arm in one turn about the collar's edge
k=Lb('mantR','pauR');p=Chest(P[k]);hg=np.array([0,.085,1.150]);HS=float(__import__('os').environ.get('HS','-9'));A=Rx(HS);Q[k]=(p-hg)@A.T+hg+[0,-.006,.0]
# legs
for s,yw,hp,kn,an,fy in(('R',18,[.135,.172,.80],[.118,.262,.445],[.104,.349,.147],24.6),('L',-40,[.085,-.055,.80],[.008,-.152,.445],[-.046,-.222,.155],-33.8)):
    g=1 if s=='R' else -1;f=Rz(yw)@np.array([1,0,0]);hp,kn,an=map(np.array,(hp,kn,an));k=Lb('leg'+s);p=P[k]
    th=bone(hp,kn,f,AT['Thigh_'+s],AT['Shin_'+s],[1,0,0],.95);sh=bone(kn,an,f,AT['Shin_'+s],AT['Foot_'+s],[1,g*.10,0],.95)
    X0=p[p[:,2]<.055];a=Rz(fy)@np.array([1,0,0]);tt=(X0-an)@a;lo=[];
    for q in np.linspace(tt.min()+.01,tt.max()-.03,12):m=abs(tt-q)<.01;lo.append((q,X0[m][:,2].min()))
    lo=np.array(lo);hl=lo[:4][:,1].min(),lo[-4:][:,1].min();pit=np.degrees(np.arctan2(hl[0]-hl[1],lo[-3,0]-lo[1,0]))
    Rf=Rz(g*9)@Ry(pit)@Rz(-fy);sole=((p[p[:,2]<.08]-an)@Rf.T*.95)[:,2].min();ft=X(Rf*.95,an,[AT['Foot_'+s][0]-.006,AT['Foot_'+s][1],-sole]);print(s,'sole',(-sole).round(3),'pitch',pit.round(1))
    tb=(p-kn)@nr(an-kn)/np.linalg.norm(an-kn);wk=ss(-.16,.16,(p-kn)@nr(an-hp)/.3);wa=ss(.80,1.10,tb);Q[k]=go([((1-wk),th),(wk*(1-wa),sh),(wk*wa,ft)],p)
# head: whole, the neck's foot bends into the collar
k=Lb('head','crown','lockR','lockL','bow','pony');w=np.where(Lb('head'),ss(1.262,1.205,z)*(np.hypot(P[:,0]-.047,P[:,1]-.081)<.054),0)[k];Q[k]=Head(P[k])*(1-w[:,None])+(Chest(P[k])*.6+Head(P[k])*.4)*w[:,None]
TW=float(__import__('os').environ.get('TW','-4'));root=Head(np.array([-.035,-.045,1.60]));k=Lb('pony');p=Q[k];w=ss(.02,.15,np.linalg.norm(p-root,axis=1));a=np.radians(TW*w);q=p-root;Q[k]=np.stack([q[:,0]*np.cos(a)-q[:,1]*np.sin(a),q[:,0]*np.sin(a)+q[:,1]*np.cos(a),q[:,2]],1)+root;print('tail root',root.round(3))
# the right forearm and fist
AS=.87;ELR,WRR,SHR=np.array([.127,.300,.957]),np.array([.185,.400,.815]),np.array([.064,.186,1.108])
AE=lambda s,k:AT['Hand_'+s]+k*nr(AT['Hand_'+s]-AT['Forearm_'+s])
FA=bone(ELR,WRR,[.45,.55,.60],AT['Forearm_R'],AE('R',.016),[.40,.90,.2],AS);k=Lb('farmR');Q[k]=FA(P[k])
dg=np.load('/tmp/w-raven5/dag.npz');hi=np.load('/tmp/w-raven5/hi.npz');br=hi['P'][np.unique(hi['F'][dg['dagR']])].astype(float);c=br.mean(0);ax=np.linalg.svd(br-c,full_matrices=False)[2][0];ax*=np.sign(ax[1])
hc=Lb('handR');HC=P[hc];HC=(HC.min(0)+HC.max(0))/2;t=(HC-c)@ax;HC2=c+ax*t;print('dagger',c.round(3),ax.round(3),'fist middle',HC.round(3),'on its line',HC2.round(3))
gr=np.array(D['grip']['R']);HA=X(fr(nr(D['dir']['R']),nr(gr-AT['Hand_R']))@np.diag([AS]*3)@fr(ax,HC2-WRR).T,HC2+ax*.006,gr);Q[hc]=HA(P[hc])
# ---- the left side: his own right shoulder, forearm and fist, mirrored
m=np.array([1,-1,1.]);sel=Lb('mantR','pauR','farmR','handR');fa=sel[F].all(1);us=np.unique(F[fa]);mp=np.full(len(P),-1);mp[us]=np.arange(len(us))+len(P);MIR=dict(mantR='mantL',pauR='pauL',farmR='farmL',handR='fistL');nmz=nm+['fistL'];I2={k:i for i,k in enumerate(nmz)};l2=np.array([I2[MIR[nm[x]]] for x in l[us]])
F2=mp[F[fa]][:,::-1];uv2=uv[fa][:,::-1];n0=len(P);Q=np.concatenate([Q,Q[us]*m]);C=np.concatenate([C,C[us]]);l=np.r_[l,l2];F=np.concatenate([F,F2]);uv=np.concatenate([uv,uv2])
print('all',Q.min(0).round(3),Q.max(0).round(3),len(F))
np.savez('/tmp/w-raven5/st2.npz',P=Q.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),uv=uv.astype(np.int32),l=l.astype(np.int8),names=nmz,mir=n0,hw=HA(np.array([[.180,.398,.822],[.190,.408,.806]])),fw=FA(np.array([[.176,.392,.830]])))

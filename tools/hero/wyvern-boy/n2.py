"""stage 2: from the T into the rest of the Dragoon's own skeleton (assets/hero/dragoon-clips.js): body, legs, tail, tail of hair stand as they are; arms are laid from joint to joint, hands closed round the shaft, wings a little higher"""
from lib import *
import os, old5, hand
import scipy.sparse as sp
E=lambda k,d:float(os.environ.get(k,d))
d=np.load('/tmp/w-b5/st1.npz');P,F,C,l,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'];nm=[str(x) for x in d['names']]
I={k:i for i,k in enumerate(nm)}
D=old5.clips();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Lb=lambda *k:np.isin(l,[I[q] for q in k])
def fr(z,x):
    z=nr(z);x=np.array(x,float);x=nr(x-z*(x@z));return np.stack([x,np.cross(z,x),z],1)
def R(ax,a):
    a=np.radians(a);c,s=np.cos(a),np.sin(a);return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1.]])}[ax]
Q=P.copy()
YS_,YB,YH=.271,.357,.539;AX=np.array([.006,0,1.114])
for s in 'RL':P[Lb('arm'+s,'farm'+s,'hand'+s)]+=[.017,-.014 if s=='R' else .014,.020]   # (his arms lie lower in the model)
# the wing (the left one is it in the mirror: st8): a little smaller, turned up about its root, the root sunk into his back
RT=np.array([-.10,.05,1.11]);HUB=np.array([-.25,.43,1.32]);WA,WS=E('WA',6),E('WS',.95);k=Lb('wingR');TW=lambda p:(p-RT)*WS@R('x',WA).T+RT+[E('WX',.012),E('WY',-.008),E('WZ',0)];Q[k]=TW(P[k]);print('wing root',TW(RT[None])[0].round(4).tolist(),'hub',TW(HUB[None])[0].round(4).tolist())
qz=D['rest']['13'];x,y,z,w_=qz;LD=np.array([2*(x*z+y*w_),2*(y*z-x*w_),1-2*(x*x+y*y)]);print('lance at rest',LD.round(3))
HW={}
dark=(C.max(1)<.50)|((C[:,2]>C[:,0]*1.45)&(C.max(1)<.62))
def tuck(k,at,to,c,only=None,d=.030,by=.42):   # the cloth of a cut end is drawn in, so that it goes into the sleeve and not over it
    i=np.where(k)[0] if only is None else np.where(k&only)[0];t=ss(to,at,np.abs(P[i,1]));f_=1-by*t;P[i,0]=c[0]+(P[i,0]-c[0])*f_;P[i,2]=c[1]+(P[i,2]-c[1])*f_
for s in 'RL':
    tuck(Lb('arm'+s),.271,.282,(.005,1.114),dark,by=.35);tuck(Lb('arm'+s),.350,.338,(.005,1.114),dark,by=.22);tuck(Lb('farm'+s),.350,.362,(.005,1.116),dark,by=.25);tuck(Lb('farm'+s),.534,.524,(.008,1.111),dark,by=.25);tuck(Lb('hand'+s),.534,.559,(.014,1.101),None,by=.28)
for g,s in((1,'R'),(-1,'L')):
    m=np.array([1,g,1.]);S,Ej,H,G=(AT[q+s]*m for q in('UpperArm_','Forearm_','Hand_','Grip_'))
    # the upper arm, its band and plates
    k=Lb('arm'+s);p=P[k]*m;dr=nr(Ej-S);A=fr([0,1,0],[0,0,1]);B=fr(dr,[0,1,.35]);v=(p-[AX[0],YB,AX[2]])@A;v[:,:2]*=E('UT',.94);v[:,2]*=E('UA',.80);Q[k]=(v@B.T+Ej-dr*.006)*m
    k=Lb('pau'+s);hg=np.array([-.005,.115,1.13]);Q[k]=((P[k]*m-hg)*E('PS',.93)@R('x',E('PA',-24)).T+hg+[E('PX',0),E('PY',-.004),E('PZ',-.004)])*m
    # the bracer
    dr=nr(H-Ej);k=Lb('farm'+s);p=P[k]*m;B=fr(dr,[-.55,.8,0] if g>0 else [-.55,.55,-.35]);v=(p-[AX[0],YB,AX[2]-.003])@A;v[:,:2]*=E('FT',.90);a,b=.014,np.linalg.norm(H-Ej)-.002;v[:,2]=a+v[:,2]*(b-a)/(YH-YB);Q[k]=(v@B.T+Ej)*m
    # the fist
    HS=.90;WR=np.array([.014,YH,1.101]);o=hand.bar();k=Lb('hand'+s);p=hand.close(P[k]*m);ik=np.where(k)[0];mpk=np.full(len(P),-1);mpk[ik]=np.arange(len(ik));fk_=mpk[F[k[F].all(1)]];Ah=sp.coo_matrix((np.ones(3*len(fk_)),(np.r_[fk_[:,0],fk_[:,1],fk_[:,2]],np.r_[fk_[:,1],fk_[:,2],fk_[:,0]])),(len(ik),)*2).tocsr();Ah=Ah+Ah.T;dgh=np.asarray(Ah.sum(1)).ravel()
    for _ in range(4):p=p*.5+.5*(Ah@p)/dgh[:,None]
    br=LD if g>0 else nr([-.64,.77,0]);A=fr([1,0,0],o-WR);B=fr(br,G-H);al=(G-H)@br;pe=np.linalg.norm((G-H)-al*br);L0=((o-WR)@A[:,0])*HS
    def T(v):
        v=(v-o)@A*HS;t=np.clip(-v[:,0]/L0,0,1.1);v[:,0]+=(L0-pe)*ss(.25,1,t);v[:,2]-=al*ss(.15,1,t);return v@B.T+G
    Q[k]=T(p)*m;HW[s]=T(np.array([[.014,YH+.004,1.101],[.014,YH+.030,1.103]]))*m;print('fist',s,'along',al.round(3),'across',pe.round(3),'its own',L0.round(3),'wrist',HW[s][0].round(3),'joint',(H*m).round(3))
for s in 'RL':
    k=Lb('leg'+s);q=Q[k]
    # her soles level (in the model the toes stand lower), the legs over the joints
    so=q[q[:,2]<.07];xb=np.arange(-.08,.15,.02);zb=np.array([so[np.abs(so[:,0]-v)<.012][:,2].min() if (np.abs(so[:,0]-v)<.012).any() else np.nan for v in xb]);ok=np.isfinite(zb)&(xb<.11);pf=np.polyfit(xb[ok],zb[ok],1);print('sole',pf.round(3));q[:,2]-=np.polyval(pf,np.clip(q[:,0],-.09,.16))*ss(.20,.07,q[:,2])
    q[:,2]-=min(0,q[:,2].min())*ss(.1,.0,q[:,2]);b=q[(q[:,2]>.14)&(q[:,2]<.22)];my=(b[:,1].min()+b[:,1].max())/2;print('leg',s,'ankle y',my.round(3));q[:,1]+=(AT['Foot_'+s][1]-my)*ss(.66,.20,q[:,2]);Q[k]=q
for s in 'RL':   # what the skirt hides is slim: a raised thigh must not come through it
    k=Lb('leg'+s);q=Q[k];h_,kn=AT['Thigh_'+s],AT['Shin_'+s];t=(q[:,2]-kn[2])/(h_[2]-kn[2]);c_=kn+(h_-kn)*t[:,None];w=1-.24*ss(.35,.85,t);q[:,0]=c_[:,0]+(q[:,0]-c_[:,0])*w;q[:,1]=c_[:,1]+(q[:,1]-c_[:,1])*w;Q[k]=q
np.savez('/tmp/w-b5/st2.npz',P=Q.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),uv=uv.astype(np.int32),l=l.astype(np.int8),names=nm,hwR=HW['R'],hwL=HW['L'])

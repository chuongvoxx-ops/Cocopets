"""stage 2: from the T into the rest of the Dragoon's own skeleton (assets/hero/dragoon-clips.js): body, legs, tail, tail of hair stand as they are; arms are laid from joint to joint, hands closed round the shaft, wings a little higher"""
from lib import *
import os, old5, hand
import scipy.sparse as sp
E=lambda k,d:float(os.environ.get(k,d))
d=np.load('/tmp/w-goon/st1.npz');P,F,C,l,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'];nm=[str(x) for x in d['names']]
for s in 'RL':nm.append('wing'+s)
n0=len(P);w=np.load('/tmp/w-goon/wingR.npz');I={k:i for i,k in enumerate(nm)}
P=np.concatenate([P,w['P'].astype(float)]);F=np.concatenate([F,w['F']+n0]);C=np.concatenate([C,w['C'].astype(float)]);uv=np.concatenate([uv,w['uv']]);l=np.r_[l,np.full(len(w['P']),I['wingR'])]   # (the left wing is the right one in the mirror: st8)
D=old5.clips();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Lb=lambda *k:np.isin(l,[I[q] for q in k])
def fr(z,x):
    z=nr(z);x=np.array(x,float);x=nr(x-z*(x@z));return np.stack([x,np.cross(z,x),z],1)
def R(ax,a):
    a=np.radians(a);c,s=np.cos(a),np.sin(a);return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1.]])}[ax]
Q=P.copy()
# wings: a little smaller, turned up about their roots
RT=np.array([-.13,.09,1.10]);HUB=np.array([-.305,.44,1.345]);WA,WS=E('WA',9),E('WS',.95);k=Lb('wingR');TW=lambda p:(p-RT)*WS@R('x',WA).T+RT+[E('WX',0),E('WY',0),E('WZ',0)];Q[k]=TW(P[k]);print('wing root',TW(RT[None])[0].round(4).tolist(),'hub',TW(HUB[None])[0].round(4).tolist())
YS_,YB,YH=.205,.378,.586;AX=np.array([-.010,0,1.103])
qz=D['rest']['13'];x,y,z,w_=qz;LD=np.array([2*(x*z+y*w_),2*(y*z-x*w_),1-2*(x*x+y*y)]);print('lance at rest',LD.round(3))
HW={}
dark=(C.max(1)<.50)|((C[:,2]>C[:,0]*1.45)&(C.max(1)<.62))
def tuck(k,at,to,c,only=None,d=.030,by=.42):   # the cloth of a cut end is drawn in, so that it goes into the sleeve and not over it
    i=np.where(k)[0] if only is None else np.where(k&only)[0];t=ss(to,at,np.abs(P[i,1]));f_=1-by*t;P[i,0]=c[0]+(P[i,0]-c[0])*f_;P[i,2]=c[1]+(P[i,2]-c[1])*f_
for s in 'RL':
    # (the root of the thumb, cut off with the bracer, stood out of her wrist as a fin; a splinter at the elbow)
    i=np.where(Lb('farm'+s)&(np.abs(P[:,1])>.548))[0];dx,dz=P[i,0]+.002,P[i,2]-1.094;an=np.degrees(np.arctan2(dz,dx))%360;rr_=np.hypot(dx,dz);lim=np.where((an>262)|(an<12),.0285,9.);f_=np.minimum(1,lim/rr_);P[i,0]=-.002+dx*f_;P[i,2]=1.094+dz*f_
    i=np.where(Lb('arm'+s)&(np.abs(P[:,1])>.340))[0];dx,dz=P[i,0]+.010,P[i,2]-1.103;f_=np.minimum(1,.056/np.hypot(dx,dz));P[i,0]=-.010+dx*f_;P[i,2]=1.103+dz*f_
    tuck(Lb('arm'+s),.358,.335,(-.010,1.103),dark);tuck(Lb('arm'+s),.358,.350,(-.010,1.103),None,by=.30);tuck(Lb('arm'+s),.205,.235,(-.010,1.105),dark);tuck(Lb('farm'+s),.358,.366,(-.008,1.100),None,by=.25);tuck(Lb('farm'+s),.583,.560,(-.004,1.096),dark);tuck(Lb('hand'+s),.583,.606,(-.004,1.094),None,by=.40)
for g,s in((1,'R'),(-1,'L')):
    m=np.array([1,g,1.]);S,Ej,H,G=(AT[q+s]*m for q in('UpperArm_','Forearm_','Hand_','Grip_'))
    # the upper arm, its band and plates
    k=Lb('arm'+s);p=P[k]*m;dr=nr(Ej-S);A=fr([0,1,0],[0,0,1]);B=fr(dr,[0,1,.35]);v=(p-[AX[0],YB,AX[2]])@A;v[:,:2]*=E('UT',.94);v[:,2]*=E('UA',.80);Q[k]=(v@B.T+Ej-dr*.006)*m
    k=Lb('pau'+s);hg=np.array([-.005,.115,1.13]);Q[k]=((P[k]*m-hg)*E('PS',.93)@R('x',E('PA',-24)).T+hg+[E('PX',0),E('PY',-.004),E('PZ',-.004)])*m
    # the bracer
    dr=nr(H-Ej);k=Lb('farm'+s);p=P[k]*m;B=fr(dr,[-.55,.8,0] if g>0 else [-.55,.55,-.35]);v=(p-[AX[0],YB,AX[2]-.004])@A;v[:,:2]*=E('FT',.90);a,b=.014,np.linalg.norm(H-Ej)-.002;v[:,2]=a+v[:,2]*(b-a)/(YH-YB);Q[k]=(v@B.T+Ej)*m
    # the fist
    HS=.90;WR=np.array([-.004,YH,1.094]);o=hand.bar();k=Lb('hand'+s);p=hand.close(P[k]*m);br=LD if g>0 else nr([-.64,.77,0]);A=fr([1,0,0],o-WR);B=fr(br,G-H);al=(G-H)@br;pe=np.linalg.norm((G-H)-al*br);L0=((o-WR)@A[:,0])*HS
    def T(v):
        v=(v-o)@A*HS;t=np.clip(-v[:,0]/L0,0,1.1);v[:,0]+=(L0-pe)*ss(.25,1,t);v[:,2]-=al*ss(.15,1,t);return v@B.T+G
    Q[k]=T(p)*m;HW[s]=T(np.array([[-.004,YH+.004,1.094],[-.004,YH+.030,1.096]]))*m;print('fist',s,'along',al.round(3),'across',pe.round(3),'its own',L0.round(3),'wrist',HW[s][0].round(3),'joint',(H*m).round(3))
k=Lb('legR','legL');Q[k,2]-=Q[k,2].min()
for s in 'RL':   # what the skirt hides is slim: a raised thigh must not come through it
    k=Lb('leg'+s);q=Q[k];h_,kn=AT['Thigh_'+s],AT['Shin_'+s];t=(q[:,2]-kn[2])/(h_[2]-kn[2]);c_=kn+(h_-kn)*t[:,None];w=1-.34*ss(.25,.75,t);q[:,0]=c_[:,0]+(q[:,0]-c_[:,0])*w;q[:,1]=c_[:,1]+(q[:,1]-c_[:,1])*w;Q[k]=q
np.savez('/tmp/w-goon/st2.npz',P=Q.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),uv=uv.astype(np.int32),l=l.astype(np.int8),names=nm,hwR=HW['R'],hwL=HW['L'])

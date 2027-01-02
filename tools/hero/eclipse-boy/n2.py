"""stage 2 (rank I): from the T into the skeleton's rest: every part carried by the bone it belongs to; the scarf's tails bent along their own bones; her open hands closed round the grips"""
from lib import *
import os
E=lambda k,d:float(os.environ.get(k,d))
d=np.load('/tmp/w-boy5/st1.npz');P,F,C,l,uv=d['P'].astype(float),d['F'],d['C'].astype(float),d['l'].astype(int),d['uv'];nm=[str(x) for x in d['names']];I={k:i for i,k in enumerate(nm)}
D=v2();AT={n:np.array(a) for n,a in zip(D['names'],D['at'])};nr=lambda a:np.array(a,float)/np.linalg.norm(a);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Lb=lambda *k:np.isin(l,[I[q] for q in k])
def fr(z,x):
    z=nr(z);x=np.array(x,float);x=nr(x-z*(x@z));return np.stack([x,np.cross(z,x),z],1)
def R(ax,a):
    a=np.radians(a);c,s=np.cos(a),np.sin(a);return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1.]])}[ax]
# his left forearm and hand are the right ones, mirrored (in his model the left arm hangs askew)
mr=Lb('farmR','handR');fk=mr[F].all(1);us=np.unique(F[fk]);mp=np.full(len(P),-1);mp[us]=np.arange(len(us))+len(P);kf=~Lb('farmL','handL')[F].any(1);l2=np.where(l[us]==I['farmR'],I['farmL'],I['handL']);F,uv=np.concatenate([F[kf],mp[F[fk]][:,::-1]]),np.concatenate([uv[kf],uv[fk][:,::-1]]);l=np.where(Lb('farmL','handL'),-1,l);P=np.concatenate([P,P[us]*[1,-1,1]]);C=np.concatenate([C,C[us]]);l=np.r_[l,l2];us=np.unique(F);mp=np.full(len(P),-1);mp[us]=np.arange(len(us));F=mp[F];P,C,l=P[us],C[us],l[us]
Q=P.copy();x,y,z=P.T;SX=-.090
# head, trunk, collar: as they stand, back over her hips
YS=.0188   # (in his model the whole figure stands beside its middle)
k=Lb('head','orn','trunk','scarf','skirt');Q[k]=P[k]+[SX,YS,0]
# legs: sheared from under the hips to the joints, the feet turned out a little
for g,s in((1,'R'),(-1,'L')):
    k=Lb('leg'+s);p=P[k].copy();zz=p[:,2];zs=np.linspace(.02,.68,23);m=[]
    for q in zs:
        b=p[abs(zz-q)<.02];b=b[b[:,0]<np.percentile(b[:,0],50)+.07] if q<.14 else b;m.append([(b[:,0].min()+b[:,0].max())/2,(b[:,1].min()+b[:,1].max())/2])
    m=np.array(m);m[zs<.16]=m[np.argmin(abs(zs-.17))];jz=[AT[n+s][2] for n in('Foot_','Shin_','Thigh_')];tx=np.interp(zs,jz,[AT[n+s][0] for n in('Foot_','Shin_','Thigh_')]);ty=np.interp(zs,jz,[AT[n+s][1] for n in('Foot_','Shin_','Thigh_')]);ty=np.where(zs<jz[0],AT['Foot_'+s][1],ty)
    sh=np.c_[tx-m[:,0],ty-m[:,1]];sh=np.stack([np.convolve(np.pad(sh[:,j],3,'edge'),np.ones(7)/7,'valid') for j in(0,1)],1);o=np.c_[np.interp(zz,zs,sh[:,0]),np.interp(zz,zs,sh[:,1]),0*zz];q=p+o;cx,cy=np.interp(zz,zs,tx),np.interp(zz,zs,ty);sl=1-E('SLIM',.50)*ss(.585,.715,zz);q[:,0]=cx-.012*ss(.6,.72,zz)+(q[:,0]-cx)*sl;q[:,1]=cy+(q[:,1]-cy)*sl;q[:,2]-=p[:,2].min()   # (what the skirt hides is slim: a raised thigh must not come through it)
    an=AT['Foot_'+s];w=1-ss(.14,.26,zz);a=np.radians(g*7)*w;v=q-an;Q[k]=np.stack([an[0]+v[:,0]*np.cos(a)-v[:,1]*np.sin(a),an[1]+v[:,0]*np.sin(a)+v[:,1]*np.cos(a),q[:,2]],1);print('leg',s,'middle',m[[0,8,16,22]].round(3).tolist(),'shift',sh[[0,8,16,22]].round(3).tolist())
# plumes: down over the shoulder in one turn about the collar's edge
HS,PS=E('HS',-27),E('PS',.90)
for g,s in((1,'R'),(-1,'L')):
    k=Lb('pau'+s);hg=np.array([.025,g*.115,1.117]);Q[k]=(P[k]+[0,YS,0]-hg)*PS@R('x',g*HS).T+hg+[SX+E('PX',.063),g*E('PY',-.010),E('PZ',.022)]
# scarf tails: from their own middle line to the line of the bones
def line(pts,n=200):
    from scipy.interpolate import CubicSpline
    pts=np.array(pts,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];cs=CubicSpline(t,pts);u=np.linspace(0,t[-1],n);return u,cs(u),cs(u,1)/np.linalg.norm(cs(u,1),axis=1)[:,None]
from scipy.spatial import cKDTree
for g,s in((1,'R'),(-1,'L')):
    k=Lb('sct'+s);p=(P[k]+[0,YS,0])*[1,g,1];pts=[]
    for yc,zc in((.108,1.090),(.135,1.03),(.168,.965),(.205,.895),(.242,.82),(.272,.75),(.292,.69),(.302,.655)):b=p[np.hypot(p[:,1]-yc,p[:,2]-zc)<.035];pts.append([(b[:,0].min()+b[:,0].max())/2 if len(b) else pts[-1][0],yc,zc])
    print('scarf line x',[round(float(q[0]),3) for q in pts])
    u,c0,t0=line(pts);ch=[AT['Scarf_%s_%d'%(s,i)]*[1,g,1] for i in range(1,6)];e=nr(ch[4]-ch[3]);ch=[ch[0]+[.012,.02,-.012]]+ch[1:]+[ch[4]+e*.10+[0,0,-.02],ch[4]+e*.18+[.01,0,-.07]];u1,c1,t1=line(ch);kL=u1[-1]/u[-1];print('scarf',s,'length',u[-1].round(3),'->',u1[-1].round(3))
    # nearest place on the line, walked along it smoothly
    i=cKDTree(c0).query(p)[1];nb=cKDTree(p);f_=u[i]
    ii=nb.query(p,k=24)[1]
    for _ in range(25):f_=f_[ii].mean(1)
    def at(U,A,v):return np.stack([np.interp(v,U,A[:,j]) for j in range(3)],1)
    def fs(t):t=t/np.linalg.norm(t,axis=1)[:,None];r=np.array([-1.,0,0]);xx=r-t*(t@r)[:,None];xx/=np.linalg.norm(xx,axis=1)[:,None];return t,xx,np.cross(t,xx)
    a_=fs(at(u,t0,f_));dv=p-at(u,c0,f_);co=[(dv*b).sum(1) for b in a_];b_=fs(at(u1,t1,f_*kL));q=at(u1,c1,f_*kL)+b_[0]*(co[0]*kL)[:,None]+(b_[1]*co[1][:,None]+b_[2]*co[2][:,None])*E('SW',.92);Q[k]=q*[1,g,1]
# forearms: his bracers, laid from elbow to wrist
AS=E('AS',.86);YB,YH=.3460,.5330;axm=np.array([.045,0,1.100])
for g,s in((1,'R'),(-1,'L')):
    e,h=AT['Forearm_'+s],AT['Hand_'+s];dr=nr(h-e);a,b=e+dr*.022,h+dr*.004;k=Lb('farm'+s);p=P[k]*[1,g,1];A=fr([0,1,0],[0,0,1]);Bz=fr(dr*[1,g,1],[-.10,1,.35]);v=(p-[axm[0],YB,axm[2]])@A;v[:,:2]*=AS;v[:,2]*=np.linalg.norm(b-a)/(YH-YB);Q[k]=(v@Bz.T+a*[1,g,1])*[1,g,1]
# ---- hands: closed round the grips as her blades are held (the left one reversed: thumb to the pommel)
import hand
WR=np.array([.055,.572,1.106]);HW={}
for g,s in((1,'R'),(-1,'L')):
    m=np.array([1,g,1.]);k=Lb('hand'+s);p=hand.close((P[k]*m-np.array([.045,.61,1.088]))*.95+np.array([.045,.61,1.088])+np.array([.0155,.038,.0085]));o=hand.bar();gr=np.array(D['grip'][s])*m;H=AT['Hand_'+s]*m;dr=nr(np.array(D['dir'][s]))*m*(1 if g>0 else -1)
    gr=gr+dr*(E('SLR',-.022) if g>0 else E('SLL',-.006));A=fr([1,0,0],o-WR);B=fr(dr,gr-H);al=(gr-H)@dr;pe=np.linalg.norm((gr-H)-al*dr);L0=np.linalg.norm(o-WR)*AS;v1=.024
    cy=((pe+E('OV',.016))-v1)/(L0-v1)
    def T(v,al=al,cy=cy,A=A,B=B,gr=gr,o=o):
        v=(v-o)@A*AS;b=np.maximum(0,-v[:,0]-v1);v=v.copy();t=b/(L0-v1);v[:,0]=np.where(b>0,-v1-b*cy,v[:,0]);v[:,2]-=al*t*(1+.25*np.sin(np.pi*np.clip(t,0,1)));return v@B.T+gr
    print('hand',s,'along',al.round(3),'across',pe.round(3),'palm',cy.round(2));Q[k]=T(p)*m;HW[s]=T(np.array([[.055,.585,1.104],[.055,.612,1.100]]))*m;print('wrist',s,HW[s].round(3).tolist(),'joint',(H*m).round(3))
np.savez('/tmp/w-boy5/st2.npz',P=Q.astype(np.float32),F=F.astype(np.int32),C=C.astype(np.float32),uv=uv.astype(np.int32),l=l.astype(np.int8),names=nm,hwR=HW['R'],hwL=HW['L'])

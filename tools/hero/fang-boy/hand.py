"""her open hand closed round a shaft: the fingers rolled up along their own length, the thumb laid over them"""
import numpy as np
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rod(p,o,ax,a):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);q=p-o;c=np.cos(a)[:,None];s=np.sin(a)[:,None];return q*c+np.cross(np.tile(ax,(len(q),1)),q)*s+ax*((q@ax)[:,None])*(1-c)+o
HR,FH=.0188,.0148       # the shaft's half width, a finger's half thickness
Y0,ZM=.628,1.104        # where the fingers begin to roll; how high their middle lies
def close(p,seam=False):
    """p: her right hand in the T (fingers +y, palm down, thumb ahead +x). The shaft then lies along x through bar()"""
    x,y,z=p.T;q=p.copy();zm=np.interp(x,[-.045,-.035,-.025,-.015,.005,.025,.045,.055],[1.0945,1.0955,1.1020,1.1040,1.1050,1.1040,1.1045,1.1040])
    th=ss(.050,.062,x-.10*np.clip(y-.60,-.1,.05))*ss(.562,.580,y)*ss(1.112,1.102,z)      # how much a point is thumb
    R=HR+FH;s=np.maximum(0,y-Y0)*1.30;a=np.minimum(s/R,np.radians(222));rest=s-a*R;zc=ZM-R;lev=ss(Y0-.05,Y0,y);zz=z+(ZM-zm)*lev;h=zz-ZM
    yy=Y0+(R+h)*np.sin(a)+np.cos(a)*rest;zn=zc+(R+h)*np.cos(a)-np.sin(a)*rest;f=(y>Y0)&(th<.5);q[:,2]=np.where(th<.5,zz,z);q[f,1]=yy[f];q[f,2]=zn[f]
    # the thumb: its own line bent down along the shaft's near side and then over the fingers' ends
    S=np.linspace(0,.075,76);k=lambda a,b:ss(a,b,S)[:,None];D0,D1,D2=(np.array(v,float)/np.linalg.norm(v) for v in((.10,.95,-.20),(-.34,.26,-.90),(-.80,.45,-.40)));d=D0*(1-k(0,.022))+D1*k(0,.022);d=d*(1-k(.018,.046))+D2*k(.018,.046);d/=np.linalg.norm(d,axis=1)[:,None];o=np.array([.064,.572,1.087]);c1=o+np.r_[[[0,0,0]],np.cumsum((d[1:]+d[:-1])/2*(S[1]-S[0]),0)]
    c0=o+np.c_[S*.33,S,S*0];n0=np.array([.33,1,0])/np.hypot(.33,1);u0=np.array([0,0,1.]);v0=np.cross(n0,u0);sv=np.clip(y-o[1],0,.075);w=p-np.stack([np.interp(sv,S,c0[:,i]) for i in range(3)],1)
    dd=np.stack([np.interp(sv,S,d[:,i]) for i in range(3)],1);dd/=np.linalg.norm(dd,axis=1)[:,None]
    ux=np.cross(np.cross(dd,np.tile([-.35,.94,.25],(len(p),1))),dd)*1.;ux/=np.linalg.norm(ux,axis=1)[:,None];b_=ss(0,.016,sv)[:,None];u1=np.tile(u0,(len(p),1));u1=u1-dd*(u1*dd).sum(1)[:,None];u1/=np.linalg.norm(u1,axis=1)[:,None]+1e-9;u=u1*(1-b_)+ux*b_;u/=np.linalg.norm(u,axis=1)[:,None];v=np.cross(dd,u)
    t=np.stack([np.interp(sv,S,c1[:,i]) for i in range(3)],1)+u*(w@u0)[:,None]+v*(w@v0)[:,None]+dd*(w@n0)[:,None]*(sv<=0)[:,None]
    r=q*(1-th[:,None])+t*th[:,None]
    return (r,(th>.02)&(th<.98)&(y>.565)) if seam else r
def bar():return np.array([.004,Y0,ZM-HR-FH])
if __name__=='__main__':
    from lib import *
    d=np.load('/tmp/w-b3/st1.npz');nm=[str(x) for x in d['names']];k=d['l']==nm.index('handR');F=d['F'];F=F[k[F].all(1)];P=d['P'].astype(float).copy();C=d['C'].astype(float);P[k]=close(P[k]);b=bar()
    u=np.arange(24)/24*2*np.pi;r=np.concatenate([np.c_[np.full(24,e),b[1]+np.cos(u)*.0171,b[2]+np.sin(u)*.0171] for e in(-.12,.12)]);i=np.arange(24);f=np.r_[np.c_[i,(i+1)%24,i+24],np.c_[(i+1)%24,(i+1)%24+24,i+24]];F=np.concatenate([F,f+len(P)]);P=np.concatenate([P,r]);C=np.concatenate([C,np.full((48,3),[.2,.3,.7])])
    m=rmi(P,F);col=lambda it,bb:(C[F[it]]*bb[:,:,None]).sum(1);row([shot(m,None,col,np.radians(y),np.radians(p),c=b,h=.2,W=420,H=420) for y,p in((0,0),(0,80),(0,-80),(90,0),(60,30),(120,-30))]).save('/tmp/w-b3/hand.png')

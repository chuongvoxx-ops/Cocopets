"""her open hand closed round a bar: the fingers rolled up joint by joint along their own length, the thumb laid over them"""
import numpy as np
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rod(p,o,ax,a):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);q=p-o;c=np.cos(a)[:,None];s=np.sin(a)[:,None];return q*c+np.cross(np.tile(ax,(len(q),1)),q)*s+ax*((q@ax)[:,None])*(1-c)+o
HR,FH=.0108,.0118       # the grip's half width, a finger's half thickness
Y0=.652                 # where the fingers begin to roll
def close(p,Y0=Y0,A=(48,52,22),TP=(.094,.606,1.090)):
    """p: a right hand in the T (fingers +y, palm down, thumb ahead +x). returns the closed hand; the bar lies along x through bar()"""
    x,y,z=p.T;q=p.copy()
    zm=np.interp(x,[.004,.020,.028,.060,.108],[1.0877,1.0875,1.0926,1.0982,1.0964])
    th=ss(.100,.118,x-.10*np.clip(y-.62,-.1,.05))*ss(.565,.60,y)      # how much a point is thumb
    # level the fingers and draw the four together a little
    R=HR+FH;s=np.maximum(0,y-Y0);hgt=z-zm
    a=s/R;amax=np.radians(212);a=np.minimum(a,amax);rest=s-a*R
    zc=1.0935-R          # the bar's height
    lev=ss(Y0-.05,Y0,y);zz=z+(1.0935-zm)*lev
    h=zz-1.0935
    yy=Y0+(R+h)*np.sin(a)+np.cos(a)*rest;zn=zc+(R+h)*np.cos(a)-np.sin(a)*rest
    f=(y>Y0)&(th<.5);q[:,2]=np.where(th<.5,zz,z);q[f,1]=yy[f];q[f,2]=zn[f]
    # thumb: down beside the palm, then across the fingers
    o=np.array(TP);t=p.copy();t=rod(t,o,[1,0,0],-np.radians(A[0])*th);t=rod(t,o,[0,0,1],np.radians(A[1])*th);tip=np.clip((np.linalg.norm(p-o,axis=1)-.035)/.05,0,1)*th;t=rod(t,o+[.012,.03,-.025],[0,0,1],np.radians(A[2])*tip)
    q=q*(1-th[:,None])+t*th[:,None];return q
def bar():return np.array([.055,Y0,1.0935-HR-FH])

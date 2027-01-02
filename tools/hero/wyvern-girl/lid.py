"""where her lids close: on her face only. Inside the edges of fringe, locks and brows (traced on a straight view of the model, 5000 points a unit), and behind the locks' edges too (her head turns: what they hide from the front is seen from the side), told from hair by colour. Sharp at the hair, soft on the cheek."""
import numpy as np,cv2
class Lid:
    def __init__(s,y0,at,polys,red,far=9999,up=.042,crease=None,top=None):s.up=up;s.crease=crease;s.top=top;s.y0,s.at,s.red,s.far=y0,at,red,far;s.P=[np.array(q,np.int32) for q in polys]
    def __call__(s,p,c):
        """p: places, c: colours 0..1 (sRGB)"""
        W,H=1500,800;ins=np.zeros((H,W),np.uint8)
        for q in s.P:cv2.fillPoly(ins,[q],255)
        el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*n+1,)*2);deep=cv2.erode(ins,el(26));wide=cv2.dilate(ins,el(70))
        u=((p[...,1]-s.y0)*5000);v=((1.402-p[...,2])*5000);ok=(u>=0)&(u<W-1)&(v>=0)&(v<H-1)&(p[...,0]>.045);ui,vi=np.where(ok,u,0).astype(int),np.where(ok,v,0).astype(int);I,D,X=[np.where(ok,m[vi,ui]>0,False) for m in(ins,deep,wide)]
        a=np.abs(p[...,1]-s.at[0])
        B=lambda a,z:np.stack([a*0+1,a*10,(a*10)**2,(a*10)**3,(z-1.33)*25,((z-1.33)*25)**2,a*10*(z-1.33)*25,(a*10)**2*(z-1.33)*25],-1)
        k=I&(D|(c[...,1]>c[...,0]*.5));
        for _ in range(6):w=np.linalg.lstsq(B(a[k],p[...,2][k]),p[...,0][k],rcond=None)[0];d=p[...,0]-B(a,p[...,2])@w;k=k&(np.abs(d)<max(.003,2*np.std(d[k])))
        r=c[...,1]/np.maximum(c[...,0],.02);hair=(r<s.red)&(c[...,0]>.20)
        outer=X&~I&(a>s.at[1]+.020)&(v>np.where(u<740,205,150))&(v<500)&(u<s.far)&(np.abs(d)<.012)&~hair
        f=D|(I&~(hair&(d>-.004)))|outer
        if s.crease is not None:   # at the temple the face turns away: it ends on the crease before the lock (z, x)
            zz,xx=np.array(s.crease).T;t_=np.clip((p[...,0]-np.interp(p[...,2],zz,xx))/.0025,0,1);f=np.where(a>.100,(I|(X&(v>200)))&(a<.130)&(p[...,0]<.105),f)*np.where(a>.100,t_,1)
        q=a-s.at[1];e=p[...,2]-s.at[2]-.10*q;l=(np.abs(q/np.where(q>0,.080,.050))**3+np.abs(e/np.where(e>0,s.up,.0365))**3)**(1/3);t=np.clip((1.16-l)/.24,0,1);g=1.
        if s.top:   # soft towards the brow (skin there), not towards the hair: [u from, u to, v above]
            o=np.zeros((H,W),np.uint8)+1
            for u0,u1,v1 in s.top:o[:v1,u0:u1]=np.where(ins[:v1,u0:u1]>0,1,0)
            g=np.where(ok,cv2.distanceTransform(o,cv2.DIST_L2,5)[vi,ui]/24.,0).clip(0,1);g=g*g*(3-2*g)
        return (f*g*t*t*(3-2*t)).astype(np.float32)
def still(Z):
    """single points that stand alone go with their neighbours"""
    return cv2.medianBlur(cv2.morphologyEx((Z*255).round().astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))),9).astype(np.float32)/255
# the Dragoon, rank V, the girl
G5=Lid(-.14,(.0090,.068,1.325),[[(round(1450-1.5*X),round(1.5*Y-390)) for X,Y in q] for q in([(207,140),(225,215),(258,300),(318,378),(385,443),(450,507),(510,555),(578,583),(600,640),(560,720),(400,720),(230,700),(178,668),(145,635),(105,590),(82,530),(84,465),(110,370),(152,255)],[(549,135),(592,205),(645,280),(705,338),(765,382),(835,415),(885,440),(868,500),(845,560),(815,615),(783,658),(790,700),(600,720),(560,650),(592,582),(578,555),(562,480),(550,400),(546,260)])],.47,up=.046)
